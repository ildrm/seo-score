import { PrismaClient, Severity, SeoCategory, WorkspaceRole } from '@prisma/client';

const prisma = new PrismaClient();

const issueDefinitions = [
  {
    code: 'title.missing',
    name: 'Missing page title',
    category: SeoCategory.ON_PAGE,
    defaultSeverity: Severity.MEDIUM,
    description: 'The HTML document has no usable title element.',
    whyItMatters: 'A descriptive title helps people and search engines understand the page topic.',
    remediation: 'Add a concise, page-specific title that accurately describes the content.',
    baseScoreImpact: 5,
  },
  {
    code: 'h1.missing',
    name: 'Missing primary heading',
    category: SeoCategory.ON_PAGE,
    defaultSeverity: Severity.MEDIUM,
    description: 'The page does not contain a non-empty H1 heading.',
    whyItMatters: 'A clear primary heading improves document structure and scannability.',
    remediation: 'Add a descriptive primary heading representing the page topic.',
    baseScoreImpact: 4,
  },
  {
    code: 'http.error',
    name: 'Page returns an error response',
    category: SeoCategory.TECHNICAL,
    defaultSeverity: Severity.HIGH,
    description: 'The requested URL returned a 4xx or 5xx response.',
    whyItMatters: 'Unavailable pages interrupt navigation and prevent useful content from being crawled.',
    remediation: 'Restore the page, correct its internal links, or redirect it to the closest relevant destination.',
    baseScoreImpact: 10,
  },
] as const;

async function main() {
  const user = await prisma.user.upsert({
    where: { email: 'demo@northstar.local' },
    update: {},
    create: { email: 'demo@northstar.local', name: 'Demo Analyst' },
  });
  const workspace = await prisma.workspace.upsert({
    where: { slug: 'acme-growth' },
    update: {},
    create: { name: 'Acme Growth', slug: 'acme-growth' },
  });
  await prisma.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
    update: { role: WorkspaceRole.OWNER },
    create: { workspaceId: workspace.id, userId: user.id, role: WorkspaceRole.OWNER },
  });
  await prisma.project.upsert({
    where: {
      workspaceId_normalizedDomain: {
        workspaceId: workspace.id,
        normalizedDomain: 'https://acme.example',
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      name: 'Acme Website',
      domain: 'https://acme.example',
      normalizedDomain: 'https://acme.example',
      crawlSettings: { maxPages: 500, maxDepth: 8, obeyRobotsTxt: true, concurrency: 4, timeoutMs: 10000 },
    },
  });
  for (const definition of issueDefinitions) {
    await prisma.issueDefinition.upsert({
      where: { code: definition.code },
      update: definition,
      create: definition,
    });
  }
}

main()
  .finally(async () => prisma.$disconnect())
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
