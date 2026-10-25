# Storage download repair — main delivery

## Outcome and identity

**Implementation completed in main; native task status reconciliation remains.**

This is the existing **#198 — Contain Object Download Failures**, executed in
Custom Skills Workbench main under the owner's relocation instruction. No
replacement task or separate reviewer was created. The owner confirmed the
isolated executor would remain idle before maintenance or application edits.

- Actual local Gate identity: **FG-00000002**, revision **1**.
- Exactly one bound tier: **test-standard**.
- Coordinator namespace: `d63a3d51-4dea-4a99-9e6a-d01410b7e017`.
- Sealed local plan: `.local/tasks/FG-00000002.unified.json`.
- Preparation specification: `docs/validation/task-plans/storage-download-main.json`.
- Successful bound run: `f1d85191-45ad-48b4-8e56-42e72acb46e3`.
- Supported `unified-complete` result: **PASS**, native authorization observation
  **NOT_OBSERVED**. That field is not an authorization verdict; the owner's actual
  instruction authorized the work.

The earlier `docs/validation/storage-download-main-handoff.md` is the
pre-admission preparation record, not the final outcome. This separate delivery
record does not rewrite the source snapshot measured by the successful run.

## Exact local exception and preserved controls

The project-local exception is represented in the complete specification's
scope and normal sealed plan, with a pointer in `replit.md`. It covers only this
project, native #198 and its approved scope fingerprint:
`12ef2d140f38a94e51627de02c44ebdb0380e6c3e480f148683ae1464d054e07`.
Normal provisioning/sealing bound that content to FG-00000002 and its namespace.
Native #198 is an association, never a local Gate ID or sufficient authority.

**Normal workspace restart/resume behavior remains UNVERIFIED and is expressly
owner-waived for this task only—not passed.** The API service restart below is
not evidence of that missing workspace observation.

No canonical skill, readiness policy, workload, budget, baseline, historical
seal or uncertain lock was changed. No admission bypass, native-approval
integration, registry, approval flag or service was added. Main already had the
complete repaired runner and enabled ordinary admission. The existing seal
mechanism was sufficient; there was no reason to add a new runtime bypass.

The new disposable gate fixture checks that this scoped waiver remains in its
own seal, does not appear in another task's plan, and cannot defeat wrong-ID,
wrong-tier or changed-plan rejection. This is local seal protection, not native
task interception. Other tasks and specifically approved historical obligations
do not inherit the waiver.

## Application delivery

| Requirement | Actual implementation and detecting assertions |
|---|---|
| Initial read errors do not crash the API | Shared response helper pre-reads before committing provider headers; both route tests receive finite safe JSON errors and then healthy responses from the same server |
| Interrupted responses do not receive a second response | After the first write, awaited pipeline owns completion/error handling; both partial-read tests observe the original prefix, an incomplete closed response and no appended JSON |
| Disconnect releases upstream reads | Response close/error aborts the stream bridge; both disconnect tests observe actual upstream close/destruction and a later healthy request |
| Backpressure does not hang or corrupt bytes | Abort-aware initial drain wait and pipeline backpressure; both large-chunk tests compare every returned byte |
| Headers, success and access controls remain correct | Both success tests assert bytes and provider headers; public/private missing-object tests assert 404; private denial tests assert 401/403 and zero download calls; existing ACL/shared-download cases remain passing |
| Logs do not expose provider credentials or paths | Stable failure categories replace raw provider exceptions; injected signed-URL error text is absent from captured logs |

Application files changed:

- `artifacts/api-server/src/routes/storage.ts`: shared error-aware streaming
  lifecycle and response-state-safe, sanitized error handling for both routes.
- `artifacts/api-server/test/storage-streams.test.ts`: **14** HTTP-level
  regressions using injected streams and actual client disconnects.
- `artifacts/api-server/test/routes.test.ts`: register the new tests through the
  existing approved test listener harness and unchanged API workload.

Maintenance/preparation changes:

- `scripts/failure_gate/tests_unified.py`: disposable scoped-seal regression.
- `replit.md`: task-only instruction pointer, not a global readiness change.
- Preparation specification and handoff described above.

No visibility, sharing, authentication policy, upload validation, archive
processing, caching policy or live cloud failure-injection work was performed.

## Actual checks and preserved failed attempts

Four focused maintenance tests passed through the existing supervisor with
finite 60/90-second step/run ceilings and bounded capture, approximately
2.1 seconds elapsed. Evidence:
`/tmp/storage-waiver-maintenance-ro25cwvb/raw.log`.
They cover scoped sealing, verified active-plan propagation, nested writer
descriptor reuse and existing wrong-tier/stale-amendment rejection.

Normal application admission and its local guard then passed **before** app edits.
The full registered workload ran through `unified-run`, without filters,
substituted commands, tier switching or enlarged limits:

| Required check | Successful observed result |
|---|---|
| `pnpm typecheck` | Passed |
| `pnpm test` — scripts | 227 passed, zero failed |
| `pnpm test` — API | 76 passed, zero failed, including all 14 new cases |
| `pnpm test` — Workbench Node tests | 45 passed, zero failed |
| `pnpm test` — Workbench Vitest | 20 passed across 3 files |
| `python3 -B scripts/failure_gate/tests.py` | 102 passed |
| Local completion | `unified-complete` returned PASS |
| Whitespace | `git diff --check` passed |

All successful required steps reported complete capture and healthy release.
Their durable raw logs and bound evidence remain under
`.failure-gate/runs/f1d85191-45ad-48b4-8e56-42e72acb46e3/`.

The first full run failed because a new test listener was outside the existing
port guard's approved harness; listener creation was moved into that harness
without relaxing the guard. The second run exposed a test-observer error:
`events.once(stream, "close")` rejects on the adapter's expected cancellation
AbortError. The test now observes actual close/destruction without converting
that expected cancellation into a test failure. Production handling also
interrupts pending backpressure waits on upstream failure.

Those failed runs remain failed:
`030496df-b439-463d-bab6-55aaa3d7582f` and
`2d2e9f93-5a17-439b-85ed-699d0ec22185`. No failure was hidden, baselined or
covered by an expanded waiver.

Tested complete source/dependency snapshot:
`4a09436ef0a0e55149368f098477ec3d3a9fb0a217a5859161ab522cdacab647`.
Tested application target digest:
`01bc85d45cf58ae4d1bc5520b82f103c711a902eca0bb009fed9213e1da5d1cc`.
The run retains its complete per-file inputs and log digests.

## Runtime and native handoff

Only the managed API service was restarted to load the repair. Its build and
startup succeeded, the proxied `/api/healthz` returned `{"status":"ok"}`, and the
Workbench landing preview rendered without browser errors. No live host was
restarted and nothing was deployed.

The repaired runner did not have to be copied into the isolated environment:
the owner explicitly relocated this existing scope to main, where it executed.
Isolated changes/admission records not exposed through supported readback were
not claimed absent, overwritten or imported. No isolated ledger replaced main.
The unavailable isolated reconciliation document was not made a prerequisite.

The supported native completion callback is restricted to the currently assigned
task; this main conversation is not assigned that isolated executor's task.
Accordingly, no unsupported completion call, cancellation or replacement task
was used. Main's actual result can be recorded as a native execution annex, but
the native status must still be reconciled through its supported owner/task route.
Keep the isolated executor idle; do not resume duplicate implementation.
