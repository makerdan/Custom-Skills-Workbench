---
name: failure-gate-core
description: >-
  Install, plan, operate or audit Failure Gate Core v1. Give each task one approved
  set of checks, run it within approved limits, keep reliable records and require
  current evidence before successful completion. Tasks handle technical preparation,
  records and reviews; users provide decisions, not original receipts. Keep safe
  cleanup, separate owner-requested closure and recovery. Excludes ignored failures,
  automatic retries/progression/pruning, pre-existing-process reclaim, portable
  evidence export/import and remote/distributed dispatch.
---

# Failure Gate Core v1

## 1. What Core does and who does the work

Core controls participating project-local validation: the checks used to decide
whether a task's work is correct. This file is its complete contract. It is a
standalone system, not a partly installed Failure Gate v4. Do not import v4
requirements, references or examples. Use v4 only when its extra features are requested.

**A task must work toward finishing its assigned result.** It must not stop at a
list of missing records or ask the user to do technical preparation it can handle.
The implementation task finishes its approved part. The verification task checks
that part, fixes authorized problems and obtains the required separate review.
Finishing one part does not mean the entire installation is ready.

The agent/workflow must discover the project, retrieve approvals and records,
propose technical settings, arrange available authorized reviews, maintain progress,
check delivery, diagnose failures and safely handle its authorized work.
Never require the user to supply original receipts, logs, review results or other
technical evidence. Search accessible authoritative systems first. If records
cannot be retrieved, say exactly what is inaccessible and propose a supported way
to verify the affected work. New verification is not a replacement for missing
historical permission, original consumption or safety state.

The user decides the desired result and meaningful changes to scope, risk, cost,
access or permitted effects. Ask only for a specific decision, permission or account
action the workflow cannot perform. Prepare the proposal yourself. Explain what
approval permits and excludes; retrieve and reuse existing approval when it actually
covers the action. Do not ask again for a settled decision without a material change.
Never invent records, access, reviewers or authority.

Keep these outcomes separate:

| Outcome | What it means |
|---|---|
| Definition delivered | The instruction file exists; no application control is proved. |
| Implementation delivered | The approved part is built; say whether it has been run. |
| Adoption approved | The owner selected this exact governing contract/version. |
| Task approved | The exact task and its permitted checks have actual approval. |
| First setup tests approved | A specific bounded bootstrap operation may run. |
| Runtime ready | Applicable real installed controls have current runtime proof. |
| Independently accepted | A genuine separate review accepts its declared stage and final snapshot. |
| Normal-use switch approved | A separate cutover may replace the old authority. |
| Native lifecycle | A host status records lifecycle, not local approval, delivery or acceptance. |

Writing or loading this skill proves none of the other outcomes. Prefer Core for a
proposed ordinary new installation, but never replace an active contract or change
a workspace default silently. Project code cannot authenticate an adversarial agent
who can edit it, force arbitrary editors/shell users/CI to cooperate or control
Replit's Task Board. Do not call unobserved callers safe.
Project code/CLI must not invoke, proxy, import or depend on platform-managed
completion. Genuine Agent-native owner-requested closure is separate (§7).

Core excludes baseline/ignored-failure catalogs, exception-based failure acceptance,
automatic flakiness/provenance diagnosis and isolation retries, earlier-snapshot
comparison and auxiliary diagnostic dispatch, reclaim of pre-existing/unrelated
processes, portable evidence export/import, remote/distributed/cross-clone control,
automatic progression/hooks/polling, automatic merge/deploy and pruning automation.
These exclusions are not missing Core requirements. Extending/migrating requires
explicit scope and policy approval under existing governance, with affected bindings
renewed. Never run two ordinary authorities. Preserve tasks, grants, failures and
history; old permission is not permission for a different operation. No specific
framework, runtime, database or companion skill is mandatory. Retain applicable host
planning and regression protections.

## 2. Discover, prepare and install safely

