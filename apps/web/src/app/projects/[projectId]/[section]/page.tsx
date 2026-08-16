import { notFound } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Overview } from '@/components/overview';
import { SectionView } from '@/components/section-view';

const sections = new Set(['overview','pages','issues','technical-seo','content','links','performance','structured-data','opportunities','action-plan','history','regressions','settings']);

export default async function ProjectSection({ params }: { params: Promise<{ projectId: string; section: string }> }) {
  const { section } = await params;
  if (!sections.has(section)) notFound();
  return <AppShell active={section}>{section === 'overview' ? <Overview /> : <SectionView section={section} />}</AppShell>;
}
