"""Prospective isolated boundary regression suite — authored, NOT_RUN in Pair 02.

Execute ONLY under an actually approved registered bootstrap/checked carrier.
Numbers, SQLite temp stores and FakeAuthority are fixtures, not host permission.
No live coordinator, unrelated processes, remote launch or v4 dependencies.
"""
import copy
import json
import os
from pathlib import Path
import sqlite3
import tempfile
import threading
import unittest

from .capture import Capture
from .migration import seed_fenced, reconcile, backup, restore_fenced, merge_post_backup_inventory
from .model import (
    BINDING_FIELDS, COUNTERS, LIMIT_FIELDS, Clock, Denied, binding, bounded_read,
    counters, digest, limits, require, successful_result, typed_stop, typed_storage,
)
from .provider import CheckedAdapter
from .store import Foundation, install_schema


class FakeAuthority:
    """Strict fixture seam ONLY. Never wired into an installed host route."""
    def __init__(self):
        self.revoked = False
        self.calls = []

    def verify(self, *args):
        self.calls.append(args)

    def decision(self, decision, exact):
        if self.revoked:
            raise Denied("revoked decision")
        if decision.get("fixture_provenance") != "isolated-only" or decision.get("binding") != exact:
            raise Denied("forged decision")
        return "fixture-not-host-authority"

    def graph(self, exact):
        pass

    def original_grant(self, grant, project, epoch):
        pass

    def budget(self, *args):
        pass

    def operation(self, *args):
        pass

    def registration(self, *args):
        pass

    def start(self, *args):
        pass

    def stop(self, *args):
        pass

    def storage(self, *args):
        pass

    def nonlaunch(self, *args):
        pass

    def recovery(self, decision, row, stop, storage):
        if decision.get("incident") != row["ref"] or decision.get("epoch") != row["epoch"]:
            raise Denied("wrong recovery incident")

    def lookup(self, *args):
        pass

    def inventory(self, *args):
        pass

    def reconciliation(self, *args):
        pass

    def post_backup(self, *args):
        pass

    def restore_scope(self, *args):
        pass

    def frozen_snapshot(self, *args):
        pass

    def durable_backup(self, *args):
        pass


def fixture_limits():
    value = dict.fromkeys(LIMIT_FIELDS, 1)
    value.update(step_ms=3, parent_ms=100, attempts=2, capture_bytes=1000,
                 children=2, resources=2, input_bytes=1000, queue_ms=10)
    return value


def fixture_binding(local):
    exact = dict.fromkeys(BINDING_FIELDS, "fixture")
    for key in exact:
        if key.endswith("_version"):
            exact[key] = 1
        if key.endswith("_digest"):
            exact[key] = "a" * 64
    exact.update(project="fixture-project", namespace="fixture-namespace",
                 local_id=local, root="/isolated-fixture")
    exact["graph_digest"] = digest(fixture_graph())
    return exact


def fixture_graph():
    return {"argv": ["fixture-not-dispatched"], "roots": ["/isolated-fixture"],
            "hooks": [], "children": [], "remote": False}


def fixture_scope(exact):
    return {"entry": "fixture", "graph": fixture_graph(), "binding": copy.deepcopy(exact),
            "grant": "original", "effective_limits": fixture_limits(),
            "approved_limits": fixture_limits(), "snapshot": "snapshot",
            "resources": ["fixture-resource"], "kind": "task", "operation": None}


def fixture_stop(run="r1", registration="registration", **changes):
    return {"schema": "core6-stop/v1", "run": run, "registration": registration,
            "finalized": True, "quiescent": True, "recovery_required": False,
            "disposition": "stopped", "owned_tree_complete": True,
            "incarnations": [{"pid": 123, "start": 456, "boot": "fixture-boot"}],
            **changes}


def fixture_storage(run="r1", **changes):
    return {"schema": "core6-storage/v1", "run": run, "durable": True,
            "complete": True, "truncated": False, "reference": "fixture-capture",
            "sha256": "a" * 64, "bytes": 0, **changes}


def fixture_inventory():
    return {"project": "fixture-project", "namespace": "fixture-namespace", "high_water": 0,
            "ids": [], "history": [], "grants": [], "runs": [], "resources": [],
            "receipt": "fixture-only", "maximum_records": 100}


def fixture_result(**changes):
    return {"exit": 0, "signal": None, "observed_ms": 5, "cancelled": False,
            "timed_out": False, "mutated": False, "complete": True,
            "steps": [{"expected": 1, "discovered": 1, "skipped": 0,
                       "exit": 0, "signal": None, "complete": True}], **changes}


