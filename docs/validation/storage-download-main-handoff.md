# Existing storage-download task: main execution handoff

## Owner direction and single executor

The owner authorized relocating execution of the existing native task #198,
**Contain Object Download Failures**, to Custom Skills Workbench main. This
does not create a replacement task or expand its application scope. In the
active conversation the owner explicitly confirmed that the isolated executor
will remain idle. No cancellation, host restart or native lifecycle mutation
was used to obtain this confirmation.

The complete native plan was read through the supported task readback. Its
UTF-8 SHA-256 is
`12ef2d140f38a94e51627de02c44ebdb0380e6c3e480f148683ae1464d054e07`.
Its stale statement that ordinary readiness is false is historical execution
context, not a change to the approved download-repair acceptance criteria.

## Prior-work reconciliation and limits

Main's current writer-locked, read-only coordinator inspection found zero
uncertain runs and no Unified task admissions to reconcile, including none
associated with native #198. The accessible working tree was clean.
The isolated reconciliation report and unmerged task-local changes/admission
records were not available through the task readback, main tree or accessible
local Git history. Absence here is not proof that the isolated environment has
no records. Its executor remains idle; its work and ledger must be preserved.
No isolated ledger was copied into main and no historical record was changed.

Main already contains the complete active-plan propagation and nested writer
descriptor-broker repairs. Do not copy an isolated `ordinaryReady` flag or
revert these repairs. The registered baseline catalog is valid and empty.

## Exact local exception

The existing normal provisioner seals the entire specification in
`docs/validation/task-plans/storage-download-main.json`, including project,
native association, approved-scope fingerprint and the owner's narrow waiver.
Normal provisioning binds that content to its real local Gate identity and
coordinator namespace; it does not treat native #198 as that identity.

**Workspace restart/resume observation remains UNVERIFIED and is expressly
owner-waived only for this task and scope—not passed.** No other acceptance
check, task or historical obligation inherits this exception.

This uses the supported local-plan/owner-authorization mechanism, not an
independent native-approval service, caller-approved flag, new registry or
runtime capability assertion. Main's runtime already permits normal admission;
no readiness policy, workload, budget, shared canonical skill or guard bypass
is needed or changed. Other tasks continue to require their own approved
scope and ordinary admission. The fixture regression in `tests_unified.py`
checks seal isolation, wrong-ID and wrong-tier rejection and tamper detection.

This is gate maintenance/preparation only until normal application admission.
Maintenance results are not application validation PASS.

## Execution record

Pending real admission and the registered sealed-context application workload.
No local identity or application result is claimed before those operations.
