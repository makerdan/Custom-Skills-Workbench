# Bug Audit — scripts failures and process-observation repair

## Audit scope

Audit-and-fix was explicitly requested for the 66 failing scripts test names,
the four missing-input fixture failures, and the blocked process-observation
comparison. Work was limited to scripts validation, its historical source
fixtures and the shared supervisor observation boundary.

No product UI, API behavior, database, authentication, payments, upload transport,
deployment or platform/runtime mirror was changed. Those application/security
journeys were outside this audit, not declared audited or clean.

## Findings and delivered task statuses

All IDs below are local report labels, not created native tasks.

### T-001 — Keep historical tests bound to their own source generation — completed

- **Finding IDs/status:** F-001 verified, High; F-006 verified, Low.
- **Evidence:** historical Core6, reimplementation, paired staging, paired handoff
  and handoff-policy tests read mutable current files while asserting old
  fingerprints, clauses and declaration shapes. Later authorized skill revisions
  made their positive fixtures invalid before negative mutations were evaluated.
  Two older policy assertions additionally mishandled harmless Markdown wrapping/
  emphasis and grammatical variation in a negative capability statement.
- **Implementation:** introduced pinned, compressed historical test-data closures
  from actual Git history; each requested member is hash-verified with no fallback
  to today's source. Preserved all existing negative/mutation checks. Added direct
  tests of current paired-task durable-copy, readback, authorization and uncertainty
  safeguards. Adjusted only the two formatting-sensitive assertions while retaining
  their substantive prohibition.
- **Acceptance criteria:** old generation tests exercise complete valid controls;
  their targeted invalid mutations still fail; historical evidence is not rewritten;
  live current paired policy retains separate coverage.
- **Verification:** all related cases passed in the full 212-case scripts run.

### T-002 — Supply the real authored fixture-input closure — completed

- **Finding IDs/status:** F-002 verified, Medium.
- **Evidence:** a directory-only temporary export omitted required authored upload
  text and shared library/configuration inputs. The four additional errors were
  fixture-construction failures, not four confirmed application defects.
- **Implementation:** historical fixtures now carry their required authored
  dependencies. Added a regression for the specifically required uploaded input
  and fail-closed tests for omitted/unsafe paths. Completed the temporary comparison
  fixture using required tracked authored inputs, without copying private workspace
  state or wholesale uploads.
- **Acceptance criteria:** no missing-input errors in the completed comparison;
  missing historical inputs cannot be silently replaced with live source.
- **Verification:** both new fixture regressions passed; the completed diagnostic
  recorded zero ENOENT errors.

### T-003 — Distinguish scheduled task association from execution — completed

- **Finding IDs/status:** F-003 verified, Medium.
- **Evidence:** `failure-gate-core6-source-contract.mjs` demanded null task
  references for every later pair, despite the recorded backlog already containing
  scheduled pair references. This incorrectly treated association metadata as
  progression, invalidating all 30 positive/mutation controls.
- **Implementation:** validate the actual recorded association sequence while
  retaining blocked/pending stage checks and no-authority outcomes. Added a
  mutation proving that silently rebinding a later primary is still rejected.
- **Acceptance criteria:** recorded references are accepted only with the proper
  stage/association; changing a reference or asserting unsupported acceptance fails.
- **Verification:** original Core6 cases plus the new association mutation passed.

### T-004 — Handle disappearing processes without masking uncertain access — completed

- **Finding IDs/status:** F-004 verified, High.
- **Evidence:** `common.incarnation` handled ENOENT but not ESRCH. Linux can raise
  `ProcessLookupError` when a process exits between `/proc` enumeration and stat
  reading; the exception escaped `watchdog.observe` and blocked capture.
- **Implementation:** treat only file-not-found/process-not-found as absent.
  Permission and other I/O errors still propagate. Preserve identity/start-time
  checking, exclusion behavior and error evidence.
- **Acceptance criteria:** deterministic disappearance cases return absent;
  uncertain access still fails closed; real short-lived owned children complete
  under finite supervision with full capture and healthy release.
- **Verification:** four new Python observation tests passed through the Node
  wrapper, including real supervision of 16 short-lived owned children. Four
  existing supervisor/error-evidence/cleanup tests also passed. The previously
  blocked comparison completed without a supervisor exception.

