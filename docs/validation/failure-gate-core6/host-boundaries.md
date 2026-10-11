# Observed host boundaries

All observations are source/configuration readbacks, not installed Core proof.
Exact per-file identities and every package script are indexed in the manifest.
Dynamic import/runner expansion and actual runtime environment remain unproved.
No current store, listeners, processes, workflows or external CI were probed.

## Commands, coverage and independent callers

* Root `typecheck` runs the mutating-capable Regression Guard (`--fix-stub`
  followed by ordinary guard), library `tsc --build` through the shared writer,
  then recursive artifact/scripts typechecks. These are not safe inert readbacks.
* Root `test` runs Regression Guard, scripts tests, then API and Workbench tests.
  Scripts use `node --test ./test/*.test.mjs`, including this pair's newly
  authored test. Root `build` adds recursive package builds to typecheck.
* API tests use shared writer coordination, esbuild ESM bundling under the
  API package root, aliases to mock DB/OpenAI and actual api-zod sources, then
  a Node test subprocess. The runner inherits output but maps a null subprocess
  status to `1`; it does not preserve the child's original signal in its result.
  C09's native status/signal adapter renewal is therefore a real later requirement.
* Workbench tests run five explicit Node source suites followed by Vitest with
  the package's explicit config. Its build uses writer-wrapped Vite.
* Canvas dev/preview/build use Vite; typecheck uses the writer wrapper. No Canvas
  test script is declared. This source fact is not a waiver of required coverage.
* api-zod build uses writer-wrapped `tsc --build`. api-spec codegen uses
  `run_codegen.py`, Orval config, staged generated trees **and workspace barrels**,
  generation hooks and TypeScript build/rollback. The actual generated surfaces
  remain part of future registered input/report/writer coverage.
* DB `push` and `push-force` invoke Drizzle schema mutation (`--force` in the
  latter). These are independent high-impact callers, not ordinary check aliases;
  no schema push is authorized here. Shared packages with no explicit script
  can still be included by TypeScript references/dependency expansion.
* API dev includes build then start; other development servers are persistent
  services, not checked validation entries. The configured managed API,
  Workbench and Canvas workflows were neither restarted nor replaced.

Legacy policy registers `static` (typecheck) and `standard` (typecheck, package
tests, legacy Gate tests). This is configured historical coverage, **not this
task's selected tier or current Core registered readiness**. No executable graph
is admitted. Scripts/test wildcard inclusion is a wiring observation only.
Independent callers keep their real commands, reports and authority; their
results never become checked evidence or arbitrary-writer attestation.

## Startup, aliases, reclaim and remote routes

`run_pnpm.sh` forwards arbitrary arguments through `run_writer.py`. Its timeout
is cooperative lock acquisition, not an independent whole-entry execution bound.
Neither wrapper is an approval/registration/containment carrier.

`.replit` postMerge invokes `scripts/post-merge.sh`, which acquires the shared
writer then runs `pnpm install --frozen-lockfile` and `pnpm --filter db push`.
The exact filter is `db`, not silently substituted with another package name.
Install includes root preinstall behavior; the second command is schema-mutating.
The configured 120,000ms host hook timeout and 30-second lock wait are not fresh
Core budgets or supervisor permission. No merge/hook was triggered.

In the inspected package scripts, `.replit` and postMerge graph, no direct reclaim
alias/startup invocation was found. That finite source observation is not a global
host-route attestation. The CLI exposes a `reclaim` name but explicitly denies it
for lack of protected attestation/disruption authority. Legacy bootstrap closure
includes all canonical v4 and Port Authority sources, and its pinned containment
comes from a v4 fixture module; legacy tests/acceptance also import v4 fixtures.
These are actual dependencies to reconcile, not standalone Core implementation.

Preserve Port Authority and its reservation/lock controls. A missing reclaim
provider is **not N/A** wherever a retained caller depends on it. The smallest
proposed later change is to isolate standalone owned containment and preserve
independent command coverage, replacing any reclaim dependency with fail-closed
conflict denial through explicit scoped approval; otherwise integration/cutover
stays blocked. No adjacent canonical skill or old source was changed.

No local `.github` directory was observed. This does not establish that externally
configured CI or remote writers do not exist. `.replit` has deployment/router and
postBuild `pnpm store prune` configuration. Remote CI, deployment, managed
workflow launches and remote/distributed dispatch are outside Core local checking
and this task's authority. Their genuine independent host ownership is preserved.

## Storage, approval, writers and containment

The legacy store source uses `.failure-gate/coordinator.sqlite3`, transactional
task/decision/run/event/repair tables, unique public IDs, an allocation sequence
and a recovery-required single-flight index. A read-only constructor exists,
but importing/initializing project code is prohibited here and no already permitted
independently bounded store provider is established. Current namespace, high-water,
tombstones, incidents, leases, approval state and consumption are **unavailable**.
Historical receipt namespaces/IDs are historical bindings, not current store facts.

Captured owner approval JSON and legacy interactive review exist. The installation
receipt expressly excludes ordinary cutover, remote CI, unrelated signals and
production/schema pushes. Historical bootstrap/recovery budgets and bindings do
not authorize this new Core operation. Authentic current adoption, approval ingestion
and approved finite limits are missing; governance is UNKNOWN, not verified inactive.

The shared writer uses cooperative flock/inherited-lock validation and bounded
atomic file writes. It does not prevent arbitrary editors/Agent/host/external
writers, and its subprocess execution lacks a whole-entry timeout. Preserve it,
but do not infer effective accepted-state isolation or final-writer race proof.
The writer/isolation owner must identify all real accepted-state writers and
prove installed-path coordination or immutable accepted-snapshot isolation.

Supervisor/watchdog source contains owned-child identity/termination logic.
Source presence, legacy fixture PASS or same-loop timeouts do not prove independent
safe containment. The provider owner must establish pre-dispatch registration,
exact transitive child containment, owner/watchdog-loss handling and typed stop/
capture/storage acknowledgements through the separately authorized first-proof route.
Unknown surviving descendants or acknowledgements retain exclusion.

The migration's source/history bundle preserves public source history, not private
coordinator state and not actual restore proof. Before any destructive later work,
storage/authority owners must supply actual host-format historical-state backup
and readback, post-backup ID/accounting reconciliation, old-writer fencing,
replacement readiness and real authority. Pair 05 requires an authorized isolated
real restore; mocks/archive presence do not discharge it.
