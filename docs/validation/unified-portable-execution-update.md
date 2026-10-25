# Unified portable execution and status handoff update

## Authority and scope

Owner-directed maintenance of this project's already-active Unified gate using
the supplied individual skill ZIP. This is not a new adoption, an application
task, an orchestration migration, deployment or independent review.

The ZIP's `main/` directory was treated only as a wrapper. All six supplied
payload files were installed byte-for-byte at
`.agents/skills/failure-gate-unified/` and retained together at the new contract
snapshot. Manifest lengths, individual hashes, core identity and the complete
normative fingerprint were checked against the actual bytes.

- Revision: **host-portable-execution-and-status-handoff**
- Current full contract:
  `1c473ac807c45b104d7ca36fd94163ae3d0d4d4e97dbb5dd71bc8a81b98a6736`
- Current core:
  `5a6f9d37b404108c19768969f7607e188a9b17c9cc80a595020f2b4eed2c6681`
- Prior full contract:
  `cc3b6bf33682701a17e89288bc1afe64d6440ac7856d0b5d6eb1ba5a2dfff15c`

## Changes and preservation

Affected local runtime and caller inventory:

- `scripts/failure_gate/unified_contract.py`: prospective pin, retained revision
  mapping, actual payload-manifest checks and environment-aware inspection.
- `scripts/failure_gate/unified.py`: recorded-policy lookup for historical
  contexts, new-admission policy selection, historical retry preservation and
  supported amendment snapshot selection.
- `scripts/failure_gate/cli.py`: run/complete/amend resolve the actual recorded
  task context instead of assuming it uses the new policy.
- `scripts/failure_gate/unified_readiness.py`: checks current required commands
  and dependency outputs plus revision/runtime/requirements-bound maintenance
  evidence. A Boolean alone cannot establish readiness.
- `scripts/failure_gate/tests_unified.py` and `tests_unified_contract.py`:
  focused compatibility, readiness and retention regressions.
- `docs/validation/unified-policy.json`: new pin and explicit environment
  requirements. All four tier registrations, workload commands, availability
  decisions and supervisor limits are unchanged.
- `replit.md`: prospective revision and actual environment/handoff guidance.
- New full package snapshot, prior execution-policy snapshot, retention
  manifest/source archive, this report and the readiness evidence record.

The existing CLI remains the operational entry point. Existing writer locking,
coordinator, allocator, supervision, baseline classification and bound completion
machinery are retained; no new scheduler, approval service, native Start hook or
replacement workflow was created.

The exact prior full package already existed under
`docs/validation/unified-contracts/<prior-contract>/` and was checked byte-for-byte
against the pre-update canonical package. Its original payload files were not
rewritten. `EXECUTION-POLICY.json` beside it retains the exact prior policy.
`docs/validation/archive/fgu-portable-execution/RETENTION.json` records exact
pre-update source, tests, policy and instructions retained under `previous/`.
These are historical material outside active skill discovery.

Main's existing records remain:

- Legacy draft `FG-00000001`, not rebound or consumed.
- Completed Unified records `FG-00000002`, `FG-00000003`, `FG-00000004`, each
  revision 1 under the prior contract and its original policy.
- Four task rows, fourteen decisions, twelve runs, 223 events and two retained
  repair rows. No uncertain run was observed.

Each existing Unified ledger seal was checked against its existing local plan,
recorded digest, exact prior policy digest and retained full-contract snapshot.
No ID, reservation, seal, tier binding, assessment, event, failure, repair,
namespace or native task state was rewritten. Allocator sequence and logical
table contents were unchanged across the non-admitting main probes.

The disposable compatibility regression creates a seal with the actual archived
prior runner, applies the prospective source/policy/package update, checks that
the old seal bytes and policy remain bound, reuses its retry association, admits
a separate new-revision fixture and completes the old fixture under its original
policy. It does not modify a real historical task to simulate compatibility.

## Readiness and historical requirements

`unified-inspect` now reports **READY_NOT_ADMITTED / AVAILABLE** for the inspected
main workspace. This is readiness, not admission or native authorization.

The recorded evidence is `docs/validation/unified-portable-readiness.json`.
At admission/dispatch, required current command/file availability and the
maintenance evidence's runtime, requirements and contract bindings are checked.
Missing evidence, changed runner source, absent dependency outputs and
unverified explicitly required lifecycle boundaries reject new execution.

| Observation | Main workspace result |
| --- | --- |
| Complete selected package and local gate source | Checked |
| Required command/declaration-output availability | Checked in current filesystem |
| Actual read-only draft path | Passed without admission |
| Guarded admission, runner and completion behavior | Passed in disposable fixtures |
| Existing coordinator integrity, journal and prior seals | Passed, read-only |
| Fresh-process durable-record observation | Two identical fresh main probes |
| Fresh ready adapter construction | Two fresh processes; no admission or logical ledger changes |
| Fresh-process execution continuation | Passed in a disposable fixture |
| Separately launched task worker | **UNVERIFIED** |
| Workspace stop/start or resume | **UNVERIFIED** |
| Restore behavior | **UNVERIFIED** |

