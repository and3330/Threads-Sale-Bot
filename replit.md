# Threads 海巡機器人

A Threads patrol reply bot: it searches Threads for user-configured keywords, AI-judges which posts are worth replying to, drafts playful replies in a configurable persona, and lets the user review/approve before publishing via the official Threads API. Inspired by github.com/MO7YW4NG/OpenArc.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Frontend: `artifacts/threads-patrol/` (dashboard `/`, review queue `/queue`, settings `/settings`)
- API routes: `artifacts/api-server/src/routes/` (settings, threads, patrol, posts, dashboard)
- Patrol engine: `artifacts/api-server/src/lib/patrol.ts`; Threads Graph API client: `src/lib/threadsClient.ts`; AI judge/draft: `src/lib/ai.ts`
- DB schema: `lib/db/src/schema/` (settings, candidate_posts, patrol_runs, activity_events)
- API contract: `lib/api-spec/openapi.yaml`

## Architecture decisions

- Uses official Meta Threads API (graph.threads.net): `keyword_search` for patrol, two-step create+publish for replies. Requires `THREADS_ACCESS_TOKEN` secret.
- AI via Replit OpenAI integration: cheap model (gpt-5-mini) judges posts 1-5, stronger model (gpt-5.6-terra) drafts replies in the configured persona.
- Drafts default to human review; `autoPublish` setting skips review (off by default).
- Per-author reply cooldown and max post age filters mirror OpenArc's behavior.
- Codegen note: `api-spec codegen` sed-rewrites the generated zod import to `zod/v4` because Orval emits zod-v4 syntax (`z.int()`).

## Product

- 儀表板: patrol stats, activity feed, keyword breakdown, one-click「立即巡邏」
- 審核佇列: edit/regenerate/approve-publish/reject reply drafts
- 設定: keywords, bot persona, need description, threshold, cooldowns, auto-publish

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
