import { ArrowRight, ChevronRight, CircleAlert, Info, TriangleAlert } from 'lucide-react';
import { categories, issueBreakdown, opportunities } from '@/lib/demo-data';
import { Donut, HealthTrend } from './charts';

function PanelTitle({ children, action }: { children: React.ReactNode; action?: string }) {
  return <div className="panelTitle"><h2>{children} <Info size={13} /></h2>{action ? <button type="button">{action} <ArrowRight size={13} /></button> : null}</div>;
}

export function Overview() {
  return (
    <div className="dashboard">
      <section className="kpiBand" aria-labelledby="health-title">
        <div className="healthScore">
          <h1 id="health-title">SEO Health <Info size={13} /></h1>
          <div className="scoreBody"><span className="scoreRing" /><strong>82</strong><span>/ 100</span></div>
          <p>↑ <strong>+6</strong> since previous crawl</p>
        </div>
        <Metric label="Pages crawled" value="1,284" note="100% of 1,284" />
        <Metric label="Critical issues" value="3" note="0 new" tone="critical" />
        <Metric label="High issues" value="14" note="-2 since previous crawl" tone="high" />
        <Metric label="Opportunities" value="27" note="+5 since previous crawl" tone="accent" />
      </section>

      <section className="analyticsGrid">
        <div className="panel trendPanel"><PanelTitle action="Last 30 days">SEO Health Trend</PanelTitle><HealthTrend /></div>
        <div className="panel categoriesPanel"><PanelTitle>Category Scores</PanelTitle><div className="categoryList">{categories.map((item) => <div className="categoryRow" key={item.name}><span>{item.name}</span><i><b style={{ width: `${item.value}%` }} /></i><strong>{item.value} <small>/ 100</small></strong></div>)}</div><a href="#categories">View all categories <ArrowRight size={13} /></a></div>
        <div className="panel issuePanel"><PanelTitle>Issue Severity Breakdown</PanelTitle><div className="donutGroup"><Donut /><div className="legend">{issueBreakdown.map((item) => <div key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><strong>{item.value}</strong><small>{item.percent}</small></div>)}</div></div><a href="/projects/acme/issues">View all issues <ArrowRight size={13} /></a></div>
      </section>

      <section className="lowerGrid">
        <div className="panel opportunityPanel"><PanelTitle>Top Prioritized Opportunities</PanelTitle><div className="tableHeader"><span>Opportunity</span><span>Impact</span><span>Effort</span><span>Affected</span><span /></div>{opportunities.map((item) => <div className="opportunityRow" key={item.issue}>{item.severity === 'Critical' ? <CircleAlert size={15} className="criticalText" /> : <TriangleAlert size={15} className={item.severity === 'Low' ? 'blueText' : 'highText'} />}<span>{item.issue}</span><span className={`severityText ${item.severity.toLowerCase()}`}>{item.severity}</span><span className="effort" aria-label={`${item.effort} of 3 effort`}>{[1,2,3].map((dot) => <i key={dot} className={dot <= item.effort ? 'filled' : ''} />)}</span><strong>{item.affected}</strong><ChevronRight size={14} /></div>)}<a href="/projects/acme/opportunities">View all opportunities <ArrowRight size={13} /></a></div>
        <div className="panel crawlPanel"><PanelTitle action="View crawl details">Crawl Overview</PanelTitle><div className="crawlBody"><dl><div><dt>Start time</dt><dd>May 18, 2025 9:42 AM</dd></div><div><dt>Duration</dt><dd>00:18:47</dd></div><div><dt>Pages crawled</dt><dd>1,284</dd></div><div><dt>URLs discovered</dt><dd>1,672</dd></div><div><dt>Internal URLs</dt><dd>1,324</dd></div><div><dt>External URLs</dt><dd>348</dd></div><div><dt>Crawl limit</dt><dd>Unlimited</dd></div></dl><div className="statusDonut"><Donut variant="status" /><div><p><i className="successDot" /> Success <strong>1,072</strong></p><p><i className="redirectDot" /> Redirect <strong>132</strong></p><p><i className="clientDot" /> Client error <strong>56</strong></p><p><i className="serverDot" /> Server error <strong>18</strong></p></div></div></div></div>
      </section>

      <section className="panel changesPanel"><PanelTitle action="View all history">Recent Changes</PanelTitle><div className="changesHeader"><span>Change</span><span>Type</span><span>Page</span><span>Impact</span><span>Detected</span><span>Details</span></div><ChangeRow change="New page crawled" type="New" page="/solutions/enterprise-analytics/" impact="Low" detected="18 min ago" detail="200 OK" /><ChangeRow change="Page removed" type="Removed" page="/resources/old-whitepaper" impact="Medium" detected="20 min ago" detail="404 Not Found" /><ChangeRow change="Redirect changed" type="Changed" page="/platform/" impact="Medium" detected="21 min ago" detail="301 → 302" /></section>
    </div>
  );
}

function Metric({ label, value, note, tone = '' }: { label: string; value: string; note: string; tone?: string }) { return <div className={`metric ${tone}`}><p>{label} <Info size={12} /></p><strong>{value}</strong><small>{note}</small></div>; }
function ChangeRow({ change, type, page, impact, detected, detail }: { change: string; type: string; page: string; impact: string; detected: string; detail: string }) { return <div className="changeRow"><span>{change}</span><span><i className={`changeType ${type.toLowerCase()}`}>{type}</i></span><code>{page}</code><span>{impact}</span><span>{detected}</span><span>{detail} <ChevronRight size={14} /></span></div>; }
