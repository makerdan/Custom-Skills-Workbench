---
name: follow-up-tasks
description: Propose reviewable native drafts with Regression Guard coverage; require local admission before execution, preserving dedicated follow-up routes and limits.
---

# Follow-Up Tasks

As you work, identify genuine separate units of work related to the current task
but outside its scope. Do not create extra work merely to fill a suggestion quota.

## Categories and titles

- **`incomplete_scope`**: Original scope intentionally deferred.
- **`next_steps`**: Useful next functionality or unmet needs.
- **`tech_debt`**: Material shortcuts or code-quality issues.
- **`test_gaps`**: Concrete tests outside the current deliverable.
- **`custom_analytics`**: A meaningful website interaction/outcome lacks custom
  instrumentation. Read `project-analytics` before proposing; if unavailable, do
  not propose it. Tell the next Agent to read it before editing.
- **`new_artifact`**: A new web, mobile, slides or video artifact alongside the
  project. Mobile is often the strongest suggestion for a user-facing project
  without a mobile artifact. Check existing artifacts first; do not propose a kind
  already present. Set `artifactKinds: ["web" | "mobile" | "slides" | "video"]`.

Use non-technical, impact-first titles that name concrete value or risk, including
for tech debt and test gaps. Ask whether a non-technical user would understand why
the work matters.

Prefer “Catch [specific regression] before it ships,” “Confirm [critical flow]
still works after [change],” or “Prevent [bad outcome] when [edge case happens].”
Avoid “Add automated tests,” “Improve coverage,” “Refactor better,” or a generic
“Add a dashboard/report/export.” For example, replace “Add server-side validation”
with “Prevent broken records from being saved.”

## Before suggestions are shown: admission checkpoint

The proposal call displays tasks to the user. Perform these checks **before**
calling it, not after approval or Start. Read the project's adopted policies and
their canonical sources; an installed skill alone does not prove adoption.
Where adopted, use `.agents/skills/failure-gate-unified/SKILL.md` and
`.agents/skills/regression-guard/SKILL.md`, not mirrors or historical definitions.
If an adopted contract is unavailable, report that prerequisite; do not silently
disable it. Projects without those policies retain their normal planning rules.

For every ordinary implementation follow-up in an adopting project:

1. **Investigate and classify.** Check current tasks for overlap and inspect enough
   actual code to scope actionable work. Identify every material component, not
   just the title or category. A `test_gaps` label does not make a material repair
   self-satisfying; unrelated additive work cannot exempt changed behavior.
2. **Prepare an unadmitted native draft.** Inspect the baseline catalog and exact
   applicable suite/test/signature records. Mark it `UNADMITTED_NATIVE_DRAFT`;
   prepare a complete plan and one intended adequate registered tier, not yet bound.
   Do not invoke a writing provisioner just to propose work.
   Inspect the tier's actual workload, definition and supported invocation; record
   the coverage rationale. Missing or malformed baseline data is not “None known.”
   An unavailable adequate workload is not permission to choose weaker coverage.
3. **Prepare Regression Guard coverage.** Record the governing revision,
   classification and scope-based rationale. Qualifying work needs exactly one
   `## Regression Guard` section: concrete recurrence, appropriate test/check file
   and case, and observable detecting assertion; or a justified permitted N/A; or
   genuinely pure-test-only self-satisfaction. Wholly excluded work records its
   rationale without forcing a normal section. Review the affected boundary and
   assertion semantically—keywords and file names do not prove coverage.
   Planned tests are not delivered tests. Deferral requires a real committed
   follow-up owning the recurrence and verifiable applicable approval; proposed
   suggestions, pasted references or caller approval claims cannot supply that.
4. **Prepare every candidate.** Supply complete baseline and Validation
   sections, applicable Regression Guard form and revision metadata through the
   supported draft route. Emit the classification announcement before
   publication. Validate candidate declarations without ledger writes. Invalid,
   missing, contradictory, duplicate or placeholder declarations block publication.
   Never rewrite sealed plans or retrofit historical tasks to make admission pass.
5. **Check the dedicated publication capability and complete batch.** Before the
   one-shot call, verify its supported fields and payload limits. No custom
   publication/readback/association or native-approval evidence is required.
   Custom publication intent, exact host readback and a separate association route
   are not prerequisites. Missing custom readback or association integration alone
   does not block publication.
   Every ordinary item must be explicitly a native draft or already admitted;
   every complete payload must fit. Initial publication carries exact complete
   draft scope, baseline, intended tier, guard and first-action admission instructions
   (or complete sealed content, ID, revision/hash and contracts) using
   actual supported fields. Include retrieval context for the required
   requirement-to-delivery handoff. No unsupported fields, truncated contract,
   pointer-only substitute, placeholder task, fabricated native reference or
   fallback to general task creation. Keep the local sealed revision retrievable.
