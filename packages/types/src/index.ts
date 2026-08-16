export const seoCategories = [
  'TECHNICAL',
  'ON_PAGE',
  'CONTENT',
  'PERFORMANCE',
  'INTERNAL_LINKS',
  'STRUCTURED_DATA',
] as const;
export type SeoCategory = (typeof seoCategories)[number];

export const severities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL'] as const;
export type Severity = (typeof severities)[number];

export const crawlStatuses = [
  'PENDING',
  'QUEUED',
  'STARTING',
  'CRAWLING',
  'ANALYZING',
  'FINALIZING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
] as const;
export type CrawlStatus = (typeof crawlStatuses)[number];

export interface CrawlSettings {
  maxPages: number;
  maxDepth: number;
  obeyRobotsTxt: boolean;
  includePatterns: string[];
  excludePatterns: string[];
  crawlSubdomains: boolean;
  concurrency: number;
  delayMs: number;
  timeoutMs: number;
  userAgent: string;
  javascriptRendering: false;
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: Record<string, unknown>;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CrawlProgress {
  id: string;
  status: CrawlStatus;
  stage: string | null;
  pagesDiscovered: number;
  pagesCrawled: number;
  pagesFailed: number;
  percent: number;
}
