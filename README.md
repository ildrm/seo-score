# Northstar SEO

Northstar SEO is a production-shaped SEO command center. It crawls a website asynchronously, turns deterministic technical and on-page findings into transparent scores, and presents the work as prioritized actions instead of a mystery grade.

The repository is an executable foundation for the MVP described in [ARCHITECTURE.md](./ARCHITECTURE.md). It includes a polished Next.js dashboard, a modular NestJS REST API with Swagger, a BullMQ worker, a normalized Prisma/PostgreSQL model, a framework-independent SEO engine, Docker development services, and automated tests.

## Architecture

```text
Browser -> Next.js web -> NestJS API -> PostgreSQL
                            |
                            +-> Redis/BullMQ -> crawler worker -> public websites
                                                   |
                                                   +-> PostgreSQL
```

- `apps/web` — Next.js App Router frontend. Server Components render read-heavy screens; Client Components are limited to interaction.
- `apps/api` — NestJS REST API. It validates requests, enforces workspace access, creates durable crawl records, and enqueues jobs.
- `apps/worker` — NestJS standalone BullMQ consumer. It performs safe outbound fetching and deterministic analysis outside the request lifecycle.
- `packages/seo-engine` — framework-independent URL, SSRF, extraction, rule, indexability, prioritization, and scoring logic.
- `packages/types` — shared API and domain contracts.
- `packages/database` — Prisma schema and shared client.

## Prerequisites

- Node.js 22 or newer
- Docker with Compose
- pnpm 10 (`corepack enable && corepack prepare pnpm@10.28.2 --activate`)

## Installation

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres redis
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

The web app runs at `http://localhost:3000`, the API at `http://localhost:4000/api`, and Swagger at `http://localhost:4000/docs`.

To run every component in containers instead, use `docker compose --profile app up --build`.

## Environment

Every runtime variable is documented in [.env.example](./.env.example). Change `JWT_SECRET` outside local development. `CRAWLER_USER_AGENT` should identify your service and provide a contact URL before crawling third-party sites.

## Database

```bash
pnpm db:generate       # generate Prisma client
pnpm db:migrate        # create/apply a local migration
pnpm db:deploy         # apply committed migrations in production
pnpm db:seed           # load the deterministic Acme demonstration workspace
pnpm db:studio         # inspect records
```

The schema is optimized for historical snapshots: page facts belong to a crawl, action state belongs to a project, and issue occurrences link the two. Important filtering paths have compound indexes.

## Development commands

```bash
pnpm dev               # all apps in watch mode
pnpm dev:web           # frontend only
pnpm dev:api           # API only
pnpm dev:worker        # worker only
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## SEO engine

Rules implement `SeoRule<TContext>` and return explainable `SeoFinding` objects. Add a rule beneath `packages/seo-engine/src/rules`, export it from the package, and register it in the appropriate ruleset. A rule owns its stable code, category, default severity, explanation, remediation, and score impact. Scoring caps repeated low-impact findings by category and exposes every deduction.

## Crawler

The API creates a crawl transactionally, then queues one coarse-grained BullMQ job. The worker discovers robots.txt and sitemaps, maintains a normalized URL frontier, fetches in bounded batches, persists page facts, evaluates page rules, runs site-wide rules, calculates scores, creates action items, and marks the crawl complete. A failed URL is recorded and does not fail the audit.

Crawler controls include HTTP(S)-only URLs, DNS/IP validation before requests and redirects, private/loopback/link-local/metadata address blocking, bounded redirects, response-size and timeout limits, page/depth/concurrency caps, URL-trap guards, robots support, and an explicit user agent. See [ARCHITECTURE.md](./ARCHITECTURE.md) for the state machine and trust boundaries.

## Tests

```bash
pnpm test
pnpm --filter @northstar/seo-engine test
```

Core tests cover URL normalization, forbidden network targets, metadata rules, indexability, prioritization, and transparent scoring. Crawler integration tests should use controlled fixtures rather than arbitrary live websites.

## API response format

Successful responses use `{ "data": ..., "meta": ... }`. Paginated endpoints include page, page size, total, and total pages. Errors expose stable codes and readable messages without stack traces. OpenAPI documentation is generated at `/docs`.

## Production deployment

Deploy `web`, `api`, and `worker` independently. Use managed PostgreSQL and Redis with TLS, run `pnpm db:deploy` as a release task, give workers outbound internet access without access to private subnets, put the API behind TLS and rate limiting, rotate JWT secrets, and scale workers based on queue age rather than HTTP traffic. Scheduled audits should call the same crawl application service as interactive audits.

## Current implementation boundary

This first milestone delivers the architecture and runnable platform foundation plus the deterministic SEO engine. The database and module boundaries cover the complete MVP; advanced crawling, historical diff persistence, full authentication UI, live progress streaming, and Search Console/field-performance providers are sequenced in [ARCHITECTURE.md](./ARCHITECTURE.md) rather than represented by fake integrations.
