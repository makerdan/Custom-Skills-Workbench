# Unified migration — source transition delivered, ordinary activation blocked

## Authority and current state

The owner authorized a gate-only Core/v4-to-Unified migration in the attached
`Pasted-I-authorize-a-gate-only-migration-in-Custom-Skills-Work_1792871312274.txt`.
This is direct gate maintenance, not an ordinary admitted task. No independent
review was selected or created. Historical task obligations are not waived.

Read-only SQLite observation during this maintenance found schema 1, governance
STAGED, one draft task, allocator high-water 1, four finished and two recovered
runs, all with recovery_required=0. No Gate workload process was observed.
This was a bounded mode=ro/query_only connection, not an import of the initializer.
No live ledger writes were performed.

The task query was complete for PROPOSED/PENDING/IN_PROGRESS and initially found
only the unrelated Private Text Notes task. A later platform update marked it
cancelled. No competing active Gate task or prospective Gate task was found to
retire. Historical merged series were not fabricated as successfully completed
or changed. Installed Core definitions and merge labels do not establish activation.

## Installed and archived source

Selected full normative contract:
`cc3b6bf33682701a17e89288bc1afe64d6440ac7856d0b5d6eb1ba5a2dfff15c`.

- Complete supplied package: `.agents/skills/failure-gate-unified/`.
- Exact complete package snapshot: `docs/validation/unified-contracts/cc3b6bf33682701a17e89288bc1afe64d6440ac7856d0b5d6eb1ba5a2dfff15c/`.
- Before-change archive: `docs/validation/archive/fgu-migration/20261024-source/`.
  Its SOURCE-MANIFEST.json identifies 58 preserved files, including both legacy
  skill packages, Gate scripts, policy, package commands and project guidance.
  It contains source only, not private state, credentials or raw logs.
- `scripts/failure_gate/unified_contract.py` independently pins and verifies the
  core plus both references and their snapshot. `cli.py unified-inspect` is
  read-only, accepts no context overrides, and explicitly reports staged content
  rather than admission.
- The old Core/v4 SKILL.md definitions are retired from active discovery after
  exact archival. Historical source-test readers resolve those definitions to
  the archive. Imported legacy resources and handlers remain available; the
  legacy CLI refuses new allocation/installation/cutover. Unified is the selected
  new contract, not a second activated runtime authority.
- Repaired two truncated/stray duplicate fragments in the existing Gate test
  suite, SQLite-row handling in the completion reader, and a fixture that bound
  tooling before copying its writer setup.

## Actual checks and outcomes

The archive was safely inspected/extracted into `/tmp/fgu-kit-review-mhp02it4`:
53 entries, 824,763 expanded bytes, CRC checks successful, no traversal,
symlink, encryption or normalized duplicate entries.

The kit's content-only fingerprint helper matched the selected digest. It
reported CONTENT_VERIFIED_ONLY, not task approval or runtime acceptance.

All workload commands below used the existing `supervisor.run` carrier with
60-second step, 90-second run and installation bounds, 1 MiB capture, and existing
finite cleanup limits. An outer 130-second shell timeout bounded the carrier.
Every observed run registered, stopped, completed capture and released healthily.
All identities were disposable fixtures; no live ID was allocated.

| Check | Observed outcome |
|---|---|
| `python3 -B scripts/failure_gate/tests_unified_contract.py` first run | 6 tests, 1 syntax error; exit 1; `/tmp/fgu-maintenance-iz_vn3z0` |
| Same after first syntax repair | 6 tests, 1 remaining syntax error; exit 1; `/tmp/fgu-maintenance-bd95lglm` |
| Same after both syntax repairs | 6 tests, all passed; exit 0; `/tmp/fgu-maintenance-o_i8aeze` |
| `python3 -B scripts/failure_gate/tests.py StoreTests RegressionGuardSnapshotTests GateTests` | Legacy main ignored filters and ran all 77 tests; 9 errors; exit 1; `/tmp/fgu-legacy-maintenance-_zxbu6r3` |
| Explicit unittest loader: HandoffInspectorTests plus GateTests.test_guarded_interactive_install_rejects_stale_completion_evidence | 12 tests, 6 remaining row-conversion errors; exit 1; `/tmp/fgu-repair-maintenance-65cy19jb` |
| Same filtered loader after final repair | 12 tests, all passed; exit 0; `/tmp/fgu-repair-confirm-upclzksj` |