class FoundationCases(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / "fixture.sqlite3"
        self.auth = FakeAuthority()
        self.db = self.connect()
        sql = Path(__file__).with_name("schema.sql").read_text()
        install_schema(self.db, sql, self.auth, "fixture-only")
        seed_fenced(self.db, "fixture-project", "fixture-namespace", 1,
                    fixture_inventory(), self.auth, "seed")
        self.f = Foundation(self.db, "fixture-project", "fixture-namespace", 1, self.auth)
        reconcile(self.f, "reconcile", {
            "complete_ids": True, "complete_accounting": True, "old_writers_fenced": True,
            "durable": True, "namespace": "fixture-namespace", "epoch": 1, "high_water": 0})

    def connect(self):
        db = sqlite3.connect(self.path, isolation_level=None)
        db.execute("PRAGMA foreign_keys=ON")
        db.execute("PRAGMA synchronous=FULL")
        return db

    def tearDown(self):
        self.db.close()
        self.tmp.cleanup()

    def activate(self, request="allocate"):
        local = self.f.allocate(request)["local_id"]
        exact = fixture_binding(local)
        decision = {"ref": "decision:" + request, "version": 1, "binding": exact,
                    "fixture_provenance": "isolated-only"}
        self.f.assign("assign:" + request, local, 1, exact, decision)
        return local, exact

    def grant(self):
        self.f.add_grant("grant", {"ref": "original", "allowance": {
            "attempts": 2, "work_ms": 200, "capture_bytes": 2000, "children": 4, "resources": 4},
            "clock_lineage": "fixture-boot", "deadline": 1000, "decision_ref": "fixture-grant"})

    def reserve(self, run="r1", local=None, exact=None, resources=None):
        if local is None:
            local, exact = self.activate()
            self.grant()
        self.f.reserve("reserve:" + run, run, local, 2, exact, "original",
                       fixture_limits(), fixture_limits(), Clock("fixture-boot", 0),
                       ["fixture-resource"] if resources is None else resources, "snapshot")
        return local, exact

    def registered(self):
        self.reserve()
        self.f.revalidate("revalidate", "r1", Clock("fixture-boot", 1))
        receipt = {"schema": "core6-registration/v1", "run": "r1", "ref": "registration",
                   "durable": True, "independent": True, "private_gate": True, "whole_tree": True}
        self.f.registered("registered", "r1", receipt, Clock("fixture-boot", 2))
        return receipt

    def test_permanent_tombstone_restart_and_idempotency(self):
        first = self.f.allocate("one")
        self.assertEqual(first, self.f.allocate("one"))
        self.f.transition("cancel", first["local_id"], 1, "terminal")
        with self.assertRaisesRegex(sqlite3.IntegrityError, "permanent identity"):
            self.db.execute("DELETE FROM core6_ids")
        self.db.close()
        self.db = self.connect()
        self.f = Foundation(self.db, "fixture-project", "fixture-namespace", 1, self.auth)
        second = self.f.allocate("two")
        self.assertGreater(second["ordinal"], first["ordinal"])
        self.assertEqual(self.f._task(first["local_id"])["state"], "terminal")
        with self.assertRaisesRegex(Denied, "idempotency conflict"):
            self.f.transition("two", first["local_id"], 1, "terminal")

    def test_concurrent_unique_reservations(self):
        values, errors = [], []
        barrier = threading.Barrier(2)
        def worker(key):
            db = self.connect()
            try:
                f = Foundation(db, "fixture-project", "fixture-namespace", 1, self.auth)
                barrier.wait()
                values.append(f.allocate(key)["local_id"])
            except BaseException as error:
                errors.append(error)
            finally:
                db.close()
        threads = [threading.Thread(target=worker, args=(key,)) for key in ("race-a", "race-b")]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=2)
        self.assertFalse(any(t.is_alive() for t in threads))
        self.assertEqual(errors, [])
        self.assertEqual(len(set(values)), 2)

    def test_atomic_audit_failure_rolls_back_identity(self):
        self.db.execute("CREATE TRIGGER inject_failure BEFORE INSERT ON core6_audit"
                        " BEGIN SELECT RAISE(ABORT,'injected audit failure'); END")
        with self.assertRaisesRegex(sqlite3.IntegrityError, "injected audit failure"):
            self.f.allocate("audit-failure")
        self.assertEqual(self.db.execute("SELECT count(*) FROM core6_ids").fetchone()[0], 0)
        self.assertEqual(self.f._namespace()["high_water"], 0)
        self.assertEqual(self.db.execute("SELECT count(*) FROM core6_requests"
                                        " WHERE request_key='audit-failure'").fetchone()[0], 0)

    def test_binding_forged_stale_wrong_project_and_new_tier(self):
        local, exact = self.activate()
        wrong = copy.deepcopy(exact)
        wrong["project"] = "other-project"
        with self.assertRaisesRegex(Denied, "wrong task binding"):
            self.f.assign("wrong-project", local, 2, wrong, {})
        with self.assertRaisesRegex(Denied, "stale task version"):
            self.f.assign("stale", local, 1, exact, {"binding": exact})
        with self.assertRaisesRegex(Denied, "forged decision"):
            self.f.assign("forged", local, 2, exact, {"ref": "forged", "version": 1, "binding": exact})
        new = copy.deepcopy(exact)
        new["tier"] = "new-unapproved-tier"
        with self.assertRaisesRegex(Denied, "stale binding"):
            self.f._admission(local, 2, new)
        self.assertEqual(self.f._task(local)["binding"], json.dumps(exact, sort_keys=True, separators=(",", ":")))

    def test_terminal_and_suspended_deny(self):
        for target in ("terminal", "suspended"):
            local, exact = self.activate(target)
            self.f.transition("to:" + target, local, 2, target)
            with self.assertRaisesRegex(Denied, "inactive task"):
                self.f._admission(local, 3, exact)

    def test_single_flight_resource_conflict_and_accounting_rollback(self):
        local, exact = self.reserve()
        with self.assertRaisesRegex(Denied, "owned work retains exclusion"):
            self.reserve("duplicate", local, exact)
        other, other_exact = self.activate("other")
        with self.assertRaises(sqlite3.IntegrityError):
            self.reserve("resource-conflict", other, other_exact)
        grant = self.f._grant("original", Clock("fixture-boot", 0))
        self.assertEqual(json.loads(grant["reserved"])["attempts"], 1)
        self.assertIsNone(self.db.execute("SELECT ref FROM core6_runs"
                                         " WHERE ref='resource-conflict'").fetchone())

    def test_queue_revocation_and_transition_race(self):
        local, exact = self.reserve()
        self.f.transition("suspend", local, 2, "suspended")
        with self.assertRaisesRegex(Denied, "inactive task"):
            self.f.revalidate("queue", "r1", Clock("fixture-boot", 1))
        self.assertEqual(self.f._run("r1")["recovery_required"], 1)
        with self.assertRaisesRegex(Denied, "owned work retains exclusion"):
            self.f.transition("terminal-busy", local, 3, "terminal")

    def test_queue_expiry_and_restart_clock_deny(self):
        self.reserve()
        with self.assertRaisesRegex(Denied, "deadline expired"):
            self.f.revalidate("expired", "r1", Clock("fixture-boot", 10))
        with self.assertRaisesRegex(Denied, "restart clock uncertainty"):
            self.f.revalidate("resumed", "r1", Clock("new-boot", 0))

    def test_missing_registration_and_consumption_no_refund(self):
        self.reserve()
        with self.assertRaisesRegex(Denied, "invalid attempt state"):
            self.f.attempt("no-registration", "r1", Clock("fixture-boot", 1))
        self.f.revalidate("queue", "r1", Clock("fixture-boot", 1))
        bad = {"schema": "core6-registration/v1", "run": "r1", "ref": "bad"}
        with self.assertRaisesRegex(Denied, "unproven registration"):
            self.f.registered("bad", "r1", bad, Clock("fixture-boot", 2))

    def test_failed_cancelled_attempts_retain_original_charge(self):
        self.registered()
        self.f.attempt("attempt", "r1", Clock("fixture-boot", 3))
        self.assertEqual(self.f._run("r1")["attempted"], 1)
        stop = fixture_stop(recovery_decision="recover")
        recovery = {"ref": "recover", "incident": "r1", "epoch": 1}
        self.f.finish("recover", "r1", stop, fixture_storage(), {"exit": 1, "cancelled": True}, recovery)
        grant = self.f._grant("original", Clock("fixture-boot", 4))
        self.assertEqual(json.loads(grant["consumed"])["attempts"], 1)
        self.assertEqual(json.loads(grant["reserved"])["attempts"], 0)
        self.assertEqual(json.loads(self.f._run("r1")["result"])["raw"]["exit"], 1)

    def test_unknown_stop_storage_and_exact_recovery_deny_release(self):
        self.registered()
        self.f.attempt("attempt", "r1", Clock("fixture-boot", 3))
        for stop in (True, fixture_stop(finalized=1), fixture_stop(recovery_required=True),
                     fixture_stop(recovery_required=None), fixture_stop(owned_tree_complete=False)):
            with self.assertRaises(Denied):
                self.f.finish("bad-stop:" + str(stop), "r1", stop, fixture_storage(), {})
            self.assertEqual(self.f._run("r1")["recovery_required"], 1)
        with self.assertRaisesRegex(Denied, "unconfirmed storage"):
            self.f.finish("bad-storage", "r1", fixture_stop(), True, {})
        with self.assertRaisesRegex(Denied, "separate recovery required"):
            self.f.finish("no-recovery", "r1", fixture_stop(), fixture_storage(), {})
        recovery = {"ref": "recovery", "incident": "other", "epoch": 1}
        with self.assertRaisesRegex(Denied, "wrong recovery incident"):
            self.f.finish("wrong-recovery", "r1",
                          fixture_stop(recovery_decision="recovery"), fixture_storage(), {}, recovery)
        self.assertEqual(self.db.execute("SELECT count(*) FROM core6_resources").fetchone()[0], 1)

    def test_cleanup_after_admission_expiry_does_not_renew_grant(self):
        self.registered()
        self.f.attempt("attempt", "r1", Clock("fixture-boot", 3))
        self.f.confirmed_start("started", "r1", {"run": "r1", "started": True})
        self.f.finish("late-cleanup", "r1", fixture_stop(), fixture_storage(), {"exit": 124})
        grant = self.db.execute("SELECT * FROM core6_grants WHERE ref='original'").fetchone()
        self.assertEqual(grant["original_deadline"], 1000)
        self.assertEqual(json.loads(grant["consumed"])["attempts"], 1)

    def test_dispatch_gate_rechecks_transition_after_attempt(self):
        self.registered()
        self.f.attempt("attempt", "r1", Clock("fixture-boot", 3))
        local = self.f._run("r1")["task_id"]
        self.f.transition("suspend-after-attempt", local, 2, "suspended")
        carrier = FakeCarrier()
        with self.assertRaisesRegex(Denied, "inactive task"):
            self.f.dispatch_gate("dispatch", "r1", carrier,
                                 fixture_scope(json.loads(self.f._run("r1")["binding"])))
        self.assertNotIn("release", carrier.calls)
        self.assertEqual(self.f._run("r1")["attempted"], 1)
        self.assertEqual(self.f._run("r1")["recovery_required"], 1)

    def test_dispatch_gate_rejects_scope_not_matching_durable_reservation(self):
        self.registered()
        self.f.attempt("attempt", "r1", Clock("fixture-boot", 3))
        exact = json.loads(self.f._run("r1")["binding"])
        baseline = fixture_scope(exact)
        for field, changed in [
            ("grant", "other-grant"), ("snapshot", "other-snapshot"),
            ("resources", []), ("effective_limits", dict(fixture_limits(), capture_bytes=999)),
            ("approved_limits", dict(fixture_limits(), capture_bytes=1001)),
        ]:
            bad = copy.deepcopy(baseline)
            bad[field] = changed
            carrier = FakeCarrier()
            with self.assertRaisesRegex(Denied, "dispatch scope differs from reservation"):
                self.f.dispatch_gate("bad-scope:" + field, "r1", carrier, bad)
            self.assertNotIn("release", carrier.calls)
            self.assertEqual(self.f._run("r1")["recovery_required"], 1)
        bad = copy.deepcopy(baseline)
        bad["graph"]["argv"].append("unapproved-child")
        with self.assertRaisesRegex(Denied, "expanded command graph"):
            self.f.dispatch_gate("bad-graph", "r1", FakeCarrier(), bad)
        carrier = FakeCarrier()
        self.f.dispatch_gate("positive-scope", "r1", carrier, baseline)
        self.assertIn("release", carrier.calls)

    def test_actual_decision_revoked_at_queued_dispatch(self):
        self.reserve()
        self.auth.revoked = True
        with self.assertRaisesRegex(Denied, "revoked decision"):
            self.f.revalidate("revoked", "r1", Clock("fixture-boot", 1))
        self.assertEqual(self.f._run("r1")["state"], "queued")

    def test_same_subject_reservation_race(self):
        local, exact = self.activate()
        self.grant()
        barrier = threading.Barrier(2)
        outcomes = []
        def worker(run):
            db = self.connect()
            try:
                f = Foundation(db, "fixture-project", "fixture-namespace", 1, self.auth)
                barrier.wait()
                f.reserve("race:" + run, run, local, 2, exact, "original",
                          fixture_limits(), fixture_limits(), Clock("fixture-boot", 0),
                          [], "snapshot")
                outcomes.append("reserved")
            except Denied as error:
                outcomes.append(str(error))
            finally:
                db.close()
        threads = [threading.Thread(target=worker, args=(run,)) for run in ("ra", "rb")]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=2)
        self.assertFalse(any(t.is_alive() for t in threads))
        self.assertCountEqual(outcomes, ["reserved", "owned work retains exclusion"])

    def test_interrupted_accounting_rolls_back_and_retains_exclusion(self):
        self.registered()
        # Deliberate corrupt fixture only; never a host recovery operation.
        self.db.execute("UPDATE core6_grants SET reserved=?,revision=revision+1 WHERE ref='original'",
                        (json.dumps(dict.fromkeys(COUNTERS, 0)),))
        with self.assertRaisesRegex(Denied, "interrupted accounting"):
            self.f.attempt("interrupted", "r1", Clock("fixture-boot", 3))
        self.assertEqual(self.f._run("r1")["attempted"], 0)
        self.assertEqual(self.db.execute("SELECT count(*) FROM core6_resources").fetchone()[0], 1)

    def test_schema_rejects_consumption_reset(self):
        self.registered()
        self.f.attempt("attempt", "r1", Clock("fixture-boot", 3))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE core6_grants SET consumed=?,revision=revision+1 WHERE ref='original'",
                            (json.dumps(dict.fromkeys(COUNTERS, 0)),))

    def test_finalize_audit_failure_keeps_resource_and_charge(self):
        self.registered()
        self.f.attempt("attempt", "r1", Clock("fixture-boot", 3))
        self.f.confirmed_start("started", "r1", {"run": "r1", "started": True})
        self.db.execute("CREATE TRIGGER inject_finish_failure BEFORE INSERT ON core6_audit"
                        " WHEN NEW.kind='finish'"
                        " BEGIN SELECT RAISE(ABORT,'injected finish audit failure'); END")
        with self.assertRaisesRegex(sqlite3.IntegrityError, "injected finish audit failure"):
            self.f.finish("finish", "r1", fixture_stop(), fixture_storage(), {"exit": 1})
        self.assertEqual(self.f._run("r1")["finalized"], 0)
        self.assertEqual(self.db.execute("SELECT count(*) FROM core6_resources").fetchone()[0], 1)
        self.assertEqual(json.loads(self.f._grant("original", Clock("fixture-boot", 4))["consumed"])["attempts"], 1)

    def test_restored_store_is_fenced_and_post_backup_ids_preserved(self):
        first = self.f.allocate("before")
        restored = sqlite3.connect(":memory:", isolation_level=None)
        restored.execute("PRAGMA foreign_keys=ON")
        restored.execute("PRAGMA synchronous=FULL")
        try:
            backup(self.db, restored, self.auth, "fixture-isolated")
            second = self.f.allocate("after")
            target = sqlite3.connect(":memory:", isolation_level=None)
            target.execute("PRAGMA foreign_keys=ON")
            target.execute("PRAGMA synchronous=FULL")
            try:
                restore_fenced(restored, target, self.auth, "fixture-isolated")
                old = Foundation(target, "fixture-project", "fixture-namespace", 1, self.auth)
                with self.assertRaisesRegex(Denied, "old writer fenced"):
                    old.allocate("old-writer")
                fresh = Foundation(target, "fixture-project", "fixture-namespace", 2, self.auth)
                with self.assertRaisesRegex(Denied, "allocation fenced"):
                    fresh.allocate("fenced")
                current = {"namespace": "fixture-namespace", "high_water": second["ordinal"],
                           "maximum_records": 100, "history": [], "receipt": "fixture-current",
                           "grants": [], "runs": [], "resources": [], "ids": [{"ordinal": second["ordinal"],
                           "local_id": second["local_id"], "origin": "core6", "disposition": "historical"}]}
                merge_post_backup_inventory(fresh, "merge", current)
                reconcile(fresh, "reconcile-new", {
                    "complete_ids": True, "complete_accounting": True, "old_writers_fenced": True,
                    "durable": True, "namespace": "fixture-namespace", "epoch": 2,
                    "high_water": second["ordinal"]})
                third = fresh.allocate("third")
                self.assertGreater(third["ordinal"], second["ordinal"])
                self.assertNotEqual(first["local_id"], third["local_id"])
            finally:
                target.close()
        finally:
            restored.close()

    def test_post_backup_accounting_and_uncertain_ownership_union(self):
        # Concrete owning-boundary fixture, not an actual permitted host restore.
        local, exact = self.activate()
        self.grant()
        saved = sqlite3.connect(":memory:", isolation_level=None)
        target = sqlite3.connect(":memory:", isolation_level=None)
        for db in (saved, target):
            db.execute("PRAGMA foreign_keys=ON")
            db.execute("PRAGMA synchronous=FULL")
        try:
            backup(self.db, saved, self.auth, "fixture-isolated")
            self.reserve(local=local, exact=exact)
            self.f.revalidate("queue", "r1", Clock("fixture-boot", 1))
            self.f.registered("registered", "r1", {
                "schema": "core6-registration/v1", "run": "r1", "ref": "registration",
                "durable": True, "independent": True, "private_gate": True, "whole_tree": True},
                Clock("fixture-boot", 2))
            self.f.attempt("attempt", "r1", Clock("fixture-boot", 3))
            grant = dict(self.db.execute("SELECT * FROM core6_grants").fetchone())
            run = self.f._run("r1")
            inventory = {
                "namespace": "fixture-namespace", "high_water": 1, "maximum_records": 100,
                "receipt": "fixture-current", "ids": [], "history": [],
                "grants": [{"ref": grant["ref"], "epoch": grant["epoch"],
                            "clock_lineage": grant["clock_lineage"],
                            "deadline": grant["original_deadline"],
                            "allowance": json.loads(grant["allowance"]),
                            "consumed": json.loads(grant["consumed"]),
                            "reserved": json.loads(grant["reserved"]),
                            "decision_ref": grant["decision_ref"]}],
                "runs": [{**run, "binding": json.loads(run["binding"]),
                          "reservation": json.loads(run["reservation"]),
                          "registration": json.loads(run["registration"]),
                          "result": None, "attempted": True, "started": False}],
                "resources": [{"resource": "fixture-resource", "run": "r1"}],
            }
            restore_fenced(saved, target, self.auth, "fixture-isolated")
            restored = Foundation(target, "fixture-project", "fixture-namespace", 2, self.auth)
            merge_post_backup_inventory(restored, "union", inventory)
            retained = dict(target.execute("SELECT * FROM core6_grants").fetchone())
            self.assertEqual(json.loads(retained["consumed"])["attempts"], 1)
            self.assertEqual(retained["epoch"], 1)
            self.assertEqual(retained["original_deadline"], grant["original_deadline"])
            self.assertEqual(restored._run("r1")["recovery_required"], 1)
            self.assertEqual(restored._run("r1")["finalized"], 0)
            self.assertEqual(target.execute("SELECT run_ref FROM core6_resources").fetchone()[0], "r1")
            self.assertEqual(restored._task(local)["state"], "suspended")
            with self.assertRaisesRegex(Denied, "owned work retains exclusion"):
                restored._idle(local)
            with self.assertRaisesRegex(Denied, "missing current original grant"):
                restored._grant("original", Clock("fixture-boot", 4))
            regressed = copy.deepcopy(inventory)
            regressed["grants"][0]["consumed"] = dict.fromkeys(COUNTERS, 0)
            with self.assertRaisesRegex(Denied, "accounting regression"):
                merge_post_backup_inventory(restored, "regression", regressed)
            self.assertEqual(json.loads(target.execute("SELECT consumed FROM core6_grants").fetchone()[0])["attempts"], 1)
            self.assertEqual(restored._namespace(fenced=True)["allocation"], "fenced")
            self.assertIsNone(target.execute(
                "SELECT request_key FROM core6_requests WHERE request_key='regression'").fetchone())
        finally:
            target.close()
            saved.close()


