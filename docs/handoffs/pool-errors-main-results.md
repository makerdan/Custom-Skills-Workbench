# Pool-error containment — main delivery

## Outcome and execution identity

**Implementation and validation completed in main; native task status
reconciliation remains.**

This is existing native task **#197 — Keep API Alive on Pool Errors**, not a
replacement task. The owner explicitly authorized relocating its existing
scope to Custom Skills Workbench main and confirmed its isolated executor would
remain idle before any edits. No other task was cancelled or changed.

- Local Gate identity: **FG-00000003**, revision **1**.
- Bound tier: **test-standard**, with unchanged commands and limits.
- Coordinator namespace: `d63a3d51-4dea-4a99-9e6a-d01410b7e017`.
- Sealed local plan: `.local/tasks/FG-00000003.unified.json`.
- Preparation specification: `docs/validation/task-plans/pool-errors-main.json`.
- Successful bound run: `66f981fb-e162-4624-944c-fc009691147a`.
- Supported local completion: **PASS**, with native authorization observation
  **NOT_OBSERVED**. The actual owner instruction authorized this work; a local
  completion result is not a native approval verdict.

The preparation record at `docs/validation/pool-errors-main-preparation.md`
remains the pre-admission snapshot. This separate delivery record does not
modify the inputs measured by the successful run.

## Independent task-only waiver and reconciliation

The owner's **separate #197 authorization**, not #198's exception, is represented
in this project's instructions and complete sealed scope. Its approved native
plan fingerprint is
`56a53c48241ea210da7b01011694432e87a34c4441550b21989e38fdfa1759d7`.
Normal provisioning/sealing bound it to the real local identity above.
Native #197 remains association metadata, not a local ID or sufficient authority.

**Normal workspace restart/resume behavior remains UNVERIFIED and expressly
owner-waived only for this project, task and approved scope—not passed.**
No other task, validation check or approved historical obligation inherits it.

Main contained the current active-plan propagation and nested writer repairs,
the completed #198 admission and a valid empty baseline catalog. Read-only,
writer-locked reconciliation found zero uncertain runs and no previous
#197-associated Unified admission in main. The accessible local task draft and
complete native plan were read. Isolated unmerged work/admission records were
not available through supported readback or accessible Git history; they were
not declared nonexistent, overwritten or copied over main.

The established local seal mechanism needed no gate-code change. Applicable
maintenance evidence was reused rather than repeated. There was no shared
canonical-skill amendment, global readiness change, new admission service,
ledger reset, baseline entry, workload/budget change or extra live test identity.
Normal admission and its plan guard passed before application edits.

## Exact application changes

- `artifacts/api-server/src/lib/poolErrors.ts`: install an error listener once
  per Pool instance, using a WeakSet to avoid accumulation on re-entry. Emit
  only a fixed event category and message through the supplied application
  logger. Never inspect or serialize the provider error or client.
- `artifacts/api-server/src/app.ts`: export the actual API creation function
  with a controllable pool/logger boundary; its first action installs handling
  before Express middleware and requests. The default app still uses the
  existing shared pool and application logger. `index.ts` imports this app
  before starting cleanup in its listen callback.
- `artifacts/api-server/test/pool-errors.test.ts`: four actual-bootstrap
  regressions with no real database connectivity.
- `artifacts/api-server/test/support/mock-db.ts`: expose the inert controllable
  pool and existing auth schema definitions needed to import the actual app.
- `artifacts/api-server/test/routes.test.ts`: register the regressions through
  the unchanged package workload and existing approved listener harness.

The shared database package and the production entry point are unchanged.
No application artifact is imported by the database package. The listener does
not remove/release clients, call pool shutdown, replace/query-wrap methods,
retry writes or install a global exception handler. The pool retains ownership
of failed-client disposal and ordinary query failures retain their semantics.

## Requirement-to-delivery regression mapping

| Approved requirement | Delivered detecting assertion |
|---|---|
| Handler is wired into actual bootstrap | Default application import has one listener on the shared controllable pool; HTTP cases use the real `createApiApp`, middleware and routes |
| Idle errors do not terminate the API | Emitting at the pool boundary does not throw; the same live server subsequently serves `/api/healthz` successfully |
| Exactly one sanitized event | Captured Pino output has one record with only level/time and the fixed event/message; injected credentials, URLs, parameters and user content are absent; an error whose `toJSON` throws is never serialized |
| Normal pool ownership is preserved | Client release and pool shutdown are not invoked by the handler |
| Query errors reach callers | The query method remains identical and its original rejection object reaches `assert.rejects`; no idle-error log or automatic shutdown occurs |
| Initialization does not accumulate handlers | Repeated actual app creation against one pool leaves one listener and one emitted log, with a subsequent healthy request |
| Earlier download repair is preserved | Storage implementation is untouched and all existing API tests, including #198's 14 stream regressions, remain passing |

The boundary is controllable and disconnected by design; these are actual
bootstrap-wiring tests, not a standalone EventEmitter illustration or claims of
a real production database disconnect.

## Required workload and evidence

The complete registered workload ran through `unified-run` with the admitted
sealed identity and bound tier. No filters, skipped steps or substituted
maintenance results were used.

| Check | Observed result |
|---|---|
| `pnpm typecheck` | Passed |
| `pnpm test` — scripts | 227 passed, zero failed |
| `pnpm test` — API | 80 passed, including all four new bootstrap cases |
| `pnpm test` — Workbench Node | 45 passed |
| `pnpm test` — Workbench Vitest | 20 passed across 3 files |
| `python3 -B scripts/failure_gate/tests.py` | 102 passed |
| `unified-complete` | PASS for FG-00000003 |
| `git diff --check` | Passed |

Successful steps reported complete capture and healthy release. Durable raw
logs, per-file inputs and step digests remain under
`.failure-gate/runs/66f981fb-e162-4624-944c-fc009691147a/`.

The initial full run `2bc8fa17-b483-4518-9d62-ba55ea815b3c` remains **failed**:
importing the actual bootstrap required the auth routes' `usersTable` export,
which was absent from the prior narrower test double. The test boundary was
completed with the existing schema export; no production database or gate
policy was changed and no failure was ignored or covered by the waiver.

Tested full source/dependency snapshot:
`478a137d999fbd7f43028171e5b9f6c888188ad63b780f26e053e4edfd0933fd`.
Tested application target:
`214c3a1818799eb9fd9909323f6d28c77b74c6f79f662348e3efcdb6707fb15e`.

## Runtime and native reconciliation

Only the managed API service was restarted to load the repair; its build and
startup succeeded. Proxied `/api/healthz` returned `{"status":"ok"}` and the
Workbench landing preview rendered without browser errors. This is API liveness,
not a guarantee of database readiness, client recovery or a full workspace
restart/resume observation. No live host restart or production failure injection
was performed.

The supported native completion callback is restricted to the currently assigned
task; this main conversation is not assigned the isolated executor's task.
Main's execution can be recorded in the existing native description, but no
unsupported completion transition, replacement task or duplicate executor was
created. The isolated executor must remain idle until native reconciliation.

No deployment, unrelated cleanup or separate review occurred.
