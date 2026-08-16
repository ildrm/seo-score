import { lookup } from 'node:dns/promises';
import {
  CrawlStatus,
  type Prisma,
  prisma,
} from '@northstar/database';
import type { CrawlSettings } from '@northstar/types';
import {
  assertPublicHttpUrl,
  calculateScores,
  determineIndexability,
  evaluatePageRules,
  extractPageData,
  initialPageRules,
  isForbiddenIp,
  isSameSite,
  normalizeUrl,
} from '@northstar/seo-engine';

interface FrontierEntry { url: string; discoveredUrl: string; depth: number; parentUrl?: string }

const defaultSettings: CrawlSettings = {
  maxPages: 500,
  maxDepth: 8,
  obeyRobotsTxt: true,
  includePatterns: [],
  excludePatterns: [],
  crawlSubdomains: false,
  concurrency: 4,
  delayMs: 0,
  timeoutMs: 10000,
  userAgent: process.env.CRAWLER_USER_AGENT ?? 'NorthstarSEO/0.1 (+https://northstar.example/crawler)',
  javascriptRendering: false,
};

export async function crawlSite(crawlId: string): Promise<void> {
  const crawl = await prisma.crawl.findUnique({ where: { id: crawlId }, include: { project: true } });
  if (!crawl || crawl.status === CrawlStatus.COMPLETED || crawl.status === CrawlStatus.CANCELLED) return;
  const settings = parseSettings(crawl.settings);

  try {
    await transition(crawlId, [CrawlStatus.PENDING, CrawlStatus.QUEUED], CrawlStatus.STARTING, { startedAt: new Date() });
    const root = normalizeUrl(crawl.project.normalizedDomain);
    const robots = await discoverRobots(crawlId, root, settings);
    const frontier: FrontierEntry[] = [{ url: root, discoveredUrl: root, depth: 0 }];
    const seen = new Set<string>([root]);
    for (const sitemapUrl of robots.sitemapUrls) {
      for (const url of await discoverSitemapUrls(crawlId, sitemapUrl, settings)) {
        if (seen.size >= settings.maxPages || !isAllowedUrl(url, root, settings)) break;
        if (!seen.has(url)) {
          seen.add(url);
          frontier.push({ url, discoveredUrl: url, depth: 0 });
        }
      }
    }
    await prisma.crawl.update({
      where: { id: crawlId },
      data: { status: CrawlStatus.CRAWLING, stage: 'CRAWLING_PAGES', pagesDiscovered: frontier.length },
    });

    let cursor = 0;
    while (cursor < frontier.length && cursor < settings.maxPages) {
      const fresh = await prisma.crawl.findUnique({ where: { id: crawlId }, select: { cancelRequestedAt: true } });
      if (fresh?.cancelRequestedAt) {
        await prisma.crawl.update({ where: { id: crawlId }, data: { status: CrawlStatus.CANCELLED, completedAt: new Date() } });
        return;
      }
      const batch = frontier.slice(cursor, cursor + settings.concurrency);
      await Promise.all(batch.map(async (entry) => {
        try {
          const result = await fetchPage(entry.url, settings);
          const isHtml = result.contentType.includes('text/html') || result.contentType.includes('application/xhtml+xml');
          const extracted = isHtml
            ? extractPageData(result.body, result.finalUrl, result.statusCode, result.headers)
            : extractPageData('', result.finalUrl, result.statusCode, result.headers);
          extracted.blockedByRobots = settings.obeyRobotsTxt && robots.isBlocked(new URL(result.finalUrl).pathname);
          const findings = evaluatePageRules(extracted);
          const score = calculateScores(findings).overall;
          const page = await prisma.pageSnapshot.create({
            data: {
              crawlId,
              discoveredUrl: entry.discoveredUrl,
              normalizedUrl: entry.url,
              requestedUrl: entry.url,
              finalUrl: result.finalUrl,
              statusCode: result.statusCode,
              responseTimeMs: result.responseTimeMs,
              contentType: result.contentType,
              contentLength: result.bytes,
              redirectDestination: result.redirectChain.at(-1) ?? null,
              redirectChain: result.redirectChain,
              crawlDepth: entry.depth,
              parentUrl: entry.parentUrl ?? null,
              title: extracted.title,
              metaDescription: extracted.metaDescription,
              metaRobots: extracted.metaRobots,
              canonical: resolveCanonical(extracted.canonical, result.finalUrl),
              canonicalCount: extracted.canonicalCount,
              htmlLanguage: extracted.htmlLanguage,
              charset: extracted.charset,
              hasViewport: extracted.hasViewport,
              h1: extracted.headings.find((heading) => heading.level === 1)?.text ?? null,
              wordCount: extracted.wordCount,
              paragraphCount: extracted.paragraphCount,
              contentHtmlRatio: result.body.length ? extracted.visibleText.length / result.body.length : null,
              htmlHash: extracted.htmlHash,
              textHash: extracted.textHash,
              indexability: determineIndexability(extracted),
              seoScore: score,
              outgoingLinks: extracted.links.length,
              uniqueOutgoingLinks: new Set(extracted.links.map((link) => link.normalizedTargetUrl)).size,
              headings: { createMany: { data: extracted.headings } },
              links: {
                createMany: {
                  data: extracted.links.map((link) => ({
                    discoveredTargetUrl: link.discoveredTargetUrl,
                    normalizedTargetUrl: link.normalizedTargetUrl ?? null,
                    anchorText: link.anchorText,
                    isInternal: link.isInternal,
                    rel: link.rel,
                  })),
                },
              },
              images: { createMany: { data: extracted.images } },
              structuredData: {
                createMany: {
                  data: extracted.structuredData.map((block) => ({
                    schemaType: block.type ?? null,
                    format: block.format,
                    valid: block.valid,
                    errors: block.errors,
                    ...(block.payload === undefined ? {} : { payload: block.payload as Prisma.InputJsonValue }),
                  })),
                },
              },
            },
          });
          await persistFindings(crawlId, page.id, findings);
          if (isHtml && entry.depth < settings.maxDepth) {
            for (const link of extracted.links) {
              if (frontier.length >= settings.maxPages || !link.normalizedTargetUrl || !isAllowedUrl(link.normalizedTargetUrl, root, settings)) continue;
              if (!seen.has(link.normalizedTargetUrl)) {
                seen.add(link.normalizedTargetUrl);
                frontier.push({ url: link.normalizedTargetUrl, discoveredUrl: link.discoveredTargetUrl, depth: entry.depth + 1, parentUrl: entry.url });
              }
            }
          }
          await prisma.crawl.update({
            where: { id: crawlId },
            data: { pagesCrawled: { increment: 1 }, pagesDiscovered: Math.min(settings.maxPages, frontier.length) },
          });
        } catch (error) {
          console.warn(JSON.stringify({ event: 'page_fetch_failed', crawlId, url: entry.url, message: errorMessage(error) }));
          await prisma.crawl.update({ where: { id: crawlId }, data: { pagesFailed: { increment: 1 }, pagesCrawled: { increment: 1 } } });
        }
      }));
      cursor += batch.length;
      if (settings.delayMs > 0) await delay(settings.delayMs);
    }

    await prisma.crawl.update({ where: { id: crawlId }, data: { status: CrawlStatus.ANALYZING, stage: 'CALCULATING_SCORES' } });
    const occurrences = await prisma.issueOccurrence.findMany({ where: { crawlId }, include: { definition: true } });
    const score = calculateScores(occurrences.map((item) => ({
      ruleCode: item.definition.code,
      category: item.definition.category,
      severity: item.severity,
      message: item.definition.name,
      scoreImpact: item.definition.baseScoreImpact,
      impact: item.definition.baseScoreImpact,
      confidence: item.confidence,
      reach: 1,
      importance: 1,
      effort: 'LOW',
    })));
    await prisma.crawl.update({
      where: { id: crawlId },
      data: {
        status: CrawlStatus.FINALIZING,
        stage: 'GENERATING_RECOMMENDATIONS',
        overallScore: score.overall,
        categoryScores: score.categories,
        scoreDeductions: score.deductions as unknown as Prisma.InputJsonValue,
      },
    });
    await prisma.crawl.update({ where: { id: crawlId }, data: { status: CrawlStatus.COMPLETED, completedAt: new Date() } });
  } catch (error) {
    await prisma.crawl.update({
      where: { id: crawlId },
      data: { status: CrawlStatus.FAILED, completedAt: new Date(), errorCode: 'CRAWL_FAILED', errorMessage: errorMessage(error).slice(0, 500) },
    });
    throw error;
  }
}

