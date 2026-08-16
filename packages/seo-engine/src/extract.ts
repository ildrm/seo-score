import * as cheerio from 'cheerio';
import { createHash } from 'node:crypto';
import { isSameSite, normalizeUrl } from './url.js';
import type { PageAnalysisContext, StructuredDataBlock } from './types.js';

export function extractPageData(
  html: string,
  pageUrl: string,
  statusCode = 200,
  headers: Record<string, string | null> = {},
): PageAnalysisContext & { htmlHash: string; textHash: string } {
  const $ = cheerio.load(html, { xmlMode: false });
  const structuredData = extractJsonLd($);
  $('script, style, noscript, template, svg').remove();
  $('body').find('br,p,div,li,h1,h2,h3,h4,h5,h6,section,article,header,footer,nav').each((_index, element) => {
    $(element).append(' ');
  });
  const visibleText = normalizeText($('body').text());
  const headings = $('h1,h2,h3,h4,h5,h6')
    .toArray()
    .map((element, order) => ({
      level: Number(element.tagName.slice(1)),
      text: normalizeText($(element).text()),
      order,
    }));
  const links = $('a[href]')
    .toArray()
    .flatMap((element) => {
      const target = $(element).attr('href');
      if (!target || target.startsWith('#') || /^(mailto|tel|javascript|data):/i.test(target)) return [];
      try {
        const normalizedTargetUrl = normalizeUrl(target, { baseUrl: pageUrl });
        return [
          {
            discoveredTargetUrl: target,
            normalizedTargetUrl,
            anchorText: normalizeText($(element).text()),
            isInternal: isSameSite(normalizedTargetUrl, pageUrl),
            rel: $(element).attr('rel') ?? '',
          },
        ];
      } catch {
        return [];
      }
    });
  const images = $('img[src]')
    .toArray()
    .map((element) => {
      const width = parsePositiveInteger($(element).attr('width'));
      const height = parsePositiveInteger($(element).attr('height'));
      const loading = $(element).attr('loading');
      return {
        src: $(element).attr('src') ?? '',
        alt: $(element).attr('alt') ?? null,
        ...(width === undefined ? {} : { width }),
        ...(height === undefined ? {} : { height }),
        ...(loading === undefined ? {} : { loading }),
      };
    });
  const canonicalElements = $('link[rel="canonical"]');
  const finalUrl = pageUrl;

  return {
    url: pageUrl,
    finalUrl,
    statusCode,
    contentType: headers['content-type'] ?? 'text/html',
    title: nullableText($('title').first().text()),
    metaDescription: nullableAttribute($, 'meta[name="description"]', 'content'),
    metaRobots: nullableAttribute($, 'meta[name="robots"]', 'content'),
    xRobotsTag: headers['x-robots-tag'] ?? null,
    canonical: nullableAttribute($, 'link[rel="canonical"]', 'href'),
    canonicalCount: canonicalElements.length,
    htmlLanguage: nullableAttribute($, 'html', 'lang'),
    charset: nullableAttribute($, 'meta[charset]', 'charset'),
    hasViewport: $('meta[name="viewport"]').length > 0,
    headings,
    visibleText,
    wordCount: visibleText ? visibleText.split(/\s+/u).length : 0,
    paragraphCount: $('p').length,
    links,
    images,
    structuredData,
    blockedByRobots: false,
    htmlHash: hash(html),
    textHash: hash(visibleText),
  };
}

function extractJsonLd($: cheerio.CheerioAPI): StructuredDataBlock[] {
  return $('script[type="application/ld+json"]')
    .toArray()
    .map((element) => {
      const source = $(element).text();
      try {
        const payload: unknown = JSON.parse(source);
        const type = findSchemaType(payload);
        return { format: 'JSON_LD' as const, payload, valid: true, errors: [], ...(type ? { type } : {}) };
      } catch (error) {
        return {
          format: 'JSON_LD' as const,
          valid: false,
          errors: [error instanceof Error ? error.message : 'Malformed JSON-LD'],
        };
      }
    });
}

function findSchemaType(value: unknown): string | undefined {
  if (Array.isArray(value)) return value.map(findSchemaType).find(Boolean);
  if (!value || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record['@type'] === 'string') return record['@type'];
  if (Array.isArray(record['@graph'])) return record['@graph'].map(findSchemaType).find(Boolean);
  return undefined;
}

function nullableAttribute($: cheerio.CheerioAPI, selector: string, attribute: string): string | null {
  return nullableText($(selector).first().attr(attribute) ?? '');
}

function nullableText(value: string): string | null {
  return normalizeText(value) || null;
}

function normalizeText(value: string): string {
  return value.replace(/\s+/gu, ' ').trim();
}

function parsePositiveInteger(value: string | undefined): number | undefined {
  if (!value || !/^\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  return parsed > 0 ? parsed : undefined;
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
