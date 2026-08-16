import type { Indexability, PageAnalysisContext } from './types.js';

export function determineIndexability(page: PageAnalysisContext): Indexability {
  if (page.statusCode >= 400) return 'ERROR';
  if (page.statusCode >= 300) return 'REDIRECTED';
  if (page.blockedByRobots) return 'BLOCKED_BY_ROBOTS';
  if (hasNoindex(page.metaRobots) || hasNoindex(page.xRobotsTag)) return 'NOINDEX';
  if (page.canonical && normalizeComparable(page.canonical, page.finalUrl) !== normalizeComparable(page.finalUrl)) {
    return 'CANONICALIZED';
  }
  return 'INDEXABLE';
}

function hasNoindex(value: string | null): boolean {
  return value?.toLowerCase().split(/[\s,]+/).includes('noindex') ?? false;
}

function normalizeComparable(value: string, base?: string): string {
  try {
    const url = base ? new URL(value, base) : new URL(value);
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return value;
  }
}