async function transition(crawlId: string, from: CrawlStatus[], to: CrawlStatus, data: Prisma.CrawlUpdateManyMutationInput = {}) {
  const result = await prisma.crawl.updateMany({ where: { id: crawlId, status: { in: from }, cancelRequestedAt: null }, data: { ...data, status: to } });
  if (result.count !== 1) throw new Error('Crawl cannot transition from its current state');
}

async function persistFindings(crawlId: string, pageSnapshotId: string, findings: ReturnType<typeof evaluatePageRules>) {
  for (const finding of findings) {
    const rule = initialPageRules.find((candidate) => candidate.definition.code === finding.ruleCode);
    if (!rule) continue;
    const definition = await prisma.issueDefinition.upsert({
      where: { code: rule.definition.code },
      update: {},
      create: {
        code: rule.definition.code,
        name: rule.definition.name,
        category: rule.definition.category,
        defaultSeverity: rule.definition.defaultSeverity,
        description: rule.definition.description,
        whyItMatters: rule.definition.whyItMatters,
        remediation: rule.definition.remediation,
        baseScoreImpact: rule.definition.baseScoreImpact,
      },
    });
    await prisma.issueOccurrence.create({
      data: {
        crawlId,
        pageSnapshotId,
        issueDefinitionId: definition.id,
        severity: finding.severity,
        confidence: finding.confidence,
        ...(finding.evidence ? { evidence: finding.evidence as Prisma.InputJsonValue } : {}),
      },
    });
  }
}

