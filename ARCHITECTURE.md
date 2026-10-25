# Skills Workbench Architecture

This guide describes repository-backed behavior and configuration. A configured
artifact or deployment target is not proof that a production deployment is active.
Unknown operational facts are marked **TODO** rather than inferred.

## System overview

```text
Browser
  ├── Skills Workbench (React/Vite SPA, /) ── generated client (/api) ──┐
  └── Canvas (development component preview, /__mockup)                 │
                                                                         ▼
                                                                API Server (Express)
                                                                  ├── PostgreSQL
                                                                  ├── Replit OIDC
                                                                  ├── Replit Object Storage
                                                                  └── OpenAI AI integration

Shared workspace packages:
  api-spec → generated api-client-react + api-zod
  db · replit-auth-web · skill-content-policy · integrations-openai-ai-server
```

Canvas is a component-preview artifact, not a production service in the checked-in
artifact configuration. PostgreSQL, authentication, object storage, and AI are
external runtime dependencies of the API, not workspace services.

## Components and boundaries

- **Skills Workbench** (`artifacts/skills-workbench`) is the authenticated React
  single-page application. It uses Wouter, React Query, the shared auth hook, and
  generated API hooks. Users manage skills and versions, optionally publish skills
  to the public gallery, create version-specific share links, and ask questions in
  version-grounded conversations.
- **API Server** (`artifacts/api-server`) is an Express 5 service. Routes cover
  health, browser/mobile auth, object storage, skills and versions, questions,
  conversations, and workbench summaries. Express middleware parses cookies and
  JSON, resolves sessions, and logs requests.
- **Canvas** (`artifacts/mockup-sandbox`) serves a Vite component preview under
  `/__mockup` for development. Its artifact has no production build or serve
  configuration.
- **Shared packages** are the contracts between these parts:
  [`lib/api-spec/openapi.yaml`](lib/api-spec/openapi.yaml) is the API definition;
  Orval generates the React Query client in `lib/api-client-react` and request/
  response schemas in `lib/api-zod`. `lib/db` owns Drizzle access and schema.
  `lib/replit-auth-web` supplies browser auth; `lib/skill-content-policy`
  validates skill content; `lib/integrations-openai-ai-server` creates the
  server-side OpenAI client.

## Runtime and deployment configuration

The root [`.replit`](.replit) configuration selects Node.js 24 and Python 3.13,
an application router, and an Autoscale deployment target. These are repository
settings, not confirmation of a live deployment. The post-build command is
`pnpm store prune` with `CI=true`.

| Artifact | Configured runtime and entrypoint | Route / port | Environment and deployment evidence |
| --- | --- | --- | --- |
| API Server | Node.js; source entry `src/index.ts`. Production build: `pnpm --filter @workspace/api-server run build`; production start: `node --enable-source-maps artifacts/api-server/dist/index.mjs`. Development command builds then starts the same bundle. | `/api`, artifact port `8080`; startup health path `/api/healthz`. | Production manifest sets `PORT=8080` and `NODE_ENV=production`. Runtime code requires `DATABASE_URL`, `REPL_ID`, and the OpenAI integration variables. `ISSUER_URL` is optional (defaults to `https://replit.com/oidc`). Object storage operations use `PRIVATE_OBJECT_DIR` and `PUBLIC_OBJECT_SEARCH_PATHS`; the storage client uses the Replit credential sidecar. Confirm actual production provisioning and availability below. |
| Skills Workbench | Browser SPA; Vite/React entry `src/main.tsx`. Production build: `pnpm --filter @workspace/skills-workbench run build`; static output: `artifacts/skills-workbench/dist/public`, with an SPA fallback rewrite to `index.html`. | `/`, artifact port `23687`. | Artifact environment sets `PORT=23687` and `BASE_PATH=/`; Vite requires both. API calls use the `/api` contract. |
| Canvas | Vite/React entry `src/main.tsx`; development command `pnpm --filter @workspace/mockup-sandbox run dev`; package build command `pnpm --filter @workspace/mockup-sandbox run build`. The artifact does not configure production serving. | `/__mockup`, artifact port `8081`. | Artifact environment sets `PORT=8081` and `BASE_PATH=/__mockup`; Vite requires both. Development-only preview configuration is evidenced; production use is not. |

**Production TODO:** Which artifacts are actually deployed, in which environments,
and how are their services routed together? Confirm the active deployment target,
domains, regions, scaling/replica settings, build/run overrides, and whether Canvas
is intentionally excluded.

## Data flow and persistence

1. The browser uses Replit OIDC login through the API. The callback upserts the
   user and stores session data in PostgreSQL; the browser receives an `HttpOnly`,
   `Secure`, `SameSite=Lax` `sid` cookie. The session lifetime in code is seven
   days. The API also accepts a bearer session ID for clients that use it.
2. Authenticated API requests read and write PostgreSQL through Drizzle and the
   shared `DATABASE_URL` pool. Schemas in `lib/db/src/schema/` define users,
   sessions, skills, skill versions, questions, conversations, and conversation
   turns. Skill/version ownership is represented in the schema and checked by
   owner-scoped API queries.
3. Skill ZIP transfer is staged and finalized through API routes and object
   storage. PostgreSQL stores skill metadata, extracted text files, and each
   version's object path; the ZIP archive is stored separately. Uploads are
   size-bounded and owner-scoped in code. The API has an in-process cleanup task
   for unreferenced uploads. No separate queue or worker is configured here.
