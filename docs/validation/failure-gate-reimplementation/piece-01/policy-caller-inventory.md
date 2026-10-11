# Prior policy, actual callers and preserved coverage

## Binding and limits of observation

Exact source digests/immutable locators are in `source-manifest.json`; the
delivered state is indexed in `evidence-index.md`. These are observed configured
commands, not command executions or assertions of platform-wide exclusivity.
Every caller below stays unchanged and remains independent unless it explicitly
enters an authentically authorized checked route. New task metadata is not added.

Existing `docs/validation/failure-gate-policy.json` declares local-v1.1 and
static/standard definitions. Historical policies, captured approvals, installation
episodes, corroboration and completed records are retained, not renewed/reused.
No currently applicable deterministic-policy approval, bootstrap grant, ordinary
cutover authority or approval-event adapter is established for this generation.
`replit.md` expressly separates historical series exceptions from this fresh one.
There is no authorized ignore for this task.

## Root and package entry points

| Actual caller/source | Exact configured command | Transitive coverage/side effects |
|---|---|---|
| root `build` | `pnpm run typecheck && pnpm -r --if-present run build` | Root typecheck first, then every matching package build. Conditional absent scripts stay absent, not successful tests. |
| root `test` | `pnpm run regression-guard && pnpm --filter @workspace/scripts run test && pnpm --filter @workspace/api-server --filter @workspace/skills-workbench run test` | Guard plus scripts Node suite, API route runner and workbench Node/Vitest suites. No change/filter reduction. |
| root `regression-guard` | `node scripts/check-regression-guard.mjs --fix-stub && node scripts/check-regression-guard.mjs` | First pass may modify tracked plans through writer; second strict pass. TASK_PLAN_FILE is optional adapter, not approval. |
| root `typecheck:libs` | `python3 -B scripts/failure_gate/run_writer.py -- tsc --build` | TS reference graph under cooperative writer; acquisition timeout is not execution supervision. |
| root `typecheck` | `pnpm run regression-guard && pnpm run typecheck:libs && pnpm -r --filter "./artifacts/**" --filter "./scripts" --if-present run typecheck` | Preserves all package references and artifact/scripts typechecks; build/write side effects remain relevant inputs. |
| root `workspace-skill:status` | `node scripts/workspace-skill-status.mjs` | Read-only status entry; source/projection semantics not authority or runtime proof. |
| scripts `test` | `node --test ./test/*.test.mjs` | Real wildcard discovers all source tests, including the new inert guard on a future authorized run. Several existing tests spawn subprocess fixtures/write temporary files; whole graph must be pinned before launch. |
| scripts `typecheck` | `python3 -B failure_gate/run_writer.py -- tsc -p tsconfig.json --noEmit` | Shared writer lock; no own outer full-entry deadline. |
| API `dev` | `export NODE_ENV=development && pnpm run build && pnpm run start` | Development build then persistent server; not a validation command with implicit permission. |
| API `build` | `python3 -B ../../scripts/failure_gate/run_writer.py -- node ./build.mjs` | esbuild/Pino worker bundling and dist writes, shared writer. |
| API `start` | `node --enable-source-maps ./dist/index.mjs` | Persistent listener and real configured DB/auth/storage/provider dependencies. |
| API `test` | `python3 -B ../../scripts/failure_gate/run_writer.py -- node ./test/run-tests.mjs` | esbuild bundle under package root, external package resolution, DB/OpenAI mocks, Node test subprocess; numeric status propagated, signal-only termination collapsed to exit 1; temporary bundle removed in finally. Original signal preservation is not established. |
| API `typecheck` | `pnpm --filter @workspace/api-zod run build && python3 -B ../../scripts/failure_gate/run_writer.py -- tsc -p tsconfig.json --noEmit` | Zod build precedes API typecheck; task metadata not required. |
| workbench `dev` | `vite --config vite.config.ts --host 0.0.0.0` | Vite development watcher/plugins; not an authorized test. |
| workbench `build` | `python3 -B ../../scripts/failure_gate/run_writer.py -- vite build --config vite.config.ts` | Shared writer and generated dist/public; configuration-dependent plugins. |
| workbench `serve` | `vite preview --config vite.config.ts --host 0.0.0.0` | Persistent preview listener. |
| workbench `test` | `node --experimental-strip-types --test src/lib/skillZip.test.mjs src/lib/skillBatch.test.mjs src/lib/shareDestinations.test.mjs src/lib/userPreferences.test.mjs src/lib/conversationsUi.test.mjs && vitest run --config vitest.config.ts` | Exact five Node targets then Vitest/jsdom component tests and gallery navigation. Original discovery retained. |
| workbench `typecheck` | `python3 -B ../../scripts/failure_gate/run_writer.py -- tsc -p tsconfig.json --noEmit` | Cooperative writer, full original TypeScript coverage. |
| Canvas `dev` / `preview` | `vite dev` / `vite preview` | Mockup plugin/generator watchers; persistent listeners. |
| Canvas `build` | `python3 -B ../../scripts/failure_gate/run_writer.py -- vite build` | Generated mockup imports and Vite output under shared writer. |
| Canvas `typecheck` | `python3 -B ../../scripts/failure_gate/run_writer.py -- tsc -p tsconfig.json --noEmit` | Shared writer; no original Canvas test script to fabricate. |
| api-zod `build` | `python3 -B ../../scripts/failure_gate/run_writer.py -- tsc --build` | Shared writer, TS generated/reference output. |
| api-spec `codegen` | `python3 -B ../../scripts/failure_gate/run_codegen.py` | Shared writer -> `pnpm exec orval --config` -> staged generated trees AND workspace barrels -> `pnpm exec tsc --build`; rollback/backups/cleanup. |
| DB `push` / `push-force` | `drizzle-kit push --config ./drizzle.config.ts` / `drizzle-kit push --force --config ./drizzle.config.ts` | Database/schema mutation, not executed. Force requires its own actual authority. |
| shared api-client-react, OpenAI integration, replit-auth-web | No validation scripts declared | TypeScript root reference graph still covers applicable sources; absence not a missing test PASS. |