class BoundaryCases(unittest.TestCase):
    def test_bootstrap_missing_authority_or_incomplete_inventory_denies(self):
        with sqlite3.connect(":memory:", isolation_level=None) as db:
            with self.assertRaisesRegex(Denied, "missing migration authority"):
                install_schema(db, "CREATE TABLE core6_namespace(", None, "fixture")
            self.assertIsNone(db.execute("SELECT name FROM sqlite_master"
                                         " WHERE name='core6_namespace'").fetchone())
            with self.assertRaisesRegex(Denied, "incomplete historical inventory"):
                seed_fenced(db, "fixture", "fixture", 1, {}, FakeAuthority(), "seed")

    def test_import_high_water_tombstones_history_remain_fenced(self):
        db = sqlite3.connect(":memory:", isolation_level=None)
        db.execute("PRAGMA foreign_keys=ON")
        db.execute("PRAGMA synchronous=FULL")
        authority = FakeAuthority()
        try:
            install_schema(db, Path(__file__).with_name("schema.sql").read_text(), authority, "fixture")
            inventory = fixture_inventory()
            inventory["high_water"] = 41
            inventory["ids"] = [{"ordinal": 41, "local_id": "FG-00000041",
                                 "disposition": "tombstone", "origin": "legacy"}]
            history = {"source": "retained-failure", "payload": {"raw_exit": 1}}
            history["digest"] = digest(history["payload"])
            inventory["history"] = [history]
            seed_fenced(db, "fixture-project", "fixture-namespace", 1, inventory, authority, "seed")
            f = Foundation(db, "fixture-project", "fixture-namespace", 1, authority)
            with self.assertRaisesRegex(Denied, "allocation fenced"):
                f.allocate("blocked")
            reconcile(f, "reconcile", {
                "complete_ids": True, "complete_accounting": True, "old_writers_fenced": True,
                "durable": True, "namespace": "fixture-namespace", "epoch": 1, "high_water": 41})
            self.assertEqual(f.allocate("new")["ordinal"], 42)
            self.assertEqual(db.execute("SELECT disposition FROM core6_ids WHERE ordinal=41").fetchone()[0], "tombstone")
            self.assertEqual(db.execute("SELECT digest FROM core6_history").fetchone()[0], history["digest"])
        finally:
            db.close()

    def test_positive_limits_and_targeted_invalid_values(self):
        good = fixture_limits()
        self.assertEqual(limits(good, good), 4)
        for value in (0, -1, True, float("inf"), float("nan"), 2147483648, "1"):
            bad = dict(good, test_ms=value)
            with self.assertRaisesRegex(Denied, "unsafe finite value"):
                limits(bad, bad)
        enlarged = dict(good, capture_bytes=1001)
        with self.assertRaisesRegex(Denied, "enlarged limit"):
            limits(enlarged, good)
        aggregate = dict(good, parent_ms=2)
        with self.assertRaisesRegex(Denied, "parent aggregate overflow"):
            limits(aggregate, aggregate)

    def test_late_zero_skipped_missing_native_and_signal_reject(self):
        self.assertEqual(successful_result(fixture_result(), 100)["exit"], 0)
        for patch, reason in [
            ({"observed_ms": 100}, "late zero"),
            ({"steps": []}, "missing reports"),
            ({"signal": "SIGTERM"}, "raw failure"),
            ({"mutated": True}, "incomplete outcome"),
        ]:
            with self.assertRaisesRegex(Denied, reason):
                successful_result(fixture_result(**patch), 100)
        for field, value in (("discovered", 0), ("skipped", 1), ("complete", False)):
            result = fixture_result()
            result["steps"][0][field] = value
            with self.assertRaisesRegex(Denied, "incomplete native report"):
                successful_result(result, 100)

    def test_capture_overflow_and_missing_eof(self):
        with tempfile.TemporaryFile() as file:
            capture = Capture(file.fileno(), "r1", 2)
            self.assertFalse(capture.append(b"123"))
            with self.assertRaisesRegex(Denied, "incomplete capture"):
                capture.finish("fixture", True, True, True)
        with tempfile.TemporaryFile() as file:
            capture = Capture(file.fileno(), "r1", 10)
            self.assertTrue(capture.append(b"12"))
            with self.assertRaisesRegex(Denied, "incomplete capture"):
                capture.finish("fixture", True, False, True)

    def test_bounded_input_traversal_link_and_overflow(self):
        with tempfile.TemporaryDirectory() as root:
            Path(root, "plain").write_bytes(b"123")
            self.assertEqual(bounded_read(root, "plain", 3), b"123")
            with self.assertRaisesRegex(Denied, "input overflow"):
                bounded_read(root, "plain", 2)
            with self.assertRaisesRegex(Denied, "escaping input path"):
                bounded_read(root, "../plain", 3)
            Path(root, "link").symlink_to(Path(root, "plain"))
            with self.assertRaises(OSError):
                bounded_read(root, "link", 3)

    def test_missing_independent_provider_never_dispatches(self):
        with self.assertRaisesRegex(Denied, "missing independent carrier"):
            CheckedAdapter(None, None, None, {})

    def test_capture_storage_fsync_failure_is_not_healthy(self):
        with tempfile.TemporaryFile() as file:
            fd = os.dup(file.fileno())
            capture = Capture(fd, "r1", 10)
            capture.append(b"ok")
            os.close(fd)
            with self.assertRaises(OSError):
                capture.finish("fixture", True, True, True)
            self.assertTrue(capture.failed)

    def test_missing_recovery_field_is_uncertainty_not_false(self):
        positive_stop = fixture_stop()
        self.assertEqual(typed_stop(positive_stop, "r1", "registration"), positive_stop)
        del positive_stop["recovery_required"]
        with self.assertRaisesRegex(Denied, "uncertain stop"):
            typed_stop(positive_stop, "r1", "registration")


