# Pair 02 verifier — pre-repair gap publication

This publication precedes scoped source repairs. Inspected delivery HEAD:
`dbb8c4fdd5c3f9a60a7c878cdf4a4d48971eca60`, initially clean. Source only:
no imports, parsing/compilation, guards, tests, package commands, stores or signals.
Native #169/#170 full descriptions were fetched through the supported task
reader and compared byte-for-byte with their existing tracked plans; both match,
with dependencies #168 and #169 respectively. The authoritative primary and
verifier digests remain the pins in their complete plans.

## Fixed expected versus observed outcomes

| Fixed criterion | Expected source outcome | Actual pre-repair observation and evidence | Disposition / action |
|---|---|---|---|
| C01 | Permanent unique committed namespace/identities across cancellation/import/restart | `schema.sql` permanent namespace/ID triggers and unique project/ordinal/local ID; `store.py` BEGIN IMMEDIATE allocation/audit; `migration.py` fenced high-water/ID union; owning restart/tombstone/allocation-race cases authored | verified by independent source inspection only; allocation proof remains Pair 03, isolated restore Pair 05 |
| C02/C03 | One assignment and exact versioned decision/plan/graph, atomically audited | Single task row and bound immutable decisions; serialized assign/admission/audit rollback. However `CheckedAdapter` retains caller-owned nested scope after one construction-time graph check, and `dispatch_gate` passes that scope to the carrier without comparing it with the durable run | failed source boundary; G1 below, repair exact scope checks and immutable adapter ownership |
| C06–C08 | Invalid limits/missing registration/unknown children deny launch or release; bounded capture/typed acknowledgements | Integer/aggregate limits, registration-before-attempt, typed stop/storage and bounded capture are authored. Reservation exceptions before `reserved=True` skip adapter cleanup/uncertainty, even if commit outcome is unknown | failed source boundary; G2 below; actual independent provider/budget authority remains unavailable and explicitly deferred |
| C10 | Single-flight/resources/accounting retained until acknowledged stopped/quarantined | Serialized reservations, unique open-run/resource rows, charged attempt before release, uncertain finish requires exact recovery, audit-failure rollback retains leases. G2 weakens error-path handling | failed affected path; repair G2; other owning race/accounting cases inspected, NOT_RUN |
| C15/C16 | Fenced restore cannot reuse IDs/reset original grants/clear uncertainty | Authenticated inventory, new restore epoch/suspended tasks, retained grant lineage and counters, post-backup union, separate recovery acknowledgement authored. Existing restore case covers IDs but omits a concrete post-backup consumed-grant/owned-resource union regression | failed required regression coverage; G3 below; no actual restore required or authorized here |
| Source-only exit / C18 | Complete inert source and native bindings; fresh independent post-repair acceptance | All modules/schema/cases are inert and accessible; no runtime dispatch wired. Primary handoff already records a conflicting provisional `CORE6-02-I` versus finalized `CORE6-02-V` verifier-key scope wording | source-only boundary verified; key-equivalence acceptance blocked, G4 below; preserve both complete native plans |

No required case has a behavioral PASS. “Verified” above means independent
inspection of the stated source for this declared stage, not current runtime
readiness. The fixed acceptance matrix remains unchanged in both full plans.

## Gaps published before repair

**G1 — Mutable/unchecked dispatch scope (implementation defect).**
`provider.py:55–65` stores the caller's scope, checking its graph only once;
`store.py:347–362` revalidates the persisted binding but passes the independent
`scope` argument to `release_gate`. Mutating nested argv/hooks/limits/resources
after construction can therefore make the delivered scope differ from the
durable reservation. Repair: own a deep copy; check complete scope, exact graph,
binding, limits, grant, snapshot, resources and operation against the durable
run inside the serialized dispatch transaction before gate release. Author
positive-baseline targeted negatives at both owning boundaries.

**G2 — Unknown reservation write skips cleanup (implementation defect).**
`provider.py:72–78,94–98` sets its cleanup flag only after `reserve` returns.
A commit/write exception may leave an authoritative reservation while skipping
the cleanup/retained-uncertainty path. Repair: treat an attempted reservation as
possibly committed; ask the existing independent carrier to reconcile/stop only
the exact entry's possible owned work and retain uncertainty even when reservation
confirmation or journal health is absent. No re-reservation, signals, refund,
replacement launch or invented recovery is permitted.

**G3 — Post-backup accounting/ownership case missing (coverage defect).**
`tests_foundation.py:417–451` proves prospective ID union but uses empty grant,
run and resource lists. Author a concrete isolated case preserving post-backup
attempt consumption, original deadline/epoch, uncertain run and resource
exclusion; assert regression denial and retained backup state on failed merge.
Keep the suite unwired and NOT_RUN.

**G4 — Protected native scope wording discrepancy (unresolved binding).**
The immutable primary says `CORE6-02-I declared-stage acceptance including scoped
repair`; the finalized native verifier explicitly binds `CORE6-02-V declared-stage
acceptance including scoped repair`. Exact finalized verifier key stays unchanged.
No replacement key, equivalence or native amendment is fabricated. The native-plan
owner must provide authorized reconciliation of the retained primary expression
with the actual finalized verifier binding before acceptance relies on equivalence.
Source repairs can proceed independently without changing either protected plan.

## Deferred external proof, not implementation defects

Governance UNKNOWN; standalone adoption PENDING; local Gate identity NONE;
executable graph NONE; selected tier/decision/effective limits/remaining
consumption UNESTABLISHED. Real independent carrier, authentic authority and
consistent private-state snapshot are not installed or probed. Their absence
blocks Pairs 03–06 runtime claims, not the permitted source repair.
The storage/approval/supervisor custodians own the exact next-stage inputs stated
in the retained primary handoff. Neither fixtures nor native completion can
replace those inputs.

After repair, affected delivered-source evidence must be rebound, and a fresh
independent acceptance route must inspect the changed source and prospective
cases. The repair author's own readback is insufficient. Preserve this original
gap publication and the primary's handoff/snapshot as history.
