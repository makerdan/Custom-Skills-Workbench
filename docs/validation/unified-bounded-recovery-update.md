# Unified bounded recovery and maintenance acceptance update

## Scope and revision

This is the owner's second prospective definition update to the project's
already-active Failure Gate Unified installation. It installs
**bounded-recovery-and-maintenance-acceptance** from the supplied ZIP's `main/`
wrapper, all six files at the canonical `.agents/skills/failure-gate-unified/`
location.

- Previous selected full contract:
  `1c473ac807c45b104d7ca36fd94163ae3d0d4d4e97dbb5dd71bc8a81b98a6736`
- Newly selected full contract:
  `5ea3dd706f5b8ab94ab7d9a2ce95365ed678d8acccb7f64cc7b78e178bd0323b`
- Core identity (unchanged):
  `5a6f9d37b404108c19768969f7607e188a9b17c9cc80a595020f2b4eed2c6681`
- The planning/publication reference is byte-identical. The normative change is
  the bounded-recovery and maintenance-acceptance section of the maintenance
  reference.

The actual package manifest lengths and SHA-256 values were checked against all
six ZIP payloads; the complete normative fingerprint was independently
recomputed. The six installed files also match the new revision snapshot
byte-for-byte. Neither a core-only pin nor ZIP directory name selected the
revision.

## Compatible historical bindings

Existing package snapshots, plans and policies remain distinct:

- `1c473ac807c45b104d7ca36fd94163ae3d0d4d4e97dbb5dd71bc8a81b98a6736` is
  retained as the immediately preceding contract and its exact prior execution
  policy.
- `cc3b6bf33682701a17e89288bc1afe64d6440ac7856d0b5d6eb1ba5a2dfff15c` remains
  mapped to its existing full snapshot and execution policy.
- New admission selects `5ea3dd706f5b8ab94ab7d9a2ce95365ed678d8acccb7f64cc7b78e178bd0323b`.

`scripts/failure_gate/unified_contract.py` resolves both historical revisions
without changing their plans. `docs/validation/unified-policy.json` changes only
its active contract digest. Tier registrations and availability, commands,
limits, baselines, coordinator and evidence checks remain unchanged. Current
readiness evidence is re-associated with the new source contract; its original
environment, check outcomes and lifecycle observations are preserved, not
retested or relabelled by this definition change.

Before the update, the existing snapshot for the selected prior contract was
checked byte-for-byte against the canonical package. The exact previous policy,
readiness evidence, resolver, applicable Unified tests and project instructions
are retained under `docs/validation/archive/fgu-bounded-recovery/previous/`.
`PREVIOUS-STATE.json` lists and SHA-256 verifies those sources. The prior
full-contract snapshot and its files are preserved; the policy file beside it
adds the existing policy mapping needed to retain sealed-plan dispatch.

The read-only coordinator check recorded five task rows at permanent sequence 5:
the legacy draft `FG-00000001` and four Unified records. `FG-00000002` through
`FG-00000004` remain completed under the older `cc3b…` contract; `FG-00000005`
remains completed under `1c473…`. Their original tiers, policy digests, plan
digests, seals, namespace and stored plan files matched. No task was reserved or
left incomplete, and no uncertain run was present. No ID was created and no
ledger, evidence row, board status or native task was mutated.

