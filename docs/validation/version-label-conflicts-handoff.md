# Version label conflicts: requirement-to-delivery handoff

## Context

- Native task: 216. Local admission: `FG-00000006`, revision 1,
  `.local/tasks/FG-00000006.unified.json`.
- Governing Unified contract: `1c473ac807c45b104d7ca36fd94163ae3d0d4d4e97dbb5dd71bc8a81b98a6736`.
- Assigned tier: `test-standard`, registered in
  `docs/validation/unified-policy.json`.
- Regression Guard classification: material API error-path and data-integrity
  repair. Separate read-only verification was not selected.

## Requirement map

| Local label | Recurrence / expected outcome | Planned guard | Actual delivery and evidence | Gaps / disposition |
|---|---|---|---|---|
| R1 | A distinct upload reuses a label already present on the same skill, sequentially or during competing requests; return a stable actionable conflict and preserve the winning version/current pointer. | `artifacts/api-server/test/upload-integrity.test.ts` uses a uniqueness-enforcing database fixture that raises a PostgreSQL `23505` with `skill_versions_skill_label_idx`, wrapped in an Error cause. Sequential and concurrent route cases assert 409/actionable label guidance, one winning row, saved file contents, and unchanged current pointer on rejection. | Run `3714900d-dfc9-493d-8234-982cbf20b82b` passed the registered standard workload. The API route suite reported 171/171 passing; the sequential case received 409, and two competing distinct IDs produced one 201 and one 409 with the winning files/current pointer preserved. | No live PostgreSQL reproduction; the suite exercises the wrapped driver-error shape through the API fixture. |
| R2 | A conflict must not break same-upload idempotency or misclassify unrelated database/storage failures. | The sequential route case corrects the label and saves, then replays the successful upload and asserts the same version. The fixture can inject another wrapped unique constraint; the route test asserts 503. Existing upload-integrity cases cover temporary storage and generic insert failures as 503. | The same passing run asserted corrected-label save and replay of the same version ID, and a non-label `23505` remains 503. The full run also passed 230 script tests, 58 workbench tests, typechecking, and gate tests. | No production database was used. |

## Boundary contract

`lib/api-spec/openapi.yaml` documents HTTP 409 for an already-used version
label and HTTP 503 for temporary storage/database finalization errors. The
workbench's existing `uploadErrorMessage` displays the API's `error` field,
so the actionable server message remains visible without changing the client
error contract.

## Validation

The admitted `test-standard` workload passed on the post-fix implementation
with affected snapshot `cfad91cb1377f737502f93a3b4d26d890308e926897b5390910b7b3a08ab077d`.
Run `3714900d-dfc9-493d-8234-982cbf20b82b` recorded passing steps:

- `pnpm typecheck` — passed.
- `pnpm test` — passed: scripts 230/230, workbench 58/58, API 171/171.
- `python3 -B scripts/failure_gate/tests.py` — passed.

The supervised run completed in about 45 seconds with complete output capture,
healthy release, and no signals. The final task check is rerun after this
handoff update. No live PostgreSQL reproduction or production-data access is
part of this task.
