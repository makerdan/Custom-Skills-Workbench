# Paired orchestration patch: blocked outcome

## Scope and outcome

The exact attachment read was
`attached_assets/revision-with-temporary-plan-drafts_1791692853511.patch`.
The earlier attachment ending in `1791689929772.patch` was not used.
The complete authoritative task plan is preserved in
`docs/paired-orchestration-patch-plan.md`, outside `.local/`.

Outcome: **BLOCKED; patch not applied.** All five target files were left unchanged.
The findings below come from reading the attachment and complete current target
sources, not from a patch dry-run, test, or validation command.
Hunk identifiers refer to the supplied patch; current-source line numbers refer
to the source read during this task.

## Conflicts

### `.agents/skills/paired-task-orchestration/SKILL.md`

Hunk `@@ -97,22 +97,40 @@` expects:

```text
## Failure Gate v4: deliverable locations and limited planner exception
```

Current line 100 instead contains:

```text
## Deliverable locations and temporary plan drafts
```

The hunk's expected old policy begins:

```text
Use this exception only for paired task planning/handoff of a Failure Gate v4 series.
```

That paragraph is absent. Current lines 108–112 instead state:

```text
For paired-task planning/handoff, temporary plan drafts may start in .local/ when
it is the session's only writable location or the actual host requires that path.
The draft may temporarily be the only copy; no durable copy is required before
drafting. This narrow exception applies only to temporary plan payloads, not to
other deliverables or canonical skill sources, and requires all six conditions:
```

The expected six old conditions also differ from current lines 114–119:
the patch expects proof of a host staging requirement, preservation before
staging, disposable transport/runtime treatment, staged-copy comparison followed
by persisted-plan/dependency readback, tracked staging evidence, and no additional
execution authority. The current conditions allow local-only drafting,
authoritative persistence before reliance rather than before draft creation,
disposable drafting/transport treatment, persisted-plan comparison, a durable
mapping with pending-transfer reporting, and explicitly no additional task-creation
authority.

The expected old blocker paragraph starts
`If the required staging workflow cannot preserve the authoritative deliverable outside .local/`;
current lines 121–126 instead start
`If durable persistence or complete readback is unavailable, retain the draft and`
and allow draft preparation to be complete while handoff remains blocked.
The final expected old paragraph starts `A temporary staging path is not a Failure Gate plan/ID binding`;
current lines 128–133 instead start `A temporary path is not an authorization registry or completion evidence. Where`.
This is a different baseline, not a line-offset-only change.

### `.agents/skills/paired-task-orchestration/references/acceptance-and-confirmation.md`

Hunk `@@ -64,8 +64,15 @@` expects to remove:

```text
- Tracked backlog/checkpoints are outside `.local/`, are not authorization
  registries, and do not claim clone-wide exclusion without shared host coordination.
```

Current lines 67–72 instead contain:

```text
- Tracked backlog/checkpoints and required repository deliverables are outside
  `.local/`, are not authorization registries, and do not claim clone-wide exclusion
  without shared host coordination. Temporary plan drafts may initially be the
  only copy under the narrow local-only/required-path exception; execution and
  acceptance still require full durable authoritative persistence/readback,
  actual dependencies/bindings, and any contract-required tracked plan copy.
```

Hunk `@@ -92,6 +99,9 @@` expects the `Routine programming` row to be
immediately followed by `Material exception`. Current lines 99–100 intervene:

```text
| Local-only draft | Temporary plan preparation may finish without a prior durable copy; authoritative handoff, execution and acceptance wait for complete durable persistence/readback and all required tracked-copy gates |
| Other deliverables | Temporary plan staging does not permit `.local/` canonical skills, code, reports, checkpoints, or durable evidence |
```

The first row contradicts the supplied insertion's prohibition on initial
local-only drafting and requirement for prior tracked-copy preservation.
The second row would also duplicate the newly inserted `Other deliverables` row.

### `.agents/skills/paired-task-orchestration/references/series-state-and-handoff.md`