A normal gate-process observation is not a workspace restart. No workspace
restart, task-worker launch, restore or destructive recovery was performed.
Existing `unified-environment-restart-acceptance.md`,
`unified-readiness-repair.md` and task-specific readiness/delivery records retain
their original observations, incomplete acceptance and scoped exceptions.
Their process probes are not relabelled as workspace acceptance.

The new contract removes the unconditional workspace-restart prerequisite for
new work; it does not waive explicit historical owner requirements or required
persistence, stale-context, cancellation/cleanup and bound-result safety.
The current policy still requires process-restart evidence. An explicitly
required workspace boundary with only `UNVERIFIED` evidence blocks its dependent
operation. Historical task-specific exceptions are neither generalized nor
inherited by new tasks.

## Focused maintenance verification

Supported bounded route: existing `supervisor.run`, invoking:

```text
python3 -B -m unittest discover -s scripts/failure_gate -p tests_unified*.py -v
```

**32 tests passed**. The supervisor reported exit 0, complete capture, healthy
release and no signals; elapsed time was approximately 7.72 seconds. Maintenance
bounds were 90 seconds per step, 120 seconds overall and 2 MiB output; production
workload limits were not changed.

Raw supervised evidence:
`/tmp/fgu-portable-maintenance-m9ed1he6/`.
The first attempt stopped at disposable fixture setup because the fixture lacked
the newly required runtime tree. That setup was corrected, not ignored as a
baseline. Its failed output is retained at
`/tmp/fgu-portable-maintenance-3os0t92y/`.
Temporary raw logs may expire; the durable JSON records observed outcomes and
the passing log hash.

Additional main probes used fresh processes, bounded subprocess timeouts and
the existing writer lock. Coordinator integrity/journal and historical plans
were inspected without admission. Current `unified-inspect` and two fresh
adapter constructions succeeded after the evidence record was written.

Logical table digest, using sorted-key JSON of the six tables' dictionary rows
in rowid order:
`37ece8121e6a4df9cf2e7201ee369d545a78c54a5918d885607ab8ef839dea93`.
Including `sqlite_sequence`:
`14aa60a00683eb0dd37ba9d329f8d12021c185c1815b1f2069d9ec80208cfe22`.
Both remained unchanged during the final fresh-constructor checks. These
serializations are stated explicitly rather than equated with differently
serialized historical probe digests.

No application-tier workload, remote CI, dependency installation, native task
execution or native completion call was run. This is a maintenance verification
result, not application validation PASS.

## Regression Guard

**Covers:** Material gate compatibility and reliability changes: a pin update
must not invalidate original admitted policy bindings; unsupported readiness
claims must not admit execution or remove explicit lifecycle requirements.

**Test location:** `scripts/failure_gate/tests_unified.py`:
`test_prior_actual_runner_seal_survives_prospective_pin_update`,
`test_true_boolean_without_current_environment_evidence_cannot_admit`,
`test_environment_claim_rejects_missing_output_and_stale_runner`,
`test_unavailable_optional_boundary_does_not_waive_explicit_requirement`,
`test_fresh_process_preserves_identity_plan_and_continues_bound_run`.
Retention and package tests are in `tests_unified_contract.py`.

**What it checks:** Original seal bytes, recorded contract/policy and retry
identity survive; new admissions select the new revision; wrong-tier use still
fails; missing or stale readiness cannot create a Unified task; required but
unverified lifecycle observations remain blocking; a fresh fixture process
continues and completes with the same identity and unchanged plan.
All listed cases passed in the reported 32-test run. Existing wrong-tier,
stale-plan/result, reservation interruption, concurrent retry, timeout,
baseline, cleanup/writer-lock and local-only completion checks also passed.
The maintenance route admits no live maintenance ID and creates no independent
review prerequisite.

## Follow-up compatibility and propagation limits

The project's canonical follow-up instructions were inspected. They already
require complete unadmitted native drafts, executor-first local admission,
applicable Regression Guard coverage and separate local/native status handling.
They remain compatible with the supplied unchanged planning reference.
No other custom skill, including List Skills or Follow-Up Tasks, was updated.
A before/after aggregate hash also confirmed the other canonical skill files
were unchanged.

Already-running isolated task files were **not inspected or updated**. A native
board state or merge is not proof of worker-file/dependency readiness. Nothing in
this report establishes that any particular worker has this revision. Check the
destination's complete source, selected policy and dependencies before its next
execution. Use an actual supported synchronization facility if available;
otherwise a separate owner-authorized handoff must establish one executor and
preserve prior IDs/records under the canonical handoff rules. This maintenance
does not authorize moving or restarting application work.

Local completion, implementation delivery and native board reconciliation remain
separate. No board status was changed, and no task was duplicated or resumed to
make a native status look complete.

This update affects only this project's canonical installation. It is not shared
publication, a change to another project, automatic worker propagation or proof
of future Agent compliance. Platform refreshes may replace runtime-managed
default instructions; keep using the canonical `.agents` package and reconcile
the durable project instructions rather than treating local mirrors as authority.

No additional owner decision is needed for this completed maintenance scope.
The unverified environments are limitations, not inferred PASS results. Any
future application handoff or additional explicitly selected lifecycle acceptance
must be scoped and authorized separately.
