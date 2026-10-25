# Verified and immutable ZIP ingest

## Scope and authorization

Existing native association: 200. Local admission: FG-00000003, revision 3,
`.local/tasks/FG-00000003.unified.json`; exact complete scope and separate owner
authorization retained in `task-plans/upload-integrity.json`.
The workspace restart/resume observation is **UNVERIFIED, owner-waived only for
this exact task scope**, not passed. No shared policy, budgets, historical seals
or readiness flag changed. Separate verification was not selected.

## Architecture and actual provider capability

Browser single/batch callers still receive `uploadURL`, `objectPath`, `metadata`
and PUT application/zip. The URL now targets the authenticated same-origin API;
default browser fetch sends same-origin session cookies. There is no new cloud
PUT grant. The existing sidecar signer only documents object, verb and expiry;
no undocumented size constraint was assumed.

Existing installed `@google-cloud/storage` supports `save` with
`preconditionOpts.ifGenerationMatch: 0` and `bucket.file(name, {generation})`.
These are the actual SDK operations used: create-only writes and fixed-generation
reads, not a claimed sidecar feature. Regression doubles model those semantics;
no live cloud upload/overwrite/deletion, IAM inspection or destructive probe ran.

## Session, integrity and persistence contract

Server-issued opaque upload identities are owner-hash scoped. A durable zero-byte
session object binds owner, declared size and 15-minute transfer expiry. API
ingest checks owner/expiry, rejects encoded bodies, caps actual streamed bytes
at 20 MiB, enforces declared-size equality, and writes staging create-only with
SHA-256 metadata. Identical retries succeed; substituted bytes require a new URL.
Transfer has a 120-second deadline. Staging has no read ACL.

Finalization reads a fixed staging generation, checks actual streamed size
against metadata and the ceiling, and rejects staging aged 30 days. Parsing
is asynchronous, sequential, without filesystem extraction: at most 256 entries,
60 supported text files, 200,000 bytes per file, 2,500,000 bytes total, and a
10-second parsing deadline. It checks ZIP signatures/headers, stored or raw-deflate
methods, CRC and sizes, fatal UTF-8, traversal, symlinks/special files,
NFC/case collisions, SKILL.md and the existing credential policy. Unsupported
files are rejected rather than silently included in a downloadable archive.
Client-manifest disagreement fails before approval or version insertion.

Approved bytes use a distinct server-only namespace and create-only writes,
with server-owned private ACL and digest metadata. No staging grant reaches
that key. Upload UUID is the durable version/idempotency identity. A PostgreSQL
transaction advisory lock serializes that identity across replicas and across
the initial-skill/new-version endpoints; no correctness claim relies on an
in-memory production lock. Retried saved requests inspect the durable row and
owner/details/files, returning the same version even if staging later changes.
Conflicting retries cannot repurpose an accepted upload.

Approved storage objects are created before database commit. A failed commit
leaves an orphan, not a downloadable version: authenticated approved downloads
also require a database version owned by the caller. Shared downloads resolve
their version first. Retrying the same upload reuses the create-only object if
its digest/owner/state agree. A mismatched prior approval fails closed.
Storage failures are retryable 503 responses; content errors are actionable 400
responses, and cross-owner use is forbidden. No content/provider errors are logged.

## Cleanup and compatibility

Thirty-day retention applies to staging, sessions, rejected uploads and orphaned
approved objects. Saved paths remain protected. Production deletion rechecks
database references under the same per-upload advisory lock used by finalization.
Old staging/finalization cannot attach an object being garbage collected.
Failed deletes remain for the next scheduled daily cleanup.

Historical objects/versions retain their existing paths, ownership and sharing
behavior; there is no migration/revalidation of historical archives. The anonymous
gallery projection is unchanged. OpenAPI is the contract source; its new binary
PUT route and revised URL semantics are generated through the supported Orval
promotion script, not hand edits.

## Requirement-to-delivery map

- F-002: `storage.ts` streamed cap and `objectStorage.ts` declared/actual checks.
  `upload-integrity.test.ts` asserts exact maximum accepted, maximum-plus-one
  rejected for declared and chunked transfer, false sizes rejected without a
  staging object, and replay/substitution/expiry/owner outcomes.
- F-003: `skillArchive.ts` and `skills.ts` derive files from validated bytes and
  require exact manifest equality. Initial and new-version tests assert malformed,
  substituted, traversal/collision/credential/unsupported/count/expansion inputs
  produce no version or downloadable approved object. Parser tests exercise
  deflate, malformed headers, CRC, symlinks, encryption and expansion lies.
  Existing route/shared validation matrix remains in the API workload.
- F-005: `objectStorage.ts` approved namespace/create-only precondition and
  `skills.ts` durable replay/transaction lock. Both endpoint tests concurrently
  finalize, overwrite staging, retry, download privately and share anonymously;
  assert a single durable version, exact original bytes and extracted files.
- Recovery: both endpoints inject storage read/write and DB insertion failures;
  assert unavailable orphan state and safe successful retry. Cleanup tests assert
  saved approved retention, staging/session deletion, post-enumeration saved
  reference protection and retryable deletion failure.

## Validation and residual limitations

Required command: sealed-context `unified-run --tier test-standard`.
Observed results are retained in the local coordinator's run records and the
execution handoff `.local/tasks/FG-00000003.delivery.json`. That handoff maps the
final sealed revision, tested source snapshot, actual run ID and each step's
observed result. It is written only from completed runner output, not assumed
from this document. The task cannot complete on a nonpassing or stale run.
Code generation completed through `scripts/failure_gate/run_codegen.py`.
An initial outer pnpm writer wrapper failed with `writer lock queue expired`;
no workload PASS was claimed. Direct invocation of the existing coordinated
codegen entry point succeeded; no lock/runner policy was changed.

Earlier runs remain failed records. The first two stopped at embedded-plan
Markdown interpretation; supported formatting-only amendments removed duplicate
heading/metadata syntax without deleting approved requirements. The next run
passed typechecking and Gate tests, while API tests found the relative URL
response-schema mismatch and a fixture still using the retired upload format.
The OpenAPI source/generation and fixture were corrected; no failure was
classified as pre-existing and no baseline was added.

Global quotas/rate limiting and malware scanning are not implemented. Aggregate
concurrent request memory is not a global quota. Replica count/IAM and live
provider integration behavior remain unobserved; SDK/precondition doubles are
not cloud acceptance. Historical remediation and production deployment remain
out of scope. Physical provider administrators/service credentials can replace
objects; the immutability boundary here is outstanding client upload authority,
not a provider retention lock.
