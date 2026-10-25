# Unified readiness repair

## Authorization and scope

The owner asked to resolve the readiness blocker while executing Debounce Gallery
Search. This is gate maintenance under the canonical Unified maintenance
exception, separate from application admission. No tier commands, budgets,
contract pins, baseline entries, historical seals or ledger records were changed.

## Observed evidence

- Real workspace `prepare` accepted the gallery implementation specification as
  `UNADMITTED_NATIVE_DRAFT`; canonical package and archived selected contract
  verification passed; the baseline catalog was valid and empty.
- Under the existing writer lock, two separate Python interpreter processes
  opened the actual coordinator using `Store(read_only=True)`, verified its
  journal, SQLite integrity, live allocator and absence of uncertain runs, then
  closed normally. Both returned identical complete metadata and table records.
  This checks a normal gate-process restart, not a machine reboot or a fixture
  restart. No live identity was allocated for maintenance.
- The real workspace has pnpm, Node, Python and Workbench Vitest dependencies.
- `python3 -B scripts/failure_gate/tests.py` ran under the existing supervisor
  with finite maintenance bounds (120-second step, 150-second run, 2 MiB output).
  All **99 tests passed**, raw exit 0, complete capture and healthy release.
  Evidence: `/tmp/fgu-readiness-maintenance-pc2u61sx/raw.log`.
  The outer reporting snippet exited 1 because it inspected nonexistent
  `exit_code`/`cleanup_ok` result fields instead of `raw_exit`/`healthy_release`.
  This is a reporting error, not a failed or repeated workload; the supervisor
  explicitly returned `pass: true`, `raw_exit: 0`, `capture_complete: true`,
  `healthy_release: true`.

## Disposition

Enabled ordinary readiness after these host observations and maintenance tests.
The prior migration document remains historical evidence, including its earlier
blocked status. Application work must now pass its own normal admission and
bound workload; maintenance evidence is not application-tier PASS.

Regression protection for this policy-only repair is the existing
`test_capability_denial_does_not_create_store` and
`test_production_policy_preserves_owner_selected_workloads_and_limits` in
`scripts/failure_gate/tests_unified.py`: false readiness still denies before
coordinator creation, and production commands/limits remain unchanged.
Separate independent review was not selected.

## Active-plan context repair

The first application-tier run reached the real runner but failed before app
checks: the supervisor intentionally sanitized its environment, dropping the
caller's `TASK_PLAN_FILE`; the Markdown checker then scanned older plans under
current rules (49 violations). The Unified plan itself is JSON, so forwarding
the caller's value directly would also be wrong.

The runner now derives a Markdown view from the verified current seal and
passes that explicit path through the supervisor. Arbitrary caller context
remains excluded. No historical plan is modified and no tier step is removed.
`test_runner_scopes_supervised_child_to_verified_plan` exercises the real
supervisor with an untrusted caller value and asserts that the workload instead
receives the sealed plan's Markdown and revision. The inspection command also
reports actual policy readiness rather than a hardcoded historical blocker.

## Nested writer repair

The next run passed active-plan checking but typechecking hit the existing
writer-lock timeout: pnpm/Node child processes close inherited descriptors, so
the nested writer could not reuse the runner's lock. The supervisor now offers a
short-lived, same-user Unix socket that transfers the same held lock descriptor
using SCM_RIGHTS. Receivers verify the descriptor against the workspace lock;
other workspace roots do not reuse it. The outer lock is never released to
permit reentry, and no lock file is replaced. Socket requests and thread cleanup
are bounded. This is cooperative local ownership, not a hostile-user sandbox.

`test_nested_node_writer_reuses_actual_held_lock_without_inherited_fds` crosses
the real Node spawn boundary, runs a nested writer with a one-second queue bound,
and checks completion and subsequent lock acquisition. The real production
typecheck and package tests then completed successfully; that run's gate tests
exposed fixture setup omissions (the newly imported broker module was not copied
and the new test lacked its lock-helper import). Fixture setup now carries the
new dependency and import. Prior failed runs remain failed records.

Two existing test assumptions were updated without changing archived contracts:
the checker fixture explicitly removes ambient TASK_PLAN_FILE unless a case
supplies it, and the router migration check tests readiness's type rather than
permanently requiring the migration-time false value. Routing remains inactive.
