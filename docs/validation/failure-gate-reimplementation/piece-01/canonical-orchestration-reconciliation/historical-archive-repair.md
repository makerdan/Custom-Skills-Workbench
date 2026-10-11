# Owner-directed historical archive repair

## Scope and authority

The owner explicitly requested: **“I want you to fix the historical archives
no matter what”** after the independent FAILED assessment. This is authorization
to repair its F-01/F-02 source defects and their affected delivery bindings,
not permission to erase the findings, rewrite canonical definitions, execute
guards or grant runtime/advancement authority.

Repair entry commit: `c190990008a5bc51a328c46bfd7302461461796a`.
The original Stage A delivery remains accessible at
`3473b2c76f0f450fbbc9a0b73efef80704507e45`. The prior independent reports and
original/frozen snapshots are retained byte-for-byte. This supplement, its
evidence, and the deliberately updated current delivery bindings describe
new repair output; they do not reinterpret the original reviewed snapshot.

## Restoration

Both affected `historical-inputs.json` entries now contain the **complete exact
UTF-8 bytes** from their already-declared immutable locators at
`58c8ded8493a3fce4e2441c226b6ca552cbad674`:

| Source | Restored opening content | Retained complete-source SHA-256 |
|---|---|---|
| `.agents/skills/failure-gate-v4/reference/implementation.md` | First 13 lines / 835 bytes: title, scope and mandatory evidence/recovery and execution-monitoring references | `b9d139c767d2dd474f4abae311cde111e29087fec8090007d5d8cb6f5a06b43d` |
| `docs/validation/failure-gate-reimplementation-specification.md` | First 52 lines / 5,490 bytes: canonical authority, ordering, source/runtime separation and complete 18-piece stage table | `7bd8aadd6007ed7c01f118d6cbb83d70ea52d79cecfc6eaafc2234ee869eb026` |

The other 26 archive entries are unchanged. Source digests, locators, original
rows, allocations and current canonical definitions were not rebased or weakened.
The repaired archive file SHA-256 is
`9fca3eb813fca26884b7f310e3cc6a68ae293d064d06ed3d9a78e8d6975b5dbe`.
The archive remains historical text data only, never an alternate skill source.

## Regression Guard

Location: `scripts/test/failure-gate-reimplementation-source.test.mjs`.

The original valid-baseline, complete-source digest, literal-span, ownership,
native-history and negative assertions remain. Both independent archive-file
pins now bind the complete repaired archive. A new equality assertion keeps
the archived `text` and loaded `texts` representations identical.

Two concrete negative fixtures reproduce the exact omissions: remove 13 opening
lines from the implementation contract, or 52 from the specification, while
retaining the immutable complete-source hashes. These must be rejected by the
existing digest boundary; no assertion is removed or changed to accept truncated
text. Both fixtures and the entire guard remain **AUTHORED / NOT_RUN**.

## Delivery and evidence impact

Current `source-manifest.json` rebinds the archive and changed guard.
`delivery-binding.json` and `evidence-impact.json` append this separate owner
direction, exact pre-repair identities and the affected dependency dispositions.
The current `delivery-snapshot.sha256` is deliberately republished for repaired
output, including this supplement and its evidence; the original Stage A
snapshot is preserved by its immutable Git locator, not mislabeled as current.
Neither original Piece 01 snapshot is modified.

F-01/F-02 and REC-02/REC-05/REC-06 need fresh independent assessment on these
new bytes. Existing unaffected source observations remain attached to their
own snapshots; A4/A6 and affected current handoff claims are not automatically
renewed. The prior `independent-source-acceptance.md` and its evidence remain
**FAILED** for their original delivery. The older independent report remains
**BLOCKED**. Neither result is rewritten to PASS.

Actual ordinary byte/hash readbacks and before/after output identities are in
[historical-archive-repair-evidence.json](historical-archive-repair-evidence.json).
These are author repair evidence, not project-check or independent acceptance
results. The output snapshot excludes itself; this evidence does not hash the
snapshot that contains it, avoiding circular bindings.

## Validation and independence boundary

Verification is ordinary Git/text/JSON/hash readback only: compare all 28 archive
entries against their exact immutable Git objects, retained complete-source
digests and original shard literal spans; read back current archive/guard/output
bindings and preserved reports. No guard, import, syntax check, test, build,
workflow, Gate/store/allocator/CLI, runtime proof or signal is permitted or run.
A matching source digest is not a passing guard or operational validation result.

This context authored the repair and **cannot independently accept it**.
Independent source acceptance remains **PENDING** for the repaired snapshot.
A later separately authorized non-author reviewer must re-read the actual
revised delivery and affected criteria, retaining this repair and both prior
outcomes. No new task, automatic review loop or Piece 02 advancement is created.

Final state: **STAGED**, governance **UNKNOWN**, guard/fixtures/checks/imports/
syntax/runtime **NOT_RUN**; local ID/tier/grant/decision **NONE**; effective
execution accounting **UNESTABLISHED**. Existing proof gates 05, restore 15,
reclaim 17 and callers/cutover 18 remain unchanged.