For operate/audit, use verified interfaces; do not implement controls unasked.
For definition installation, deliver only the authorized definition.
For host implementation, the agent discovers:

- Project/root/namespace, canonical instructions and controlling contract/version.
- Real validation commands, full command trees, configuration, reports, plan/task
  format, callers, coverage and resource lifecycles.
- Transactional ID/task/run/audit storage, decision/policy source and ID history.
- Approved time/attempt/resource allowance, independent supervision, containment
  and evidence capture.
- Writers that can change accepted inputs, completion/closure readers and recovery.

Use canonical `.agents` sources on hosts using that layout, never `.local` mirrors
as authority or deliverables. Pin applicable sources and distinguish requirements,
starting project observations and delivered implementation. Reuse verified discovery;
do not restart inventories unnecessarily. Changes invalidate affected evidence,
not unrelated facts. Preserve protected plans and history.

Record governance as ACTIVE, INACTIVE or UNKNOWN from actual authority. ACTIVE uses
its checked routes. Verified INACTIVE retains verified host policy and equivalent
finite supervision. UNKNOWN means "I cannot establish which rules currently govern";
it blocks dependent execution, not independently permitted discovery. Unknown is not
inactive. Explicit checked requests never fall back to unchecked execution.

Maintain one capability manifest/evidence index and one requirement-to-evidence
matrix. For each requirement record its actual interface, fixed outcome, evidence,
present/missing/inaccessible state, task/agent responsible and concrete next action.
Retain the approved requirement IDs (C01–C20 where supplied) and fixed outcomes with
verified/failed/blocked/justified-not-applicable assessments; no second task registry
or per-choice ledger. Source text, counts and fingerprints are not behavior proof.
A filename, README, passing mock or task status is not proof of an installed control.
If an external integration is genuinely required, identify the real missing capability
and access route; do not tell the user to design it or fabricate a provider.

Identify reclaim-dependent aliases/startup hooks and retained callers. Remove such
dependencies only within actual approved scope or block integration/cutover.
A missing provider is not N/A while its dependent caller remains. Do not modify
Port Authority or other skills by implication; prior authority remains controlling.

Use these stages without demanding future-stage proof from an earlier stage:

1. **Prepare files.** Author approved source/schema/test cases. An expressly
   source-only scope permits no imports, syntax checks, guards, package commands,
   tests or store use. Report "Files prepared; not run or tested."
2. **Prove the first setup run.** Prepare an exact finite bootstrap proposal under
   prior governance. Obtain actual approval and an independently safe carrier
   before execution. A carrier is the existing outside control that bounds the
   whole operation and stops its owned work. Do not run an uncontained hang test
   to prove the carrier needed to contain it. Mocks never authorize real dispatch.
3. **Check installed operation.** Independently prove real checked routes, writers,
   closure/readers, accounting and an authorized isolated actual restore.
4. **Switch normal use.** Require current independent pre-cutover acceptance and
   separate genuine transition approval. Fence old authority, transition once and
   obtain fresh independent post-transition acceptance under approved smoke scope.

An owner may approve a deterministic activation policy once for exact scope/version
and coverage-selection rules. Discover/reuse a matching approved policy; otherwise
prepare a specific proposal. A proposal is not active. Bootstrap approval is not
ordinary task activation. Missing capability blocks its dependent claim only.
A correct refusal proves refusal behavior, not readiness of the absent capability.

Use routine programming methods within approved boundaries without per-choice
approval, coding diaries or repeated status messages. Renew authority only for
material scope, coverage, acceptance, policy, safety or protected-plan changes.
At a block, retrieve/resolve what is possible, continue nonconflicting authorized
work and prepare the smallest exact integration, review, recovery or permission
proposal. Do not create or start follow-ups automatically.

## 3. Task identity, plans and one set of checks

A validation tier is one registered set of checks. Each authoritative local task
has exactly one active approved tier; all others are NOT ALLOWED. New tiers deny by
default. Suspended/terminal tasks deny every tier. Do not keep competing editable
allow/deny lists.

