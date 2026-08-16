import type { SeoCategory, Severity } from '@northstar/types';
import { seoCategories } from '@northstar/types';
import type { SeoFinding } from './types.js';

const severityWeight: Record<Severity, number> = {
  CRITICAL: 1.5,
  HIGH: 1,
  MEDIUM: 0.6,
  LOW: 0.25,
  INFORMATIONAL: 0,
};

const categoryWeight: Record<SeoCategory, number> = {
  TECHNICAL: 0.27,
  ON_PAGE: 0.2,
  CONTENT: 0.18,
  PERFORMANCE: 0.15,
  INTERNAL_LINKS: 0.12,
  STRUCTURED_DATA: 0.08,
};

export interface ScoreDeduction {
  ruleCode: string;
  category: SeoCategory;
  raw: number;
  applied: number;
}

export interface ScoreResult {
  overall: number;
  categories: Record<SeoCategory, number>;
  deductions: ScoreDeduction[];
}

export function calculateScores(findings: SeoFinding[]): ScoreResult {
  const deductions: ScoreDeduction[] = [];
  const categoryDeductions = Object.fromEntries(seoCategories.map((category) => [category, 0])) as Record<SeoCategory, number>;
  const ruleTotals = new Map<string, number>();

  for (const finding of findings) {
    const key = `${finding.category}:${finding.ruleCode}`;
    const raw = finding.scoreImpact * severityWeight[finding.severity] * finding.confidence;
    const previous = ruleTotals.get(key) ?? 0;
    const cap = finding.severity === 'LOW' ? 8 : finding.severity === 'INFORMATIONAL' ? 0 : 25;
    const applied = Math.max(0, Math.min(raw, cap - previous));
    ruleTotals.set(key, previous + applied);
    categoryDeductions[finding.category] += applied;
    if (applied > 0) deductions.push({ ruleCode: finding.ruleCode, category: finding.category, raw, applied });
  }

  const categories = Object.fromEntries(
    seoCategories.map((category) => [category, round(Math.max(0, 100 - categoryDeductions[category]))]),
  ) as Record<SeoCategory, number>;
  const overall = round(
    seoCategories.reduce((score, category) => score + categories[category] * categoryWeight[category], 0),
  );
  return { overall, categories, deductions };
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
