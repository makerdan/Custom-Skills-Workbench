# Version-bound historical source test data

These compressed JSON fixtures are inert test data, **not canonical skills,
native records, current approval evidence or executable source authority**.
Current custom skill authority remains under canonical `.agents`.

The retired documentary generations must be tested against the bytes they bind,
not whatever canonical sources happen to be installed today. Changing current
policy must not require rewriting old evidence to keep unrelated tests passing.
Current paired-task safety semantics also have direct live-source coverage in
`scripts/test/current-paired-contract.test.mjs`.

| Fixture | Recorded Git source anchor |
|---|---|
| reimplementation | `43410e1` |
| paired-handoff | `5b8f4dc` |
| paired-policy | `d9b7740` |
| paired-staging | `c99d99f` |
| core6 | `617aea7`, with the four orchestration inputs resolved to their exact manifest-pinned bytes from `c99d99f` |

Each fixture contains its full anchor revision, `authority: false`, and the
required path-to-byte closure. Core6's individually resolved inputs additionally
record their actual Git revision; it is a manifest-bound closure, not a claim
that every input came from one simultaneous checkout.

Entries store base64-encoded original bytes plus SHA-256. Encoding keeps source
text inert and preserves exact bytes, including authored uploaded inputs needed
by historical binding tests. Compression avoids committing large expanded copies.
The reader pins the whole compressed fixture independently, bounds expansion,
checks every requested member hash and rejects missing/path-traversing inputs.
It never falls back to current files, runtime mirrors or environment metadata.

Fixture extraction required no user-supplied original receipts. All inputs came
from actual tracked repository history. Tests need neither Git history nor
platform/private workspace content at execution time.

When deliberately updating a historical contract test, identify the intended
generation and exact input bindings first. Preserve old results and do not
fabricate historical success, approval or runtime acceptance. A new source
generation should have its own explicit binding rather than silently replacing
these bytes.