The successful preparation tests cover exact core/reference identity, each
normative file's tampering, a manifest's inability to choose its own revision,
read-only inspection without creating a coordinator, exact archived bytes and
Gate-suite parseability. Existing affected fixtures cover truthful completion
  readback, stale evidence and fixture tooling binding. They do not establish
  Unified lifecycle correctness. The earlier failed 77-case run is retained as
  failed history; a subsequent genuine full-suite PASS is recorded below.
Temporary raw logs may disappear; no raw logs were committed.

## Workload decision and registration

The owner selected “Preserve existing workloads and limits (recommended)” in
the conversation. The following mapping is now registered in
`docs/validation/unified-policy.json`, with ordinaryReady=false:

| Unified tier | Existing workload to preserve | Coverage / availability |
|---|---|---|
| test-fast | Existing static: `pnpm typecheck` | Non-governing documentation only; preserve exclusion of governing docs/source |
| test-standard | Existing standard: `pnpm typecheck`, `pnpm test`, `python3 -B scripts/failure_gate/tests.py` | Application/tests/material contract work |
| test-standard-plus | None currently registered | Unavailable, not an empty passing tier |
| test-heavy | None currently registered | Unavailable, not an empty passing tier |

All existing policy maxima are retained byte-for-value. Scope restrictions are
retained, not inferred from the new tier names. No further workload approval is
being requested for this unchanged mapping.

## Staged lifecycle adapter delivery

`scripts/failure_gate/unified.py` reuses the existing Store, permanent allocator
numbering, journal, shared writer lock, Gate execution engine and watchdog.
It does not create a parallel ledger or inherit legacy interactive approval,
bootstrap, activation or completion methods. New ordinary readiness is checked
before opening the coordinator; production readiness remains false.

Implemented paths:
- Read-only complete unadmitted draft preparation, including baseline and
  intended-tier sections and first-action admission instructions.
- Transactional retry association and reservation, followed by plan publication
  and sealing. An interrupted publication consumes its reservation and resumes
  the same identity.
- Seal history in decisions, guarded amendments with expected revision, and
  rejection of historical identities rather than automatic rebinding.
- Per-record contract snapshot and plan digest, current policy/workload and
  baseline agreement, wrong-tier rejection and shared-resource exclusion.
- Supervised bound execution with additional affected-path before/after identity
  (the legacy broad snapshot did not cover arbitrary root documentation files).
- Completion tied to the current seal, exact tier/policy, complete step evidence,
  unchanged logs and current source/affected paths. No custom native evidence.
- Provisioning, amendment and constructor journal checks share the execution
  writer lock under the policy queue budget. They cannot enter the preflight-to-
  dispatch gap or fall back to a longer nested constructor wait.
- Sealed plans have their own admitted rendering with task ID, revision, bound
  command and amendment requirement. The original unadmitted draft is preserved.
- The existing registered Gate test command now includes the new lifecycle and
  package-preservation suites, without changing its command or production limits.

Public CLI routes are listed in replit.md. `tests_unified.py` exercises the actual
exported adapter and CLI admission using isolated fixture policies/coordinators.
It never enables the production readiness policy.

New baseline catalog structure is `docs/validation/failure-baseline.json`.
It has no invented entries. Exact catalog/declaration validation and evidence
classification are implemented in `unified_baselines.py`. Active explicitly
ignored records must match suite, test and complete diagnostic signature;
owned repairs never become ignores. Raw failure evidence and repair rows remain.
Successful current full-workload evidence records a separate repair disposition,
not deletion or rewriting of earlier failures.

Supported signatures cover named exit-command checks and complete recognizable
Python unittest failure reports. Inactive, ambiguous, mismatched, malformed and
unrecognized reports remain non-PASS. Node per-test failure extraction is not yet
supported for ignore classification; a failed Node workload cannot be passed by
summarizing or ignoring an entire suite. No new baseline entries were inferred
from a retry.

### Additional bounded lifecycle checks

Same existing supervisor and 60/90-second outer maintenance limits as above:

| Run directory | Actual result |
|---|---|
| `/tmp/fgu-lifecycle-vq6wp19k` | 29 tests (imported legacy TestCase also discovered); 1 error/1 failure from fixture budget below inherited runner cleanup margin |
| `/tmp/fgu-lifecycle-9c_7dlkp` | 7 tests, 2 errors: inherited legacy binding dependency exposed |
| `/tmp/fgu-lifecycle-cpmalykt` | 7 tests, 1 failure: arbitrary root affected file absent from inherited snapshot |
| `/tmp/fgu-lifecycle-vafile12` | 8 tests passed after standalone adapter binding, explicit affected-target identity and concurrent retry coverage |
| `/tmp/fgu-lifecycle-final-yabxp14e` | 11 tests passed, exit 0, healthy cleanup and complete capture |

