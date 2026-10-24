# [Project name]

_Replace the heading above with the project's name, and this line with one sentence describing what this app does for users._

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API Server on its artifact-assigned port 8080; its routed health path is `/api/healthz`
- `pnpm --filter @workspace/skills-workbench run dev` — run the Skills Workbench on its artifact-assigned port 23687 at `/`
- `pnpm --filter @workspace/mockup-sandbox run dev` — run the Canvas preview on its artifact-assigned port 8081 at `/__mockup`
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm run test` — run regression-guard checks and package tests
- `bash scripts/failure_gate/run_pnpm.sh <pnpm arguments...>` — run pnpm mutations from the project root or a workspace subdirectory under the cooperative Gate writer lock; raw pnpm commands are not coordinated
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Task Planning

- Before publishing a plan, emit the concise Planner Announcement specified by `.agents/skills/regression-guard/SKILL.md`. Do not require it before the first heading or before provisioner inputs.
- Apply that canonical skill by examining actual scope, not title or document-wide keywords. The checker validates structure; the Planner/executor assesses material scope, the affected boundary, and whether the assertion would detect recurrence. Do not copy or redefine the contract here.
- For the plan checker, add exactly one metadata comment: `<!-- regression-guard: required -->` when the human classification says the plan qualifies, or `<!-- regression-guard: not-applicable -->` when it is excluded. The marker communicates the Planner's decision; it does not prove classification, replace the canonical contract, or override a present declaration.
- This project has no verified committed-follow-up and deferral-authorization route. Do not claim deferrals are accepted; provide normal coverage here or report the missing capability.
- Put any required `## Regression Guard` section after `## Pre-existing failures to ignore` and `## Validation`, and before `## Relevant files`, as specified by the canonical skill.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- Unified migration is staged, not active ordinary admission. See `docs/validation/unified-migration-progress.md` and `docs/validation/unified-policy.json`. The owner approved retaining existing workloads/limits: static → test-fast (same documentation-only restriction), standard → test-standard; plus/heavy are unavailable.
- Unified read-only preparation: `python3 -B scripts/failure_gate/cli.py unified-draft --plan <spec.json>`. Content status: `python3 -B scripts/failure_gate/cli.py unified-inspect`. Neither allocates identities or establishes approval.
- The staged Unified adapter exposes `unified-admit --plan <spec.json> --retry-key <association>`, `unified-amend --task <local-id> --plan <spec.json> --revision <expected>`, `unified-run --task <local-id> --plan <sealed.json> --tier <bound-tier>`, and `unified-complete --task <local-id> --plan <sealed.json> --run <run-id>`. Ordinary readiness is false, so these mutating routes currently block before opening the coordinator. Never flip readiness merely because fixtures pass.
- New Unified work must not inherit custom native approval/independent-review requirements from legacy documentation. Ordinary authorization remains the Agent's duty. Historical records keep their original contracts and handlers; their review requirements are not waived.
- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- The selected current Gate contract is `.agents/skills/failure-gate-unified/`; ordinary admission remains disabled pending host acceptance. Core/v4 definitions are archived under `docs/validation/archive/fgu-migration/20261024-source/.agents/skills/`. Retained v4 resources serve historical imports only, not a second current authority.
- For validation overlap questions, automatically inspect the indexed local coordinator/file trail; do not start tests, clear leases, kill processes or infer approval from platform task status. Unmonitored callers remain unknown.
- Do not use a platform task number as a local Failure Gate ID. Ordinary activation/completion, cutover, recovery and live reclaim remain blocked wherever the required actual authority or host proof is missing.
- The former prospective Core/v4 series are superseded for NEW work by the owner-directed Unified transition. Their plans, records and original requirements remain historical, not inherited Unified approval or fabricated successful completion. No competing active Gate task was found to retire in the live task query.
- For the historical `Custom-Skills-Workbench/failure-gate-v4/18-piece` series only, retain `docs/validation/failure-gate-v4-series-handoff-policy.md` as its owner-authorized cooperative snapshot handoff profile. That scoped approval does not automatically cover the fresh generation, alter generic skill policy or grant runtime authority.
- For that series' resource assessment only, exclude retired subcriteria `B2-R1` and `B5-R1`, identified by the original anchors in `docs/validation/task-plans/remove-retired-review-requirements.md`. Do not recreate them as requirements, findings, blockers or owner actions. B2's current payload/key/dependency checks and B5's remaining baseline/source/formal-confirmation obligations still apply. Removal is not PASS, independent acceptance, a grant or advancement.
