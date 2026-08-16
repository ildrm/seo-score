import type { RuleDefinition, SeoFinding, SeoRule, PageAnalysisContext } from '../types.js';

abstract class PageRule implements SeoRule<PageAnalysisContext> {
  abstract readonly definition: RuleDefinition;
  abstract evaluate(context: PageAnalysisContext): SeoFinding[];

  protected finding(
    page: PageAnalysisContext,
    message: string,
    evidence?: Record<string, unknown>,
  ): SeoFinding {
    return {
      ruleCode: this.definition.code,
      category: this.definition.category,
      severity: this.definition.defaultSeverity,
      message,
      url: page.finalUrl,
      ...(evidence ? { evidence } : {}),
      scoreImpact: this.definition.baseScoreImpact,
      impact: this.definition.baseScoreImpact,
      confidence: 1,
      reach: 1,
      importance: 1,
      effort: 'LOW',
    };
  }
}

export class MissingTitleRule extends PageRule {
  readonly definition: RuleDefinition = {
    code: 'title.missing',
    name: 'Missing page title',
    category: 'ON_PAGE',
    scope: 'PAGE',
    defaultSeverity: 'MEDIUM',
    description: 'The HTML document has no usable title element.',
    whyItMatters: 'A descriptive title helps people and search engines understand the page topic.',
    remediation: 'Add a concise, page-specific title that accurately describes the content.',
    baseScoreImpact: 5,
  };

  evaluate(page: PageAnalysisContext): SeoFinding[] {
    return page.statusCode === 200 && !page.title
      ? [this.finding(page, 'This page does not contain a usable title.')]
      : [];
  }
}

export class MissingMetaDescriptionRule extends PageRule {
  readonly definition: RuleDefinition = {
    code: 'meta_description.missing',
    name: 'Missing meta description',
    category: 'ON_PAGE',
    scope: 'PAGE',
    defaultSeverity: 'LOW',
    description: 'The page has no non-empty meta description.',
    whyItMatters: 'A useful description may help search engines create an informative search snippet.',
    remediation: 'Consider adding a page-specific description that accurately summarizes the content.',
    baseScoreImpact: 2,
  };

  evaluate(page: PageAnalysisContext): SeoFinding[] {
    return page.statusCode === 200 && !page.metaDescription
      ? [this.finding(page, 'This page does not provide a meta description.')]
      : [];
  }
}

export class MissingH1Rule extends PageRule {
  readonly definition: RuleDefinition = {
    code: 'h1.missing',
    name: 'Missing primary heading',
    category: 'ON_PAGE',
    scope: 'PAGE',
    defaultSeverity: 'MEDIUM',
    description: 'The page does not contain a non-empty H1 heading.',
    whyItMatters: 'A clear primary heading improves document structure and scannability.',
    remediation: 'Add a descriptive primary heading representing the page topic.',
    baseScoreImpact: 4,
  };

  evaluate(page: PageAnalysisContext): SeoFinding[] {
    return page.statusCode === 200 && !page.headings.some((heading) => heading.level === 1 && heading.text)
      ? [this.finding(page, 'This page has no non-empty H1 heading.')]
      : [];
  }
}

export class MultipleH1Rule extends PageRule {
  readonly definition: RuleDefinition = {
    code: 'h1.multiple',
    name: 'Multiple primary headings',
    category: 'ON_PAGE',
    scope: 'PAGE',
    defaultSeverity: 'LOW',
    description: 'The page contains more than one non-empty H1.',
    whyItMatters: 'A single obvious primary topic can make the page structure easier to understand.',
    remediation: 'Review whether one heading should be primary and demote unrelated headings where appropriate.',
    baseScoreImpact: 1,
  };

  evaluate(page: PageAnalysisContext): SeoFinding[] {
    const headings = page.headings.filter((heading) => heading.level === 1 && heading.text);
    return headings.length > 1
      ? [this.finding(page, `This page contains ${headings.length} H1 headings.`, { count: headings.length })]
      : [];
  }
}

export class HttpErrorRule extends PageRule {
  readonly definition: RuleDefinition = {
    code: 'http.error',
    name: 'Page returns an error response',
    category: 'TECHNICAL',
    scope: 'PAGE',
    defaultSeverity: 'HIGH',
    description: 'The URL returned a 4xx or 5xx response.',
    whyItMatters: 'Unavailable pages interrupt navigation and prevent useful content from being crawled.',
    remediation: 'Restore the page, correct internal links, or redirect it to the closest relevant destination.',
    baseScoreImpact: 10,
  };

  evaluate(page: PageAnalysisContext): SeoFinding[] {
    return page.statusCode >= 400
      ? [this.finding(page, `This URL returned HTTP ${page.statusCode}.`, { statusCode: page.statusCode })]
      : [];
  }
}

export class MissingImageAltRule extends PageRule {
  readonly definition: RuleDefinition = {
    code: 'image.alt_missing',
    name: 'Image missing alt attribute',
    category: 'ON_PAGE',
    scope: 'PAGE',
    defaultSeverity: 'LOW',
    description: 'At least one image has no alt attribute. Empty alt attributes are tracked separately and are not errors by default.',
    whyItMatters: 'Alternative text can make meaningful images understandable to assistive technology and image search.',
    remediation: 'Add concise alternative text to meaningful images; use an empty alt attribute for decorative images.',
    baseScoreImpact: 2,
  };

  evaluate(page: PageAnalysisContext): SeoFinding[] {
    const sources = page.images.filter((image) => image.alt === null).map((image) => image.src);
    return sources.length
      ? [this.finding(page, `${sources.length} image${sources.length === 1 ? '' : 's'} lack an alt attribute.`, { sources })]
      : [];
  }
}

export const initialPageRules: SeoRule<PageAnalysisContext>[] = [
  new HttpErrorRule(),
  new MissingTitleRule(),
  new MissingMetaDescriptionRule(),
  new MissingH1Rule(),
  new MultipleH1Rule(),
  new MissingImageAltRule(),
];

export function evaluatePageRules(page: PageAnalysisContext): SeoFinding[] {
  return initialPageRules.flatMap((rule) => rule.evaluate(page));
}