class FakeCarrier:
    """Deterministic provider seam; never claims real containment or times a hang."""
    def __init__(self, fail_phase=None):
        self.fail_phase = fail_phase
        self.calls = []
        self.now = 0

    def verify_entry(self, receipt, scope):
        require(receipt == "isolated-only", "unproven outer entry")
        self.calls.append("entry")

    def clock(self):
        self.now += 1
        return Clock("fixture-boot", self.now)

    def register_private_gate(self, run, scope, deadline):
        self.calls.append("registration")
        if self.fail_phase == "registration":
            raise Denied("injected registration stall")
        return {"schema": "core6-registration/v1", "run": run, "ref": "registration",
                "durable": True, "independent": True, "private_gate": True, "whole_tree": True}

    def release_gate(self, registration, scope):
        self.calls.append("release")
        return {"run": registration["run"], "started": True}

    def wait_and_capture(self, registration, scope):
        self.calls.append("capture")
        if self.fail_phase:
            raise Denied("injected " + self.fail_phase)
        return fixture_result()

    def stop_owned(self, run, registration, scope, reason):
        self.calls.append("stop:" + reason)
        return fixture_stop(run=run)

    def store_capture(self, registration, scope):
        self.calls.append("storage")
        return fixture_storage()

    def retain_uncertainty(self, run, registration, scope, reason):
        self.calls.append("retained")