6. **Refuse incomplete publication.** If any intended item lacks required
   draft declarations or the required dedicated host capability, do not call the proposal
   API for that batch. Report the precise blocker in chat, not as a purported
   implementation task. Preserve consumed reservations. Correct candidates before
   the single call; do not spend it on a partial or diagnostic batch.

Failure Gate's authentic owner-directed gate-maintenance exception remains its
own contract. It does not admit ordinary product follow-ups or let a suggestion
authorize gate changes. Clearly distinguish a prerequisite/diagnostic record from
an admitted implementation task.

## Dedicated proposal route and limits

Before marking an assigned task complete, propose **up to 3** highest-impact
follow-ups in **one** `proposeFollowUpTasks` call—not `bulkCreateProjectTasks` or
`createProjectTask`. Preserve its automatic current-task parent linkage. Each item
needs a clear title, complete description and required `category`, with relevant
paths and enough context for another Agent to work independently.

Do not propose overlapping tasks, trivial work, current-scope work or Agent
housekeeping such as updating instructions, comments or documentation; handle
housekeeping inline. If the assignment already lists downstream dependent tasks,
skip the proposal call entirely.

The API is **one-shot per assigned project task**, not per turn, feature or
`markTaskComplete` cycle. Never repeat it after uncertain or partial outcomes.
Retain observed attempts and reconcile uncertainty using available platform
capabilities; unresolved outcomes are not success and do not justify another
create. Preserve parent/category and duplicate-avoidance constraints. Do not
reseal or treat creation as authorization. There is no custom association,
readback or approval ceremony. Ordinary task approval authorizes the Agent,
who remains responsible for cancellation and scope changes; local guards do not
independently authenticate native state or intercept platform actions.

Do not manufacture host support with environment flags, fixture results or a
general creation adapter. Use only actual supported host capabilities; this
safeguard does not introduce custom host-evidence prerequisites.

If completing the same assigned task again, review existing suggestions and use
`markFollowUpTaskObsolete` for genuinely stale ones; do not propose a second batch.

## First action after Start and delivery

For adopted Failure Gate/Regression Guard tasks, the executing Agent's **first
action after Start** is preflight, before implementation or validation workloads.
Inspect actual scope, eligibility, authorization, current native/local plan
agreement, governing revisions, baseline declarations, assigned tier/workload and
the applicable Regression Guard. Provision and seal unadmitted drafts only in the
writable execution environment before implementation; stop on missing capability.
Reuse adequate declarations; prepare and apply
supported amendments where existing authorization covers them. Ask only for
uncovered decisions. Start is not blanket approval of changed scope.

If a gap appears mid-task, pause affected work, preserve observations, establish
no conflicting run remains active, amend through the supported route and recheck
before proceeding. Never edit a sealed plan in place or claim retrospective
authorization. Preserve historical identities and governing rules.

Maintain the required revision-bound requirement-to-delivery handoff outside the
sealed plan: planned guard/exception, actual file/case/assertion or evidence,
tested target and results, remaining gaps. Separate read-only verification is
optional unless selected or already required; do not create a reviewer prerequisite.
Use the assigned bound workload and report PASS/FAIL/BLOCKED/INCOMPLETE honestly
under Failure Gate; a plan guard PASS or native Done status is not test delivery.

These are cooperative pre-publication and Agent-first checkpoints, not native
Start interception, a platform hook or tamper-proof enforcement.

## Standalone sessions

The same title/category, duplication, admission and publication checks apply when
there is no assigned task, with these additional restrictions:

- Call `proposeFollowUpTasks` only when the system reminder explicitly offers it
  and useful work qualifies. Use one call per offer, up to 3 items, respecting any
  tighter current system limits.
- Standalone suggestions may be archived automatically. Do not mention them unless
  asked; then describe automatic archival as archived suggestions, not cancelled
  work. `CANCELLED` alone does not establish its cause. Honor explicit cancellation.
- `markFollowUpTaskObsolete` only retracts assigned-task follow-ups. Users dismiss
  standalone suggestions, so propose only work worth their attention.

## Callback shape

The actual callback is `proposeFollowUpTasks({ tasks: [...] })`; each task has
`title`, `category`, `description`, and `artifactKinds` only where applicable.
Use the supported live schema, not invented gate fields. In adopting projects,
`description` must carry the complete reviewable draft or admitted content and context.
This callback shape is not an ungated executable example. Do not call it until
the admission checkpoint above succeeds for the complete batch.

For assigned-task obsolete follow-ups, use
`markFollowUpTaskObsolete({ taskRef: "#12" })` with the actual retained reference.
