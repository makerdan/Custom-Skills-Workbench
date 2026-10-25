# Storage download task: readiness reconciliation

## Scope and authorization

The owner requested reconciliation with the existing Unified readiness repair,
reuse of its maintenance authorization and evidence, and normal application
admission only once readiness is supported in the execution environment.
This is a maintenance diagnosis, not an application-tier validation result.
No additional maintenance authorization or independent reviewer is required.

## Source difference

The inspected task checkout is based on `bf46f71`. The available main-workspace
reference, `main-repl/main`, points to `9795cfb` and includes readiness repair
`8b1e5a7`. The task checkout therefore predates that repair.

The difference is not only the readiness Boolean. Main also contains fixes for
sealed Markdown plan propagation through the supervisor, nested writer lock
transfer across Node child processes, and associated fixture/test changes.
Those runner changes are absent here. Importing only `ordinaryReady=true`
would leave the execution machinery stale.

The selected canonical contract and both normative references are byte-identical
between the task checkout and the inspected main reference. The canonical
contract still requires ordinary-task acceptance and acceptance after a normal
workspace restart. There is no newer contract here that narrows that requirement
to gate-process restarts.

## Reused evidence and its limit

Main's `docs/validation/unified-readiness-repair.md` and
`docs/validation/unified-environment-restart-acceptance.md` record the existing
owner authorization, bounded maintenance checks, successful gate fixtures,
and fresh gate processes opening the same persistent coordinator.
The later record reports 101 passing fixture tests and explicitly disclaims
workspace restart and separate task-worker acceptance.

Those observations remain valid for their documented targets. They are not
reclassified as workspace restart evidence or as this application's
`test-standard` PASS. Ordinary admission being reported AVAILABLE on main
reflects that checkout's policy; it does not resolve this evidence limit.

## Current task-environment observations

A read-only probe ran with a 20-second outer timeout and a three-second
cooperative writer-lock queue ceiling. It used the real coordinator through
`Store(read_only=True)`, checked its journal and SQLite integrity, and closed
normally:

- Canonical full-package digest:
  `cc3b6bf33682701a17e89288bc1afe64d6440ac7856d0b5d6eb1ba5a2dfff15c`.
- Local policy remains `ordinaryReady=false`; local inspection reports
  `STAGED_NOT_ADMITTED`, ordinary admission `BLOCKED`.
- SQLite integrity: `ok`; allocation: `live`; uncertain runs: zero.
- Retained coordinator counts: one task, six runs, eight decisions, 106 events.
- No live identities, seals, bindings, journal records or run outcomes changed.

This establishes that the task environment can read the retained coordinator.
It does not exercise a restarted workspace's provisioner and bound runner.
No redundant process-restart test or full workload was run.

## Exact outstanding host capability

The available controls restart application workflows, not the task's isolated
workspace/compute environment. Official Replit documentation identifies
**Restart compute** as a user command-palette action, not an exposed bounded
restart-and-resume callback for this isolated task environment:
<https://docs.replit.com/help/agent-and-ai>.

No supported, non-disruptive isolated-workspace restart/resume operation is
available to this executor. A live host reboot, application workflow restart,
fresh Python interpreter, new local directory or disposable fixture would not
establish the required observation. None was substituted for it.

## Disposition

**BLOCKED:** normal workspace-restart acceptance remains unobserved, and the
executor lacks a supported non-disruptive host operation to observe it.
Maintenance is already authorized; a generic reauthorization request is not
the prerequisite.

Do not propagate main's readiness Boolean by itself or retry unchanged admission
as though this resolved readiness. Preserve the repair evidence and ledger.
When the host supports the required workspace restart/resume observation, carry
forward the complete applicable runner repair, record acceptance against this
execution target, and use normal `unified-admit` with a complete JSON
specification, followed by sealed-context `unified-run`. The native Markdown
task description is not that JSON specification.

The approved download lifecycle changes and storage regressions remain entirely
unimplemented. No application check passed or failed in this reconciliation,
and the assigned task is not complete.
