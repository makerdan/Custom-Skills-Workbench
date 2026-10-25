# ZIP rejection diagnostics delivery

## Governing context

Approved native scope: Explain Skill ZIP Rejections. Local admission:
`FG-00000005`, sealed revision 2, `.local/tasks/FG-00000005.unified.json`.
The complete source specification is `docs/validation/task-plans/zip-rejections.json`;
the native assignment retains the full upload review contract and exclusions.
Material existing behavior/error-path, data-integrity and compatibility repair.
Normal Regression Guard declaration, no exception or deferral.
Separate read-only verification: **not selected**.

Unified contract: `cc3b6bf33682701a17e89288bc1afe64d6440ac7856d0b5d6eb1ba5a2dfff15c`.
Canonical Regression Guard: `.agents/skills/regression-guard/`, adopted package
`1e19c766f4eb453d7a123df93a10ea43925dc520a10f6fa078b9143d1d2bf4a3`.
The assigned tier is `test-standard`,
unchanged workload in `docs/validation/unified-policy.json`.
Admission was completed before application edits; revision 2 adds the small
shared workspace package and its dependency/reference wiring within the same
approved scope, with no validation running during amendment.
The baseline catalog was inspected successfully and contains no records.

## Architecture and decisions

- Retain browser preflight, bounded authenticated ingest, owner-scoped staging,
  actual-byte server parsing, manifest equality and immutable approved objects.
  No transfer, cleanup, quota, ownership or historical-version redesign.
- A dependency-free workspace package shares the existing extension allowlist
  and diagnostic formatting, without browser dependencies on server modules.
  Limits remain 20 MiB compressed, 60 files, 200,000 bytes/file and 2,500,000
  extracted bytes; existing parser-specific bounds remain.
- Reject unsupported entries rather than silently omitting them. Directory
  entries are not content files. A directory named `__MACOSX` is not itself a
  binary format: supported-extension, valid text inside it remains subject to
  the existing server rule and is no longer silently discarded by the browser.
  Typical `.DS_Store`/unsupported sidecars fail extension policy, while
  supported-extension AppleDouble bytes fail text validation. Guidance tells
  users to remove metadata and repack, not convert arbitrary binary files.
- Reuse `{ error: string }` and existing HTTP statuses. Extension errors do not
  assert binary contents. Invalid UTF-8 and NUL bytes have separate messages.
  Path decoding/unsafe-path/unknown structural failures remain generic.
- Diagnostic paths are display-only, bounded to 160 characters, strip control
  and bidi formatting and redact known credential-shaped values. They never
  replace validation or identity paths. React renders diagnostics as text.
  No contents, staging identifiers, storage paths or stacks are included.
- Upload forms unwrap the existing API error field locally; unrelated API
  presentation and retry semantics are unchanged. Invalid bytes are not
  automatically resubmitted. Correct/reselect the ZIP; transient failures
  retain existing manual retry behavior.
- Content-policy parity is covered, not universal ZIP-format equivalence.
  The server retains its stronger layout/range/descriptor, flag and deadline
  checks. Browser decompression support still depends on DecompressionStream.
  Actual bytes always remain authoritative.
- No original ZIP was supplied or inspected. The user's offending entry remains
  unknown. Verification uses generated fixtures and storage/database doubles,
  with no user cloud objects, real uploads, IAM changes or production deployment.

## Requirement map

| Label | Planned recurrence guard | Delivered cases and assertions | Result |
| --- | --- | --- | --- |
| R1 | Browser and direct API reject unsupported/macOS entries, before upload locally | Shared `contentRejections` fixture matrix in `test-fixtures/skill-archive-validation.json`; `skillZip.test.mjs` rejects every entry instead of omitting it, and verifies supported text under macOS directories is retained. `upload-integrity.test.ts` submits the same cases with a clean forged manifest to both initial and version routes. UI harness initial/version and batch assertions require zero grants/PUTs/saves on preflight rejection. | PASS in bound run below |
| R2 | Distinct file/reason/action for extension, UTF-8 and NUL failures; safe diagnostics | Parser and actual-byte fixtures assert path/reason/rebuild guidance, no payload/stack/storage exposure; hostile and long credential-shaped filenames are text-only, redacted and bounded. Manifest cases distinguish extension/NUL failures. Valid Unicode text and supported extensions remain accepted. Actual `ApiError` instances exercise upload-specific prose without HTTP boilerplate. | PASS in bound run below |
| R3 | No invalid persistence; retain version draft and allow corrected ZIP save | Initial/version actual-byte fixtures assert no DB version, no approved write and download 404; corrected bytes create one version and repeated finalization converges. UI harness retains filename/label/name/description and alert after local rejection; corrected selection saves once. Version API rejection retains filename/label and clears on corrected success; existing skill-isolated drafts, integrity, limits, ownership and immutable-byte regressions remain in discovery. | PASS in bound run below |

## Validation evidence

Required command:
`python3 -B scripts/failure_gate/cli.py unified-run --task FG-00000005 --plan .local/tasks/FG-00000005.unified.json --tier test-standard`.
The adapter supplies sealed-context `TASK_PLAN_FILE` for its supervised commands.
Observed result: **PASS**. Run `69f7722c-14b4-4938-a5ae-63f39048ca7d`,
sealed revision 2, unchanged affected snapshot
`5e78127b8eb5872157a9098eb89095d9e3e1788b41c5480c1cfa588383161afc`.
Typecheck passed; scripts Node 227/227, browser Node 56/56, API Node
165/165, UI Vitest 28/28 across four files, Gate 102/102. No skipped,
cancelled or failed required tests; no baselines ignored or isolated retries.
Raw logs: `.failure-gate/runs/69f7722c-14b4-4938-a5ae-63f39048ca7d/`
(`typecheck/raw.log`, `tests/raw.log`, `gate-tests/raw.log`).
The supported `unified-complete` route accepted this run with `assessment: PASS`.
This results-only update was made after recording local completion; application,
fixture, test, dependency and policy sources are unchanged since the run.

Both managed application workflows restarted successfully. API build/listener
and Vite startup logs were clean. The unauthenticated preview screenshot showed
the expected sign-in landing page without browser errors; it is not evidence
of the protected form's appearance. Protected form behavior was verified by the
existing isolated DOM harness rather than a live signed-in browser session.

Recurrence-detection assessment: reverting browser omission would make the shared
unsupported-entry rejection cases resolve instead of reject; restoring generic
server diagnostics would fail path/reason assertions; clearing drafts on rejection,
requesting authority before parsing, or persisting rejected content would fail the
retained-fields, zero-call or zero-persistence assertions respectively. This is
source/fixture reasoning, not a claimed old-source test execution.
