import { Download, Filter, Search } from 'lucide-react';
import { pages } from '@/lib/demo-data';

const titles: Record<string, { title: string; description: string }> = {
  pages: { title: 'Pages', description: 'Inspect the SEO facts and findings collected for every crawled URL.' },
  issues: { title: 'Issues', description: 'Review deterministic findings by severity, category, and lifecycle status.' },
  'action-plan': { title: 'Action Plan', description: 'Turn the highest-value findings into an accountable weekly workflow.' },
  history: { title: 'Crawl History', description: 'Compare immutable audit snapshots and understand what changed.' },
  regressions: { title: 'Regressions', description: 'Focus on important site health changes introduced since the previous crawl.' },
};

export function SectionView({ section }: { section: string }) {
  const copy = titles[section] ?? { title: section.split('-').map((word) => word[0]?.toUpperCase() + word.slice(1)).join(' '), description: 'This module is connected to the shared crawl snapshot and issue model.' };
  return <div className="sectionPage"><header className="sectionHeader"><div><h1>{copy.title}</h1><p>{copy.description}</p></div><button className="secondaryButton" type="button"><Download size={14} /> Export CSV</button></header><div className="filterbar"><label><Search size={15} /><input type="search" placeholder="Search URLs or titles" /></label><button type="button"><Filter size={14} /> Filters</button><span>Latest crawl · 1,284 pages</span></div><div className="dataTable" role="region" aria-label="Crawled pages" tabIndex={0}><table><thead><tr><th>URL</th><th>Status</th><th>SEO score</th><th>Indexability</th><th>Title</th><th>H1</th><th>Words</th><th>Depth</th><th>Issues</th><th>Response</th></tr></thead><tbody>{pages.map((page) => <tr key={page.url}><td><code>{page.url}</code></td><td><span className={`statusCode s${page.status}`}>{page.status}</span></td><td><strong>{page.score}</strong></td><td>{page.indexability}</td><td>{page.title}</td><td>{page.h1}</td><td>{page.words}</td><td>{page.depth}</td><td>{page.issues}</td><td>{page.time} ms</td></tr>)}</tbody></table></div><footer className="tableFooter"><span>Showing 1–5 of 1,284 pages</span><div><button disabled>Previous</button><button>Next</button></div></footer></div>;
}
