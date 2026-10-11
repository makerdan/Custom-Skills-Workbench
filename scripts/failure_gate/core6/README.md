# Standalone Core foundation — inert source

This directory is **authored, not imported, initialized, exercised, registered
or activated** by Pair 02. No source-only review demonstrates runtime readiness.
There is no CLI, environment-variable approval switch, default grant, active
provider, package dependency, legacy import or platform completion proxy.

## Source and future entry boundaries

| File | Authored owning boundary |
|---|---|
| `schema.sql` | Additive `core6_` tables, permanent IDs/namespace, unique task identity, immutable decisions/audit/history, single-flight/resources, immutable original grant/run lineage |
| `model.py` | Exact bindings, integer finite limits and aggregate reserves, original monotonic lineage, bounded descriptor reads, typed stop/storage and complete raw-result checks |
| `store.py` | Caller-supplied SQLite connection, explicit schema entry, transactional CAS/idempotency/audit, allocation/task transitions, approved original grants, queue revalidation, pre-registration/attempt charge, serialized gate release, retained uncertainty and acknowledgement-only release |
| `migration.py` | Authenticated consistent legacy inventory, additive preservation, fenced SQLite backup/isolated restore, post-backup union and original accounting, externally proven old-writer fence, separately acknowledged reconciliation |
| `provider.py` | Actual supported authority/carrier ABI and checked adapter; absent provider denies. Exact approved graph, no shell passthrough or remote/reclaim dispatch |
| `capture.py` | Bounded combined-stream spooling, overflow/EOF/write/fsync failure rejection, typed storage result requiring actual storage-provider verification |
| `tests_foundation.py` | Concrete isolated SQLite/store/adapter/input/capture boundary assertions, positive fixtures and targeted negatives; prospective only |

## Required host integration, not installed here

Reuse the observed Python/SQLite coordinator substrate; retain legacy SQL tables,
events, failure/repair records, consumed grants and permanent namespaces. Do not
point this code at a live database or apply the additive schema without an actual
bounded bootstrap grant, consistent state preservation and independent carrier.
No live coordinator binary is included in source/branches.

An independent host supervisor/guardian must acquire and verify a finite
whole-entry receipt **before** constructing `Foundation`, opening any connection,
reading inputs, running migration/schema code, consulting approval or queueing.
It must cover SQLite lock/commit waits, blocking provider calls, synchronous/
asynchronous setup/tests/hooks, stream reads/writes, cancellation, termination,
verification, capture and the outer parent lifetime. A caller timeout, same-loop
timer, wrapper or lease is not this carrier. `Carrier.verify_entry` verifies that
already-running outer control; it does not create one.

The provider must resolve the complete registered argv/root/aliases/hooks/config/
discovery/children graph, authenticated decision/policy and current revocations.
`CheckedAdapter` hashes that complete graph, never accepts arbitrary argv.
The host must make final current decision verification and private gate release
atomic against external decision writers, in addition to SQLite serialization.
Exact owned process incarnations and transitive scope belong to the independently
verified carrier; it must deny graphs that can escape supported containment,
cover guardian/supervisor/owner loss and retain durable exclusion after uncertainty.
No provider is implemented or declared ready here.

Unknown registration/gate-release/write outcomes retain the existing run slot,
resources and original allowance. The entire reserved envelope is charged before
gate release, conservatively; even an unconfirmed attempted release consumes it.
There is no refund of a started failed/cancelled entry. A reservation never
attempted may release only after verified non-launch, typed complete owned-stop
and durable storage acknowledgements. Admission expiry does not stop original
owned cleanup. Uncertain records need a separately authenticated exact recovery
decision, original scope and durable acknowledgement; they do not clear from age,
exit zero, quiescence alone or a missing `recovery_required` field.

The adapter owns a deep copy of its registered scope and revalidates it before
reservation. Private gate release additionally compares graph/binding, original
grant, effective/approved limits, snapshot, operation and owned resources with the
durable run under the same serialized transaction. Provider callbacks receive
copies, not a mutable reference to the dispatch envelope. Actual provider approval
and independent containment remain required; these checks do not supply them.

An attempted reservation whose write/commit response is unknown invokes the
carrier's original-grant cleanup and retained-uncertainty path. `stop_owned` takes
the exact run identity in addition to registration and original scope: a missing
registration receipt requires independent ownership reconciliation, not an
assumption of non-launch or permission to stop any unrelated entry. If journal
health or cleanup acknowledgements are unavailable, exclusion stays retained.

Restored Core allocation stays fenced with a new epoch; old task bindings stay
suspended and original grant epochs, clock lineage, deadlines and counters stay
unchanged. The epoch in a copied database does **not** stop writers against the
old source. The real custodian must independently fence old Core **and legacy**
writers, supply a complete current post-backup inventory, and approve an exact
durable reconciliation before allocation can resume. Conflicting identities,
histories, grant lineages or owned leases fail closed. New post-backup grants,
runs and resources are retained, never activated by import. Current accounting
that cannot be safely merged keeps the restore fenced; a new label cannot renew it.

## Prospective coverage and actual wiring

`scripts/test/failure-gate-core6-foundation.test.mjs` is automatically discoverable
by the **existing unchanged** `scripts` test wildcard. It only reads staged source
and checks authored coverage; it never starts Python or creates a store.
The owning Python suite is **not wired or dispatched** by that guard. A later
authenticated registered graph must explicitly include the boundary suite, fit
its full transitive coverage/temporary stores/threads into the approved tier, and
run under the real carrier. The prospective module route is
`python3 -B -m scripts.failure_gate.core6.tests_foundation`, not an admitted command.

All fixture constants, fake authority/carrier objects and temporary stores are
explicitly isolated prospective tests, **not** approved host values, genuine
decisions, real supervision, installed writer-race or actual host restore proof.
Injected stall/loss cases exercise adapter cleanup paths without an actual hang.
Pairs 03–06 still require actual safe proofs, including two consecutive authorized
real-route runs for each enabled control/required local caller within remaining
original allowances.

Legacy callers/writer/Port Authority/package scripts/workflows/skills stay
unchanged. Their independent coverage and authority are not checked task evidence.
This ABI cannot attest arbitrary editors, shell users, remote CI or platform
dispatch, cannot cut over ordinary authority, and cannot complete platform tasks.
