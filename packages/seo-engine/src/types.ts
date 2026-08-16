import type { SeoCategory, Severity } from '@northstar/types';

export type RuleScope = 'PAGE' | 'SITE' | 'LINK' | 'SITEMAP' | 'PERFORMANCE';
export type Effort = 'LOW' | 'MEDIUM' | 'HIGH';

export interface RuleDefinition {
  code: string;
  name: string;
  category: SeoCategory;
  scope: RuleScope;
  defaultSeverity: Severity;
  description: string;
  whyItMatters: string;
  remediation: string;
  baseScoreImpact: number;
}

export interface SeoFinding {
  ruleCode: string;
  category: SeoCategory;
  severity: Severity;
  message: string;
  url?: string;
  evidence?: Record<string, unknown>;
  scoreImpact: number;
  impact: number;
  confidence: number;
  reach: number;
  importance: number;
  effort: Effort;
}

export interface SeoRule<TContext> {
  readonly definition: RuleDefinition;
  evaluate(context: TContext): SeoFinding[];
}

export interface HeadingData {
  level: number;
  text: string;
  order: number;
}

export interface LinkData {
  discoveredTargetUrl: string;
  normalizedTargetUrl?: string;
  anchorText: string;
  isInternal: boolean;
  rel: string;
}

export interface ImageData {
  src: string;
  alt: string | null;
  width?: number;
  height?: number;
  loading?: string;
}

export interface StructuredDataBlock {
  type?: string;
  format: 'JSON_LD';
  payload?: unknown;
  valid: boolean;
  errors: string[];
}

export interface PageAnalysisContext {
  url: string;
  finalUrl: string;
  statusCode: number;
  contentType: string;
  title: string | null;
  metaDescription: string | null;
  metaRobots: string | null;
  xRobotsTag: string | null;
  canonical: string | null;
  canonicalCount: number;
  htmlLanguage: string | null;
  charset: string | null;
  hasViewport: boolean;
  headings: HeadingData[];
  visibleText: string;
  wordCount: number;
  paragraphCount: number;
  links: LinkData[];
  images: ImageData[];
  structuredData: StructuredDataBlock[];
  blockedByRobots: boolean;
}

export type Indexability =
  | 'INDEXABLE'
  | 'NOINDEX'
  | 'BLOCKED_BY_ROBOTS'
  | 'REDIRECTED'
  | 'CANONICALIZED'
  | 'ERROR';
