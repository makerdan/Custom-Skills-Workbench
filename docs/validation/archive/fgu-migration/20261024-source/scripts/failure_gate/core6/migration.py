"""Additive historical reconciliation and fenced host-format restore source.

No implicit import, store opening, allocator reset or operational adoption.
All private-state observations must come from the real authorized custodian.
"""
import json
from .model import COUNTERS, counters, digest, encoded, positive, require, text


def seed_fenced(db, project, namespace, epoch, inventory, authority, request):
    """Preserve every committed ID, failure, grant and uncertain owned lease.

    Inventory is supplied by an authenticated, bounded, consistent host snapshot,
    not derived from platform task numbers, a source archive or an old PASS.
    Legacy SQL tables remain untouched. Imported tasks never become active.
    """
    require(authority is not None, "missing reconciliation provider")
    require(not db.in_transaction, "existing transaction")
    require(type(inventory) is dict and set(inventory) == {
        "project", "namespace", "high_water", "ids", "history", "grants", "runs", "resources",
        "receipt", "maximum_records",
    }, "incomplete historical inventory")
    require(inventory["project"] == project and inventory["namespace"] == namespace,
            "wrong historical namespace")
    maximum = positive(inventory["maximum_records"])
    for field in ("ids", "history", "grants", "runs", "resources"):
        require(type(inventory[field]) is list, "missing historical records")
    require(sum(len(inventory[k]) for k in ("ids", "history", "grants", "runs", "resources"))
            <= maximum, "inventory overflow")
    require(type(inventory["high_water"]) is int and 0 <= inventory["high_water"]
            <= 9223372036854775807, "invalid high water")
    authority.inventory(inventory, project, namespace, epoch)
    signature = digest(inventory)
    db.execute("BEGIN IMMEDIATE")
    try:
        existing = db.execute("SELECT operation_digest FROM core6_requests WHERE request_key=?",
                              (request,)).fetchone()
        if existing:
            require(existing[0] == signature, "idempotency conflict")
            db.rollback()
            return {"imported": True, "allocation": "fenced"}
        db.execute("INSERT INTO core6_namespace VALUES(?,?,?,?, 'fenced',1,NULL)",
                   (text(project), text(namespace), inventory["high_water"], positive(epoch)))
        seen_ordinals, seen_ids = set(), set()
        for item in inventory["ids"]:
            require(type(item["ordinal"]) is int and 0 < item["ordinal"] <= inventory["high_water"],
                    "identity beyond high water")
            require(item["ordinal"] not in seen_ordinals and item["local_id"] not in seen_ids,
                    "duplicate historical identity")
            require(item["disposition"] in ("tombstone", "historical"), "historical reactivation")
            seen_ordinals.add(item["ordinal"])
            seen_ids.add(text(item["local_id"]))
            db.execute("INSERT INTO core6_ids VALUES(?,?,?,?,?)",
                       (project, item["ordinal"], item["local_id"], item["disposition"],
                        text(item["origin"])))
        # High water fences even gaps; no missing earlier ordinal can be reallocated.
        for record in inventory["history"]:
            require(record["digest"] == digest(record["payload"]), "historical digest mismatch")
            db.execute("INSERT INTO core6_history VALUES(?,?,?,?)",
                       (project, text(record["source"]), record["digest"], encoded(record["payload"])))
        for grant in inventory["grants"]:
            counters(grant["allowance"])
            counters(grant["consumed"])
            counters(grant["reserved"])
            require(all(grant["consumed"][k] + grant["reserved"][k] <= grant["allowance"][k]
                        for k in COUNTERS), "historical accounting mismatch")
            require(type(grant["deadline"]) is int and grant["deadline"] > 0,
                    "invalid historical deadline")
            db.execute("INSERT INTO core6_grants VALUES(?,?,?,?,?,?,?,?,?,1)",
                       (text(grant["ref"]), project, positive(grant["epoch"]),
                        text(grant["clock_lineage"]), grant["deadline"],
                        encoded(grant["allowance"]), encoded(grant["consumed"]),
                        encoded(grant["reserved"]), text(grant["decision_ref"])))
        for run in inventory["runs"]:
            # An uncertain historical task is a real retained subject, never a fake active task.
            require(run["task_id"] is None or run["task_id"] in seen_ids, "unknown historical task")
            require(run["kind"] in ("task", "bootstrap", "planning", "recovery"), "unknown historical run")
            require(type(run["attempted"]) is bool and type(run["started"]) is bool,
                    "unknown historical launch")
            counters(run["reservation"]["charge"])
            require(type(run["deadline"]) is int and run["deadline"] > 0, "invalid historical deadline")
            db.execute(
                "INSERT INTO core6_runs(ref,project,subject,task_id,kind,request_key,task_revision,"
                "binding,grant_ref,epoch,clock_lineage,deadline,reservation,state,attempted,started,"
                "registration,snapshot,result,revision) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,"
                "'uncertain',?,?,?,?,?,1)",
                (text(run["ref"]), project, text(run["subject"]), run["task_id"], run["kind"],
                 text(run["request_key"]), run["task_revision"], encoded(run["binding"]),
                 text(run["grant_ref"]), positive(run["epoch"]), text(run["clock_lineage"]),
                 run["deadline"], encoded(run["reservation"]), int(run["attempted"]),
                 int(run["started"]), encoded(run["registration"]) if run["registration"] else None,
                 text(run["snapshot"]), encoded(run["result"])))
        for lease in inventory["resources"]:
            db.execute("INSERT INTO core6_resources VALUES(?,?,?)",
                       (project, text(lease["resource"]), text(lease["run"])))
        payload = {"inventory_digest": signature, "receipt": inventory["receipt"],
                   "allocation": "fenced", "authority": "NOT_ADOPTED"}
        db.execute("INSERT INTO core6_audit(request_key,project,epoch,kind,payload,payload_digest)"
                   " VALUES(?,?,?,'historical_import',?,?)",
                   (request, project, epoch, encoded(payload), digest(payload)))
        db.execute("INSERT INTO core6_requests VALUES(?,?,?)",
                   (request, signature, encoded({"imported": True, "allocation": "fenced"})))
        db.commit()
        return {"imported": True, "allocation": "fenced"}
    except BaseException:
        if db.in_transaction:
            db.rollback()
        raise