Allocate local IDs transactionally inside the verified project namespace. A committed
ID is permanently non-reusable after deletion, cancellation or restore. Keep namespace
history and tombstones. Native task numbers/titles are not local permission.
Planning/bootstrap operations use their actual separately scoped identity, not a
fabricated active task.

The agent maintains the exact project/local ID, durable plan contents/version/digest,
registered tier/definition digest, parameters, policy/authorization versions,
authentic decision reference, state and owned repair obligations. Each run separately
records actual tested files/environment. These bookkeeping details are not user homework.
Routine in-scope edits do not renew approval but invalidate affected run evidence.

Select the lightest registered tier whose complete coverage meets the task. Use
the verified selection policy if uncertain; otherwise explain the unresolved coverage.
Unresolved coverage blocks activation/dispatch. No arbitrary dispatch or all-tier sweeps.
Never invent a tier or default. Plans include local identity, selected tier/reason,
exact checked route, limits, no-escalation rule and repair obligations. Preserve host
sections. If an ignore section is required, write:
"None authorized; Core does not accept ignored failures."
Capture required pre-edit observations only through an approved bounded planning
route; task-local observations are not approval.

Run required plan guards before activation through a separately approved bounded
draft capability. They check the plan, not completion. Verify exact plan/root/
namespace; reject traversal, escaping symlinks and another task's plan.

A trusted Replit approval event may supply the decision without an approver roster.
Verify what was approved and its local binding; do not invent an actor ID.
Other hosts may use actual authorized human decisions. A preapproved deterministic
policy may persist a decision for each matching plan. Unknown/unmatched plans need
actual approval. Pin decision/policy contents and provenance. Agent-written flags,
Active/Ready/Done, command approval, merge, environment variables and supplied task
numbers do not substitute for this approval.

Commit activation/amendment and audit atomically, deriving tier status and serializing
against launches. Changed plan/tier/definition/parameters/policy require matching
decisions. Do not inherit authority for a different change, self-approve or replace
the controlling policy before an authorized transition. Unknown commits require
reconciliation; rejection cannot clear an independent suspension.

## 4. Run checks within real limits and clean up safely

Provide actual checked activation/execution under the same local ID and approved
plan. Draft/Plan/platform Active alone is insufficient. Run the selected checked
tier after relevant edits using current approval and real per-run bounds.
Do not relabel a finished direct command as a checked run.

Before launch and queued dispatch, the workflow verifies:

- Current identity, versions, state, expiry/revocation and parameters against real
  authoritative decision/tier/policy sources.
- Full registered executable arguments, steps, configuration branches, aliases,
  pre/post hooks, discovery, nested scripts, workers and selectors. Unknown scope
  or reduced coverage denies launch.
- Actual environment/configuration and supported port/resource reservations.
  No invented defaults, secrets in logs or interpolation of untrusted shell strings.
- Independently approved finite limits and original remaining allowance for input/
  configuration reads, queue, startup, steps, tests AND hooks, teardown, cancellation,
  termination/verification, evidence capture, parent lifetime, attempts and resources.
  Verify installed support, safe units/ranges and aggregate reserves.
- Healthy journal/capture/supervision and atomic task/operation single-flight with
  applicable cross-task leases. Duplicates return/reject or use a finite queue;
  never start a second top-level run.

The agent proposes technical limits and reads consumption; the user does not calculate
them. Distinguish no approval, invalid settings, exhausted allowance and inaccessible
accounting. None permits launch or an automatic budget reset.
Missing/zero/negative/disabled/nonfinite/overflowing/caller-enlarged limits deny.
Node timer milliseconds must be integers 1..2147483647; other hosts need verified
safe representations. Record effective values/source/version, not merely a timeout.

