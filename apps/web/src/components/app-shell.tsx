import {
  Activity,
  BarChart3,
  Bell,
  Braces,
  ChevronDown,
  CircleHelp,
  FileSearch,
  Gauge,
  History,
  LayoutDashboard,
  Lightbulb,
  Link2,
  ListChecks,
  Menu,
  SearchCheck,
  Settings,
  Sparkles,
  TriangleAlert,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { AuditButton } from './audit-button';

const navigation: Array<{ label: string; slug: string; icon: LucideIcon; divided?: boolean }> = [
  { label: 'Overview', slug: 'overview', icon: LayoutDashboard },
  { label: 'Pages', slug: 'pages', icon: FileSearch },
  { label: 'Issues', slug: 'issues', icon: TriangleAlert },
  { label: 'Technical SEO', slug: 'technical-seo', icon: Gauge },
  { label: 'Content', slug: 'content', icon: SearchCheck },
  { label: 'Internal Links', slug: 'links', icon: Link2 },
  { label: 'Performance', slug: 'performance', icon: Activity },
  { label: 'Structured Data', slug: 'structured-data', icon: Braces },
  { label: 'Opportunities', slug: 'opportunities', icon: Lightbulb, divided: true },
  { label: 'Action Plan', slug: 'action-plan', icon: ListChecks },
  { label: 'History', slug: 'history', icon: History, divided: true },
  { label: 'Regressions', slug: 'regressions', icon: TrendingUp },
  { label: 'Settings', slug: 'settings', icon: Settings, divided: true },
];

export function AppShell({ active, children }: { active: string; children: React.ReactNode }) {
  return (
    <div className="appShell">
      <aside className="sidebar">
        <Link className="brand" href="/projects/acme/overview" aria-label="Northstar home">
          <Sparkles size={22} fill="currentColor" />
          <span>Northstar</span>
        </Link>
        <nav aria-label="Project navigation">
          {navigation.map(({ label, slug, icon: Icon, divided }) => (
            <Link key={slug} className={`navItem ${active === slug ? 'active' : ''} ${divided ? 'navDivided' : ''}`} href={`/projects/acme/${slug}`}>
              <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <button className="workspaceSwitch" type="button">
          <span className="avatar">AT</span>
          <span><strong>Acme Team</strong><small>Agency Workspace</small></span>
          <ChevronDown size={14} />
        </button>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button className="mobileMenu" type="button" aria-label="Open navigation"><Menu size={18} /></button>
          <button className="projectSwitch" type="button">Acme Website <ChevronDown size={14} /></button>
          <span className="domain">acme.com</span>
          <span className="auditFreshness"><span className="okDot">✓</span> Last audit&nbsp; <strong>18 minutes ago</strong></span>
          <div className="topActions">
            <button className="iconButton" type="button" aria-label="Help"><CircleHelp size={18} /></button>
            <button className="iconButton notificationButton" type="button" aria-label="3 notifications"><Bell size={18} /><span>3</span></button>
            <AuditButton />
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
