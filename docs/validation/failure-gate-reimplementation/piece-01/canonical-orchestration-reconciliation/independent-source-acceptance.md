# Independent Piece 01 reconciliation assessment

## Decision

**Source acceptance: FAILED / WITHHELD. Reporting deliverable: COMPLETE.**

The delivered historical-text archive omits opening sections from two sources
while retaining the complete sources' immutable locators and SHA-256 values.
Consequently, the guard's intended valid historical baseline contradicts its own
mandatory text-hash assertion. REC-02, REC-05 and REC-06 fail. The other six
criteria are verified **only for their expressly limited source-review scope**.
No applicable criterion was dismissed as not applicable.

This is a fresh independent assessment, not a renewal of the previous report.
The historical `../post-repair-independent-acceptance.md` remains **BLOCKED**
and unchanged. Neither Piece 01 acceptance nor Piece 02 advancement follows.
Guard/fixture/runtime outcomes remain **NOT_RUN**, including the defective
positive fixture: the finding below is from actual bytes and source, not a run.

Machine-readable identities, comparisons and criterion decisions:
[independent-source-acceptance-evidence.json](independent-source-acceptance-evidence.json).

## Authority, independence and accessible delivery

The owner's current **“go”** is the separate Stage B invocation for assigned
task #164. It authorizes the independent source assessment and these two new
reports, not corrections, execution, copies, submissions or task proposals.
Stage A's delivery records the distinct **“Authorize Stage A only”** answer
and its question/query locator. That retained record is documentary provenance,
not a newly authenticated approval receipt or operational grant.

The assessor is this separately assigned Stage B context, which did not author
the Stage A reconciliation and made no edits to its inputs. The host does not
expose a cryptographically authenticated reviewer identity here; none is
invented. Git author names, task numbers and lifecycle labels are not independent
actor attestation or local Failure Gate authority.

Actual Stage A bytes were accessible at immutable Git commit
`3473b2c76f0f450fbbc9a0b73efef80704507e45`, tree
`41c119070b66b4a827f15b0b14bb4f606c1cb7b2`. The initially clean reviewer checkout
was `47119f00f92f2526c49c5861dea3ef62f26d1399`: its Stage A directory was absent
and its guard was the pre-edit version. This is an unsynchronized checkout, not
missing immutable delivery. Review used complete `git show COMMIT:path`
readbacks, without checkout, merge, synchronization or repair. This report binds
**that exact delivered commit**, not a guarantee about the mutable working tree
or any later publication. No global writer isolation or atomic native read is
claimed.

The controlling complete plan is
`docs/validation/task-plans/failure-gate-reimplementation/fg-r01-canonical-orchestration-reconciliation.md`,
SHA-256 `58dabab10ed3873cf1c2a7f391246f78060bbe050c7c6f5bff2359a98f6b072e`.
Both complete Stage A reports, all four current orchestration members, their
literal old/current mappings, original specification/plans, full old/new guard,
related planner guard and historical report including synchronization note were
reviewed. Full JSON inputs were parsed and their actual source spans,
allocations, descriptions and dependencies compared, not accepted from summary
counts or writer-supplied PASS labels. Canonical definitions came only from
`.agents`; archived text was treated solely as historical data.

## Three baselines and readback results

| Baseline | Exact identity and independent disposition |
|---|---|
| Obligation history | Original planning `a9bb36163439f69f190e8271b013c780254e2d43`; original publication `ef9ea13b37a4309ba7d90ef557105d32df3ce1cb`; frozen repair `58c8ded8493a3fce4e2441c226b6ca552cbad674`. Actual historical objects remain accessible; original obligations are not replaced by installed output. |
| Pre-reconciliation | Actual entry `47119f00f92f2526c49c5861dea3ef62f26d1399`; plan-pinned entry `41ae996707b0cf7e4d3c5478bdbb01d213e47138`. The recorded intervening plan publication is distinguished from the four already changed canonical sources. |
| Delivered implementation | Reviewed commit/tree above; new snapshot SHA-256 `6e7eeab4c1e8702d7725764e543d13b105a3bf7b3f2349eca6e8c6d5a120f9e9`. All 262 listed files match actual immutable bytes. The snapshot does not include itself or these subsequent independent reports. |

Additional ordinary readbacks establish:

- All 45 original and 234 repair snapshot entries match their **own immutable
  revisions**, not an assertion that the repair snapshot equals current input.
- All 248 preservation inputs retain entry bytes; independently recomputed
  preservation vector SHA-256 is
  `de6aa7f7fc9baf4ffb2e38bc46d008d9b0dadb1b479e3840f6d4f0aff03af246`.
- All 115 current manifest bindings match delivered source bytes. Independent
  enumeration finds all 50 tracked resources under the five declared canonical
  roots bound, and all 82 actual Markdown reference occurrences accessible and
  bound. Historical reference observations remain historical.
