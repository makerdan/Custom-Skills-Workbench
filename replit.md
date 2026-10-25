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

## Canonical custom skill sources

For a project-authored customization, read its established canonical package under
`.agents/skills/` (or the project's explicitly documented canonical `.agents` layout).
Follow its required references and existing adopted revision rules. Do not use
runtime custom copies as substitute authority or edit platform-managed `.local`
skills. Platform-provided system skills may legitimately exist only under `.local`.

Explicit source selection does not override higher-priority instructions, suppress
platform skill loading or prove future Agent compliance. Resolve consequential
instruction conflicts before the affected action.

Ordinary canonical skill use does not require `WORKSPACE_SKILLS_SOURCE`, a generated
projection or a mirror status check. Use the optional `skill-mirror-sync` guidance
only for actual source-selection uncertainty or an existing distribution pipeline.
Do not add synchronization infrastructure or a universal validation gate.

- Canonical source-selection package: `.agents/skills/skill-mirror-sync/`, title **Canonical Skill Sources**. Selected complete-package fingerprint: `8d4e967240f040797b112a5c26b791c49f5d651a5cbdaceea45a9f9d56fc147c`.
- Read its `SKILL.md` when resolving conflicting sources; read `references/optional-pipeline.md` only for an actual adopted distribution pipeline. The scoped repository CLI/helper/test set was retired after rechecking consumers. Its former `workspace-skill:status` command is not installed; the optional reference documents it conditionally, not as an available current command.
- Preserve protective ignore rules, generated projections, sidecars, stage/backup/transaction state and live or uncertain locks. No refresh, cleanup or platform parity assertion is implied. Historical installation records retain their original observations and requirements.
- Source archive, inventory, scoped checks and source/config recovery: `docs/validation/skill-mirror-sync-migration.md`. The replacement's text-policy checks are integrated into existing scripts test discovery; shared test/typecheck commands and actual Gate policy are unchanged.

## Optional Skill Application Router — definition selection, not activation

- Canonical definition: `.agents/skills/skill-application-router/`. Selected supplied contract: `bd8513c3b168b5cc6eafc0c7fc904028702cb43a74a8d4700204e84e70c096ce`. Read its current core and applicable references only when ambiguous operations or coordination actually call for routing. Clear named requests can go directly to the target.
- Project-wide routing remains inactive. This owner-authorized definition/instruction migration does not activate a dispatcher, change task state, publish a workspace skill, refresh mirrors or override platform guidance. Platform/runtime selection and future Agent compliance are not established by these instructions.
- Read actual canonical targets and their required references; distinguish Invoke, Install/update definition, Apply and Audit. Platform-provided system skills may legitimately exist only under `.local/skills/`; do not copy them into `.agents` or edit them.
- No duplicated command catalog, automatic reviewer, mandatory Remix, catalog-freshness check or workspace-sync prerequisite governs ordinary routing. Actual target companions, adopted controls and authorized current-task bookkeeping still apply. Do not change Unified readiness, workloads, remote CI or review obligations through routing.
- Existing approved reviews and real paired orchestration retain their own contracts. Four legacy protocol references remain byte-identical at their existing canonical-package paths solely for consumers bound to those older obligations: `references/installation-verification-plan.md`, `references/handoff-binding-and-recovery.md`, `references/delivery-reconciliation.md` and `references/router-task-handoff-acceptance.md`. They are not default routing instructions and must not create new reviewers. Unknown remaining review consumers defer their removal; source presence or historical MERGED status does not establish current approval.
- Complete pre-migration authored router and instruction/test sources: `docs/validation/archive/skill-application-router/20261024-definition-migration/`. Historical source snapshots are data for their original bindings, not substitute canonical authority for new work. No old task, review, ID, seal or result was amended.
- Inventory, exact candidate snapshot, non-publishing routing walkthrough, checks, limits and consistent source-only rollback: `docs/validation/skill-application-router-migration.md`. Ten supplied policy tests are included through the existing scripts test discovery; shared validation commands and budgets are unchanged.

## Follow-up task guidance

Before preparing or displaying follow-up suggestions, read
`.agents/skills/follow-up-tasks/SKILL.md` and its applicable normative reference.
Use this canonical project customization alongside current platform instructions.
Do not edit `.local` runtime copies, claim to disable their loading, or override
higher-priority rules or actual tool schemas. If a relevant conflict remains,
report it before publication rather than using a fallback creation route.
Determine Unified and Regression Guard adoption separately; prepare complete
proposals without unnecessary ledger writes, then perform applicable execution
admission before implementation. Preserve the dedicated follow-up route, parent/
category linkage, batch and one-shot limits, standalone offer requirement and
uncertain-outcome safeguards. No installation test may publish dummy tasks or
consume the real follow-up opportunity.

- Selected full-package fingerprint: `e8b956730577eddd0dc46d48f5c87b041e4047d5a47c83806ac8c34220e5aafe`. Snapshot: `docs/validation/follow-up-tasks-contracts/e8b956730577eddd0dc46d48f5c87b041e4047d5a47c83806ac8c34220e5aafe/`.
- This source installation does not make committed-follow-up deferral available. The Task Planning limitation above remains binding: a proposed suggestion cannot satisfy recurrence ownership or deferral authorization.
- Unified is selected for new-work planning and execution. Current environment-specific readiness is described in `docs/validation/unified-portable-execution-update.md`; inspect it through `unified-inspect`, not a copied Boolean. Earlier readiness repair remains historical evidence. Regression Guard is independently adopted. Historical Core/orchestration requirements remain historical.
- Content verification: `python3 -B scripts/follow_up_tasks/verify-package.py .agents/skills/follow-up-tasks`. The package's read-only policy tests are included through `scripts/test/follow-up-tasks-policy.test.mjs` under existing scripts test discovery. Use applicable finite supported validation; installation and text checks are not host publication validation.
- Source-selection walkthrough, observed checks, preserved constraints and recovery: `docs/validation/follow-up-tasks-migration.md`. Do not create a dummy native task, seal a candidate, consume an offer or invoke a completion/approval/retraction tool to test this package.

## Stack

### Current Unified revision and execution environments

The owner adopted **bounded-recovery-and-maintenance-acceptance** at
`.agents/skills/failure-gate-unified/`, normative fingerprint
`5ea3dd706f5b8ab94ab7d9a2ce95365ed678d8acccb7f64cc7b78e178bd0323b`.
The previous complete contracts, their policy snapshots and dispatch mappings
remain at their exact revision paths. New admissions use the selected revision;
existing seals keep the contract and policy they recorded.

Current availability checks and applicable maintenance evidence are both required
for new execution. See `docs/validation/unified-portable-execution-update.md`
and `docs/validation/unified-portable-readiness.json`. Diagnose a gate failure in
the actual execution environment first; main/workspace results do not establish an
isolated task's source, dependency, runner or task-executor state. A blocked or
waiting task status alone does not prove its executor idle. Determine whether that
executor can still modify the task's resources before any supported handoff; do not
stop or restart unrelated development services if they do not interfere, or require
whole-workspace shutdown simply to establish executor idleness.

For missing authoritative state, make one bounded search of accessible sources and
relevant task/delivery records. Never initialize from a seed or partial snapshot,
reconstruct history, or repeat checkpoint recovery without new relevant evidence.
If no complete candidate is accessible, stop and describe the missing state and
smallest applicable decision: defer affected work, identify a valid complete source,
or separately authorize future operation with explicitly incomplete history.
Source definition maintenance does not authorize a storage design, recovery,
activation, task relocation or execution.

Report maintenance delivery, acceptance, capability activation and native task-board
status separately. A delivered change, maintenance-check result, archive or native
merge is not itself an acceptance PASS or a status change. A board state does not
prove a worker received these files. Use supported synchronization or an
owner-authorized single-executor handoff only for a separately approved execution;
no task is automatically moved, resumed or cancelled by this definition update.

Workspace restart/resume and restore remain **UNVERIFIED**; no such check is waived
or reported passed here. Explicit owner-selected historical requirements remain
binding for their dependent operations, and earlier task-specific exceptions are
not inherited. Preserve local completion and native status reconciliation as
separate supported actions.

The owner separately authorized main execution of existing native task #199:
`docs/validation/auth-return-main-preparation.md` and
`docs/validation/task-plans/auth-return-main.json`. Bind its complete scope and
independent task-only restart waiver to its actual local identity by normal
admission. Workspace restart/resume remains UNVERIFIED and expressly waived
only for this scope—not passed or inherited from #197/#198. The owner separately
authorized proceeding from main's records despite inaccessible isolated records;
preserve that isolated environment and stop affected work on concrete conflicts.
All other admission and validation protections remain unchanged.

The owner separately authorized main execution of existing native task #197:
`docs/validation/pool-errors-main-preparation.md` and
`docs/validation/task-plans/pool-errors-main.json`. Normal sealing must bind its
actual local identity to that exact scope and its independent task-only waiver.
Workspace restart/resume remains UNVERIFIED and owner-waived only for #197,
not passed, inherited from #198 or extended to other work. All other admission
and validation controls remain unchanged.

For the owner-authorized main execution of existing native task #198 only, read
`docs/validation/storage-download-main-handoff.md`. Its exact approved scope and
workspace-restart/resume waiver are in `docs/validation/task-plans/storage-download-main.json`
and must be bound to the actual local identity by normal admission/sealing.
The observation remains unverified and waived for that task—not passed.
No other task or historical obligation inherits this exception; canonical Unified,
readiness policy, all other guards, workloads and budgets remain unchanged.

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

## App Support Ops definition and instruction integration

- Canonical package: `.agents/skills/app-support-ops/`, including its required `reference/integration-contract.md`, application prompt and evaluation scenarios. Selected full-package fingerprint: `8781ba01304581db0ec981ea5964762edf07b087ba82298513edf4e16d972b29`. Exact snapshot: `docs/validation/app-support-ops-contracts/8781ba01304581db0ec981ea5964762edf07b087ba82298513edf4e16d972b29/`.
- The owner authorized definition/instruction migration only. Existing selected scope is Runtime Safety; Help, Admin Analytics and Combined are not newly selected. No product, telemetry, provider, contact, authorization-policy, database, restart or workload change is implied.
- Runtime-only requests use canonical `.agents/skills/port-authority/SKILL.md` and only its applicable references. Runtime capability gaps do not block independent Help or Analytics. Do not require retired Heavy companions or automatically upgrade Port Authority, Unified or Regression Guard.
- Preserve actual controls and historical task requirements. `docs/validation/app-support-runtime-safety-apply-handoff.md` is a historical delivery observation, not current Unified admission policy or fresh runtime acceptance. Its blocked original checks/grants are not retroactively waived or marked passed.
- The original definition maintenance created no live task IDs, independent review requirement or application-tier PASS. Current ordinary readiness is recorded in `docs/validation/unified-policy.json` and `docs/validation/unified-readiness-repair.md`.
- Use actual supported source retention; no forced Remix and no claim that a backup/remix was created. Preserve lease identity, uncertain recovery, sealed plans, results and live state. The archive below contains source only.
- Package checks: `python3 -B scripts/app_support_ops/verify-package.py .agents/skills/app-support-ops`; migration regression checks: `python3 -B scripts/app_support_ops/tests_migration.py --check-protected`. The optional flag checks migration-time unchanged boundaries; normal regressions do not permanently freeze those other sources. Execute only through the applicable finite supported validation route. The existing scripts test discovery includes `scripts/test/app-support-ops-source.test.mjs`; no tier command, inheritance or budget was changed.
- Source archive, reconciliation, per-mode state and actual check evidence: `docs/validation/app-support-ops-migration.md`. Definition delivery is not application enforcement or runtime activation.

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- Unified admission depends on current environment checks and matching maintenance evidence; see `docs/validation/unified-bounded-recovery-update.md`, `docs/validation/unified-portable-execution-update.md`, `docs/validation/unified-policy.json` and `unified-inspect`. Earlier acceptance records remain historical. Workloads/limits remain: static → test-fast (documentation-only), standard → test-standard; plus/heavy unavailable.
- Unified read-only preparation: `python3 -B scripts/failure_gate/cli.py unified-draft --plan <spec.json>`. Content status: `python3 -B scripts/failure_gate/cli.py unified-inspect`. Neither allocates identities or establishes approval.
- The Unified adapter exposes `unified-admit --plan <spec.json> --retry-key <association>`, `unified-amend --task <local-id> --plan <spec.json> --revision <expected>`, `unified-run --task <local-id> --plan <sealed.json> --tier <bound-tier>`, and `unified-complete --task <local-id> --plan <sealed.json> --run <run-id>`. Use these normal routes for application work; never infer readiness from fixtures alone.
- New Unified work must not inherit custom native approval/independent-review requirements from legacy documentation. Ordinary authorization remains the Agent's duty. Historical records keep their original contracts and handlers; their review requirements are not waived.
- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- The selected current Gate contract is `.agents/skills/failure-gate-unified/`; ordinary admission is enabled following the documented host checks. Core/v4 definitions are archived under `docs/validation/archive/fgu-migration/20261024-source/.agents/skills/`. Retained v4 resources serve historical imports only, not a second current authority.
- For validation overlap questions, automatically inspect the indexed local coordinator/file trail; do not start tests, clear leases, kill processes or infer approval from platform task status. Unmonitored callers remain unknown.
- Do not use a platform task number as a local Failure Gate ID. Ordinary activation/completion, cutover, recovery and live reclaim remain blocked wherever the required actual authority or host proof is missing.
- The former prospective Core/v4 series are superseded for NEW work by the owner-directed Unified transition. Their plans, records and original requirements remain historical, not inherited Unified approval or fabricated successful completion. No competing active Gate task was found to retire in the live task query.
- For the historical `Custom-Skills-Workbench/failure-gate-v4/18-piece` series only, retain `docs/validation/failure-gate-v4-series-handoff-policy.md` as its owner-authorized cooperative snapshot handoff profile. That scoped approval does not automatically cover the fresh generation, alter generic skill policy or grant runtime authority.
- For that series' resource assessment only, exclude retired subcriteria `B2-R1` and `B5-R1`, identified by the original anchors in `docs/validation/task-plans/remove-retired-review-requirements.md`. Do not recreate them as requirements, findings, blockers or owner actions. B2's current payload/key/dependency checks and B5's remaining baseline/source/formal-confirmation obligations still apply. Removal is not PASS, independent acceptance, a grant or advancement.