Hunk `@@ -74,6 +74,17 @@` expects `original evidence remain authoritative.`,
a blank line, then `A tracked file checkpoint can support serialized invocation-driven planning,`.
Current lines 77–84 intervene:

```text
Temporary plan payloads may originate in `.local/` under the entry point's narrow
local-only/required-path exception. They may be the only copy while drafting, but
are not durable series state or authority. Before execution or acceptance relies
on a plan, require complete authoritative persistence and readback through the
approved durable task-record or tracked repository route. A contract-required
tracked copy, backlog, checkpoint, manifest, report, and other repository
deliverables retain their tracked-location and delivery gates. Missing transfer
blocks the affected handoff or dependent claim, not honest draft preparation.
```

These passages contradict the proposed submission-only insertion. Matching the
preceding insertion anchor alone would not make the hunk safe to apply.

### `.agents/skills/paired-task-orchestration/references/host-hook-contract.md`

Hunk `@@ -16,6 +16,14 @@` expects the authority paragraph ending
`not authorize the hook, polling, task execution, or automatic enablement.`,
a blank line, then `## 1. What can actually be installed first`.
Current lines 20–24 intervene:

```text
The entry point's temporary-plan exception may support drafting in a local-only
session. It supplies neither a durable controller record nor a deployed hook,
and cannot satisfy execution, acceptance, delivery, or enablement gates until the
complete authoritative plan has been durably persisted and read back. Hook code,
configuration, reports, and runtime evidence are not temporary plan drafts.
```

This permits local-only drafting and would contradict the supplied insertion's
submission-copy-only limitation and prior tracked-plan preservation requirement.

### `scripts/test/paired-planner-staging-source.test.mjs`

All three supplied hunks use a different baseline:

- `@@ -20,7 +20,7 @@` expects the heading string
  `"## Failure Gate v4: deliverable locations and limited planner exception"`;
  current line 23 has `"## Deliverable locations and temporary plan drafts"`.
- `@@ -31,30 +31,25 @@` expects the first test named
  `planner staging is limited to Failure Gate v4 paired planning and handoff`
  and its unnormalized old-policy assertions. Current lines 34–41 instead define
  `local-only staging is limited to temporary paired-task plan payloads`,
  normalize the section, and explicitly assert
  `The draft may temporarily be the only copy; no durable copy is required before drafting.`
  The second test's title matches the old title, but its six expected strings
  at current lines 46–51 assert the current drafting policy, not the patch's
  expected removed staging-policy strings. In particular, the old first condition
  starts `1. Establish the requirement from the actual interface`;
  current line 46 starts `1. Establish the local-only write restriction or required path`.
  The old second condition starts `2. Before staging an Agent-authored payload`;
  current line 47 starts `2. Treat the temporary plan as an undelivered draft`.
- `@@ -67,23 +62,13 @@` expects an unnormalized section and three multiline
  assertions for the old staging blocker, silent-broadening prohibition, and
  host-staging capability disclaimer. Current lines 63–71 already normalize
  the section and instead assert draft retention, completed draft preparation
  with blocked handoff, no replacement task, the higher-priority prohibition,
  and `Skill authorship proves no host capability.`

## Unperformed work and next action

No target edits, manual conflict resolution, fuzzy application, three-way merge,
patch rewrite, or partial application were performed. The requested test-source
update remains unresolved and is not regression coverage delivered by this task.

**Checks were not run.** No tests, builds, lint, typechecking, plan guards,
validation runners, patch dry-run/check commands, remote CI, or delegated checks
were executed. These are source-context conflicts, not test failures or passing
test evidence. No Failure Gate ID, tier, approval, grant, or passing result is
supplied or invented.

No mirror was refreshed or skill published. No hook or series was initialized,
no enforcement was activated, and no additional or follow-up tasks were created.

Smallest next action: obtain a patch rebased **by its author** onto the current
five target files, including replacement of the existing contradictory
draft-policy passages. Do not translate the supplied patch onto this baseline.