Reserve consumption atomically across children/purposes. Started failed/cancelled
attempts consume allowance. Release unstarted reservations only after confirmed
non-launch/reconciliation. Restart, new wrapper/run ID or purpose cannot renew
accounting/deadlines. Narrowed inherited bounds stay narrowed. Required same-tier
reruns are not auxiliary diagnostics or permission to retry until lucky.
Use verified monotonic elapsed time with protected restart lineage.
Reserve cleanup/capture time; insufficient remainder means no new work.
Admission expiry does not abandon owned cleanup or permit new launches/reclaim.

Require independent whole-entry supervision outside the workload event loop,
registration before user commands and bounded preflight/capture. A same-loop timer,
shell-client timeout or lease alone is insufficient. Track exact process incarnations
and approved descendants; names/ports/PIDs alone are not ownership. Require stronger
verified containment for escaping groups or deny that graph. Remote/watch jobs
cannot pretend to be finite local checks. Server fixtures need bounded startup/use/
owned teardown.

On deadline, cancellation, owner/watchdog loss or post-spawn journal failure, stop
new dispatch and perform bounded exact owned-tree cleanup under the original grant,
even if logging fails. Handle newly observed owned descendants; verify stopped or
quarantined state. Retain exclusion and partial evidence while uncertain. Timeout,
heartbeat expiry, child exit or apparent local quiet does not permit replacement.
Never signal unrelated listeners, age-delete leases or insert healthy recovery flags.

Record actual tested content/environment, not HEAD alone for a dirty tree. Prevent
mutation during checks or detect and reject it. Native reports account for every
required step/discovery count and exit/signal. Stream/spool combined output within
byte bounds. Truncation, missing reports, unexpected zero discovery, required skips,
cancellation, masked timeout, late zero after the execution deadline, malformed/truthy
stop/storage acknowledgements or unconfirmed capture/storage cannot become PASS.

Preserve genuinely independent local/platform/CI callers under their actual authority,
commands, reports, coverage and safety policy without mandatory task metadata. Their finite local
launches still need verified equivalent bounds. Missing required coverage/readiness
is explicit, not an exemption. Do not trigger extra CI/platform checks, migrate callers
or change dispatch unasked. Delegated/background task-agent work is not independent
merely because it bypasses the runner. Direct/independent results cannot satisfy
checked-task evidence.

## 5. Keep and retrieve reliable records

Persist decision, intent, confirmed start, finish, denial and uncertainty outside
`.local`, indexed from the manifest. Bind task/operation/run, purpose, plan/approval/
policy/tier versions, initiator/parent, full scope, snapshot/environment, effective
limits/consumption, raw results, artifacts and cleanup/capture acknowledgements.
Separate attempted from confirmed launch and missing/corrupt/inaccessible/unknown
evidence. Atomically couple managed changes to audit. Required logging/storage
failure blocks affected dispatch/acceptance, not unrelated permitted work.

Provide bounded read-only task/run/overlap/incident and evidence-health lookup.
Automatically retrieve original indexed records for investigations. Report launches,
timing, supported causes and unseen coverage. Investigating does not authorize tests,
lease clearing, policy changes or process kills. No events is not proof that no
unmanaged work ran.

Keep supporting artifacts, access controls, secret-safe capture and permanent ID
history. No broad evidence UI, export/import, rotating catalog or pruning engine is
required. Full storage blocks dependent recording; it does not authorize deletion.
Copies of logs do not gain independent or tamper-proof authority.

## 6. Fix failures and complete only against current evidence

No ignored failures or ACCEPTABLE_WITH_IGNORED_FAILURES result. Retain raw failures
and owned repairs; investigate/fix within scope. Do not delete/skip/rename/filter
tests to claim repair, fix unrelated code automatically or guess failure ownership.
Use authorized reads and applicable checked same-tier post-edit runs. Prior required
failures need explicit resolution evidence; a lucky retry cannot erase them or prove
they were pre-existing. No automatic three-retry rule, baseline promotion or auxiliary
diagnostic dispatch. Unresolved required failures block validated completion.

