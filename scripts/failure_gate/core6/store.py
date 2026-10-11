"""Transactional foundation over a caller-supplied SQLite connection.

No connection creation, automatic migration, CLI, legacy imports or host grants.
The independently supervised caller must own this entry before constructing it.
Authority providers are trusted host boundaries, not editable approval flags.
"""
from copy import deepcopy
import json
import sqlite3
from .model import (
    Clock, COUNTERS, Denied, binding, counters, digest, encoded, limits,
    positive, registered_scope, require, text, typed_stop, typed_storage,
)


def install_schema(db, sql, authority, exact_scope):
    """Explicit future bootstrap entry; never called by import or constructor."""
    require(authority is not None, "missing migration authority")
    authority.verify("schema", exact_scope, {"schema_digest": digest(sql)})
    require(not db.in_transaction, "existing transaction")
    require("CREATE TABLE core6_namespace(" in sql, "wrong schema")
    # Caller pins actual schema bytes via its registered graph and source digest.
    # executescript owns its transaction; rollback a partial schema on any failure.
    try:
        db.executescript("BEGIN IMMEDIATE;\n" + sql + "\nCOMMIT;")
    except BaseException:
        if db.in_transaction:
            db.rollback()
        raise


class Foundation:
    def __init__(self, db, project, namespace, epoch, authority):
        require(authority is not None, "missing authority provider")
        self.db = db
        self.project, self.namespace = text(project), text(namespace)
        self.epoch, self.authority = positive(epoch), authority
        require(not db.in_transaction, "existing transaction")
        require(db.execute("PRAGMA foreign_keys").fetchone()[0] == 1,
                "foreign keys unavailable")
        require(db.execute("PRAGMA synchronous").fetchone()[0] >= 2,
                "durable SQLite unavailable")
        db.row_factory = sqlite3.Row

    def _namespace(self, fenced=False):
        row = self.db.execute("SELECT * FROM core6_namespace WHERE project=?",
                              (self.project,)).fetchone()
        require(row is not None and row["namespace"] == self.namespace,
                "wrong project namespace")
        require(row["epoch"] == self.epoch, "old writer fenced")
        require(fenced or row["allocation"] == "reconciled", "allocation fenced")
        return dict(row)

    def _mutate(self, key, kind, payload, action, fenced=False):
        text(key)
        signature = digest({"project": self.project, "namespace": self.namespace,
                            "epoch": self.epoch, "kind": kind, "payload": payload})
        require(not self.db.in_transaction, "nested mutation")
        self.db.execute("BEGIN IMMEDIATE")
        try:
            self._namespace(fenced)
            replay = self.db.execute("SELECT * FROM core6_requests WHERE request_key=?",
                                     (key,)).fetchone()
            if replay:
                require(replay["operation_digest"] == signature, "idempotency conflict")
                result = json.loads(replay["result"])
            else:
                # Authority verification is within the serialized admission boundary.
                # Provider must be bounded by an already registered independent carrier.
                self.authority.verify(kind, self.project, {
                    "namespace": self.namespace, "epoch": self.epoch, "payload": payload})
                result = action()
                audit = {"request": key, "kind": kind, "payload": payload, "result": result}
                self.db.execute(
                    "INSERT INTO core6_audit(request_key,project,epoch,kind,payload,payload_digest)"
                    " VALUES(?,?,?,?,?,?)",
                    (key, self.project, self.epoch, kind, encoded(audit), digest(audit)))
                self.db.execute("INSERT INTO core6_requests VALUES(?,?,?)",
                                (key, signature, encoded(result)))
            self.db.commit()
            return result
        except BaseException:
            self.db.rollback()
            raise

    def allocate(self, key):
        def action():
            ns = self._namespace()
            # SQLite integer bound, not a runnable budget.
            require(ns["high_water"] < 9223372036854775807, "allocator exhausted")
            ordinal = ns["high_water"] + 1
            local = f"FG-{ordinal:08d}"
            self.db.execute("UPDATE core6_namespace SET high_water=?,revision=revision+1"
                            " WHERE project=?", (ordinal, self.project))
            self.db.execute("INSERT INTO core6_ids VALUES(?,?,?,?,?)",
                            (self.project, ordinal, local, "reserved", "core6"))
            self.db.execute("INSERT INTO core6_tasks(project,local_id,revision,state)"
                            " VALUES(?,?,1,'draft')", (self.project, local))
            self.db.execute("UPDATE core6_ids SET disposition='task'"
                            " WHERE project=? AND local_id=?", (self.project, local))
            return {"local_id": local, "namespace": self.namespace, "ordinal": ordinal}
        return self._mutate(key, "allocate", {}, action)

    def _task(self, local):
        row = self.db.execute("SELECT * FROM core6_tasks WHERE project=? AND local_id=?",
                              (self.project, local)).fetchone()
        require(row is not None, "unknown local identity")
        return dict(row)

    def _idle(self, subject):
        row = self.db.execute("SELECT ref FROM core6_runs WHERE project=? AND subject=?"
                              " AND (recovery_required=1 OR finalized=0)",
                              (self.project, subject)).fetchone()
        require(row is None, "owned work retains exclusion")

    def assign(self, key, local, revision, exact_binding, decision):
        binding(exact_binding)
        require(exact_binding["project"] == self.project
                and exact_binding["namespace"] == self.namespace
                and exact_binding["local_id"] == local, "wrong task binding")
        def action():
            row = self._task(local)
            require(row["revision"] == revision, "stale task version")
            require(row["state"] not in ("terminal", "suspended"), "inactive task")
            self._idle(local)
            require(type(decision) is dict and decision.get("binding") == exact_binding,
                    "wrong decision binding")
            ref = text(decision.get("ref"))
            positive(decision.get("version"))
            # Authentic host review/current expiry/revocation/policy/tier/graph check.
            provenance = self.authority.decision(decision, exact_binding)
            text(provenance)
            self.db.execute("INSERT INTO core6_decisions VALUES(?,?,?,?,?,?,?)",
                            (ref, self.project, local, decision["version"],
                             encoded(exact_binding), encoded(decision), provenance))
            self.db.execute("UPDATE core6_tasks SET binding=?,decision_ref=?,"
                            " state='active',revision=revision+1 WHERE project=? AND local_id=?",
                            (encoded(exact_binding), ref, self.project, local))
            return {"local_id": local, "revision": revision + 1, "decision": ref}
        return self._mutate(key, "assign", {"local": local, "revision": revision,
                            "binding": exact_binding, "decision": decision}, action)

    def transition(self, key, local, revision, target):
        require(target in ("suspended", "terminal"), "unsupported transition")
        def action():
            row = self._task(local)
            require(row["revision"] == revision and row["state"] != "terminal",
                    "stale or terminal task")
            # No implicit release, resumption, validated completion or owner closure.
            if target == "terminal":
                self._idle(local)
            self.db.execute("UPDATE core6_tasks SET state=?,revision=revision+1,"
                            " mode=CASE WHEN ?='terminal' THEN 'cancelled' ELSE mode END"
                            " WHERE project=? AND local_id=?",
                            (target, target, self.project, local))
            if target == "terminal":
                self.db.execute("UPDATE core6_ids SET disposition='tombstone'"
                                " WHERE project=? AND local_id=?", (self.project, local))
            return {"state": target, "revision": revision + 1}
        return self._mutate(key, "transition", {"local": local, "revision": revision,
                            "target": target}, action)

    def add_grant(self, key, grant):
        """Only genuine new original authority; never reconstruct from a run ID."""
        counters(grant["allowance"])
        require(all(x > 0 for x in grant["allowance"].values()), "empty allowance")
        text(grant["ref"])
        text(grant["clock_lineage"])
        require(type(grant["deadline"]) is int and grant["deadline"] > 0, "invalid deadline")
        def action():
            self.authority.original_grant(grant, self.project, self.epoch)
            zero = encoded(dict.fromkeys(COUNTERS, 0))
            self.db.execute("INSERT INTO core6_grants VALUES(?,?,?,?,?,?,?,?,?,1)",
                            (grant["ref"], self.project, self.epoch, grant["clock_lineage"],
                             grant["deadline"], encoded(grant["allowance"]), zero, zero,
                             text(grant["decision_ref"])))
            return {"grant": grant["ref"]}
        return self._mutate(key, "original_grant", grant, action)

    def _grant(self, ref, clock):
        row = self.db.execute("SELECT * FROM core6_grants WHERE ref=? AND project=?",
                              (ref, self.project)).fetchone()
        require(row is not None and row["epoch"] == self.epoch, "missing current original grant")
        clock.before(row["clock_lineage"], row["original_deadline"])
        return dict(row)

    def _admission(self, local, revision, exact_binding):
        row = self._task(local)
        require(row["state"] == "active", "inactive task")
        require(row["revision"] == revision and row["binding"] == encoded(exact_binding),
                "stale binding")
        binding(exact_binding)
        decision = self.db.execute("SELECT * FROM core6_decisions WHERE ref=?",
                                   (row["decision_ref"],)).fetchone()
        require(decision is not None and decision["binding"] == encoded(exact_binding),
                "missing bound decision")
        self.authority.decision(json.loads(decision["payload"]), exact_binding)
        self.authority.graph(exact_binding)
        return row

    def reserve(self, key, run, local, revision, exact_binding, grant_ref, effective,
                approved, clock, resources, snapshot, kind="task", operation=None):
        """Atomic exclusion/accounting; queued entry is not dispatch permission."""
        cleanup = limits(effective, approved)
        require(type(resources) is list and len(resources) == len(set(resources))
                and len(resources) <= effective["resources"], "invalid resources")
        for resource in resources:
            text(resource)
        text(run)
        text(snapshot)
        require(kind in ("task", "bootstrap", "planning", "recovery"), "unknown operation")
        if kind == "task":
            subject = text(local)
            require(operation is None, "task operation alias")
        else:
            subject = "operation:" + text(operation)
            require(local is None and revision is None, "fabricated bootstrap task")
        charge = {"attempts": 1, "work_ms": effective["parent_ms"],
                  "capture_bytes": effective["capture_bytes"],
                  "children": effective["children"], "resources": max(1, len(resources))}
        payload = {"run": run, "subject": subject, "local": local, "revision": revision,
                   "binding": exact_binding, "grant": grant_ref, "limits": effective,
                   "approved": approved, "resources": resources, "snapshot": snapshot,
                   "clock": {"lineage": clock.lineage, "now_ms": clock.now_ms}, "kind": kind}
        def action():
            if kind == "task":
                self._admission(local, revision, exact_binding)
            else:
                self.authority.operation(kind, operation, exact_binding)
            self.authority.budget(grant_ref, effective, approved, exact_binding)
            grant = self._grant(grant_ref, clock)
            require(clock.now_ms + effective["parent_ms"] <= grant["original_deadline"],
                    "insufficient parent remainder")
            self._idle(subject)
            allowance, used, held = (json.loads(grant[x]) for x in ("allowance", "consumed", "reserved"))
            for counter in COUNTERS:
                require(used[counter] + held[counter] + charge[counter] <= allowance[counter],
                        "original allowance exhausted")
                held[counter] += charge[counter]
            self.db.execute("UPDATE core6_grants SET reserved=?,revision=revision+1 WHERE ref=?",
                            (encoded(held), grant_ref))
            reservation = {"charge": charge, "effective": effective, "approved": approved,
                           "cleanup_ms": cleanup, "queue_deadline": clock.now_ms + effective["queue_ms"]}
            self.db.execute(
                "INSERT INTO core6_runs(ref,project,subject,task_id,kind,request_key,task_revision,"
                "binding,grant_ref,epoch,clock_lineage,deadline,reservation,state,snapshot,revision)"
                " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'queued',?,1)",
                (run, self.project, subject, local, kind, key, revision, encoded(exact_binding),
                 grant_ref, self.epoch, clock.lineage, clock.now_ms + effective["parent_ms"],
                 encoded(reservation), snapshot))
            for resource in resources:
                self.db.execute("INSERT INTO core6_resources VALUES(?,?,?)",
                                (self.project, resource, run))
            return {"run": run, "deadline": clock.now_ms + effective["parent_ms"],
                    "state": "queued"}
        return self._mutate(key, "reserve", payload, action)

    def _run(self, ref):
        row = self.db.execute("SELECT * FROM core6_runs WHERE ref=? AND project=?",
                              (ref, self.project)).fetchone()
        require(row is not None, "unknown run")
        return dict(row)

    def revalidate(self, key, run, clock):
        def action():
            row = self._run(run)
            require(row["state"] == "queued" and row["epoch"] == self.epoch, "invalid queue state")
            reservation = json.loads(row["reservation"])
            clock.before(row["clock_lineage"], reservation["queue_deadline"])
            self._grant(row["grant_ref"], clock)
            require(clock.now_ms + reservation["cleanup_ms"] < row["deadline"],
                    "insufficient cleanup reserve")
            exact = json.loads(row["binding"])
            if row["kind"] == "task":
                self._admission(row["task_id"], row["task_revision"], exact)
            else:
                self.authority.operation(row["kind"], row["subject"].removeprefix("operation:"), exact)
            self.authority.budget(row["grant_ref"], reservation["effective"],
                                  reservation["approved"], exact)
            self.db.execute("UPDATE core6_runs SET state='reserved',revision=revision+1 WHERE ref=?",
                            (run,))
            return {"state": "reserved", "run": run}
        return self._mutate(key, "revalidate", {"run": run, "clock": vars(clock)}, action)

    def registered(self, key, run, receipt, clock):
        def action():
            row = self._run(run)
            require(row["state"] == "reserved", "invalid registration state")
            clock.before(row["clock_lineage"], row["deadline"])
            self.authority.registration(receipt, row)
            require(type(receipt) is dict and receipt.get("schema") == "core6-registration/v1"
                    and receipt.get("run") == run and receipt.get("durable") is True
                    and receipt.get("independent") is True
                    and receipt.get("private_gate") is True
                    and receipt.get("whole_tree") is True, "unproven registration")
            text(receipt.get("ref"))
            self.db.execute("UPDATE core6_runs SET state='registered',registration=?,"
                            "revision=revision+1 WHERE ref=?", (encoded(receipt), run))
            return {"state": "registered"}
        return self._mutate(key, "registered", {"run": run, "receipt": receipt,
                            "clock": vars(clock)}, action)

    def attempt(self, key, run, clock):
        """Charge before gate release: unknown release never refunds an attempt."""
        def action():
            row = self._run(run)
            require(row["state"] == "registered" and not row["attempted"], "invalid attempt state")
            reservation = json.loads(row["reservation"])
            clock.before(row["clock_lineage"], row["deadline"] - reservation["cleanup_ms"])
            if row["kind"] == "task":
                self._admission(row["task_id"], row["task_revision"], json.loads(row["binding"]))
            else:
                self.authority.operation(row["kind"], row["subject"].removeprefix("operation:"),
                                         json.loads(row["binding"]))
            grant = self._grant(row["grant_ref"], clock)
            held, used = json.loads(grant["reserved"]), json.loads(grant["consumed"])
            for counter, amount in reservation["charge"].items():
                require(held[counter] >= amount, "interrupted accounting")
                held[counter] -= amount
                used[counter] += amount
            self.db.execute("UPDATE core6_grants SET reserved=?,consumed=?,revision=revision+1"
                            " WHERE ref=?", (encoded(held), encoded(used), row["grant_ref"]))
            self.db.execute("UPDATE core6_runs SET attempted=1,state='uncertain',"
                            "revision=revision+1 WHERE ref=?", (run,))
            return {"attempted": True, "run": run}
        return self._mutate(key, "attempt", {"run": run, "clock": vars(clock)}, action)

    def confirmed_start(self, key, run, receipt):
        def action():
            row = self._run(run)
            require(row["attempted"] == 1 and row["started"] == 0, "invalid start state")
            self.authority.start(receipt, row)
            require(type(receipt) is dict and receipt.get("run") == run
                    and receipt.get("started") is True, "unconfirmed start")
            self.db.execute("UPDATE core6_runs SET started=1,state='started',"
                            "revision=revision+1 WHERE ref=?", (run,))
            return {"started": True}
        return self._mutate(key, "confirmed_start", {"run": run, "receipt": receipt}, action)

    def dispatch_gate(self, key, run, carrier, scope):
        """Recheck and release the private gate serialized against task transitions.

        The attempted charge is already durable in a prior transaction. An unknown
        release or audit failure leaves that charge and exclusion retained.
        """
        scope = deepcopy(scope)
        registered_scope(scope)
        def action():
            row = self._run(run)
            require(row["attempted"] == 1 and row["started"] == 0
                    and row["state"] == "uncertain", "invalid dispatch state")
            clock = carrier.clock()
            reservation = json.loads(row["reservation"])
            clock.before(row["clock_lineage"], row["deadline"] - reservation["cleanup_ms"])
            self._grant(row["grant_ref"], clock)
            exact = json.loads(row["binding"])
            resources = [r[0] for r in self.db.execute(
                "SELECT resource FROM core6_resources WHERE project=? AND run_ref=? ORDER BY resource",
                (self.project, run))]
            require(scope["binding"] == exact
                    and scope["grant"] == row["grant_ref"]
                    and scope["effective_limits"] == reservation["effective"]
                    and scope["approved_limits"] == reservation["approved"]
                    and scope["snapshot"] == row["snapshot"]
                    and sorted(scope["resources"]) == resources
                    and scope["kind"] == row["kind"]
                    and (scope["operation"] is None if row["kind"] == "task"
                         else "operation:" + scope["operation"] == row["subject"]),
                    "dispatch scope differs from reservation")
            if row["kind"] == "task":
                self._admission(row["task_id"], row["task_revision"], exact)
            else:
                self.authority.operation(row["kind"], row["subject"].removeprefix("operation:"), exact)
            self.authority.budget(row["grant_ref"], reservation["effective"],
                                  reservation["approved"], exact)
            registration = json.loads(row["registration"])
            self.authority.registration(registration, row)
            receipt = carrier.release_gate(registration, deepcopy(scope))
            self.authority.start(receipt, row)
            require(type(receipt) is dict and receipt.get("run") == run
                    and receipt.get("started") is True, "unconfirmed start")
            self.db.execute("UPDATE core6_runs SET started=1,state='started',"
                            "revision=revision+1 WHERE ref=?", (run,))
            return receipt
        return self._mutate(key, "gate_dispatch", {"run": run, "scope": scope}, action)

    def uncertain(self, key, run, reason):
        def action():
            row = self._run(run)
            require(row["finalized"] == 0, "finalized run")
            self.db.execute("UPDATE core6_runs SET state='uncertain',result=?,"
                            "revision=revision+1 WHERE ref=?", (encoded({"reason": text(reason)}), run))
            return {"recovery_required": True}
        return self._mutate(key, "uncertainty", {"run": run, "reason": reason}, action, fenced=True)

    def finish(self, key, run, stop, storage, result, recovery=None):
        """Release only actual typed provider acknowledgements, never age/exit alone."""
        def action():
            row = self._run(run)
            require(row["finalized"] == 0, "already finalized")
            registration = json.loads(row["registration"]) if row["registration"] else None
            reg_ref = registration["ref"] if registration else None
            typed_stop(stop, run, reg_ref, recovery is not None)
            typed_storage(storage, run)
            reservation = json.loads(row["reservation"])
            require(storage["bytes"] <= reservation["effective"]["capture_bytes"], "capture overflow")
            self.authority.stop(stop, row)
            self.authority.storage(storage, row)
            if row["state"] == "uncertain" or recovery is not None:
                require(recovery is not None, "separate recovery required")
                self.authority.recovery(recovery, row, stop, storage)
                require(stop.get("recovery_decision") == recovery.get("ref"),
                        "wrong recovery acknowledgement")
            if not row["attempted"]:
                self.authority.nonlaunch(stop, row)
                grant = self.db.execute("SELECT * FROM core6_grants WHERE ref=?",
                                        (row["grant_ref"],)).fetchone()
                held = json.loads(grant["reserved"])
                for counter, amount in reservation["charge"].items():
                    require(held[counter] >= amount, "interrupted accounting")
                    held[counter] -= amount
                self.db.execute("UPDATE core6_grants SET reserved=?,revision=revision+1 WHERE ref=?",
                                (encoded(held), row["grant_ref"]))
            # Preserve raw failures; success assessment belongs to the later checker.
            payload = {"raw": result, "stop": stop, "storage": storage, "recovery": recovery}
            self.db.execute("UPDATE core6_runs SET result=?,state='finished',finalized=1,"
                            "recovery_required=0,revision=revision+1 WHERE ref=?", (encoded(payload), run))
            self.db.execute("DELETE FROM core6_resources WHERE project=? AND run_ref=?",
                            (self.project, run))
            return {"finalized": True, "assessment": "UNASSESSED", "raw": result}
        # Cleanup acknowledgements remain admissible after launch permission expires.
        return self._mutate(key, "finish", {"run": run, "stop": stop, "storage": storage,
                            "result": result, "recovery": recovery}, action, fenced=True)

    def lookup(self, after, maximum):
        """Read-only bounded evidence index; requires independently bounded entry."""
        require(type(after) is int and after >= 0, "invalid cursor")
        positive(maximum)
        self.authority.lookup(self.project, maximum)
        return [dict(r) for r in self.db.execute(
            "SELECT * FROM core6_audit WHERE project=? AND seq>? ORDER BY seq LIMIT ?",
            (self.project, after, maximum))]