async function fetchPage(startUrl: string, settings: CrawlSettings) {
  let current = startUrl;
  const redirectChain: string[] = [];
  const started = performance.now();
  for (let redirects = 0; redirects <= Number(process.env.CRAWLER_MAX_REDIRECTS ?? 5); redirects += 1) {
    await assertResolvedPublicUrl(current);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), settings.timeoutMs);
    let response: Response;
    try {
      response = await fetch(current, { redirect: 'manual', signal: controller.signal, headers: { 'user-agent': settings.userAgent, accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.2' } });
    } finally {
      clearTimeout(timeout);
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) return responsePayload(response, current, redirectChain, started, '');
      current = normalizeUrl(location, { baseUrl: current });
      redirectChain.push(current);
      continue;
    }
    const maxBytes = Number(process.env.CRAWLER_MAX_RESPONSE_BYTES ?? 5_242_880);
    const declaredBytes = Number(response.headers.get('content-length') ?? 0);
    if (declaredBytes > maxBytes) throw new Error('Response exceeds the configured byte limit');
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > maxBytes) throw new Error('Response exceeds the configured byte limit');
    return responsePayload(response, current, redirectChain, started, new TextDecoder().decode(bytes));
  }
  throw new Error('Redirect limit exceeded');
}

function responsePayload(response: Response, finalUrl: string, redirectChain: string[], started: number, body: string) {
  return {
    finalUrl,
    redirectChain,
    statusCode: response.status,
    responseTimeMs: Math.round(performance.now() - started),
    contentType: response.headers.get('content-type') ?? 'application/octet-stream',
    bytes: new TextEncoder().encode(body).byteLength,
    body,
    headers: { 'content-type': response.headers.get('content-type'), 'x-robots-tag': response.headers.get('x-robots-tag') },
  };
}

async function assertResolvedPublicUrl(input: string) {
  const url = assertPublicHttpUrl(input);
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => isForbiddenIp(address))) {
    throw new Error('DNS resolution returned a forbidden network target');
  }
}

async function discoverRobots(crawlId: string, root: string, settings: CrawlSettings) {
  const robotsUrl = new URL('/robots.txt', root).toString();
  try {
    const response = await fetchPage(robotsUrl, { ...settings, timeoutMs: Math.min(settings.timeoutMs, 5000) });
    const parsed = parseRobots(response.body, settings.userAgent);
    await prisma.robotsSnapshot.upsert({
      where: { crawlId },
      update: {},
      create: { crawlId, url: robotsUrl, statusCode: response.statusCode, rawContent: response.body, valid: response.statusCode < 500, blockedPaths: parsed.disallowed, sitemaps: parsed.sitemapUrls },
    });
    return parsed;
  } catch (error) {
    await prisma.robotsSnapshot.upsert({ where: { crawlId }, update: {}, create: { crawlId, url: robotsUrl, statusCode: 0, valid: false, errors: [errorMessage(error)] } });
    return { sitemapUrls: [new URL('/sitemap.xml', root).toString()], disallowed: [] as string[], isBlocked: () => false };
  }
}

