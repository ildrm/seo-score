export const categories = [
  { name: 'Technical SEO', value: 91 },
  { name: 'On-page SEO', value: 87 },
  { name: 'Content', value: 74 },
  { name: 'Performance', value: 68 },
  { name: 'Internal Links', value: 79 },
  { name: 'Structured Data', value: 90 },
];

export const opportunities = [
  { issue: '6 important pages are marked noindex', severity: 'Critical', affected: 6, effort: 1 },
  { issue: '31 internal links point to broken URLs', severity: 'High', affected: 31, effort: 1 },
  { issue: '18 pages link through unnecessary redirects', severity: 'High', affected: 18, effort: 2 },
  { issue: '12 pages have duplicate titles', severity: 'Medium', affected: 12, effort: 2 },
  { issue: 'Add missing meta descriptions to 45 pages', severity: 'Low', affected: 45, effort: 2 },
];

export const issueBreakdown = [
  { label: 'Critical', value: 3, percent: '1.3%', color: '#dc2626' },
  { label: 'High', value: 14, percent: '6.2%', color: '#ea8a00' },
  { label: 'Medium', value: 75, percent: '33.2%', color: '#3b82f6' },
  { label: 'Low', value: 134, percent: '59.3%', color: '#d7dce4' },
];

export const pages = [
  { url: '/', status: 200, score: 96, indexability: 'Indexable', title: 'Acme — Analytics for modern teams', h1: 'Move faster with clear data', words: 864, depth: 0, issues: 1, time: 182 },
  { url: '/solutions/enterprise', status: 200, score: 88, indexability: 'Indexable', title: 'Enterprise analytics solutions', h1: 'Analytics at enterprise scale', words: 1230, depth: 1, issues: 3, time: 246 },
  { url: '/pricing', status: 200, score: 81, indexability: 'Indexable', title: 'Pricing plans', h1: 'Plans that grow with you', words: 612, depth: 1, issues: 4, time: 203 },
  { url: '/resources/old-whitepaper', status: 404, score: 22, indexability: 'Error', title: 'Not found', h1: 'Page not found', words: 42, depth: 2, issues: 5, time: 119 },
  { url: '/campaign/summer', status: 200, score: 64, indexability: 'Noindex', title: 'Summer campaign', h1: 'Build momentum this summer', words: 487, depth: 3, issues: 6, time: 391 },
];