## Launchers, writers, workflows and remote boundaries

- `.replit` postMerge runs `scripts/post-merge.sh` (configured timeout 120000 is
  not a fresh grant). The script launches the writer with acquisition timeout 30
  around `bash -c 'pnpm install --frozen-lockfile && pnpm --filter db push'`.
  Install lifecycle/build-dependency scripts and schema push are transitive side
  effects; automatic post-merge configuration does not authorize invoking it here.
  Fresh verifier correction: the actual filter is `db`, not `@workspace/db`.
  Whether it selects the intended package has NOT_RUN evidence; no invocation
  or caller change was made. Preserve this exact argv for the later caller gate.
- Root preinstall removes package-lock/yarn locks and enforces pnpm. Workspace
  catalog, minimum release age and onlyBuiltDependencies remain unchanged.
- Artifact managed development commands: API
  `pnpm --filter @workspace/api-server run dev`, workbench
  `pnpm --filter @workspace/skills-workbench run dev`, Canvas
  `pnpm --filter @workspace/mockup-sandbox run dev`. Existing workflow names and
  configuration remain untouched. Running status was not probed/restarted.
- Artifact API uses port **8080**, route `/api`, health `/api/healthz`;
  workbench **23687**, base `/`; Canvas **8081**, base `/__mockup`.
  Vite requires PORT/BASE_PATH and strictPort; it allows proxied hosts. Build-only
  base paths/ports come from these real definitions, not guessed runtime defaults.
  Dynamic API test listeners require later admitted reservation-through-bind/
  complete owned teardown proof, not use of port 0 as a claimed host protocol.
- Orval configuration has staged workspace outputs/barrels and hooks; direct
  unchecked invocation is not accepted-state writer proof. Canvas generation
  verifies inherited writer descriptor before generated output; Vite callbacks
  create/watch mockups and clean watchers through their own lifecycle.
- `run_writer.py` performs cooperative flock coordination and bounded
  acquisition; its subprocess execution is not independently bounded by that
  timeout. `run_pnpm.sh` is an opt-in unrestricted argv carrier, not authorization
  for arbitrary commands or a selected-tier checked entry.
- Projection refresh has its own helper locks/stage/journal/rename mechanisms.
  Canonical source and disposable mirrors are separate. Editor/Agent writes,
  direct tool invocation, Git merge, database actors and external writers cannot
  be attested merely from participating wrappers.
- Gate CLI exposes install/allocate/guard/review-plan/activate/run/complete/write/
  owner-close/health/events/export/inspect/reclaim/cutover. `inspect` has a
  bounded read-only path; other operations can initialize/import the Gate/store.
  Reclaim/cutover deny in source. **None invoked.** Source presence supplies no
  bootstrap, diagnostic, read-store, recovery, closure or cutover permission.
- Existing installation/bootstrap/continuation/format/completion/watchdog/acceptance
  helpers have their own purposes and historical episode bindings. They are not
  shortcuts for fresh authority, retries or whole-entry supervision.
- No local `.github` directory observed; no claim that remote CI is absent
  everywhere. `.replit`/artifact production definitions are present; no publication
  URL, production settings/database, provider registration or remote jobs queried.

## Coverage and reports preserved

Existing suites cover API ownership/auth/share/gallery/archive/security/conversation
behaviors; workbench archive/batch/share/preferences/conversation and jsdom
components/gallery navigation; scripts guard/runtime safety/projection/paired
source policies; Python Gate lifecycle/budgets/runner/evidence/completion and
canonical definition/model/adapter tests. Those source families remain distinct:
canonical simulations and POSIX primitives do not prove installed host authority.

The API independent test runner's `result.status ?? 1` does not by itself retain
the original terminating signal. This is a source-observed result-boundary gap
for the Piece 08 result adapter/caller acceptance owners, not a permission to
alter the original independent invocation here. Their exact input/action is to
bind the original process result/status/signal and prove actual admitted
signal/crash handling without mislabeling it as a test failure or zero result.

Node text/native summaries, Vitest reports, raw nonzero/status/signal, cleanup
outcomes, missing/skipped/crashed/zero-discovery results and original fixture
inputs must be retained by later actual result adapters. No current PASS count
is imported. Test/hook bounds injected by the pinned Gate Node preloader are not
automatically inherited by independent direct aliases. Existing independent
results cannot replace checked required-tier evidence.

The new guard is additive source discovery through the existing wildcard:
no caller command, coverage, wrapper, report, resource lock or workflow changed.
Future launch still requires its exact real authority and complete bounds.