4. For AI-assisted descriptions and implementation help, the API selects skill
   file content and relevant conversation context, then calls model
   `gpt-5.6-terra` through the server-side OpenAI integration. Questions and
   completed conversation turns are persisted in PostgreSQL. The integration
   requires `AI_INTEGRATIONS_OPENAI_API_KEY` and
   `AI_INTEGRATIONS_OPENAI_BASE_URL`; no key value belongs in this document.
5. Public gallery metadata and shared-version access have dedicated API routes.
   Public and private object-serving paths are separate; authorization and
   visibility checks are implemented in the API.

## Development and validation

The repository is a pnpm workspace (`pnpm-workspace.yaml`); packages are under
`artifacts/*`, `lib/*`, and `scripts`. Start configured local services with:

- `pnpm --filter @workspace/api-server run dev`
- `pnpm --filter @workspace/skills-workbench run dev`
- `pnpm --filter @workspace/mockup-sandbox run dev`

Root checks are `pnpm run typecheck`, `pnpm run build`, and `pnpm run test`.
Regenerate API client and schemas from the OpenAPI source with
`pnpm --filter @workspace/api-spec run codegen`. The documented database schema
push command is `pnpm --filter @workspace/db run push` and is explicitly marked
development-only in [`replit.md`](replit.md); it is not a production migration or
rollback procedure.

**CI TODO:** No checked-in workflow was found under `.github/`. Is another CI
provider active, and which checks block merges? Do not treat the local commands or
the repository's validation tooling as evidence of a remote CI run.

## Operations, observability, and reliability

- `GET /api/healthz` returns `{ "status": "ok" }`; its handler does not check
  PostgreSQL, object storage, or AI availability. It is configured as the API
  startup health path.
- API logging uses Pino. The default level is `info` (`LOG_LEVEL` can override
  it); development uses pretty output. HTTP logging redacts authorization,
  cookies, set-cookie headers, query strings, and shared-skill token path
  segments.
- The API starts abandoned-upload cleanup at process startup and repeats it on
  an in-process daily interval. PostgreSQL advisory locking protects its
  finalization/deletion check. No external scheduler, queue, worker, metrics,
  tracing, alerting, or production log-retention policy is established by these
  files.
- The database package uses `drizzle-kit push`; no versioned migration history,
  backup command, restore command, or production rollback procedure is present
  in the repository.
- Safe repository-supported checks include `GET /api/healthz` and the documented
  local typecheck/test commands above; they do not verify dependency readiness or
  recover production data. The documented database push is dev-only and is not a
  recovery command.

**Operational TODOs:** Identify the supported backup/restore mechanism and test
restore cadence; the approved production schema-change and rollback process;
deployment rollback steps; log/alert owners and retention; and whether the
in-process cleanup is appropriate for the configured replica model. Which
operator-run health checks should include dependencies?

## Security, privacy, and compliance

Repository evidence includes OIDC authorization-code/PKCE browser login, secure
session cookies, database-backed sessions, owner-scoped records, private object
handling, ZIP size/content validation, credential-pattern rejection in user
question/context input, and logger redaction. AI requests contain selected skill
text and user-provided question/context, so these are sent to the configured
provider. These controls do not establish a compliance certification or a
complete threat assessment.

**Security/compliance TODOs:** Confirm secret provisioning and rotation by
environment, data retention/deletion and backup handling, provider data-processing
terms, privacy notice/consent requirements, compliance scope, and security
incident response ownership. Never place secret values in documentation or logs.

## Costs, ownership, and change guidance

The configured services use PostgreSQL, object storage, and AI requests, which
may incur usage costs. The repository does not establish plan limits, budgets,
quotas, cost allocation, or production usage. **TODO:** Identify service owners,
cost owners, expected usage limits, and escalation contacts.

For changes, update the OpenAPI source before regenerating its client and Zod
schemas. Update Drizzle schema source and use only the environment-approved
migration procedure; the checked-in `push` command is for development. Changes
that alter artifact routes, ports, commands, or environment requirements should
be reconciled with each artifact manifest and this guide.

## Unresolved checklist

Top five deployment/infrastructure assumptions to confirm:

1. **Deployment composition:** Are the API and static Workbench deployed together
   behind the configured application router, or separately?
2. **Runtime and scale:** Does the active production environment match the
   artifact runtime/port settings, and how many API replicas can run?
3. **Environment provisioning:** Are PostgreSQL, Replit OIDC, object storage,
   and OpenAI integration provisioned for every intended environment?
4. **Database operations:** What are the approved production migration,
   backup/restore, and rollback procedures, and when was restore last tested?
5. **Operations and ownership:** Which team owns deploys, incidents, alerts,
   compliance, cost controls, and the in-process upload cleanup?

Also resolve the explicit TODOs in the deployment, CI, operations, security/
compliance, and ownership sections before treating this guide as a production
runbook.

## Appendix: repository source of truth

- Artifact and workspace configuration: `.replit`,
  `artifacts/*/.replit-artifact/artifact.toml`, `pnpm-workspace.yaml`
- Product/API behavior: `artifacts/api-server/src/routes/`,
  `artifacts/skills-workbench/src/`
- API contract and generated clients: `lib/api-spec/openapi.yaml`,
  `lib/api-client-react/`, `lib/api-zod/`
- Persistence and AI integration: `lib/db/src/schema/`,
  `lib/integrations-openai-ai-server/src/client.ts`
- Developer commands and documented environment note: `package.json`,
  `replit.md`