The local checker evaluates complete current selected-tier post-edit evidence,
exact bindings, owned repairs and actual inputs. Coordinate final input verification,
assessment and terminal write with effective writer/authorization isolation.
Prove an installed-path competing-writer race before ordinary activation.
An isolated lock primitive is not proof; uncontrolled accepted-state writers block
the dependent completion claim.

Keep raw outcomes separate from assessment:

| Assessment | User explanation |
|---|---|
| PASS | All required current checks and repairs are satisfied. |
| FAIL | A required check or repair did not meet its expected result. |
| BLOCKED | A required permission, capability, environment or record is unavailable. |
| INCOMPLETE | Work/results are unfinished, stale, skipped, missing or unreliable. |

An expected negative case can pass when its exact approved criterion expects refusal;
say "The safety check passed: the unapproved action was refused." Preserve raw nonzero
results. This never satisfies a requirement to implement the missing capability.
Task completion depends on all applicable criteria, not one label or exit code.

Summaries, direct passes, fixtures, old snapshots, native lifecycle or manual PASS
labels do not authorize local completion. Unavailable required independent acceptance
remains blocked; never impersonate a reviewer. Atomically record validated terminal
mode/evidence/audit and revoke active permission after safe owned-work handling.
Failure/cancellation may release permission safely without passing, retaining repairs
and history. Never reopen terminal IDs.

## 7. Close on the owner's request without claiming success

An authentic instruction to close one resolvable task is sufficient scoped direction;
do not require passing checks or another activation/review solely to close it.
Resolve ambiguous identity only if necessary. The workflow retains the decision
contents/reference, task/project/version, reason, assessment/not-run and unfinished
checks/repairs. Do not ask for original receipts or invent message IDs, actor rosters,
crypto identities or a waiver from status, silence or frustration.

Use a real local route to safely coordinate active/uncertain owned work and atomically
bind direction, permission release, audit and completionMode: owner_direction
(or an unambiguous linked equivalent). Normal accepted completion uses validated.
If readers cannot distinguish modes, local closure remains blocked; no bare completed
flag. No passing snapshot/writer proof is required merely to disclaim validation;
actual lifecycle safety is still mandatory.

Keep assessments and repairs unchanged. Dependencies must not count administrative
closure as successful validation/delivery. All readers and reports must distinguish
the modes. Repeat the same decision idempotently; reconcile
material changes/unknown commits. Say:
**"Closed because you requested it. This does not mean the checks passed.
Unfinished work remains recorded."**

Genuinely available Agent-native platform closure may proceed with explicit owner
direction and actual platform permission even if local closure is unavailable.
Never proxy it through project code/CLI or invent an interface. Read back both systems
independently; report partial outcomes and actual cleanup/state. No cross-system
transaction, merge/deploy, standing auto-close or follow-up task is implied.
Closure does not accept failed work or meet a runtime installation prerequisite.

## 8. Preserve state, test restore and recover exactly

Durably commit identities, decisions, runs, audit, consumption and terminal modes
through appropriate transactional storage. Restart cannot recreate IDs, forget
consumption, revive terminal tasks or infer stopped work from age. Resolve unknown/
idempotent writes from authoritative records before repeating them.

Before readiness, prepare and obtain permission for an isolated real host-format
backup/restore drill. Preserve namespace, committed IDs and tombstones; reconcile
post-backup IDs against retained authoritative high-water/history; fence old writers;
retain consumption/uncertainty and prevent stale approvals from reactivating.
Incomplete reconciliation blocks allocation. Do not reuse IDs. Mocks or a production
restore do not meet this drill. The agent handles technical preparation and proof.

Recovery of retained errors needs authentic separately scoped finite permission for
the original incident/task/operation/version/owned incarnations and current limits.
Reconcile contenders and ambiguous claims/writes; require durable acknowledgement
before releasing exclusion. True, unfinalized or missing-field recovery-required
leases remain protected even after apparent quiet. Ordinary documented recovery needs
a compatible healthy finalized no-recovery-required disposition AND known quiescence.
Missing is not false. No blind signal/replay, age unlink, budget reset, fabricated
false flag, deleted history or terminal-ID reopening.

