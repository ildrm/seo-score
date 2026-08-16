# Northstar SEO technical architecture

## A. System architecture

Next.js is the presentation tier and consumes only the REST API. NestJS is the control plane: authentication, workspace authorization, projects, crawl commands, result queries, action state, and OpenAPI. PostgreSQL is the system of record. BullMQ/Redis is a delivery mechanism for asynchronous work, not the canonical crawl state. A separately deployable worker consumes crawl IDs, re-loads authoritative settings from PostgreSQL, performs controlled public-network requests, writes page snapshots/findings in batches, and updates progress.

This split permits independent scaling: the frontend scales with page views, the API with interactive traffic, and workers with queue age/crawl throughput. The framework-independent SEO engine is imported by the worker and unit tests; it has no NestJS, Prisma, or Redis dependency.

Progress is polled from `GET /crawls/:id` in the MVP. The same progress events can later be projected over server-sent events without changing worker behavior.

## B. Monorepo

```text
apps/
  web/                   Next.js App Router dashboard
  api/                   NestJS REST control plane
  worker/                NestJS standalone BullMQ consumer
packages/
  database/              Prisma schema, client and seed
  seo-engine/            parsing, rules, scoring and crawl safety
  types/                 shared serializable contracts
docker/                  service Dockerfiles
.github/workflows/       continuous integration
```

Feature ownership is vertical. API controllers only translate HTTP; application services perform authorization and orchestration; repositories/Prisma persist; the worker coordinates crawling; the SEO engine makes deterministic decisions.

## C. Database model

The executable model is `packages/database/prisma/schema.prisma`. Its key decisions are:

- A user joins one or more workspaces through `WorkspaceMember`; every protected query is scoped by membership and workspace/project ID.
- `Crawl` is an immutable audit snapshot after completion. Progress fields are mutable only while active.
- `PageSnapshot`, headings, links, images, schemas, and performance measurements belong to a crawl, enabling exact comparisons.
- `IssueOccurrence` stores evidence for one page/crawl; `ProjectIssue` provides stable cross-crawl identity and lifecycle.
- `ActionItem` stores user workflow independently of findings so later crawls do not erase completed/ignored state.
- Robots and sitemap responses are retained as auditable snapshots.

Indexes follow concrete access paths: crawl pages by status/indexability/score, issue occurrences by severity/definition, links by source/target, and crawls by project/date.

## D. Crawl lifecycle

```text
PENDING -> QUEUED -> STARTING -> CRAWLING -> ANALYZING -> FINALIZING -> COMPLETED
    |         |          |           |            |            |
    +---------+----------+-----------+------------+----------> FAILED
              +----------+-----------+------------+----------> CANCELLED
```

- `PENDING`: validated request and durable database row exist.
- `QUEUED`: BullMQ accepted the job ID. Enqueue failure changes the crawl to `FAILED`.
- `STARTING`: worker acquired a lease and validates current settings/cancellation.
- `CRAWLING`: robots/sitemap discovery and bounded page fetching; counters are monotonic.
- `ANALYZING`: page and site-wide deterministic rules run.
- `FINALIZING`: aggregates, category scores, action items, and prior-crawl diff are committed.
- `COMPLETED`: snapshot is queryable and immutable.
- `FAILED`: unrecoverable job-level error; per-URL failures remain page data.
- `CANCELLED`: requested cancellation was observed; partial data is retained but excluded from default comparisons.

Transitions use conditional updates to prevent a late worker from overwriting cancellation. Jobs use the crawl UUID as the BullMQ job ID for idempotency. Retryable network/queue errors use bounded exponential backoff.

## E. SEO rule architecture

```ts
interface SeoRule<TContext> {
  readonly definition: RuleDefinition;
  evaluate(context: TContext): SeoFinding[];
}
```

`RuleDefinition` owns a stable code, scope, category, default severity, explanation, remediation, and base impact. `SeoFinding` adds affected URL/page, evidence, confidence, reach, importance, and effort. Rules are grouped by page, site, link, sitemap, and performance context. Scores are calculated from capped weighted deductions and return a deduction ledger. Priority is `impact × confidence × reach × importance ÷ effort`, normalized for display. Severity may be escalated by explicit contextual policies; it is never inferred from copy.

