# Task #159: Apply Paired Orchestration Patch

# Apply Paired Orchestration Patch

## What & Why
Apply only the user-supplied patch `attached_assets/revision-with-temporary-plan-drafts_1791692853511.patch` to the canonical paired-task orchestration skill, its three references, and corresponding test source. The patch restricts the location exception to host-required temporary submission copies of already-authored tracked plans. This is a definition/resource revision, not skill installation, series initialization, or enforcement activation.

The user now authorizes creating this single task; the earlier restrictions on checks, publication, enforcement, and additional task creation remain in force. Use canonical sources under `.agents` only. Do not use the similarly named earlier attachment ending in `1791689929772.patch`.

## Done looks like
- If every affected source matches the patch's expected context, all five target files receive exactly the supplied changes, with unrelated content preserved.
- If any target conflicts, report the precise affected file/hunk and expected-versus-observed source, leaving the entire target set unchanged rather than forcing, rebasing, or partially applying it.
- Report whether the patch was applied or blocked and explicitly state that checks were not run. Updated test source is not evidence of passing tests.
- No skills are published, hooks or series initialized, enforcement activated, or additional tasks created.

## Out of scope
- Manual conflict resolution, fuzzy application, three-way merging, rewriting the patch, or translating its intent onto a newer baseline.
- Tests, builds, lint, typechecking, plan guards, validation runners, patch dry-run/check commands, remote CI, or other checks.
- Mirror refresh, skill publication, enforcement/policy changes, task-series advancement, unrelated repairs, or confirmation/verification tasks.

## Steps
1. **Establish source and scope** — Read the exact attachment and five targeted current files without launching checks. Preserve this full authoritative task plan in a tracked repository documentation location outside `.local/`; do not put any final deliverable there.
2. **Identify conflicts** — Inspect the patch's expected contexts against current source and report missing or changed contexts and contradictory existing passages. Planning already found that the skill/test now use “temporary plan drafts” instead of the patch's expected older “limited planner exception”; the references likewise already contain different draft-policy passages, so do not treat insertion context alone as a safe application.
3. **Apply only a clean patch** — If any conflict remains, stop without modifying any of the five targets and give the smallest next action: obtain a patch rebased by its author onto the current source. Only if the entire patch matches exactly, apply all five changes transactionally without force, fuzz, three-way fallback, or extra edits.
4. **Report outcome** — Summarize applied files or exact conflicts and any unperformed work. Do not create follow-up tasks, execute checks, claim validation success, publish anything, or activate enforcement.

## Pre-existing failures to ignore
None authorized. No checks or baseline runs were performed; source-context conflicts are not test failures or ignored baselines.

## Validation
No validation execution is authorized by this task. Do not run checks directly, indirectly, or through delegates. No Failure Gate ID, tier, approval, grant, or passing result is supplied or invented; if governing host policy requires unavailable validation before delivery, report that boundary without bypassing it or running checks.

## Regression Guard
**Covers:** The changed location contract must allow only actual host-required temporary submission copies, never local-only initial drafting or sole authoritative deliverable copies.
**Test location:** scripts/test/paired-planner-staging-source.test.mjs
**What it checks:** The supplied test-source changes assert prior authoritative tracked-plan preservation/readback, all six submission prerequisites, and blocked handoff on missing or mismatched proof, while retaining authority boundaries. Deliver these changes only when the patch applies cleanly; do not execute the test. A conflict leaves the requested source update unresolved rather than falsely covered.

## Relevant files
- `attached_assets/revision-with-temporary-plan-drafts_1791692853511.patch`
- `.agents/skills/paired-task-orchestration/SKILL.md`
- `.agents/skills/paired-task-orchestration/references/acceptance-and-confirmation.md`
- `.agents/skills/paired-task-orchestration/references/series-state-and-handoff.md`
- `.agents/skills/paired-task-orchestration/references/host-hook-contract.md`
- `scripts/test/paired-planner-staging-source.test.mjs`