Final 11 cover read-only drafts; retry identity; interrupted publication;
concurrent same-key reservations; wrong tier; failed amendment preservation;
stale amended context and seal history; old identity preservation; real fixture
dispatch and stale-result rejection; completion without native evidence;
readiness denial before coordinator creation; unchanged production workloads and
limits; CLI admission and core-reference drift; and explicit nonempty-baseline
malformation denial without identity consumption.

The first fixture used too little time for the existing runner's cleanup reserve;
its correction changed fixture limits only. Production limits were never raised.
The final result is lifecycle maintenance acceptance in disposable fixtures,
NOT application-tier PASS, ordinary-host acceptance or normal-restart acceptance.

### Final integration and compatibility observations

These later checks used the same supported supervisor with explicit 90-second
step / 120-second run and installation caps, 2 MiB capture and a 150-second outer
timeout. These are finite maintenance-carrier bounds, not changes to production
tier limits. Capture completed and workers released healthily in each case.

| Run directory | Command / observed result |
|---|---|
| `/tmp/fgu-baseline-maintenance-w2ixm48d` | 15 lifecycle tests, 2 fixture errors from binding a method before replacing the fixture instance |
| `/tmp/fgu-baseline-final-4mttu1kd` | 15 lifecycle tests, 1 baseline evidence error from tuple/list JSON roundtrip comparison |
| `/tmp/fgu-final-maintenance-vkc1iq4m` | Explicit unittest loader for `tests_unified` and `tests_unified_contract`: 21 passed |
| `/tmp/fgu-compatibility-94oa22ci` | `python3 -B scripts/failure_gate/tests.py`: all original 77 passed. Then `node --test scripts/test/failure-gate-core-definition.test.mjs scripts/test/failure-gate-core6-source.test.mjs scripts/test/failure-gate-reimplementation-source.test.mjs`: 132 tests, 101 passed / 31 failed |
| `/tmp/fgu-core-compatibility-3m_idx_d` | Core source check after correcting fixed-row lookup: 30 failed on stale `STAGE_ORDER_OR_ADVANCEMENT` expectations; not relabelled as accepted |
| `/tmp/fgu-integrated-maintenance-d9m83qdq` | Existing Gate command with new suites: 99 ran; 98 passed / 1 queue-contention fixture error. This surfaced constructor journal checking using the old default wait rather than the requested outer queue budget |
| `/tmp/fgu-final-affected-vw9mo9ah` | After the queue-budget fix, explicit loader for all affected Unified/package suites: 22 passed, including the contention regression |

The final affected check verifies the repaired queue path as well as the other
21 cases. The unaffected original 77-case evidence remains valid. No claim is
made that the failed 99-case invocation itself passed, or that the historical
Node checks passed.

Historical source-check failures are not missing Unified native approval. The
Core checker had read fixed rows from the manifest instead of the actual matrix;
correcting its read exposed stale stage-order assertions. Its stored backlog,
matrix, review records and grants were not rewritten. Reimplementation
preservation assertions also expect old companion-skill hashes that already
differ from current source; those unrelated skills and original recorded hashes
were not rewritten to make historical checks green.

Final read-only live coordinator observation remained: schema 1, governance
STAGED, allocation live, exactly one task / high-water 1, four finished and two
recovered runs, all recovery_required=0. No live IDs, approvals or results were
allocated, rebound, completed or relabelled by this maintenance.

## Remaining migration work

This migration is **INCOMPLETE**, not runtime-ready.

- Ordinary host/task-environment and normal-restart acceptance is NOT OBSERVED.
  The source readiness flag remains false; no reviewer, receipt or new approval
  service is a substitute. Do not enable it merely because fixture checks passed.
- Historical source compatibility is not globally green: preserve the failing
  observations above. Do not launch the superseded Core series, waive its old
  review obligations, alter companion skills or rewrite original records simply
  to make historical assertions pass.
- A Node failure requiring baseline-ignore treatment needs unambiguous exact
  per-test evidence support; current unsupported failures correctly remain blocked.
- Observe ordinary-task environment and normal-restart acceptance without rebooting
  the live host. Neither has been observed; fixture restarts are not substitutes.

No application behavior/data, database, deployment, remote CI policy, mirrors,
shared library or live ledger records were changed. No tier workload or budget
was changed. Regression Guard and writer/containment controls remain in place.

## Recovery

Use the source archive and normal supported source/config recovery as a coherent
set. The pre-migration test suite contains documented syntax defects; do not
mistake byte restoration for a working suite. Never restore/rewind the live
coordinator, delete IDs, erase reservations, rewrite seals or relabel historical
results. No source rollback or state restore was performed.
