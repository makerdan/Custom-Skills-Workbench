# Unified environment and normal-restart acceptance

## Authorization and boundaries

The owner authorized completion of the validation gate's environment and
normal-restart acceptance in the active conversation. This is maintenance under
the canonical `.agents/skills/failure-gate-unified/` contract and its required
gate-maintenance reference, not application admission or task resumption.

The existing policy already had `ordinaryReady: true`. This check did not toggle
readiness, change the selected revision, change workloads or budgets, allocate
live task identities, amend records, clear locks or recovery state, or resume
waiting native tasks. Previous evidence remains historical and unchanged.

## Current observations

- Canonical package and selected archived contract passed the actual read-only
  inspection: `READY_NOT_ADMITTED`, ordinary admission `AVAILABLE`.
- The real workspace's preparation function accepted a complete non-publishing
  maintenance probe as `UNADMITTED_NATIVE_DRAFT`. It did not provision or admit it.
- Under the existing cooperative writer lock, two separate Python interpreter
  processes opened the real coordinator with `read_only=True`, checked its
  journal and SQLite integrity, read all coordinator tables, and closed normally.
  Both returned identical complete-state digests and counts:
  SQLite integrity `ok`, allocation `live`, zero uncertain runs, one task,
  six runs, eight decisions and 106 events.
- The existing full gate test command,
  `python3 -B scripts/failure_gate/tests.py`, passed **101 tests** in disposable
  fixture environments. Coverage includes provisioning/retry/concurrency,
  single-tier and stale-plan rejection, bound execution, active-plan propagation,
  nested writer reuse, timeouts, baselines and selected-contract integrity.
- The unchanged supervisor reported `pass: true`, `raw_exit: 0`,
  `capture_complete: true`, `healthy_release: true`, normal completion and no
  signals. Execution took approximately 16.4 seconds.

Maintenance used finite step/run ceilings of 120/150 seconds and 2 MiB capture,
within the existing registered maximum limits, plus an outer finite timeout.
No policy limit was edited. This is maintenance evidence, not any application's
ordinary `test-standard` PASS.

## Evidence and acceptance limit

Raw log and machine-readable observations:

- `/tmp/unified-environment-acceptance-jtm6ks30/raw.log`
- `/tmp/unified-environment-acceptance-jtm6ks30/acceptance.json`

Temporary files may expire; this document preserves the observed outcome.
No original receipts are required from the user.

**The current-workspace environment checks, disposable gate fixtures and normal
gate-process restart/persistence probes passed.** The restart observation is two
fresh gate processes against the same live coordinator, not a machine reboot,
workspace stop/start cycle, restored resource, or separately launched Replit task
worker. Those broader host-environment observations were not performed and must
not be inferred from this result. Full workspace/task-worker acceptance, if
required beyond these bounded probes, remains unverified.

Application work still requires its own authorized execution, normal admission
and bound validation. No native task was unblocked, resumed or marked complete by
this maintenance check. No independent review was selected.
