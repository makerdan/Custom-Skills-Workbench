# Cancel conversation setup — delivery handoff

## Context

- Native task: 209. Local identity: FG-00000006, admitted revision 2. Scope: add a secondary Cancel control only to the new-conversation setup form, preserving Start and saved-conversation controls.
- Unified contract: `1c473ac807c45b104d7ca36fd94163ae3d0d4d4e97dbb5dd71bc8a81b98a6736`. Regression Guard selected package identity: `1e19c766f4eb453d7a123df93a10ea43925dc520a10f6fa078b9143d1d2bf4a3`.
- Classification: material change to the existing conversation-setup workflow. Normal guard declared in the sealed plan. Baseline catalog has no records. Initial revision 1 run failed at the plan checker because the test-location field included descriptive text after its file path; supported amendment resealed revision 2 before re-dispatch. No product failure was ignored.
- Delivered target: `artifacts/skills-workbench/src/App.tsx` and `artifacts/skills-workbench/src/components/SkillsCardQueryFlow.test.tsx`; implementation/test diff SHA-256 `46701f6181e3034c937273e1cd64f3f5dbe5b162722e6ffc706be02e444d2f21`.
- Assigned tier: `test-standard`, defined in `docs/validation/unified-policy.json`; supported invocation: `python3 -B scripts/failure_gate/cli.py unified-run --task FG-00000006 --plan .local/tasks/FG-00000006.unified.json --tier test-standard`.

## Requirement map

| Label | Expected outcome | Planned guard | Actual delivery and evidence | Disposition |
| --- | --- | --- | --- | --- |
| R1 | Leaving empty or filled `/ask`, including skill-prefilled setup, returns to Skills without validation, submission, or creation; ordinary Start remains functional. | Routed App Cancel and Start cases in `SkillsCardQueryFlow.test.tsx`, asserting destination, no creation POST or invalid event, and a successful Start POST. | Cancel is a `type="button"` secondary action that explicitly navigates to `/skills`. Routed App test opens empty setup, then filled skill-prefilled setup and clicks Cancel, checking Skills at `/skills`, no invalid event on empty form and zero creation POSTs; a valid Start sends one POST and navigates to the new conversation. Supervised run `dbe96f40-7f98-4876-bbfd-574adf278e09` on admitted revision 2: typecheck PASSED, package tests PASSED (workbench Vitest: 4 files, 29 tests), gate tests PASSED; assessment PASSED. | Delivered. |

Separate read-only verification: not selected. Local gate result and native task completion are separate actions; this handoff claims no independent review or production activation.
