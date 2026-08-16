import { describe, expect, it } from 'vitest';
import {
  assertPublicHttpUrl,
  calculatePriority,
  calculateScores,
  determineIndexability,
  evaluatePageRules,
  extractPageData,
  isForbiddenIp,
  normalizeUrl,
} from './index.js';

describe('URL normalization', () => {
  it('normalizes host, default ports, fragments and trailing slashes while retaining query data', () => {
    expect(normalizeUrl('HTTPS://EXAMPLE.COM:443/products/?b=2&a=1#reviews')).toBe(
      'https://example.com/products?b=2&a=1',
    );
  });

  it('resolves relative URLs without erasing meaningful parameters', () => {
    expect(normalizeUrl('../guide/?page=2', { baseUrl: 'https://example.com/blog/post' })).toBe(
      'https://example.com/guide?page=2',
    );
  });
});

describe('crawl network safety', () => {
  it.each(['127.0.0.1', '10.1.2.3', '172.20.1.1', '192.168.1.1', '169.254.169.254', '::1', 'fd00::1'])(
    'blocks %s',
    (address) => expect(isForbiddenIp(address)).toBe(true),
  );
  it('allows a public target and rejects metadata', () => {
    expect(assertPublicHttpUrl('https://93.184.216.34/').hostname).toBe('93.184.216.34');
    expect(() => assertPublicHttpUrl('http://169.254.169.254/latest/meta-data')).toThrow();
  });
});

describe('page extraction and rules', () => {
  it('extracts evidence and keeps missing vs empty image alt separate', () => {
    const page = extractPageData(
      '<html><body><h2>Start</h2><p>Useful content here</p><img src="hero.jpg"><img src="dot.gif" alt=""></body></html>',
      'https://example.com/',
    );
    const codes = evaluatePageRules(page).map((finding) => finding.ruleCode);
    expect(codes).toEqual(expect.arrayContaining(['title.missing', 'meta_description.missing', 'h1.missing', 'image.alt_missing']));
    expect(page.images).toHaveLength(2);
    expect(page.wordCount).toBe(4);
  });

  it('parses JSON-LD and reports malformed blocks without throwing', () => {
    const page = extractPageData(
      '<html><head><title>Good</title><script type="application/ld+json">{"@type":"Article"}</script><script type="application/ld+json">{bad}</script></head><body><h1>Good</h1></body></html>',
      'https://example.com/article',
    );
    expect(page.structuredData.map((block) => block.valid)).toEqual([true, false]);
    expect(page.structuredData[0]?.type).toBe('Article');
  });
});

describe('indexability and transparent scoring', () => {
  it('prioritizes deterministic blockers', () => {
    const page = extractPageData('<meta name="robots" content="nofollow, noindex"><h1>Private</h1>', 'https://example.com/private');
    expect(determineIndexability(page)).toBe('NOINDEX');
  });

  it('caps repeated low-impact findings and exposes deductions', () => {
    const page = extractPageData('<html><body><h1>Page</h1></body></html>', 'https://example.com/');
    const finding = evaluatePageRules(page).find((item) => item.ruleCode === 'meta_description.missing');
    expect(finding).toBeDefined();
    const result = calculateScores(Array.from({ length: 100 }, () => finding!));
    expect(result.categories.ON_PAGE).toBeGreaterThanOrEqual(92);
    expect(result.deductions.reduce((sum, deduction) => sum + deduction.applied, 0)).toBe(8);
  });

  it('calculates a bounded priority value', () => {
    const page = extractPageData('', 'https://example.com/');
    const finding = evaluatePageRules(page)[0]!;
    expect(calculatePriority({ ...finding, impact: 8, reach: 0.5, importance: 2, effort: 'LOW' })).toBe(80);
  });
});