def reconcile(foundation, key, receipt):
    """Allocation fence changes only after authentic complete current reconciliation."""
    def action():
        ns = foundation._namespace(fenced=True)
        require(ns["allocation"] == "fenced", "already reconciled")
        foundation.authority.reconciliation(receipt, ns)
        require(type(receipt) is dict and receipt.get("complete_ids") is True
                and receipt.get("complete_accounting") is True
                and receipt.get("old_writers_fenced") is True
                and receipt.get("durable") is True
                and receipt.get("namespace") == ns["namespace"]
                and receipt.get("epoch") == ns["epoch"]
                and receipt.get("high_water") == ns["high_water"], "incomplete reconciliation")
        # Provider covers real old writers/restore target, not just an epoch in copied DB.
        foundation.db.execute("UPDATE core6_namespace SET allocation='reconciled',"
                              "reconciliation=?,revision=revision+1 WHERE project=?",
                              (encoded(receipt), foundation.project))
        return {"allocation": "reconciled", "runtime_adoption": False}
    return foundation._mutate(key, "reconcile", receipt, action, fenced=True)


def backup(source, destination, authority, scope):
    """Future actual host-format SQLite backup under verified writer freeze."""
    require(authority is not None, "missing backup authority")
    authority.restore_scope("backup", scope, source, destination)
    require(not source.in_transaction and not destination.in_transaction, "existing transaction")
    authority.frozen_snapshot(source, scope)
    source.backup(destination)
    require(destination.execute("PRAGMA integrity_check").fetchone()[0] == "ok",
            "backup integrity failure")
    authority.durable_backup(destination, scope)
    return {"format": "SQLite", "authority": "backup-only"}


def restore_fenced(backup_db, isolated_destination, authority, scope):
    """Actual isolated target only. Provider authenticates isolation and old-writer fence."""
    require(authority is not None, "missing restore authority")
    authority.restore_scope("isolated_restore", scope, backup_db, isolated_destination)
    require(not isolated_destination.in_transaction, "existing transaction")
    backup_db.backup(isolated_destination)
    require(isolated_destination.execute("PRAGMA integrity_check").fetchone()[0] == "ok",
            "restore integrity failure")
    isolated_destination.execute("BEGIN IMMEDIATE")
    try:
        isolated_destination.execute("UPDATE core6_namespace SET allocation='fenced',"
                                    "epoch=epoch+1,revision=revision+1,reconciliation=NULL")
        isolated_destination.execute("UPDATE core6_tasks SET state='suspended',revision=revision+1"
                                    " WHERE state IN ('draft','active','suspended')")
        # Every original deadline/counter/uncertainty/history remains as stored.
        # Existing raw legacy tables are retained; the provider must fence their writers.
        isolated_destination.commit()
    except BaseException:
        isolated_destination.rollback()
        raise
    authority.durable_backup(isolated_destination, scope)
    return {"allocation": "fenced", "post_backup_reconciliation": "REQUIRED",
            "old_writer_external_fence": "REQUIRED", "new_grant": False}