function parseRobots(content: string, _userAgent: string) {
  const sitemapUrls: string[] = [];
  const disallowed: string[] = [];
  let applies = false;
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    const separator = line.indexOf(':');
    if (separator < 0) continue;
    const directive = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    if (directive === 'user-agent') applies = value === '*';
    if (directive === 'disallow' && applies && value) disallowed.push(value);
    if (directive === 'sitemap' && value) sitemapUrls.push(value);
  }
  return { sitemapUrls, disallowed, isBlocked: (path: string) => disallowed.some((rule) => path.startsWith(rule)) };
}

async function discoverSitemapUrls(crawlId: string, sitemapUrl: string, settings: CrawlSettings): Promise<string[]> {
  try {
    const result = await fetchPage(sitemapUrl, settings);
    const locations = [...result.body.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc>/gi)]
      .map((match) => decodeXml(match[1]?.trim() ?? ''))
      .filter(Boolean)
      .map((url) => normalizeUrl(url, { baseUrl: sitemapUrl }));
    const isIndex = /<sitemapindex\b/i.test(result.body);
    const sitemap = await prisma.sitemap.upsert({
      where: { crawlId_url: { crawlId, url: sitemapUrl } },
      update: {},
      create: { crawlId, url: sitemapUrl, statusCode: result.statusCode, valid: result.statusCode === 200 && locations.length > 0, isIndex },
    });
    if (isIndex) {
      const nested = await Promise.all(locations.slice(0, 20).map((url) => discoverSitemapUrls(crawlId, url, settings)));
      return nested.flat();
    }
    await prisma.sitemapUrl.createMany({ data: locations.map((url) => ({ sitemapId: sitemap.id, url, normalizedUrl: url })), skipDuplicates: true });
    return locations;
  } catch (error) {
    await prisma.sitemap.upsert({ where: { crawlId_url: { crawlId, url: sitemapUrl } }, update: {}, create: { crawlId, url: sitemapUrl, statusCode: 0, valid: false, errors: [errorMessage(error)] } });
    return [];
  }
}

function parseSettings(value: Prisma.JsonValue): CrawlSettings {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
  return {
    ...defaultSettings,
    maxPages: boundedNumber(input.maxPages, 1, 10_000, defaultSettings.maxPages),
    maxDepth: boundedNumber(input.maxDepth, 0, 30, defaultSettings.maxDepth),
    concurrency: boundedNumber(input.concurrency, 1, 16, defaultSettings.concurrency),
    timeoutMs: boundedNumber(input.timeoutMs, 1000, 30_000, defaultSettings.timeoutMs),
    delayMs: boundedNumber(input.delayMs, 0, 10_000, defaultSettings.delayMs),
    obeyRobotsTxt: input.obeyRobotsTxt !== false,
    crawlSubdomains: input.crawlSubdomains === true,
    includePatterns: stringArray(input.includePatterns),
    excludePatterns: stringArray(input.excludePatterns),
    userAgent: typeof input.userAgent === 'string' ? input.userAgent : defaultSettings.userAgent,
  };
}

function isAllowedUrl(url: string, root: string, settings: CrawlSettings): boolean {
  try {
    assertPublicHttpUrl(url);
    if (!isSameSite(url, root, settings.crawlSubdomains)) return false;
    const path = new URL(url).pathname;
    if (/\/(?:calendar|search)(?:\/|$)/i.test(path)) return false;
    if (settings.excludePatterns.some((pattern) => path.includes(pattern))) return false;
    return settings.includePatterns.length === 0 || settings.includePatterns.some((pattern) => path.includes(pattern));
  } catch {
    return false;
  }
}

function resolveCanonical(value: string | null, pageUrl: string): string | null {
  if (!value) return null;
  try { return normalizeUrl(value, { baseUrl: pageUrl }); } catch { return value; }
}

function boundedNumber(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.min(max, Math.max(min, value))) : fallback;
}
function stringArray(value: unknown): string[] { return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []; }
function decodeXml(value: string): string { return value.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&apos;', "'"); }
function errorMessage(error: unknown): string { return error instanceof Error ? error.message : 'Unknown crawl error'; }
function delay(milliseconds: number): Promise<void> { return new Promise((resolve) => setTimeout(resolve, milliseconds)); }
