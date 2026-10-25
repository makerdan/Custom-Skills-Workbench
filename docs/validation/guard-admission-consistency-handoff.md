# Guard admission consistency — maintenance delivery

## Authority, scope and boundary

This delivers the approved **Repair Guard Admission Consistency** maintenance
plan (native task 210), under the canonical Unified gate-maintenance exception.
No live Unified identity was allocated for this repair. This is maintenance
acceptance, **not an application task-tier PASS**.

Classification: material admission/contract repair; normal recurrence coverage.
Separate independent verification: **not selected**.

Selected Unified contract:
`1c473ac807c45b104d7ca36fd94163ae3d0d4d4e97dbb5dd71bc8a81b98a6736`.
Selected Regression Guard normative contract:
`1e19c766f4eb453d7a123df93a10ea43925dc520a10f6fa078b9143d1d2bf4a3`.
Neither skill package, historical snapshot, tier workload nor baseline catalog
was edited. The catalog was rechecked: schema 1, empty records.

## Delivered behavior

- Explicit Markdown file validation and bounded stdin validation share the same
  structural decision. Stdin avoids writing a plan or allocating local state.
- The checker counts N/A and Self-satisfying declarations, rejects duplicates,
  mixed fields, malformed exception delimiters and inline N/A reasons.
- Unified validates the **rendered candidate** before returning a draft, before
  initial reservation, before accepting an amendment and before publishing a
  resumed current reservation. Current sealed dispatch is also checked before
  writing its validation-plan projection or starting a workload.
- Candidate checking invokes only the read-only Node validator, with a 15-second
  child timeout and 1 MiB input bound; it does not dispatch a tier workload.
- Unified's supported `Excluded:` input renders as not-applicable metadata with
  its rationale outside the guard section. Present declarations remain subject
  to validation; mixed exclusion/guard declarations are rejected.
- Conventional Python test filenames, including this project's `tests.py` and
  `tests_unified.py`, are recognized alongside the existing JS/test-directory
  formats. Arbitrary Python implementation files are still rejected.
- Current runtime readiness now includes both external Node checker dependencies.
  The affected readiness record was renewed from current maintenance observations;
  earlier observations remain explicitly historical. No readiness Boolean changed.

Human assessment still owns scope classification, meaningful assertions,
appropriate layers, genuine exception applicability and semantic test adequacy.
These checks do not authenticate native approval or intercept platform actions.

## Requirement-to-delivery map

| Requirement | Actual cases and assertions | Outcome |
|---|---|---|
| R1 / F-001: reject malformed current candidates before admission | `test_malformed_candidates_rejected_at_real_cli_entry_points_before_admission` invokes `unified-draft` and `unified-admit`. Ten guards include duplicate Covers, `foo` as location, incomplete N/A reason, duplicate exceptions, mixed exception/template fields, unsupported deferral and mixed exclusions. Each asserts status 4, the precise diagnostic, unchanged task/decision counts, no published seal, no run and absent sentinel. | Delivered; Unified suite PASS |
| R1: failed amendment preserves the previous binding and bytes | `test_rejected_cli_amendments_preserve_exact_seal_binding_revision_and_history` submits the same matrix through `unified-amend`. It compares complete coordinator task rows (including revision/tier/digests), exact file bytes and decision history; the old revision remains authorizable, with no run/sentinel. | Delivered; Unified suite PASS |
| R1: preparation is read-only | `test_draft_validation_creates_no_local_state_or_plan` removes disposable coordinator state and prepares valid/invalid candidates, asserting no recreated store or local plan. | Delivered; Unified suite PASS |
| R1: interrupted reservations and pre-dispatch denial | `test_interrupted_reservation_cannot_publish_a_now_invalid_candidate` models an old weak-checker reservation in disposable state and asserts denial without publication or row replacement. `test_invalid_current_seal_blocks_dispatch_without_workload_or_plan_mutation` models a formerly admitted malformed current seal and asserts no projection, run, sentinel or seal mutation. | Delivered; Unified suite PASS |
| R2 / F-002: reject duplicate/mixed exceptions | Checker test `rejects duplicate and mixed exception declarations through file and stdin inputs` covers duplicate Self-satisfying, duplicate N/A, Self-satisfying + Why N/A, self + N/A, exceptions + normal fields, duplicate reasons, missing delimiter and inline N/A text. Both real CLI input routes reject each case and leave plan bytes unchanged. | Delivered; checker suite PASS |
| Valid controls and unsupported deferrals | `test_supported_forms_round_trip_prepare_admit_amend_and_explicit_markdown` preserves normal, specific N/A, genuine self-satisfying and supported excluded inputs through draft/admission/amendment and explicit file checking of generated Markdown. Existing checker cases retain all four N/A categories, metadata exclusions and unsupported-deferral denial. Python filename and arbitrary-source controls are explicit. | Delivered; checker/Unified suites PASS |
| Historical preservation and supported runner | Existing fresh-process continuation, interrupted publication/retry, prior actual runner contract, wrong-tier, stale context, bound completion and full normative-package tests remain passing. | Delivered; full gate suite PASS |