- All 36 full tracked payloads retain their entry bytes and declared hashes.
  Original and repaired ledgers retain all 1,961 historical units. The current
  overlay has 1,962 units: 24 unchanged families reuse exact repaired shards;
  four changed families have 257 current units and 256 complete historical
  relations. Actual text/spans, prior owners, semantic-owner inclusion, role
  coverage, evidence/resume fields and nonstructural coverage were compared.
- All 26 other archive entries equal their immutable source bytes. The two
  exceptions below are real content defects **despite the new archive's own
  file checksum matching the delivered snapshot**.

## Criterion matrix

| Criterion | Status | Independent finding and evidence |
|---|---|---|
| REC-01 — controlling inputs/authority | verified | The complete controlling plan, current `.agents` sources, original specification/plans, frozen history and actual delivery are accessible and bound. Stage B has a separate current invocation. Stored historical exceptions, installation descriptions and lifecycle labels supply no current authority. Defective archive entries are assessed against actual immutable objects, not substituted for them. |
| REC-02 — immutable history/literal lineage | **failed** | Original reports/shards/snapshots remain unchanged and all 256 old-to-current relations are present, including required anchors. However, the newly claimed byte-bound historical archive loses substantive opening text in two immutable sources: F-01. Complete historical text preservation in this delivered artifact is not established. |
| REC-03 — current allocation/semantic owners | verified | Independently compared every current source-14–17 unit and all-family retention against actual source spans and the original 18 responsibilities. No missing clause, case or retained owner was found. These are source-allocation decisions, not runtime requirement passes. Per-unit decisions and all-family provenance are in the evidence JSON. |
| REC-04 — tracked-first/six conditions | verified | Exact current section, reference cases and handoff require host necessity, complete tracked original/readback first, full copy comparison, full native/dependency/binding readback, durable mapping/cleanup, fail-closed handling and no authority transfer. No copies or submissions were made. |
| REC-05 — baseline/closure/evidence impact | **failed** | The three baselines, current bindings, output snapshot and A1–A7 impact splits are otherwise properly distinguished. But `/sources/7/text` and `/sources/27/text` do not match their declared immutable locators/digests: F-01. Binding the archive file itself cannot establish those nested historical bindings or renew dependent guard evidence. |
| REC-06 — concrete inert guard/retained protections | **failed** | Full 719-line delivered guard and pre-edit guard were read, along with the unchanged planner guard. Required positive/mutation assertions and fixed owners are authored, but the intended historical positive necessarily contradicts the line 71 equality on the delivered archive: F-02. Older rejection fixtures could throw on the invalid shared baseline rather than their intended mutation. Nothing was executed. |
| REC-07 — handoff/native/caller preservation | verified | Source handoff explicitly leaves acceptance pending. Full stored primary/verifier/review descriptions match their tracked plans across entry, final and publication-sync records; dependencies remain `[]`, `[#158]`, `[#160]`. All are historical-only observations. Caller/configuration files and full protected payloads remain unchanged, including literal `pnpm --filter db push`; no native approval, current PASS or global exclusion is renewed. |
| REC-08 — fresh independent snapshot assessment | verified | Distinct non-author reviewer context, accessible immutable delivery, full criterion dispositions and independent final identity readback are recorded. No reviewed input was repaired or self-accepted. This verifies the assessment's independence/binding, **not acceptance of the failed delivery**. |
| REC-09 — inert state/no advancement | verified | Truthful FAILED source disposition; prior BLOCKED retained; STAGED/UNKNOWN/NOT_RUN/NONE/UNESTABLISHED retained. No project checks, Gate operations, task writes/proposals, activation, copies, runtime proof or Piece 02 advancement. Future runtime obligations are deferred to their original gates, not marked satisfied or N/A. |

## F-01 — incomplete historical archive with complete-source identities

**Owner:** reconciliation author / discovery source custodian.
**Classification:** delivered source defect, not an expected path relocation,
method assumption, permitted hash refresh or missing future runtime capability.

At the reviewed commit, `historical-inputs.json`:

| Entry | Actual immutable source hash | Actual archived text hash | Missing prefix |
|---|---|---|---|
| `/sources/7`, `.agents/skills/failure-gate-v4/reference/implementation.md` (archive lines 53–56) | `b9d139c767d2dd474f4abae311cde111e29087fec8090007d5d8cb6f5a06b43d` | `e935fa160ffbec7b5d432d92e717d477c7c2f0b39ebe560d5b597eaa80f0079f` | First 13 lines / 835 bytes |
| `/sources/27`, `docs/validation/failure-gate-reimplementation-specification.md` (archive lines 173–176) | `7bd8aadd6007ed7c01f118d6cbb83d70ea52d79cecfc6eaafc2234ee869eb026` | `5ec2c87df1a3ca175fbbc6765aaf3d34f9713b8d6447e07061311cd03a33569a` | First 52 lines / 5,490 bytes |

