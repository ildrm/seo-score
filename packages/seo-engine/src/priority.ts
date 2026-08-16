import type { Effort, SeoFinding } from './types.js';

const effortDivisor: Record<Effort, number> = { LOW: 1, MEDIUM: 2, HIGH: 4 };

export function calculatePriority(finding: SeoFinding): number {
  const raw =
    (finding.impact * finding.confidence * finding.reach * finding.importance) /
    effortDivisor[finding.effort];
  return Math.round(Math.min(100, Math.max(0, raw * 10)) * 10) / 10;
}
