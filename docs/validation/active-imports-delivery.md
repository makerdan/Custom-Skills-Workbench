# Active batch import visibility delivery

## Context

- Assignment: Keep Active Imports Visible (191); scope and Regression Guard declaration in `.local/tasks/task-191.md`, unchanged.
- Classification: material lifecycle bug fix. Header controls previously unmounted an importer while its requests continued.
- Canonical Regression Guard: `.agents/skills/regression-guard/`, including its enforcement and delivery-handoff references.
- Preflight inspected the task declaration, current parent/child implementation, package validation commands, baseline catalog and current Unified policy. The catalog contains no records. Ordinary Unified readiness is disabled; no local identity, tier binding or Unified PASS is claimed. Existing cooperative writer-wrapper validation was used.
- Scope remains page-level import/create controls. Route changes, cancellation, resumability and rollback are not implemented.
- Delivered target: `App.tsx`, `BatchSkillImport.tsx` and the new `components/BatchSkillImport.test.tsx` in `artifacts/skills-workbench/src`.
- No separate read-only verifier was selected.

## Requirement map

| Requirement | Planned guard | Delivered assertion and result | Disposition |
| --- | --- | --- | --- |
| Pending row analysis cannot be hidden/replaced by header controls | Deferred operation with real parent controls | Parameterized analysis success/failure cases retain the identical panel node and pending label after clicking header, empty-library and internal close controls; no create form appears | Delivered |
| Bulk analysis stays visible until all rows settle | Active analysis transition coverage | Two deferred analyses: after one settles, progress reports 1 of 2 complete and controls remain disabled until the last settles | Delivered |
| Import progress remains visible through upload and save; final feedback survives | Deferred upload with real parent controls | Parameterized import success/failure cases retain the same panel at 66% upload and 88% save progress; assert final saved/failed counts and failure text before closing | Delivered |
| Idle close and new-skill actions still work | Idle transitions after settlement | Analysis cases open the create form after settlement; import and bulk cases close from the header; idle case exercises both importer close buttons and header toggling | Delivered |

## Observed validation

- `timeout 180 bash scripts/failure_gate/run_pnpm.sh --filter @workspace/skills-workbench run test`: PASS, 45 Node tests and 12 Vitest tests, including six new regression cases.
- First test run failed because the test queried the exact accessible label `Description`, which includes optional-label copy. Corrected the selector to the existing row-specific test ID; the complete suite above passed afterward.
- `timeout 120 bash scripts/failure_gate/run_pnpm.sh --filter @workspace/skills-workbench run typecheck`: wrapper queue expired on the nested writer invocation; no compiler outcome from that attempt.
- From `artifacts/skills-workbench`: `timeout 120 python3 -B ../../scripts/failure_gate/run_writer.py -- ../../node_modules/.bin/tsc -p tsconfig.json --noEmit`: PASS, exit 0. This retains the cooperative writer lock while avoiding nested wrappers.
- Restarted `artifacts/skills-workbench: web`; Vite served normally and logs showed no errors.
- Screenshot of `/skills` confirmed the unauthenticated shell loads. It does not exercise the protected importer; actual parent/importer interaction coverage is provided by the component tests above.
- These are scoped application checks, not an admitted Unified tier result or full-repository validation.