class AdapterCases(unittest.TestCase):
    setUp = FoundationCases.setUp
    tearDown = FoundationCases.tearDown
    connect = FoundationCases.connect
    activate = FoundationCases.activate
    grant = FoundationCases.grant
    def adapter(self, fail_phase=None):
        local, exact = self.activate()
        self.grant()
        graph = {"argv": ["fixture-not-dispatched"], "roots": ["/isolated-fixture"],
                 "hooks": [], "children": [], "remote": False}
        exact["graph_digest"] = digest(graph)
        self.f.assign("graph-amendment", local, 2, exact, {
            "ref": "graph-decision", "version": 2, "binding": exact,
            "fixture_provenance": "isolated-only"})
        carrier = FakeCarrier(fail_phase)
        scope = {"entry": "fixture", "graph": graph, "binding": exact, "grant": "original",
                 "effective_limits": fixture_limits(), "approved_limits": fixture_limits(),
                 "snapshot": "snapshot", "resources": ["fixture-resource"], "kind": "task",
                 "operation": None}
        return CheckedAdapter(self.f, carrier, "isolated-only", scope), carrier, local

    def test_positive_adapter_registers_before_release(self):
        adapter, carrier, local = self.adapter()
        result = adapter.dispatch("entry", "r1", local, 3)
        self.assertTrue(result["finalized"])
        self.assertLess(carrier.calls.index("registration"), carrier.calls.index("release"))
        self.assertEqual(self.f._run("r1")["started"], 1)

    def test_stall_owner_supervisor_and_journal_loss_keep_exclusion(self):
        # Expected injected outcomes. No real hanging workload is launched.
        for phase in ("registration", "sync_stall", "async_stall", "hook_stall",
                      "setup_stall", "owner_loss", "supervisor_loss", "journal_loss"):
            with self.subTest(phase=phase):
                # Independent fixture per negative case, always positive setup.
                other = FoundationCases()
                other.setUp()
                original = self.f
                try:
                    self.f = other.f
                    adapter, carrier, local = self.adapter(phase)
                    with self.assertRaisesRegex(Denied, "injected"):
                        adapter.dispatch("entry", "r1", local, 3)
                    self.assertIn("stop:entry_error", carrier.calls)
                    self.assertIn("retained", carrier.calls)
                    self.assertEqual(self.f._run("r1")["recovery_required"], 1)
                    if phase == "registration":
                        self.assertNotIn("release", carrier.calls)
                finally:
                    self.f = original
                    other.tearDown()

    def test_unknown_expanded_graph_is_denied(self):
        adapter, carrier, local = self.adapter()
        bad = copy.deepcopy(adapter.scope)
        bad["graph"]["argv"].append("unapproved-child")
        with self.assertRaisesRegex(Denied, "expanded command graph"):
            CheckedAdapter(self.f, carrier, "isolated-only", bad)

    def test_adapter_owns_scope_and_rechecks_mutation_before_reservation(self):
        adapter, carrier, local = self.adapter()
        caller_scope = copy.deepcopy(adapter.scope)
        owned = CheckedAdapter(self.f, carrier, "isolated-only", caller_scope)
        caller_scope["graph"]["argv"].append("unapproved-child")
        self.assertEqual(owned.scope["graph"]["argv"], ["fixture-not-dispatched"])
        owned.dispatch("positive-owned", "r1", local, 3)
        self.assertIn("release", carrier.calls)
        adapter.scope["graph"]["hooks"].append("unapproved-hook")
        carrier.calls.clear()
        with self.assertRaisesRegex(Denied, "expanded command graph"):
            adapter.dispatch("mutated", "r2", local, 3)
        self.assertNotIn("release", carrier.calls)
        self.assertIsNone(self.db.execute("SELECT ref FROM core6_runs WHERE ref='r2'").fetchone())

    def test_unknown_reservation_commit_attempts_exact_cleanup_and_retains(self):
        adapter, carrier, local = self.adapter()
        real_reserve = self.f.reserve
        def confirmed_commit_then_lost_response(*args, **kwargs):
            real_reserve(*args, **kwargs)
            raise OSError("injected lost reservation response")
        self.f.reserve = confirmed_commit_then_lost_response
        with self.assertRaisesRegex(OSError, "lost reservation response"):
            adapter.dispatch("unknown-write", "r1", local, 3)
        self.assertIn("stop:entry_error", carrier.calls)
        self.assertIn("retained", carrier.calls)
        self.assertNotIn("release", carrier.calls)
        self.assertEqual(self.f._run("r1")["recovery_required"], 1)
        self.assertEqual(self.db.execute("SELECT run_ref FROM core6_resources").fetchone()[0], "r1")
        self.assertEqual(json.loads(self.f._grant("original", Clock("fixture-boot", 4))["reserved"])["attempts"], 1)


if __name__ == "__main__":
    unittest.main()
