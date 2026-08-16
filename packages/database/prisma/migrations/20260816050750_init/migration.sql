-- CreateEnum
CREATE TYPE "WorkspaceRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER');

-- CreateEnum
CREATE TYPE "CrawlStatus" AS ENUM ('PENDING', 'QUEUED', 'STARTING', 'CRAWLING', 'ANALYZING', 'FINALIZING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CrawlStage" AS ENUM ('DISCOVERING', 'CRAWLING_PAGES', 'ANALYZING_METADATA', 'CHECKING_LINKS', 'ANALYZING_STRUCTURED_DATA', 'CALCULATING_SCORES', 'GENERATING_RECOMMENDATIONS');

-- CreateEnum
CREATE TYPE "IndexabilityStatus" AS ENUM ('INDEXABLE', 'NOINDEX', 'BLOCKED_BY_ROBOTS', 'REDIRECTED', 'CANONICALIZED', 'ERROR');

-- CreateEnum
CREATE TYPE "SeoCategory" AS ENUM ('TECHNICAL', 'ON_PAGE', 'CONTENT', 'PERFORMANCE', 'INTERNAL_LINKS', 'STRUCTURED_DATA');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL');

-- CreateEnum
CREATE TYPE "IssueLifecycleStatus" AS ENUM ('OPEN', 'RESOLVED', 'IGNORED');

-- CreateEnum
CREATE TYPE "ActionStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'IGNORED');

-- CreateEnum
CREATE TYPE "EffortLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "PerformanceStrategy" AS ENUM ('MOBILE', 'DESKTOP');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "passwordHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Workspace" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceMember" (
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "WorkspaceRole" NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkspaceMember_pkey" PRIMARY KEY ("workspaceId","userId")
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "normalizedDomain" TEXT NOT NULL,
    "crawlSettings" JSONB NOT NULL,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Crawl" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "status" "CrawlStatus" NOT NULL DEFAULT 'PENDING',
    "stage" "CrawlStage",
    "settings" JSONB NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelRequestedAt" TIMESTAMP(3),
    "pagesDiscovered" INTEGER NOT NULL DEFAULT 0,
    "pagesCrawled" INTEGER NOT NULL DEFAULT 0,
    "pagesFailed" INTEGER NOT NULL DEFAULT 0,
    "overallScore" DOUBLE PRECISION,
    "categoryScores" JSONB,
    "scoreDeductions" JSONB,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Crawl_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageSnapshot" (
    "id" TEXT NOT NULL,
    "crawlId" TEXT NOT NULL,
    "discoveredUrl" TEXT NOT NULL,
    "normalizedUrl" TEXT NOT NULL,
    "requestedUrl" TEXT NOT NULL,
    "finalUrl" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "responseTimeMs" INTEGER NOT NULL,
    "contentType" TEXT,
    "contentLength" INTEGER,
    "redirectDestination" TEXT,
    "redirectChain" JSONB,
    "crawlDepth" INTEGER NOT NULL,
    "parentUrl" TEXT,
    "title" TEXT,
    "metaDescription" TEXT,
    "metaRobots" TEXT,
    "canonical" TEXT,
    "canonicalCount" INTEGER NOT NULL DEFAULT 0,
    "htmlLanguage" TEXT,
    "charset" TEXT,
    "hasViewport" BOOLEAN NOT NULL DEFAULT false,
    "h1" TEXT,
    "wordCount" INTEGER NOT NULL DEFAULT 0,
    "paragraphCount" INTEGER NOT NULL DEFAULT 0,
    "contentHtmlRatio" DOUBLE PRECISION,
    "htmlHash" TEXT,
    "textHash" TEXT,
    "indexability" "IndexabilityStatus" NOT NULL,
    "seoScore" DOUBLE PRECISION NOT NULL,
    "incomingLinks" INTEGER NOT NULL DEFAULT 0,
    "outgoingLinks" INTEGER NOT NULL DEFAULT 0,
    "uniqueIncomingLinks" INTEGER NOT NULL DEFAULT 0,
    "uniqueOutgoingLinks" INTEGER NOT NULL DEFAULT 0,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PageSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageHeading" (
    "id" TEXT NOT NULL,
    "pageSnapshotId" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "PageHeading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageLink" (
    "id" TEXT NOT NULL,
    "sourcePageSnapshotId" TEXT NOT NULL,
    "discoveredTargetUrl" TEXT NOT NULL,
    "normalizedTargetUrl" TEXT,
    "anchorText" TEXT,
    "isInternal" BOOLEAN NOT NULL,
    "rel" TEXT,
    "statusCode" INTEGER,

    CONSTRAINT "PageLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageImage" (
    "id" TEXT NOT NULL,
    "pageSnapshotId" TEXT NOT NULL,
    "src" TEXT NOT NULL,
    "alt" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "loading" TEXT,

    CONSTRAINT "PageImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StructuredData" (
    "id" TEXT NOT NULL,
    "pageSnapshotId" TEXT NOT NULL,
    "schemaType" TEXT,
    "format" TEXT NOT NULL,
    "payload" JSONB,
    "valid" BOOLEAN NOT NULL,
    "errors" JSONB,

    CONSTRAINT "StructuredData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IssueDefinition" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "SeoCategory" NOT NULL,
    "defaultSeverity" "Severity" NOT NULL,
    "description" TEXT NOT NULL,
    "whyItMatters" TEXT NOT NULL,
    "remediation" TEXT NOT NULL,
    "baseScoreImpact" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "IssueDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IssueOccurrence" (
    "id" TEXT NOT NULL,
    "crawlId" TEXT NOT NULL,
    "pageSnapshotId" TEXT,
    "issueDefinitionId" TEXT NOT NULL,
    "projectIssueId" TEXT,
    "severity" "Severity" NOT NULL,
    "evidence" JSONB,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IssueOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectIssue" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "issueDefinitionId" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "status" "IssueLifecycleStatus" NOT NULL DEFAULT 'OPEN',
    "firstDetectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastDetectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "ProjectIssue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RobotsSnapshot" (
    "id" TEXT NOT NULL,
    "crawlId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "rawContent" TEXT,
    "valid" BOOLEAN NOT NULL,
    "blockedPaths" JSONB,
    "sitemaps" JSONB,
    "errors" JSONB,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RobotsSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sitemap" (
    "id" TEXT NOT NULL,
    "crawlId" TEXT NOT NULL,
    "parentId" TEXT,
    "url" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "valid" BOOLEAN NOT NULL,
    "isIndex" BOOLEAN NOT NULL DEFAULT false,
    "errors" JSONB,

    CONSTRAINT "Sitemap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SitemapUrl" (
    "id" TEXT NOT NULL,
    "sitemapId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "normalizedUrl" TEXT,
    "lastModified" TIMESTAMP(3),
    "statusCode" INTEGER,
    "indexable" BOOLEAN,
    "canonicalMatch" BOOLEAN,

    CONSTRAINT "SitemapUrl_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PerformanceResult" (
    "id" TEXT NOT NULL,
    "crawlId" TEXT NOT NULL,
    "pageSnapshotId" TEXT,
    "strategy" "PerformanceStrategy" NOT NULL,
    "provider" TEXT NOT NULL,
    "fieldMetrics" JSONB,
    "labMetrics" JSONB,
    "analyzedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "PerformanceResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActionItem" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "projectIssueId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ActionStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "severity" "Severity" NOT NULL,
    "effort" "EffortLevel" NOT NULL,
    "priority" DOUBLE PRECISION NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActionItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Integration" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "encryptedData" TEXT,
    "status" TEXT NOT NULL,
    "connectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Integration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "AuthAccount_userId_idx" ON "AuthAccount"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AuthAccount_provider_providerAccountId_key" ON "AuthAccount"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Workspace_slug_key" ON "Workspace"("slug");

-- CreateIndex
CREATE INDEX "WorkspaceMember_userId_idx" ON "WorkspaceMember"("userId");

-- CreateIndex
CREATE INDEX "Project_workspaceId_createdAt_idx" ON "Project"("workspaceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Project_workspaceId_normalizedDomain_key" ON "Project"("workspaceId", "normalizedDomain");

-- CreateIndex
CREATE INDEX "Crawl_projectId_createdAt_idx" ON "Crawl"("projectId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Crawl_status_createdAt_idx" ON "Crawl"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PageSnapshot_crawlId_statusCode_idx" ON "PageSnapshot"("crawlId", "statusCode");

-- CreateIndex
CREATE INDEX "PageSnapshot_crawlId_indexability_idx" ON "PageSnapshot"("crawlId", "indexability");

-- CreateIndex
CREATE INDEX "PageSnapshot_crawlId_seoScore_idx" ON "PageSnapshot"("crawlId", "seoScore");

-- CreateIndex
CREATE UNIQUE INDEX "PageSnapshot_crawlId_normalizedUrl_key" ON "PageSnapshot"("crawlId", "normalizedUrl");

-- CreateIndex
CREATE INDEX "PageHeading_pageSnapshotId_order_idx" ON "PageHeading"("pageSnapshotId", "order");

-- CreateIndex
CREATE INDEX "PageLink_sourcePageSnapshotId_isInternal_idx" ON "PageLink"("sourcePageSnapshotId", "isInternal");

-- CreateIndex
CREATE INDEX "PageLink_normalizedTargetUrl_idx" ON "PageLink"("normalizedTargetUrl");

-- CreateIndex
CREATE INDEX "PageLink_statusCode_isInternal_idx" ON "PageLink"("statusCode", "isInternal");

-- CreateIndex
CREATE INDEX "PageImage_pageSnapshotId_idx" ON "PageImage"("pageSnapshotId");

-- CreateIndex
CREATE INDEX "StructuredData_pageSnapshotId_valid_idx" ON "StructuredData"("pageSnapshotId", "valid");

-- CreateIndex
CREATE INDEX "StructuredData_schemaType_idx" ON "StructuredData"("schemaType");

-- CreateIndex
CREATE UNIQUE INDEX "IssueDefinition_code_key" ON "IssueDefinition"("code");

-- CreateIndex
CREATE INDEX "IssueOccurrence_crawlId_severity_idx" ON "IssueOccurrence"("crawlId", "severity");

-- CreateIndex
CREATE INDEX "IssueOccurrence_crawlId_issueDefinitionId_idx" ON "IssueOccurrence"("crawlId", "issueDefinitionId");

-- CreateIndex
CREATE INDEX "IssueOccurrence_pageSnapshotId_idx" ON "IssueOccurrence"("pageSnapshotId");

-- CreateIndex
CREATE INDEX "ProjectIssue_projectId_status_lastDetectedAt_idx" ON "ProjectIssue"("projectId", "status", "lastDetectedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "ProjectIssue_projectId_fingerprint_key" ON "ProjectIssue"("projectId", "fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "RobotsSnapshot_crawlId_key" ON "RobotsSnapshot"("crawlId");

-- CreateIndex
CREATE INDEX "Sitemap_crawlId_valid_idx" ON "Sitemap"("crawlId", "valid");

-- CreateIndex
CREATE UNIQUE INDEX "Sitemap_crawlId_url_key" ON "Sitemap"("crawlId", "url");

-- CreateIndex
CREATE INDEX "SitemapUrl_normalizedUrl_idx" ON "SitemapUrl"("normalizedUrl");

-- CreateIndex
CREATE INDEX "SitemapUrl_sitemapId_statusCode_idx" ON "SitemapUrl"("sitemapId", "statusCode");

-- CreateIndex
CREATE UNIQUE INDEX "SitemapUrl_sitemapId_url_key" ON "SitemapUrl"("sitemapId", "url");

-- CreateIndex
CREATE INDEX "PerformanceResult_crawlId_strategy_idx" ON "PerformanceResult"("crawlId", "strategy");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceResult_crawlId_pageSnapshotId_strategy_provider_key" ON "PerformanceResult"("crawlId", "pageSnapshotId", "strategy", "provider");

-- CreateIndex
CREATE INDEX "ActionItem_projectId_status_priority_idx" ON "ActionItem"("projectId", "status", "priority" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "Integration_projectId_provider_key" ON "Integration"("projectId", "provider");

-- CreateIndex
CREATE INDEX "Notification_projectId_readAt_createdAt_idx" ON "Notification"("projectId", "readAt", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "AuthAccount" ADD CONSTRAINT "AuthAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Crawl" ADD CONSTRAINT "Crawl_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageSnapshot" ADD CONSTRAINT "PageSnapshot_crawlId_fkey" FOREIGN KEY ("crawlId") REFERENCES "Crawl"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageHeading" ADD CONSTRAINT "PageHeading_pageSnapshotId_fkey" FOREIGN KEY ("pageSnapshotId") REFERENCES "PageSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageLink" ADD CONSTRAINT "PageLink_sourcePageSnapshotId_fkey" FOREIGN KEY ("sourcePageSnapshotId") REFERENCES "PageSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageImage" ADD CONSTRAINT "PageImage_pageSnapshotId_fkey" FOREIGN KEY ("pageSnapshotId") REFERENCES "PageSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StructuredData" ADD CONSTRAINT "StructuredData_pageSnapshotId_fkey" FOREIGN KEY ("pageSnapshotId") REFERENCES "PageSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IssueOccurrence" ADD CONSTRAINT "IssueOccurrence_crawlId_fkey" FOREIGN KEY ("crawlId") REFERENCES "Crawl"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IssueOccurrence" ADD CONSTRAINT "IssueOccurrence_pageSnapshotId_fkey" FOREIGN KEY ("pageSnapshotId") REFERENCES "PageSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IssueOccurrence" ADD CONSTRAINT "IssueOccurrence_issueDefinitionId_fkey" FOREIGN KEY ("issueDefinitionId") REFERENCES "IssueDefinition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IssueOccurrence" ADD CONSTRAINT "IssueOccurrence_projectIssueId_fkey" FOREIGN KEY ("projectIssueId") REFERENCES "ProjectIssue"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectIssue" ADD CONSTRAINT "ProjectIssue_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectIssue" ADD CONSTRAINT "ProjectIssue_issueDefinitionId_fkey" FOREIGN KEY ("issueDefinitionId") REFERENCES "IssueDefinition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RobotsSnapshot" ADD CONSTRAINT "RobotsSnapshot_crawlId_fkey" FOREIGN KEY ("crawlId") REFERENCES "Crawl"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sitemap" ADD CONSTRAINT "Sitemap_crawlId_fkey" FOREIGN KEY ("crawlId") REFERENCES "Crawl"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sitemap" ADD CONSTRAINT "Sitemap_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Sitemap"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SitemapUrl" ADD CONSTRAINT "SitemapUrl_sitemapId_fkey" FOREIGN KEY ("sitemapId") REFERENCES "Sitemap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceResult" ADD CONSTRAINT "PerformanceResult_crawlId_fkey" FOREIGN KEY ("crawlId") REFERENCES "Crawl"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceResult" ADD CONSTRAINT "PerformanceResult_pageSnapshotId_fkey" FOREIGN KEY ("pageSnapshotId") REFERENCES "PageSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActionItem" ADD CONSTRAINT "ActionItem_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActionItem" ADD CONSTRAINT "ActionItem_projectIssueId_fkey" FOREIGN KEY ("projectIssueId") REFERENCES "ProjectIssue"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Integration" ADD CONSTRAINT "Integration_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