Each entry declares `58c8ded8493a3fce4e2441c226b6ca552cbad674:SOURCE`
and the complete source's hash, but its `text` is only the remaining suffix.
The first omission includes mandatory evidence/recovery and execution-monitoring
reference requirements. The second includes the series purpose, canonical-source
boundary, execution ordering, source/runtime separation and complete 18-piece
stage table. These are substantive contract inputs, not dispensable whitespace.
The evidence JSON includes the omitted text and independently obtained byte
identities. Original immutable files and original/repaired rows were not altered.

## F-02 — intended valid guard baseline is internally inconsistent

**Owner:** reconciliation author / inert guard author.
**Evidence:** `scripts/test/failure-gate-reimplementation-source.test.mjs`,
lines 41–59, 62–73, 183–185 and 219–222 at the reviewed commit;
guard SHA-256
`93048bef8b4bfb44097886fea8aec9b75c3f80b49839a7d99757c2eda4b8e3dc`.

`loadDelivery()` sources historical `texts` from this archive.
`verifyDelivery()` line 71 requires each declared `source.sha256` to equal the
SHA-256 of those text bytes. Both F-01 entries violate that equality. Therefore
the source-defined positive `verifyDelivery(loadDelivery())` cannot meet its
own declared valid-baseline condition. This conclusion does not import, invoke
or simulate the guard.

The older mutation loop calls `assert.throws(() => verifyDelivery(data))`.
With this invalid shared baseline, rejection alone would not establish that
each intended mutation was detected. Current overlay and ordered-submission
assertions remain authored, but do not repair this loss of trustworthy historical
positive/negative coverage. **No PASSED or executed FAILED result is claimed.**

The unchanged related planner guard remains separately bound at SHA-256
`0e15d3302692b5fc7e84a574231e8248c32740c30c497afd69f25e32a3c8cecf`;
its internal timeout is not a budget grant, and its source was not run.

## Semantic-owner review and historical evidence treatment

Current stable anchors include `C14-0026`–`C14-0035`, `C15-0020`,
`C15-0034`–`C15-0036`, `C16-0004` and `C17-0010`. Historical
`R14-0026`–`R14-0035`, `R15-0020`, `R16-0004`, `R17-0010` remain intact.
The new table case is not inferred from row positions or lost when counts move.
Old local-only/initial-drafting allowances are explicitly superseded, not
promoted into present permission.

Owner meaning was compared to the original specification: discovery 01;
authority/bootstrap 02 and operational authorization 07; input/payload integrity
08; evidence/retention 16; real caller/native integration/cutover 18. The
tracked-original/durable-copy conditions correctly require 08/16, not merely
discovery. Eligibility and no-authority-transfer conditions retain 07/18.
Broader historical allocations remain retained where they already applied.
Persistence 03, supervision 04 and their authentic proof gate 05; registry 06,
checked runner 09, telemetry 10, diagnostics 11, classification 12, final writer
13, administrative closure 14, restore 15 and reclaim 17 keep their original
roles and gates. No staged source review substitutes for their runtime evidence.

A1 remains preserved at its old native-observation snapshot; A3's unchanged
caller/source observations are independently supported without executing callers;
A7's old truthful BLOCKED conclusion stays intact. A2's current allocation is
newly assessed here. A4's current guard evidence remains failed because of
F-01/F-02. A5's native history stays historical while current handoff is separate.
A6's old 45/234 immutable matches remain true; current closure/snapshot matches
do not cure the nested archive mismatch. No old PASS is inherited.

## Repair boundary, resume and final identities

This assessment does **not** authorize or perform a correction. The smallest
next action is an explicit owner-authorized Stage A repair that restores both
archive entries to complete immutable source bytes, preserves the authentic
complete-source digests and all historical failures, and rebinds every affected
archive/guard/output dependency. Merely changing declared source hashes to the
truncated text hashes or weakening the positive assertion is not a valid repair.
A distinct authorized independent reviewer must then assess the exact revised
snapshot and affected criteria. No native task is proposed or created here.

Before publication, the assessor re-read the exact immutable input vector,
canonical closure, plan, guard, native-history dependencies and output identities.
Final readback details are in the evidence JSON. These two new reports are
outside the Stage A snapshot and cannot renew its evidence. Their publication
does not assert atomic final-writer protection, global current freshness or
concurrent-writer exclusion.

Final scope: controls **STAGED**; governance **UNKNOWN**; guards, fixtures,
imports, syntax checks, project checks and runtime **NOT_RUN**; local
ID/tier/grant/decision **NONE**; consumed/remaining execution accounting
**UNESTABLISHED**. No store/allocator/CLI access, workflows/CI, signals, reclaim,
restore, protected-plan change, native lifecycle operation, automatic hook,
merge/deploy operation or advancement was performed by this source assessment.
Actual runtime proof remains separately authorized at Piece 05; restore 15,
reclaim 17 and real callers/cutover 18 retain their independent gates.