The recent project deliveries were considered without widening this update:
Guard Admission Consistency (#210) is relevant to existing local plan guards;
the merged conversation and Skills Workbench changes (#209, #215–#217) concern
application flows and remain outside scope. At inspection, the task feed showed
#222 waiting for a lock during merge and #223 in progress. Neither state proves
that its executor is idle or that its environment has received this revision.
Their code, status and services were not changed, stopped or restarted.
During this maintenance, the task feed subsequently reported #223 implemented;
that status was not changed here and is not evidence of this gate's acceptance.

## Consumer and recovery reconciliation

The selected contract and exact package path remain the authoritative custom
source. Project guidance in `replit.md` now reflects the new maintenance rules:

- Diagnose the actual failing execution environment before applying repairs;
  a main-workspace result is not proof of isolated-worker state.
- Establish task-executor idleness and resource conflicts directly. A blocked or
  waiting status is not itself an idle signal. Do not stop or restart unrelated
  services, or require whole-workspace shutdown, when they do not affect the
  task's resources or safety.
- Bound accessible recovery to a search of relevant sources and task/delivery
  records. Never initialize from a seed or partial snapshot, fabricate missing
  history, or repeat checkpoint recovery without new relevant evidence. If no
  complete source is accessible, stop and explain the missing state and
  applicable owner decision; future operation is not restoration.
- Report source delivery, maintenance acceptance, capability activation and
  native board status as separate outcomes. Archival or a merge is not a test
  PASS. Local admission, ledgers and task statuses are not changed to simulate
  recovery or completion.

An inaccessible worker did not block this source-only, prospective update:
existing sealed contracts and policy paths remain available, and no worker
ledger, shared store or application files were modified. Worker propagation,
worker idleness and worker-specific acceptance remain unverified. No stale branch
was merged; no checkpoint or lost-state search was restarted. If a future
execution is affected, use the then-current destination's supported path and
require one executor before any authorized handoff. No transfer service, storage
design, allocator, approval adapter, second gate or recovery capability was
introduced.

The existing activation state is unchanged. `ordinaryReady` remains `true`;
current required maintenance evidence is not disabled, and no activation command
or recovery operation was performed. This update does not claim a new workspace
restart, restore, task-worker acceptance, native status change or ordinary task
validation PASS. Existing explicit owner-selected obligations and task-scoped
exceptions retain their previous scope and acceptance status.

## Focused maintenance regressions and outcome

The disposable source tests check:

- the complete selected package against its snapshot;
- separate active, previous and older contract/policy mappings;
- intact prior project sources and their SHA-256 records;
- retention of the diagnostic-first, task-idleness, bounded recovery and
  delivery/acceptance/activation rules; and
- historical plan guards, retry and fresh-process behavior under the existing
  gate fixtures.

The first bounded Unified maintenance run reported 41 tests and two failures in
the new text-presence regression. Both required sentences were present in the
supplied reference but wrapped across lines. The test now normalizes whitespace
while still requiring the complete wording; neither policy text nor the
substantive assertions were relaxed. The complete post-fix suite passed all 41
tests (23.9 seconds test time; 24.2 seconds supervised elapsed time), exit 0,
with complete output capture. The original failure and final result, including
output sizes and SHA-256 values, are recorded separately in
`docs/validation/unified-portable-readiness.json`.

The resolver change made the previous active runtime fingerprint stale. Only
after the full suite passed, the current-checkout fingerprint was refreshed to
`ec54b5d3591257cf9eb24e0ba8830c58c3d1051223f27e607aa2e71bc6316fc5`. The
existing requirements digest, five environment check results and original
lifecycle observations were left intact. A final read-only inspection returned
`READY_NOT_ADMITTED`, `ordinaryAdmission: AVAILABLE` and
`nativeAuthorizationObserved: NOT_OBSERVED`. Task-worker, workspace-restart and
restore remain `UNVERIFIED`; this is current-checkout evidence, not evidence of
worker propagation or new lifecycle acceptance.

All suite task IDs were disposable fixtures; none entered the live coordinator.
The final read-only ledger check found the same five rows and sequence 5, no
reservation, incomplete Unified record or uncertain run, and unchanged namespace.
No application-tier suite, remote CI, deployment, workspace restart, restore or
native status action was run.

## Regression Guard handoff

**Covers:** A definition update must not silently lose either prior sealed
contract, turn incomplete state into inferred authority, equate executor idleness
with service shutdown, or conflate delivery, acceptance, activation and native
status.

**Test location:** `scripts/failure_gate/tests_unified_contract.py`:
`test_current_and_both_historical_contracts_keep_distinct_policy_bindings`,
`test_previous_workspace_and_acceptance_sources_are_sha256_retained`, and
`test_bounded_recovery_and_separate_maintenance_status_rules_remain_present`.
Existing lifecycle and sealing checks run from `scripts/failure_gate/tests_unified.py`.

**What it checks:** Both prior contract paths resolve to their exact packages and
policies; all pre-update source hashes match their retained bytes; required
maintenance constraints remain in the pinned reference; existing fixture safety
and binding tests continue to pass. This source-level delivery is distinct from
native board closure and host-environment acceptance.

## Source-only rollback

If the owner later directs a rollback, restore the six-file package from
`docs/validation/unified-contracts/1c473ac807c45b104d7ca36fd94163ae3d0d4d4e97dbb5dd71bc8a81b98a6736/`,
and use the SHA-256-listed prior policy, evidence, resolver, tests and `replit.md`
under `docs/validation/archive/fgu-bounded-recovery/previous/`. Keep both
historical contract snapshots and their mappings. Recheck the matching policy
digest and readiness evidence before accepting work. A source rollback never
rewinds, copies or reconstructs the coordinator; it does not reuse identities,
change native task state or assert that an uninspected worker was rolled back.

No follow-up task, reviewer or application task was created.