### T-005 — Reject real port conflicts without flagging a historical warning — completed

- **Finding IDs/status:** F-005 verified, Low.
- **Evidence:** the port scanner classified an unchanged historical warning
  against claiming a dynamic test bind as a host protocol as a fixed listener.
- **Implementation:** a narrow exception applies only to that exact documentary
  path, exact warning text, zero-valued documentation occurrence and no other
  listener/assignment. No service ports or configurations changed.
- **Acceptance criteria:** the warning is accepted, while arbitrary fixed values,
  unrelated zero-valued documentation and listener declarations remain rejected.
- **Verification:** added positive/negative scanner regression and clean current
  repository port scan.

## Observed checks and evidence

Primary current-suite evidence:
`/tmp/bug-audit-final-3iurfyit/raw.log`.

- `pnpm --filter @workspace/scripts run test`: **212 passed, zero failed, zero
  skipped; child exit 0**. This includes every former failing case, retained
  negative controls, current-contract checks and new recurrence guards.
- `pnpm --filter @workspace/scripts run typecheck`: **exit 0**, recorded in
  `/tmp/bug-audit-validation-e_x309sz/raw.log`.
- Four existing Python supervisor/control/error-evidence regressions: **passed**
  in that same scoped validation record.
- New Python process-observation suite: **passed**, included through
  `scripts/test/process-observation.test.mjs` in the current scripts run.

Checks used the existing finite supervision route, with explicit step/run/capture
bounds. No tier definition, baseline ignore, readiness flag, task ID, ledger,
seal, original historical handoff or native task was rewritten.

### Comparison result, separately reported

The combined current-suite/comparison diagnostic initially exited nonzero because
its legacy fixture was incomplete and its comparison assertion assumed the
original failure count. This does not change the independently observed current
suite exit 0 above.

After completing the required authored dependency closure, the isolated older
fixture completed under repaired supervision:

`/tmp/bug-audit-complete-comparison-_xasjd5f/raw.log`

- 125 legacy tests: **78 passed / 47 failed / zero skipped**.
- **Zero missing-input errors**.
- Full capture, healthy release, no signals and normal completion.
- Raw child exit 1 correctly reflects its remaining older assertion failures,
  not a supervisor observation failure.

That fixture predates the repairs and represents a different historical source
generation; its residual failures are diagnostic evidence, not failures of the
repaired current suite or a falsely claimed historical PASS. Earlier incomplete
70-failure/66-name comparisons remain historical observations, not rewritten
results. Temporary logs can expire; no original receipts are required from the user.

## Regression Guard

**Covers:** historical source drift invalidating positive controls; missing fixture
inputs being hidden by fallback; scheduled metadata being mistaken for execution;
process disappearance aborting capture; permission/I/O uncertainty being suppressed;
and documentary text exemptions allowing actual unmanaged listener declarations.

**Test location:** existing five historical source/policy suites; new
`scripts/test/current-paired-contract.test.mjs`,
`scripts/test/historical-source-fixtures.test.mjs`,
`scripts/failure_gate/tests_process_observation.py` and its Node discovery wrapper;
the added Core6 association mutation and runtime-safety scanner regression.

**What it checks:** historical fixtures have an independently pinned full archive
and member hashes; every existing mutation retains its expected rejecting assertion;
current paired safeguards are read directly from canonical source; missing/unsafe
inputs throw; wrong associations fail; ENOENT/ESRCH alone mean absent while access/
I/O errors throw; real owned-child supervision captures successful completion; and
the exact documentary exception cannot exempt arbitrary ports or listeners.

These guards were delivered and executed. No coverage deferral or independent
reviewer was substituted for implementation.

## Preserved boundaries and limits

No application build, browser journey, production database or external/platform
service was tested; none was changed by this repair. Ordinary Unified admission
remains disabled by its existing policy. This is owner-directed validation/
supervision repair, not ordinary runtime activation or a new admission system.

No dependency installation, workflow restart, process reclaim, unknown-lock
cleanup, source promotion from runtime mirrors, native task mutation or deployment
was performed. Historical fixture bodies are inert test data, never a substitute
canonical skill authority. Their provenance and update rules are documented in
`scripts/test/fixtures/historical-source/README.md`.