## 9. Independent review, handoff and clear completion reports

Freeze retained outcomes/intended evidence before installation execution. Resolve
methods against actual delivery without weakening criteria. Preserve full primary/
verifier plans, actual finalized revisions/dependencies and snapshot-bound files.
Audit first, publish gaps before scoped repair, invalidate affected evidence and
obtain fresh independent post-repair acceptance. A repair author's readback, native
Ready/Done or task start is not itself that review. Use a real authorized separate
context/host review. If unavailable, prepare the exact review proposal, not recursively
created tasks.

The verification route owns its result and accessible acceptance record. The
handoff/reconciler retrieves it and checks that later tasks receive the accepted
files. Users do not reconfirm prior reviews or supply receipts. Where a verified host
completion route actually binds the review decision, criteria and final snapshot,
use its record; do not invent a redundant receipt ceremony. A status alone is not that
record. Do not claim scheduler enforcement or automatic progression that is unproved.
Advance only after current independent acceptance for the pair's declared stage,
accessible accepted delivery and genuine authority for the next stage.

If host-task planning is authorized, reconcile actual project/primary/finalized-plan/
scope records and unknown writes before creation. Verify committed primary finalization,
bounded complete persisted-plan readbacks, actual dependencies and accessible delivery
through supported interfaces; recheck executable
payloads at linkage, execution and acceptance. Do not guess IDs, infer commits from
timeouts/titles/status, replace a running verifier, reopen terminal work or silently
renew protected plans. Definition and runtime scopes remain separate; installation
cannot approve itself. Source-only acceptance cannot discharge later runtime proof.
Pin actual finalized contents/revisions before and after linkage and at acceptance.
Disclose unavailable immutable host revisions or atomic exclusion; bracketing reads
are not a race-free guarantee. Reconcile changed or uncertain writes, never blindly retry.

Require applicable real proof for IDs/concurrent storage/audit/restart/tombstones;
approval/coverage and forged/stale/wrong-project/plan/tier/suspended/terminal/expanded
denials; finite budgets and async/sync/hook/setup stalls, owner/watchdog loss, late
zero/overflow/registration failure; installed single-flight/queue/resource races and
owned-tree stop/uncertainty; actual inputs/config/reports/skips/acknowledgements;
current completion, owned repairs, final-writer race and stale/direct/wrong-task
rejection; authentic administrative closure and mode-aware readers; isolated real
restore, post-backup history, writer fencing and exact recovery; required local callers
under their authority, preserved coverage and separately approved singular cutover.

Use isolated controlled negatives. Nonzero/timeout may be the expected refusal or
injected outcome, not ordinary validation success. Never trigger unauthorized tiers/
remote jobs or signal unrelated live processes. Each enabled control/required local
caller needs two consecutive authorized real-route runs within actual limits.
Fixtures alone do not establish readiness. Missing permission, proof or remaining
allowance stays BLOCKED/NOT_RUN.

Start every user-facing progress/completion/block message with:
**What is finished. What is missing. Who handles it. What happens next.
What, if anything, the user must decide.**
Use high-school-level English requiring no programming knowledge. Define unavoidable
terms; put technical IDs/digests/versions/raw results in a separate concise evidence
section. Keep definition, implementation, isolated tests, real runtime readiness and
native lifecycle separate. State actual scope, checks, tested inputs, assessment,
decision/completion mode, limits, unresolved work and authority obtained.
Never turn inaccessible evidence into "failed" or "never approved."
Say "Failure Gate Core v1 verified" only when all applicable retained outcomes have
current independent evidence. Never claim full-v4 compliance. Task/pair count is
host-dependent, not a Core minimum or maximum.
Preserve the owner's explicitly approved staged payloads, order and pair count;
generic host-dependent guidance cannot waive that actual installation scope.