## F. Initial API surface

All list endpoints are paginated and filters are query parameters.

```text
POST   /auth/register                 create user and initial workspace
POST   /auth/login                    exchange credentials for access token
GET    /me                            current user/workspaces
POST   /workspaces                    create workspace
GET    /projects                      list projects in active workspace
POST   /projects                      validate and create project
GET    /projects/:projectId           project summary
PATCH  /projects/:projectId           update safe project settings
DELETE /projects/:projectId           soft/archive project
POST   /projects/:projectId/crawls    create and enqueue audit
GET    /projects/:projectId/crawls    crawl history
GET    /crawls/:crawlId               status/progress/summary
POST   /crawls/:crawlId/cancel        request cancellation
GET    /projects/:projectId/dashboard latest KPIs/trends/opportunities
GET    /crawls/:crawlId/pages         filtered page explorer
GET    /pages/:pageSnapshotId         page details
GET    /crawls/:crawlId/issues        filtered aggregated issues
GET    /issues/:issueId               issue explanation/evidence/pages
GET    /crawls/:crawlId/link-graph    sampled/clustered architecture graph
GET    /projects/:projectId/compare   two-crawl comparison
GET    /projects/:projectId/actions   prioritized workflow
PATCH  /actions/:actionId             update workflow status
```

## G. Frontend information architecture

Public routes are `/`, `/login`, and `/register`. Authenticated routes use a persistent project shell:

```text
/dashboard
/projects/new
/projects/[projectId]/overview
/projects/[projectId]/pages
/projects/[projectId]/pages/[pageId]
/projects/[projectId]/issues
/projects/[projectId]/issues/[issueId]
/projects/[projectId]/links
/projects/[projectId]/sitemaps
/projects/[projectId]/performance
/projects/[projectId]/structured-data
/projects/[projectId]/action-plan
/projects/[projectId]/history
/projects/[projectId]/regressions
/projects/[projectId]/settings
/projects/[projectId]/crawls/[crawlId]
```

Filters remain in URL search parameters. Desktop uses a persistent sidebar and dense tables; mobile collapses navigation and hides secondary columns. Every chart has a numeric/text alternative.

## H. Security model

- Passwords use Argon2id; short-lived access tokens carry only user identity. OAuth providers can link through `AuthAccount` without changing users/workspaces.
- A guard authenticates first; application queries then require workspace membership and role. Never trust a client-supplied workspace without checking membership.
- Crawling permits HTTP(S) only. Each request and redirect target is normalized, DNS-resolved, and rejected if any answer is loopback, private, link-local, reserved, multicast, or a cloud metadata address. Connections should pin the validated address in the production fetch adapter to reduce DNS rebinding risk.
- Enforce timeout, body-byte, redirect, depth, page, concurrency, and per-host rate limits. Sanitize extracted text before UI output; never execute crawled scripts or render raw HTML.
- API controls include validation, secure headers, CORS allow-list, rate limits, request IDs, safe error envelopes, ORM parameterization, and secret rotation.

## I. Executable MVP sequence

1. Foundation: monorepo, environments, Docker, Prisma, auth/workspace/project modules, CI.
2. Engine: normalization, SSRF checks, HTML extraction, indexability, initial page rules, scoring, fixtures/tests.
3. Crawl vertical slice: queue a crawl, fetch a bounded site, persist snapshots/findings, expose progress and results.
4. Results UX: dashboard, pages/issues/detail screens, crawl progress, filters and CSV exports.
5. Prioritization: aggregation, action lifecycle, capped scoring, explanations.
6. Monitoring: second-crawl comparison, resolved/new findings, regressions and trends.
7. Performance and integrations: provider abstraction, sampled lab metrics, Search Console OAuth/data correlation, schedules and notifications.

Each milestone must typecheck, test, build, and include a controlled fixture before the next begins.
