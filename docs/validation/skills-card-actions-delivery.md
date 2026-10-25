# Skills card actions — delivery map

## Context

- Local identity: `FG-00000005`, admitted revision 2, bound `test-standard`.
- Native association: 203. Scope and guard: `docs/validation/task-plans/skills-card-actions.json`; authoritative seal: `.local/tasks/FG-00000005.unified.json`.
- Governing Unified contract: `cc3b6bf33682701a17e89288bc1afe64d6440ac7856d0b5d6eb1ba5a2dfff15c`.
- Regression Guard: canonical `.agents/skills/regression-guard/`, normal declaration; qualifying existing behavior, authorization and data integrity changes. Separate independent verification not selected.
- Baseline schema 1, no records. No inherited task waivers.
- Revision 2 replaces directory entries with exact affected file paths for the runner's file snapshot. Scope, requirements, tier and authorization are unchanged; no tests ran before this correction.

## Observations and scope limits

The initial served `/skills` narrow-width screenshot loaded the signed-out page, with no runtime error. It did **not** reproduce an authenticated card failure. Source inspection found existing handlers, not missing implementation: while editing, collapsing unmounts the editor but retains `editing=true`, disabling the only Edit trigger. The previous header also used a nonshrinking actions row beside a shrinking header; layout risk was not claimed as an observed authenticated preview failure.

The implementation makes the Edit trigger reopen/focus the existing draft, separates wrapping actions from the full-width header, and stacks detail content within the card width. It uses native buttons for pointer/Enter/Space semantics, matching region visibility, arrow rotation and expanded state.

Deletion is one PostgreSQL owner-and-ID-scoped DELETE with existing foreign-key cascades, not sequential application deletes. No storage deletion is called. The confirmation explains versions, conversations/history, listing and unlisted links, irreversible effects and deferred archive cleanup. A synchronous per-card lock covers edits, publication, version upload, share changes and deletion; pending controls are disabled. Cancellation does not mutate. Failed deletion keeps the dialog/card for retry.

## Requirement map

| Label | Required outcome | Delivered guard / responsible boundary | Evidence and remaining limitations |
|---|---|---|---|
| R1 | Matching expansion, arrow/aria state, pointer/keyboard, list/grid/narrow | `SkillsLibraryFlow.test.tsx`: matching region toggle plus arrow-target clicks, switching cards/layouts. `SkillsCardQueryFlow.test.tsx`: real generated hooks/query lifecycle and reopen after collapse. Native button keyboard semantics; responsive full-width toggle and wrapping actions. | Bound workload and served interaction results are recorded below through their retained result references. DOM tests do not prove actual pixel hit targets or native browser keyboard activation. |
| R2 | Correct populated/focused editor, both-field persistence, cancel/failed edits | `SkillsLibraryFlow.test.tsx`: whitespace, rejected save, cancel and retained collapsed draft/focus. `SkillsCardQueryFlow.test.tsx`: both-field save, generated HTTP hooks, refetch and remount against stateful HTTP fixture. `routes.test.ts`: actual router PATCH then fresh list reads persisted values. | HTTP UI fixture is not the real database. API harness tests the responsible persistence consumer, not physical PostgreSQL durability. Served reload testing complements these boundaries. |
| R3 | Named confirmation, zero-request cancel, chosen ID once, pending/error/retry, remove state/count | `SkillsLibraryFlow.test.tsx`: confirmation effects, cancel, rejection/retry, held mutation duplicate/conflict prevention and unrelated cards/count. `SkillsCardQueryFlow.test.tsx`: generated DELETE and refetch/remount do not resurrect removed card. Existing upload-draft tests remain intact. | Client cancellation precedes removal/invalidation of skill/summary/gallery/history/version/share caches. Served checks cover actual dialog and reload behavior. |
| R4 | Ownership, indistinguishable missing/non-owned, atomic cascades, unavailable shares, other owner/archive intact | `routes.test.ts`: anonymous/malformed/missing/non-owned/success; valid shared metadata/download before deletion, both unavailable afterward; fresh owner/other-owner lists. `support/cascade-fixture.ts`: SQLite FK engine derives production Drizzle FK edges/actions; injected child-delete abort rolls back whole statement. Still-referenced archive retention test. | Fixture proves relational cascade/statement rollback behavior, not PostgreSQL type/planner/concurrency behavior. Production schema itself is unchanged. No live user records are deleted for this test. |

## Validation and served evidence

The first bound run (`0f422b4a-8066-4416-aa5b-abb842114106`) passed typecheck, API Node tests (114), scripts tests (227), Workbench Node tests (45), and Gate tests, but failed one Workbench Vitest upload-draft test (22 passed). This was treated as a regression, not a baseline: validation-only missing-ZIP submission briefly acquired the new mutation lock and suppressed an immediate retry. The missing-ZIP path now performs its existing validation without acquiring the mutation lock. No unguarded isolation/retry route was used.

The second bound run (`578fe057-e31a-4a2e-9d13-9aa2da617623`) passed every step, including all 23 Workbench Vitest tests. The single authenticated served pass then verified R1-R3 at desktop and 390px: native Enter/Space, matching details/arrow/aria state, correct editor values and focus after collapse/switch, both fields persisted after reload, explicit cancellation, preserved version-upload draft, zero-request delete cancellation, injected 500 recovery, held-request pending controls, intended deletion/count/reload and unrelated-card preservation. Formerly valid share metadata/download both returned 404; Overview and Conversations did not resurrect the item. Only fresh tester-owned skills were deleted; both fixtures were cleaned up.

Browser observations: `1asy4k` / `omz01b` keyboard toggle; `sx6kkh` reopened focused draft; `dzz62u` retryable error; `65jdlg` pending protection; `2o4fgz` revoked page; `cx80au` / `5h2nym` refreshed overview/history. Full tester text: `/tmp/task-203-evidence.txt` (ephemeral); task-session browser evidence is retained with the tester result.

The browser found a narrow-screen unlisted panel clipping at the left edge (`k1duy0`). The panel now stays in normal card flow, with bounded width, rather than absolute right-edge positioning. A DOM regression assertion checks normal positioning and maximum width; this simple layout correction is confirmed through code/DOM coverage, not a second browser pass. A final bound run measures this last change. No authenticated pre-change served reproduction is claimed.

Required invocation: `python3 -B scripts/failure_gate/cli.py unified-run --task FG-00000005 --plan .local/tasks/FG-00000005.unified.json --tier test-standard`.

The revision-bound retained coordinator result for that identity records the actual typecheck, root tests and Gate tests, source snapshot, statuses and failures. This document is intentionally written before validation to avoid changing the measured source snapshot afterward. Its existence is not a PASS claim. Final observed outcomes and served interaction evidence are reported in the executor handoff and retained local delivery record, without rewriting the sealed plan.
