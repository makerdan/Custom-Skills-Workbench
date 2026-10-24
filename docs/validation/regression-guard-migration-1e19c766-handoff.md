# Regression Guard migration — source delivery, acceptance blocked

## Scope and revision binding

Target: original Custom Skills Workbench only. Authority for preparation is the
owner's attached request and the kit's `projects/Custom-Skills-Workbench.md`.
This is not the unrelated Private Text Notes task. No new task ID was allocated.
Separate verification: **not selected**. No independent reviewer is required here.

Selected normative contract:
`1e19c766f4eb453d7a123df93a10ea43925dc520a10f6fa078b9143d1d2bf4a3`.
This identifies SKILL.md and both normative references, not merely the core file.

Source comparison base: Git revision `8ab900d`. The scoped source diff at handoff,
excluding this report, has SHA-256
`c6806b42d1c43f99b0a95c2012ebdf4f1761499e9f46dd0f37eefe4a4cd0556a`.
It covers the canonical package, archive, root package/guidance, checker and
contract module, Gate source/tests, and the four changed JavaScript test files.
Later edits invalidate this snapshot reference. This report is not an admission,
seal, approval, validation receipt, or successful completion record.

## Actual delivery

- Installed all six supplied package files under `.agents/skills/regression-guard/`.
- Archived the exact old single-file definition at
  `docs/validation/archive/regression-guard/99b8edc59eeac835/SKILL.md`, with metadata.
  Original SHA-256:
  `99b8edc59eeac835656b1098402d18b53525163fd763e18f832c6ebda2f91285`.
- Added an independently selected full-contract pin in
  `scripts/regression-guard-contract.mjs`; the checker verifies it before checking plans.
- Added normative files, package manifest, and the contract helper to the Gate's
  execution-definition snapshot. No stored installation binding was renewed.
- Removed checker stub-writing modes and root validation-time mutation.
  `test` and `typecheck` still call the root checker; `build` calls typecheck.
- Updated `replit.md`: announcement before publication, metadata is communication
  rather than classification proof, Agent semantic assessment remains necessary.
- Rejected claimed deferrals without pretending text supplies commitment evidence.
- Adapted two historical source-test loaders to use the archived old bytes.
  Their historical manifests and assertions remain unchanged.

## Classification and coverage map

This is material enforcement/reliability work, requiring normal regression
coverage. It is not self-satisfying merely because tests accompany it. No N/A or
accepted deferral is claimed. All authored tests below are **NOT RUN**.

| Requirement / failure mode | Actual guard and assertion | Disposition |
|---|---|---|
| Reference changes escape a core-only pin | `scripts/test/regression-guard-contract.test.mjs`: mutate reference bytes; verification must throw. Manifest-only edits cannot select another digest. | Authored, unverified |
| Gate snapshot omits the selected package/helper | `scripts/failure_gate/tests.py`, `RegressionGuardSnapshotTests`: assert normative paths/digest and reject reference drift; source explicitly includes helper path. | Authored; test-file baseline break also blocks execution |
| Validation rewrites an admitted or unrelated plan | `scripts/test/check-regression-guard.test.mjs`: invalid scoped plan bytes remain unchanged; unrelated bytes remain unchanged; retired flags fail; no writer path; root command is read-only. | Authored, unverified; no claim of lifecycle admission coverage |
| Metadata suppresses a present invalid declaration | Same checker tests: not-applicable plus placeholder declaration must fail; titles do not classify. | Authored, unverified; semantic scope remains Agent-assessed |
| Text invents an accepted deferral | Same checker tests: numeric accepted-task text is rejected with unsupported-route diagnostic. | Authored, unverified |
| Existing declaration forms and layer constraints break | Existing normal/N/A/self-satisfying, malformed, ordering, scoped-path and affected-layer fixtures retained. | Unverified; structural acceptance is not proof of meaningful assertions |
| Historical source evidence changes with live definition | Core6 and reimplementation source-test loaders resolve former Guard input to exact archived bytes. | Source inspected; tests not run |
| Historical task policy and new-contract dispatch are confused | No authoritative per-record revision/amendment route was established. No old plans/seals were edited. | Integration incomplete; do not claim new-contract admission readiness |

## Observed checks — not runtime acceptance

1. Attached ZIP inspection: 77 members, 808,999 expanded bytes; CRC/path checks
   found no unsafe or duplicate paths, symlinks, or encryption.
2. Kit fingerprint helper, before installation: selected digest matched.
3. Installed-package fingerprint helper:
   `node /tmp/rg-kit-review-20261024/regression-guard-migration-kit/tools/contract-fingerprint.mjs .agents/skills/regression-guard`
   returned `CONTENT_VERIFIED_ONLY`, the selected digest, and
   `nativeAuthorizationObserved: false`.
4. `sha256sum` of the archived old file matched the original hash above.
5. Read-only source comparison showed a pre-existing unfinished
   `write_text(json.dumps({` immediately followed by another `def setUp` in
   `scripts/failure_gate/tests.py`, also present at comparison base `8ab900d`.
   This is a source observation, not a test result or permission to ignore it.

No project tests, typechecks, builds, package-helper tests, Gate operations,
browser tests or runtime acceptance checks were executed. Protected coordinator
storage was not opened. No baseline/result record was changed.

## Remaining blockers and safe continuation

- A current operation-specific bounded standard-tier maintenance authorization
  and supported invocation have not been established. Existing staged governance
  and prior installation allowances do not establish remaining budget.
  Do not run checks or renew bindings by borrowing historical authority.
- The pre-existing Gate test-file syntax break needs an explicitly scoped repair
  before that suite can provide evidence. It was not repaired as unrelated scope.
- Per-record historical/new revision selection and amendment/dispatch integration
  remain unresolved. The checker pin and global snapshot do not supply that mapping.
  Do not feed historical records to current-only admission rules, relabel them, or
  block unrelated work because their mapping is unknown.
- Failed-amendment preservation, stale dispatch context, authoritative historical
  revision isolation, semantic mixed-scope examples, and every lifecycle caller
  do not yet have demonstrated integration coverage. No draft repair is supported;
  mutation was removed rather than asserting an unverified draft-status route.
- Router catalog freshness was not silently rewritten. Its historical metadata
  is not authority for the newly selected Guard.

Continue this migration in place when the supported maintenance route is resolved;
do not replace missing evidence with owner-supplied original receipts, a second
ledger, native admission machinery, or an independent verifier task.

## Preservation and rollback

No product/data, database, deployment, remote CI, runtime mirror, shared library,
IDs, reservations, tombstones, sealed plans, historical results or baselines were
changed. No Core-to-Unified migration, tier-workload change or store cutover occurred.

Recovery must use supported source/config recovery with owner selection. Restore
the related package, checker/helper, root caller/guidance and Gate snapshot wiring
as a coherent set; restoring SKILL.md alone would conflict with the full-contract
pin. Retain the archive and this delivery record. Never delete consumed identities,
rewrite historical evidence, reseal plans, or switch a task's governing revision
silently. No rollback was performed.