def merge_post_backup_inventory(foundation, key, inventory):
    """Union authoritative post-backup IDs/history/accounting, never replace by old backup.

    Missing/conflicting runtime records block. A custodian must supply the complete
    current snapshot and exact separately approved merge before fence release.
    """
    def action():
        ns = foundation._namespace(fenced=True)
        require(ns["allocation"] == "fenced", "restore merge requires fence")
        foundation.authority.post_backup(inventory, ns)
        require(inventory.get("namespace") == ns["namespace"]
                and type(inventory.get("high_water")) is int
                and inventory["high_water"] >= ns["high_water"], "post-backup ID uncertainty")
        maximum = positive(inventory["maximum_records"])
        require(all(type(inventory.get(k)) is list for k in
                    ("ids", "history", "grants", "runs", "resources")), "incomplete restore inventory")
        require(sum(len(inventory[k]) for k in ("ids", "history", "grants", "runs", "resources"))
                <= maximum, "inventory overflow")
        for item in inventory["ids"]:
            require(type(item["ordinal"]) is int and 0 < item["ordinal"] <= inventory["high_water"],
                    "identity beyond high water")
            old = foundation.db.execute(
                "SELECT * FROM core6_ids WHERE project=? AND ordinal=?",
                (foundation.project, item["ordinal"])).fetchone()
            if old:
                require(old["local_id"] == item["local_id"] and old["origin"] == item["origin"],
                        "post-backup identity conflict")
                if item["disposition"] == "tombstone" and old["disposition"] not in ("historical", "tombstone"):
                    foundation.db.execute("UPDATE core6_ids SET disposition='tombstone'"
                                          " WHERE project=? AND ordinal=?",
                                          (foundation.project, item["ordinal"]))
            else:
                foundation.db.execute("INSERT INTO core6_ids VALUES(?,?,?,?,?)",
                                      (foundation.project, item["ordinal"], text(item["local_id"]),
                                       "historical", text(item["origin"])))
        for record in inventory["history"]:
            require(record["digest"] == digest(record["payload"]), "historical digest mismatch")
            old = foundation.db.execute("SELECT digest FROM core6_history WHERE project=? AND source=?",
                                        (foundation.project, record["source"])).fetchone()
            if old:
                require(old[0] == record["digest"], "history conflict")
            else:
                foundation.db.execute("INSERT INTO core6_history VALUES(?,?,?,?)",
                                      (foundation.project, text(record["source"]), record["digest"],
                                       encoded(record["payload"])))
        for grant in inventory["grants"]:
            old = foundation.db.execute("SELECT * FROM core6_grants WHERE ref=? AND project=?",
                                        (grant["ref"], foundation.project)).fetchone()
            counters(grant["allowance"])
            counters(grant["consumed"])
            counters(grant["reserved"])
            require(all(grant["consumed"][k] + grant["reserved"][k] <= grant["allowance"][k]
                        for k in COUNTERS), "accounting regression")
            if old is None:
                require(type(grant["deadline"]) is int and grant["deadline"] > 0,
                        "invalid historical deadline")
                foundation.db.execute("INSERT INTO core6_grants VALUES(?,?,?,?,?,?,?,?,?,1)",
                                      (text(grant["ref"]), foundation.project, positive(grant["epoch"]),
                                       text(grant["clock_lineage"]), grant["deadline"],
                                       encoded(grant["allowance"]), encoded(grant["consumed"]),
                                       encoded(grant["reserved"]), text(grant["decision_ref"])))
                continue
            require(old["allowance"] == encoded(grant["allowance"])
                    and old["clock_lineage"] == grant["clock_lineage"]
                    and old["original_deadline"] == grant["deadline"]
                    and old["decision_ref"] == grant["decision_ref"], "grant lineage conflict")
            counters(grant["consumed"])
            counters(grant["reserved"])
            used, held = json.loads(old["consumed"]), json.loads(old["reserved"])
            for counter in COUNTERS:
                require(grant["consumed"][counter] >= used[counter]
                        and grant["reserved"][counter] >= held[counter]
                        and grant["consumed"][counter] + grant["reserved"][counter]
                        <= grant["allowance"][counter], "accounting regression")
            foundation.db.execute("UPDATE core6_grants SET consumed=?,reserved=?,revision=revision+1"
                                  " WHERE ref=?", (encoded(grant["consumed"]),
                                   encoded(grant["reserved"]), grant["ref"]))
        for run in inventory["runs"]:
            require(type(run["attempted"]) is bool and type(run["started"]) is bool,
                    "unknown historical launch")
            counters(run["reservation"]["charge"])
            old = foundation.db.execute("SELECT * FROM core6_runs WHERE ref=? AND project=?",
                                        (run["ref"], foundation.project)).fetchone()
            if old:
                require(old["subject"] == run["subject"] and old["grant_ref"] == run["grant_ref"]
                        and old["binding"] == encoded(run["binding"])
                        and old["reservation"] == encoded(run["reservation"])
                        and old["clock_lineage"] == run["clock_lineage"]
                        and old["deadline"] == run["deadline"], "owned-run lineage conflict")
                require(int(run["attempted"]) >= old["attempted"]
                        and int(run["started"]) >= old["started"], "launch history regression")
                if old["finalized"] == 0:
                    foundation.db.execute("UPDATE core6_runs SET state='uncertain',attempted=?,"
                                          "started=?,revision=revision+1 WHERE ref=?",
                                          (int(run["attempted"]), int(run["started"]), run["ref"]))
                else:
                    require(run.get("finalized") is True and run.get("recovery_required") is False,
                            "terminal owned-run conflict")
            else:
                require(run["kind"] in ("task", "bootstrap", "planning", "recovery"), "unknown historical run")
                require(type(run["deadline"]) is int and run["deadline"] > 0,
                        "invalid historical deadline")
                foundation.db.execute(
                    "INSERT INTO core6_runs(ref,project,subject,task_id,kind,request_key,task_revision,"
                    "binding,grant_ref,epoch,clock_lineage,deadline,reservation,state,attempted,started,"
                    "registration,snapshot,result,revision) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,"
                    "'uncertain',?,?,?,?,?,1)",
                    (text(run["ref"]), foundation.project, text(run["subject"]), run["task_id"],
                     run["kind"], text(run["request_key"]), run["task_revision"], encoded(run["binding"]),
                     text(run["grant_ref"]), positive(run["epoch"]), text(run["clock_lineage"]),
                     run["deadline"], encoded(run["reservation"]), int(run["attempted"]),
                     int(run["started"]), encoded(run["registration"]) if run["registration"] else None,
                     text(run["snapshot"]), encoded(run["result"])))
            # Preserve newer raw outcomes without overwriting backup evidence.
            raw_source = "post-backup-run:" + run["ref"] + ":" + digest(run)
            foundation.db.execute("INSERT OR IGNORE INTO core6_history VALUES(?,?,?,?)",
                                  (foundation.project, raw_source, digest(run), encoded(run)))
        for lease in inventory["resources"]:
            old = foundation.db.execute("SELECT run_ref FROM core6_resources WHERE project=? AND resource=?",
                                        (foundation.project, lease["resource"])).fetchone()
            if old:
                require(old[0] == lease["run"], "owned-resource conflict")
            else:
                # Reintroduced post-backup ownership always retains exclusion.
                owned = foundation.db.execute("SELECT finalized FROM core6_runs WHERE ref=? AND project=?",
                                              (lease["run"], foundation.project)).fetchone()
                require(owned is not None and owned[0] == 0, "unknown owned resource")
                foundation.db.execute("INSERT INTO core6_resources VALUES(?,?,?)",
                                      (foundation.project, text(lease["resource"]), text(lease["run"])))
        foundation.db.execute("UPDATE core6_namespace SET high_water=?,revision=revision+1"
                              " WHERE project=?", (inventory["high_water"], foundation.project))
        return {"allocation": "fenced", "high_water": inventory["high_water"]}
    return foundation._mutate(key, "post_backup_reconciliation", inventory, action, fenced=True)
