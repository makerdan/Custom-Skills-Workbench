# Preserve Skill Retry Identity — delivery record

## Scope and admission

This delivery addresses native task 215 under local Unified task
`FG-00000006`, admitted plan revision 2 at
`.local/tasks/FG-00000006.unified.json`. The bound tier is `test-standard`.
The native task reference is association metadata, not a local task identity or
authorization receipt. Independent verification and production deployment were
not requested.

## Requirement-to-delivery map

- **R1 — initial skill creation:** `artifacts/skills-workbench/src/components/SkillsLibraryFlow.test.tsx`,
  “R1 retries a committed initial skill with the same upload identity and
  matching payload.” The deterministic persistence mock stores the first
  submission and then rejects its response. The test retries through the create
  form, compares the complete second mutation payload to the first, asserts one
  persisted skill, one upload grant and one PUT, then verifies the form closes
  after recovery.
- **R2 — add version:** the same test file, “R2 retries a committed version with
  its original upload path and submitted version payload.” It commits and loses
  the first response, retries through the version form, compares the complete
  mutation arguments (including skill ID) and payload, and asserts one
  persisted version, one grant and one PUT. The selected ZIP remains available
  through the failed response and clears after recovery.
- **R3 — batch row:** `artifacts/skills-workbench/src/components/BatchSkillImport.test.tsx`,
  “R3 retries a committed batch row with the same path and skips the row already
  saved.” Two rows are imported: one completes normally and one is recorded
  before its response is rejected. The UI retry saves the uncertain row; the
  persisted map has two skills, the already-saved row is finalized once, the
  uncertain row is finalized twice with identical arguments, and only the
  original two grants and PUTs occur.

The same UI suites cover changed-intent protection: edited details cannot use a
retained uncertain identity until the user chooses “Start a separate save.”
They also cover an ambiguous transfer retry using the same URL and bytes and a
definitive transfer rejection obtaining a fresh grant without losing the draft.
A definitive finalization 4xx releases the failed attempt, allowing correction
and a new upload; ambiguous finalization failures retain the original identity.

`artifacts/api-server/test/upload-integrity.test.ts` already exercises the
actual version-finalization route with concurrent requests using one upload
identity and asserts both responses converge on one stored version and one
approved object. Reusing the same identity with changed version details is
rejected. No API implementation change was needed.

## Validation and evidence

The final sealed `test-standard` run is recorded by the supported local
completion record at `.local/tasks/FG-00000006.delivery.json`, which binds the
actual run ID, admitted revision, tested source snapshot and each registered
step's result. The bound command was:

`python3 -B scripts/failure_gate/cli.py unified-run --task FG-00000006 --plan .local/tasks/FG-00000006.unified.json --tier test-standard`

The final run passed typechecking, all registered application/API tests, and
gate tests. The Workbench suite reported 4 test files and 36 tests passing; the
API suite reported 168 passing tests. The full `test-standard` workload also
reported 230 script tests passing.

Earlier runs are retained as failed records, not reclassified as pre-existing:
the first exposed missing test imports and invalid test assumptions; the second
exposed a batch-pass summary assertion that confused the current retry pass
count with the total saved-row count. Those issues were fixed, and the final
bound run passed. The supported Unified interface has no isolated-test retry
route, so diagnosis and revalidation used the same bound workload without
changing tiers or bypassing admission. No baseline was added.

## Remaining boundaries

The commit-then-reject client tests use deterministic in-memory persistence
mocks; they do not simulate a live network proxy dropping a production response
or prove production PostgreSQL/storage behavior. Existing API route tests cover
same-identity convergence with local test fixtures. Reload-persistent or
resumable uploads, cross-page progress persistence, cancellation/rollback,
changed-upload duplicate-label classification, authentication changes and
production deployment remain out of scope.