Credible negative controls: the duplicate/mixed fixture strings exercise exactly
the branches that previously checked only the first match or field presence.
Malformed normal/exception fixtures now invoke the real stronger checker before
any candidate can reach reservation, amendment replacement or dispatch. No unsafe
behavior was restored in live state. The pre-change checker was also executed in
an isolated source fixture for the unrelated root-scan comparison below.

## Actual supervised maintenance results

All commands below used the existing `supervisor.run` interface, durable watchdog
registration, bounded capture/cleanup and finite parent deadlines. Queue ceiling
30 s, step ceiling 480 s, cleanup ceiling 20 s, total maintenance execution
well below 1200 s. Writer-producing package commands used the existing shared
writer lock and broker, not a second competing lock.

| Command | Observed result | Raw-log SHA-256 |
|---|---|---|
| `node --test scripts/test/check-regression-guard.test.mjs` | 20 passed; exit 0; healthy release, complete capture | `d7efbd048cbd87811a38643e1d6a28165da892c5afac835d54910e67e1d10784` |
| `python3 -B scripts/failure_gate/tests_unified.py` | 30 passed; exit 0; healthy release, complete capture | `782547278cb46f830405443d24fa75d445265e26e1e440dab9e61dec886a8478` |
| `python3 -B scripts/failure_gate/tests.py` | 115 passed, including contract and Unified cases; exit 0; healthy release, complete capture | `a0ff2e0f560043568df97df6f268b5b20802fd793d16ed2259c05455ef39d353` |
| `pnpm typecheck`, explicitly scoped to the complete maintenance draft via supervised `TASK_PLAN_FILE` | Passed; libraries, artifacts and scripts checked; exit 0; healthy release, complete capture | `cfb64e027056cb827a69d058fdc472b62f105d3bf4ef311d20838c6453871b67` |
| `pnpm test`, same explicit scope | Passed: scripts 230, API 168, workbench Node 58, workbench component 28; exit 0; healthy release, complete capture | `798f6bc6a8db4fa8299c80282363a56c9c83f806d1cc92ebd45256f8c897f969` |

Evidence directories, ignored by Git and deployment:
`generated-artifacts/guard-admission-maintenance/attempt-3/` (three suites),
`remaining-2/` (comparison, scoped typecheck/tests), and `probes/`.
They contain supervisor events, raw logs and JSON outcomes. This handoff retains
results and digests if transient logs expire.

### Failures retained honestly

1. Initial checker run failed its new oversized-stdin case with `EAGAIN` because
   the process pipe could be nonblocking. Async bounded stream consumption fixed
   it. That failure remains in the initial evidence, not relabelled PASS.
2. The next Unified run rejected valid `tests_unified.py` locations. Explicit
   conventional Python test-name support and its positive/negative controls fixed
   the integration mismatch. That earlier failed run remains under `attempt-2/`.
3. **Unscoped** `pnpm typecheck` failed before TypeScript on 15 guard diagnostics
   across five historical plans. A supervised source fixture using the original
   `HEAD` checker produced those same 15 diagnostics plus 34 Python-path
   diagnostics now resolved. Set inclusion of exact diagnostic lines establishes
   pre-existing provenance; this is not an inference from a passing retry.
   The first comparison incorrectly required equality despite the resolved
   Python-path diagnostics; that comparison assertion failed, then the corrected
   exact-subset comparison passed. No historical plan or baseline was changed.

The five historical plans are:
`docs/validation/paired-task-orchestration-verification-plan.md`,
`docs/validation/task-plans/fg-02-approval-record-intake.md`,
`docs/validation/task-plans/fg-02-budget-accounting-intake.md`,
`docs/validation/task-plans/fg-02-independent-supervisor-intake.md`, and
`docs/validation/task-plans/paired-retrospective-confirmation.md`.
Each retains its three missing-normal-field diagnostics.
Comparison log: `3fb4586e9641637e4f3bf39f1eaa1bb616c72b8c86221b5211c30077854529f8`.
Unscoped root validation is **not reported passing**; scoped maintenance checking
does not excuse or retrofit those unrelated historical inputs.

No required maintenance suite was skipped, timed out or left unobserved.
No browser testing was needed for this non-UI repair. Workspace restart, restore
and a different task-worker checkout remain **UNVERIFIED**, not PASS.

## Current-checkout continuity and readiness

Two supervised fresh Python processes performed read-only current-checkout draft
preparation, command/file availability, coordinator quick-check, journal
comparison and hashes of current local sealed files. They observed identical
logical coordinator digest
`03a0ce1a7afd38fa2037a4a9cd6e53fd0b7be19a98e86395910e2d7145682aff`
and seal digest
`6664a95e3f4808506d54874366539a6ae4dfaaf5b7e92f447c2e6cd9389a4113`
across four seals. Read-only SQLite connections were used; no identity,
record, binding or seal was written. These observations and the disposable
fresh-process bound-run test support process continuation, not workspace restart.

The current runtime digest is
`81076760039b2240e42d9548962a5806abfca8ef7dca4c59fe6096587cacd337`.
Requirements digest is unchanged:
`79f58b5749146f094e15b483a5d2dbdb0dae4ec64f44c42cd1b257440f0547ed`.
Evidence remains environment-scoped; copying it does not establish another host.
After renewal, a supervised read-only `unified-inspect` returned
`ordinaryAdmission: AVAILABLE` and `CHECKED_IN_CURRENT_FILESYSTEM`, with exit 0,
healthy release and complete capture. It continued to report workspace restart,
restore and another task-worker boundary as unverified.
The maintenance scope ends here. Future application work still uses ordinary
admission, its actual revision and the bound workload.

## Tested implementation snapshot

These exact code/test bytes were measured by the passing suites; subsequent
delivery/readiness documentation does not change the implementation snapshot.

| File | SHA-256 |
|---|---|
| `scripts/check-regression-guard.mjs` | `82f2aea4cf96935e7cdf0f49e658973f93cc01ab2fed984dcb50948616bb6ea1` |
| `scripts/failure_gate/unified.py` | `1321a8e9d2c59639318353be07a7c8be21ac4516b323299b4ca53ccbb6934ba6` |
| `scripts/failure_gate/unified_readiness.py` | `6bf052766a5fbe1c71965b8dde57de3228387c2b6e25742b64007ff337b1fca5` |
| `scripts/failure_gate/tests_unified.py` | `bb02de9c4d0151d9f2edf7aa280e97e7e370b3cfaa25ebf545f438875a72c09f` |
| `scripts/test/check-regression-guard.test.mjs` | `fc66616ad5b2fa20d282b1696f5dc751d1e2ae00be96d569f65a0b684c2e5f01` |

No application changes, deployments, service restarts, port changes, remote CI
operations, live ledger edits or historical-plan retrofits were performed.
