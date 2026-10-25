"""New-contract lifecycle tests use the existing isolated Gate fixture only."""
import json
import shutil
import sys
import io
import hashlib
import subprocess
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

from common import Blocked, atomic_json, read_json, digest, encoded
from store import Store
import tests as legacy_fixtures
from unified import BASELINE, POLICY, UnifiedGate, prepare
from unified_contract import (
    PACKAGE, SNAPSHOT, SELECTED, PREVIOUS, HISTORICAL, RETAINED,
)
from unified_readiness import EVIDENCE, CHECKS, runtime_digest
from unified_baselines import classify, failures
ROOT = legacy_fixtures.ROOT


def fixture_evidence(root):
    policy = read_json(root / POLICY)
    atomic_json(root / EVIDENCE, {
        "schema": 1, "contract": SELECTED,
        "environment": "DISPOSABLE FIXTURE — not actual host acceptance",
        "runtimeDigest": runtime_digest(root),
        "requirementsDigest": digest(policy["environment"]),
        "checks": dict.fromkeys(CHECKS, "PASSED"),
        "lifecycle": {"process_restart": "PASSED", "task_worker": "UNVERIFIED",
                      "workspace_restart": "UNVERIFIED", "restore": "UNVERIFIED"},
    })


class UnifiedTests(unittest.TestCase):
    def setUp(self):
        self.fixture = legacy_fixtures.GateTests()
        self.fixture.setUp()
        self.root = self.fixture.root
        shutil.copytree(ROOT / "scripts/failure_gate", self.root / "scripts/failure_gate",
                        ignore=shutil.ignore_patterns("__pycache__"))
        for name in ("check-regression-guard.mjs", "regression-guard-contract.mjs"):
            shutil.copyfile(ROOT / "scripts" / name, self.root / "scripts" / name)
        for relative in (PACKAGE, SNAPSHOT, *RETAINED.values()):
            shutil.copytree(ROOT / relative, self.root / relative)
        policy = read_json(ROOT / POLICY)
        policy["ordinaryReady"] = True
        policy["environment"] = {
            "commands": [sys.executable],
            "requiredFiles": ["scripts/failure_gate/unified.py"],
            "requiredBoundaries": ["process_restart"],
        }
        policy["limits"].update(step_seconds=3, run_seconds=60, installation_seconds=90,
                                cleanup_seconds=2, capture_seconds=1)
        # Only disposable fixture workloads differ. Production mappings are unchanged.
        for name in ("test-fast", "test-standard"):
            policy["tiers"][name]["steps"] = [
                {"name": "fixture", "argv": [sys.executable, "-c", "print('bounded fixture')"],
                 "parser": "exit"}]
        atomic_json(self.root / POLICY, policy)
        atomic_json(self.root / BASELINE, {"schema": 1, "records": []})
        fixture_evidence(self.root)
        self.gate = UnifiedGate(self.root)
        self.spec = {
            "scope": "Exercise a bounded disposable lifecycle without real task approval.",
            "changes": ["a.md"], "tier": "test-fast",
            "coverage": "The fixture checks exact plan binding and permanent reservation reuse.",
            "regression_guard": "**Covers:** wrong-tier dispatch and stale local plans\n"
                "**Test location:** scripts/failure_gate/tests_unified.py\n"
                "**What it checks:** Reject changed tier or plan before workload starts.",
            "baselines": [],
        }

    def tearDown(self):
        self.gate.close()
        self.fixture.tearDown()

    def test_read_only_draft_and_retry_identity(self):
        before = self.gate.store.db.execute("SELECT count(*) FROM tasks").fetchone()[0]
        self.assertEqual(prepare(self.root, self.spec)["status"], "UNADMITTED_NATIVE_DRAFT")
        self.assertEqual(before, self.gate.store.db.execute("SELECT count(*) FROM tasks").fetchone()[0])
        first = self.gate.provision(self.spec, "local-retry")
        rendered = read_json(self.root / first["plan"])["markdown"]
        self.assertIn("**Command:** `test-fast`", rendered)
        self.assertIn(first["task_id"], rendered)
        self.assertNotIn("UNADMITTED_NATIVE_DRAFT", rendered)
        self.assertEqual(first, self.gate.provision(self.spec, "local-retry"))
        self.assertEqual(before + 1, self.gate.store.db.execute("SELECT count(*) FROM tasks").fetchone()[0])

    def cli_candidate(self, operation, spec, *extra):
        import cli
        atomic_json(self.root / "candidate.json", spec)
        output = io.StringIO()
        args = ["gate", operation, "--plan", "candidate.json", *extra]
        with patch.object(cli, "ROOT", self.root), patch.object(sys, "argv", args), redirect_stdout(output):
            status = cli.main()
        return status, json.loads(output.getvalue())

    def invalid_guards(self):
        normal = self.spec["regression_guard"]
        self_form = "**Self-satisfying** — the deliverable is a deterministic checker regression suite."
        why = "**Why N/A:** The feature is removed entirely and its code path is gone, leaving no behavior to guard."
        return [
            (normal + "\n**Covers:** A duplicate recurrence declaration.", "exactly one **Covers:**"),
            (normal.replace("scripts/failure_gate/tests_unified.py", "foo"), "relative test file"),
            ("**N/A**\n**Why N/A:** x", "supported exception category"),
            (self_form + "\n" + self_form, "duplicate Self-satisfying or N/A"),
            ("**N/A**\n**N/A**\n" + why, "duplicate Self-satisfying or N/A"),
            (self_form + "\n" + why, "only one declaration form"),
            ("**N/A**\n" + why + "\n" + normal, "only one declaration form"),
            (normal.replace("scripts/failure_gate/tests_unified.py",
                            "Follow-up task 123 owns the future test"), "deferral unsupported"),
            ("Excluded: Only non-material explanatory text changes with no observable behavior altered.\n"
             + normal, "second or mixed"),
            (normal + "\nExcluded: Only non-material explanatory text changes.", "not mixed with a declaration"),
        ]

    def sentinel_workload(self):
        policy = read_json(self.root / POLICY)
        policy["tiers"]["test-fast"]["steps"][0]["argv"] = [
            sys.executable, "-c",
            "from pathlib import Path;Path('workload-started').write_text('dispatched')"]
        atomic_json(self.root / POLICY, policy)
        self.gate.close()
        self.gate = UnifiedGate(self.root)

    def test_malformed_candidates_rejected_at_real_cli_entry_points_before_admission(self):
        self.sentinel_workload()
        before = [dict(row) for row in self.gate.store.db.execute("SELECT * FROM tasks")]
        decisions = self.gate.store.db.execute("SELECT count(*) FROM decisions").fetchone()[0]
        for index, (guard, diagnostic) in enumerate(self.invalid_guards()):
            with self.subTest(guard=guard):
                spec = {**self.spec, "regression_guard": guard}
                for operation, extra in [
                    ("unified-draft", []),
                    ("unified-admit", ["--retry-key", f"invalid-{index}"]),
                ]:
                    status, result = self.cli_candidate(operation, spec, *extra)
                    self.assertEqual(status, 4, result)
                    self.assertIn(diagnostic, result["reason"])
                self.assertEqual(before, [dict(row) for row in
                                         self.gate.store.db.execute("SELECT * FROM tasks")])
                self.assertEqual(decisions, self.gate.store.db.execute(
                    "SELECT count(*) FROM decisions").fetchone()[0])
                self.assertFalse(list((self.root / ".local/tasks").glob("*.unified.json")))
                self.assertFalse((self.root / "workload-started").exists())
                self.assertEqual(self.gate.store.db.execute(
                    "SELECT count(*) FROM runs").fetchone()[0], 0)

    def test_rejected_cli_amendments_preserve_exact_seal_binding_revision_and_history(self):
        self.sentinel_workload()
        admitted = self.gate.provision(self.spec, "preserve-valid")
        sealed = (self.root / admitted["plan"]).read_bytes()
        row = self.gate.store.task(admitted["task_id"])
        history = [tuple(r) for r in self.gate.store.db.execute("SELECT * FROM decisions")]
        for guard, diagnostic in self.invalid_guards():
            with self.subTest(guard=guard):
                status, result = self.cli_candidate(
                    "unified-amend", {**self.spec, "regression_guard": guard},
                    "--task", admitted["task_id"], "--revision", "1")
                self.assertEqual(status, 4, result)
                self.assertIn(diagnostic, result["reason"])
                self.assertEqual((self.root / admitted["plan"]).read_bytes(), sealed)
                self.assertEqual(self.gate.store.task(admitted["task_id"]), row)
                self.assertEqual([tuple(r) for r in self.gate.store.db.execute(
                    "SELECT * FROM decisions")], history)
                self.gate.check_authorization(admitted["task_id"], admitted["plan"], "test-fast")
                self.assertFalse((self.root / "workload-started").exists())
                self.assertEqual(self.gate.store.db.execute(
                    "SELECT count(*) FROM runs").fetchone()[0], 0)

    def test_supported_forms_round_trip_prepare_admit_amend_and_explicit_markdown(self):
        guards = [
            self.spec["regression_guard"],
            "**N/A**\n**Why N/A:** The feature is removed entirely and its code path is gone, leaving no behavior to guard.",
            "**Self-satisfying** — the deliverable is a deterministic checker regression suite.",
            "Excluded: Only non-material explanatory text changes with no observable behavior altered.",
        ]
        for index, guard in enumerate(guards):
            with self.subTest(guard=guard):
                spec = {**self.spec, "regression_guard": guard}
                status, draft = self.cli_candidate("unified-draft", spec)
                self.assertEqual(status, 0, draft)
                self.assertEqual(draft["spec"]["regression_guard"], guard)
                status, admitted = self.cli_candidate("unified-admit", spec, "--retry-key", f"valid-{index}")
                self.assertEqual(status, 0, admitted)
                status, amended = self.cli_candidate(
                    "unified-amend", spec, "--task", admitted["task_id"], "--revision", "1")
                self.assertEqual(status, 0, amended)
                self.assertEqual(amended["revision"], 2)
                saved = read_json(self.root / admitted["plan"])
                self.assertEqual(saved["draft"]["spec"]["regression_guard"], guard)
                file = self.root / "round-trip.md"
                for text in (draft["markdown"], saved["markdown"]):
                    file.write_text(text)
                    checked = subprocess.run(
                        ["node", "scripts/check-regression-guard.mjs"], cwd=self.root,
                        env={**__import__("os").environ, "TASK_PLAN_FILE": str(file)},
                        capture_output=True, text=True, timeout=15)
                    self.assertEqual(checked.returncode, 0, checked.stderr)
                self.gate.check_authorization(admitted["task_id"], admitted["plan"], "test-fast")

    def test_draft_validation_creates_no_local_state_or_plan(self):
        self.gate.close()
        shutil.rmtree(self.root / ".failure-gate")
        local_before = sorted(str(p.relative_to(self.root)) for p in (self.root / ".local").rglob("*"))
        prepare(self.root, self.spec)
        for guard, _ in self.invalid_guards():
            with self.assertRaises(Blocked):
                prepare(self.root, {**self.spec, "regression_guard": guard})
        self.assertFalse((self.root / ".failure-gate").exists())
        self.assertEqual(local_before, sorted(str(p.relative_to(self.root))
                                            for p in (self.root / ".local").rglob("*")))

    def test_interrupted_reservation_cannot_publish_a_now_invalid_candidate(self):
        with patch("unified.atomic_json", side_effect=OSError("fixture interruption")):
            with self.assertRaises(OSError):
                self.gate.provision(self.spec, "reserved-invalid")
        row = dict(self.gate.store.db.execute(
            "SELECT * FROM tasks WHERE mode='unified'").fetchone())
        invalid = {**self.spec, "regression_guard": self.invalid_guards()[0][0]}
        saved = json.loads(row["plan"])
        saved["draft"]["spec"] = invalid
        # Model a reservation saved by the old weak checker, in this fixture only.
        self.gate.store.db.execute("UPDATE tasks SET plan=? WHERE public_id=?",
                                  (encoded(saved), row["public_id"]))
        before = self.gate.store.task(row["public_id"])
        with self.assertRaisesRegex(Blocked, "exactly one"):
            self.gate.provision(invalid, "reserved-invalid")
        self.assertEqual(self.gate.store.task(row["public_id"]), before)
        self.assertEqual(before["status"], "reserved")
        self.assertFalse((self.root / f".local/tasks/{row['public_id']}.unified.json").exists())

    def test_invalid_current_seal_blocks_dispatch_without_workload_or_plan_mutation(self):
        self.sentinel_workload()
        admitted = self.gate.provision(self.spec, "invalid-current")
        saved = read_json(self.root / admitted["plan"])
        # Simulate a formerly admitted malformed current seal, not a historical
        # contract or a tampered plan/binding mismatch. Only disposable state.
        saved["markdown"] = saved["markdown"].replace(
            "## Regression Guard\n", "## Regression Guard\n**Covers:** duplicate field\n")
        atomic_json(self.root / admitted["plan"], saved)
        self.gate.store.db.execute(
            "UPDATE tasks SET plan=?,plan_digest=? WHERE public_id=?",
            (encoded(saved), digest(saved), admitted["task_id"]))
        sealed = (self.root / admitted["plan"]).read_bytes()
        with self.assertRaisesRegex(Blocked, "exactly one"):
            self.gate.required_run(admitted["task_id"], admitted["plan"])
        self.assertEqual((self.root / admitted["plan"]).read_bytes(), sealed)
        self.assertFalse((self.root / "workload-started").exists())
        self.assertFalse((self.root / f".local/tasks/{admitted['task_id']}.validation.md").exists())
        self.assertEqual(self.gate.store.db.execute("SELECT count(*) FROM runs").fetchone()[0], 0)

    def test_true_boolean_without_current_environment_evidence_cannot_admit(self):
        self.gate.close()
        (self.root / EVIDENCE).unlink()
        with self.assertRaises(Blocked):
            UnifiedGate(self.root)
        # Read-only drafts remain possible; no admission or identity is created.
        self.assertEqual(prepare(self.root, self.spec)["status"], "UNADMITTED_NATIVE_DRAFT")
        observed = Store(self.root / ".failure-gate", read_only=True)
        try:
            self.assertEqual(observed.db.execute(
                "SELECT count(*) FROM tasks WHERE mode='unified'").fetchone()[0], 0)
        finally:
            observed.close()

    def test_environment_claim_rejects_missing_output_and_stale_runner(self):
        policy = read_json(self.root / POLICY)
        policy["environment"]["requiredFiles"].append("missing-dependency.d.ts")
        atomic_json(self.root / POLICY, policy)
        fixture_evidence(self.root)
        self.gate.close()
        with self.assertRaisesRegex(Blocked, "missing project file"):
            UnifiedGate(self.root)
        policy["environment"]["requiredFiles"].pop()
        atomic_json(self.root / POLICY, policy)
        fixture_evidence(self.root)
        runtime = self.root / "scripts/failure_gate/cli.py"
        runtime.write_bytes(runtime.read_bytes() + b"\n# fixture runtime changed\n")
        with self.assertRaisesRegex(Blocked, "stale or mismatched"):
            UnifiedGate(self.root)

    def test_unavailable_optional_boundary_does_not_waive_explicit_requirement(self):
        # Process-only evidence is not a workspace restart or restore PASS.
        self.assertEqual(read_json(self.root / EVIDENCE)["lifecycle"]["workspace_restart"],
                         "UNVERIFIED")
        admitted = self.gate.provision(self.spec, "optional-boundary")
        self.gate.check_authorization(admitted["task_id"], admitted["plan"])
        policy = read_json(self.root / POLICY)
        policy["environment"]["requiredBoundaries"].append("workspace_restart")
        atomic_json(self.root / POLICY, policy)
        fixture_evidence(self.root)
        self.gate.close()
        with self.assertRaisesRegex(Blocked, "required lifecycle safety"):
            UnifiedGate(self.root)

    def test_fresh_process_preserves_identity_plan_and_continues_bound_run(self):
        import subprocess
        admitted = self.gate.provision(self.spec, "fresh-process")
        original = (self.root / admitted["plan"]).read_bytes()
        self.gate.close()
        code = (
            "import sys,json;from pathlib import Path;"
            "sys.path.insert(0,'scripts/failure_gate');from unified import UnifiedGate;"
            f"g=UnifiedGate(Path.cwd(),task_id={admitted['task_id']!r});"
            f"r=g.required_run({admitted['task_id']!r},{admitted['plan']!r},'test-fast');"
            f"print(json.dumps(g.complete({admitted['task_id']!r},{admitted['plan']!r},r['run_id'])));"
            "g.close()")
        result = subprocess.run([sys.executable, "-B", "-c", code], cwd=self.root,
                                capture_output=True, text=True, timeout=12)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout)["assessment"], "PASS")
        self.assertEqual((self.root / admitted["plan"]).read_bytes(), original)

    def test_prior_actual_runner_seal_survives_prospective_pin_update(self):
        import subprocess
        archive = ROOT / "docs/validation/archive/fgu-portable-execution/previous"
        self.gate.close()
        current_policy = read_json(self.root / POLICY)
        old_policy = read_json(archive / POLICY)
        # Only disposable workload definitions differ, never live history.
        old_policy["tiers"] = current_policy["tiers"]
        old_policy["limits"] = current_policy["limits"]
        old_snapshot = self.root / RETAINED[HISTORICAL]
        atomic_json(old_snapshot / "EXECUTION-POLICY.json", old_policy)
        atomic_json(self.root / POLICY, old_policy)
        shutil.rmtree(self.root / PACKAGE)
        shutil.copytree(ROOT / RETAINED[HISTORICAL], self.root / PACKAGE)
        for name in ("unified.py", "unified_contract.py"):
            shutil.copyfile(archive / "scripts/failure_gate" / name,
                            self.root / "scripts/failure_gate" / name)
        atomic_json(self.root / "old-spec.json", self.spec)
        code = (
            "import sys,json;from pathlib import Path;"
            "sys.path.insert(0,'scripts/failure_gate');"
            "from unified import UnifiedGate;from common import read_json;"
            "g=UnifiedGate(Path.cwd());"
            "print(json.dumps(g.provision(read_json(Path('old-spec.json')),'old-association')));g.close()")
        result = subprocess.run([sys.executable, "-B", "-c", code], cwd=self.root,
                                capture_output=True, text=True, timeout=8)
        self.assertEqual(result.returncode, 0, result.stderr)
        old = json.loads(result.stdout)
        sealed = (self.root / old["plan"]).read_bytes()
        for name in ("unified.py", "unified_contract.py"):
            shutil.copyfile(ROOT / "scripts/failure_gate" / name,
                            self.root / "scripts/failure_gate" / name)
        shutil.rmtree(self.root / PACKAGE)
        shutil.copytree(ROOT / PACKAGE, self.root / PACKAGE)
        atomic_json(self.root / POLICY, current_policy)
        fixture_evidence(self.root)
        self.gate = UnifiedGate(self.root, task_id=old["task_id"])
        self.gate.check_authorization(old["task_id"], old["plan"], "test-fast")
        self.assertEqual(self.gate.policy["contract"], HISTORICAL)
        self.assertEqual((self.root / old["plan"]).read_bytes(), sealed)
        self.assertEqual(self.gate.provision(self.spec, "old-association"), old)
        fresh = self.gate.provision(self.spec, "new-association")
        self.assertEqual(read_json(self.root / fresh["plan"])["draft"]["contract"], SELECTED)
        self.assertEqual((self.root / old["plan"]).read_bytes(), sealed)
        with self.assertRaisesRegex(Blocked, "wrong tier"):
            self.gate.check_authorization(old["task_id"], old["plan"], "test-standard")
        result = self.gate.required_run(old["task_id"], old["plan"], "test-fast")
        self.assertEqual(result["assessment"], "PASSED")
        self.assertEqual(self.gate.complete(old["task_id"], old["plan"], result["run_id"])["assessment"], "PASS")

    def test_interrupted_publication_retains_reservation(self):
        with patch("unified.atomic_json", side_effect=OSError("fixture interruption")):
            with self.assertRaises(OSError):
                self.gate.provision(self.spec, "resume")
        row = self.gate.store.db.execute("SELECT * FROM tasks WHERE mode='unified'").fetchone()
        self.assertEqual(row["status"], "reserved")
        resumed = self.gate.provision(self.spec, "resume")
        self.assertEqual(resumed["task_id"], row["public_id"])

    def test_owner_scoped_restart_waiver_is_sealed_not_inherited(self):
        # Disposable local identities only; no native task or approval provider.
        waiver = ("Workspace restart/resume observation: UNVERIFIED; "
                  "OWNER-WAIVED ONLY for Custom Skills Workbench native #198")
        spec = {**self.spec, "scope": self.spec["scope"] + " " + waiver,
                "tier": "test-standard"}
        first = self.gate.provision(spec, "fixture-storage-association")
        other = self.gate.provision(self.spec, "fixture-unrelated-association")
        sealed = read_json(self.root / first["plan"])
        self.assertIn(waiver, sealed["draft"]["spec"]["scope"])
        self.assertEqual(sealed["namespace"], self.gate.store.meta("namespace"))
        self.assertNotIn(waiver, read_json(self.root / other["plan"])["markdown"])
        self.assertNotEqual(first["task_id"], other["task_id"])
        self.gate.check_authorization(first["task_id"], first["plan"], "test-standard")
        with self.assertRaisesRegex(Blocked, "wrong tier"):
            self.gate.check_authorization(first["task_id"], first["plan"], "test-fast")
        with self.assertRaisesRegex(Blocked, "stale local plan"):
            self.gate.check_authorization(other["task_id"], first["plan"])
        sealed["draft"]["spec"]["scope"] += " broaden exception to another task"
        atomic_json(self.root / first["plan"], sealed)
        with self.assertRaisesRegex(Blocked, "stale local plan"):
            self.gate.check_authorization(first["task_id"], first["plan"])

    def test_concurrent_retry_claims_reuse_exactly_one_identity(self):
        def provision(_):
            gate = UnifiedGate(self.root)
            try:
                return gate.provision(self.spec, "concurrent")["task_id"]
            finally:
                gate.close()
        with ThreadPoolExecutor(max_workers=3) as pool:
            ids = list(pool.map(provision, range(6)))
        self.assertEqual(len(set(ids)), 1)

    def test_wrong_tier_stale_amendment_and_failed_candidate_preservation(self):
        first = self.gate.provision(self.spec, "amend")
        old = (self.root / first["plan"]).read_bytes()
        with self.assertRaisesRegex(Blocked, "wrong tier"):
            self.gate.required_run(first["task_id"], first["plan"], "test-standard")
        with self.assertRaises(Blocked):
            self.gate.amend(first["task_id"], {**self.spec, "tier": "test-heavy"}, 1)
        self.assertEqual(old, (self.root / first["plan"]).read_bytes())
        self.gate.amend(first["task_id"], {**self.spec, "scope": "Amended fixture scope still tests the same local boundary."}, 1)
        (self.root / "old.json").write_bytes(old)
        with self.assertRaisesRegex(Blocked, "stale local"):
            self.gate.check_authorization(first["task_id"], "old.json")
        self.assertEqual(2, self.gate.store.db.execute(
            "SELECT count(*) FROM decisions WHERE kind='unified_seal'").fetchone()[0])

    def test_historical_identity_not_rebound(self):
        old = self.gate.store.task(self.fixture.task)
        with self.assertRaisesRegex(Blocked, "historical contract"):
            self.gate.check_authorization(self.fixture.task, "plan.json")
        self.assertEqual(old, self.gate.store.task(self.fixture.task))

    def test_bound_runner_and_stale_result_nonpass(self):
        admitted = self.gate.provision(self.spec, "run")
        result = self.gate.required_run(admitted["task_id"], admitted["plan"], "test-fast")
        self.assertEqual(result["assessment"], "PASSED", result)
        (self.root / "a.md").write_text("changed after validation")
        with self.assertRaisesRegex(Blocked, "stale evidence"):
            self.gate.complete(admitted["task_id"], admitted["plan"], result["run_id"])

    def test_runner_scopes_supervised_child_to_verified_plan(self):
        policy = read_json(self.root / POLICY)
        policy["tiers"]["test-fast"]["steps"][0]["argv"] = [
            sys.executable, "-c",
            "import os,pathlib; p=pathlib.Path(os.environ['TASK_PLAN_FILE']);"
            "assert p.suffix=='.md'; text=p.read_text();"
            "assert 'Revision: 1' in text and '## Regression Guard' in text;"
            "assert 'wrong-tier dispatch' in text; print('verified active plan')"]
        atomic_json(self.root / POLICY, policy)
        self.gate.close()
        self.gate = UnifiedGate(self.root)
        admitted = self.gate.provision(self.spec, "supervised-context")
        with patch.dict("os.environ", {"TASK_PLAN_FILE": "untrusted-caller.md"}):
            result = self.gate.required_run(admitted["task_id"], admitted["plan"], "test-fast")
        self.assertEqual(result["assessment"], "PASSED", result)
        self.assertIsNone(self.gate.validation_plan_file)

    def test_nested_node_writer_reuses_actual_held_lock_without_inherited_fds(self):
        policy = read_json(self.root / POLICY)
        nested = (
            "import sys;from pathlib import Path;"
            f"sys.path.insert(0,{str(ROOT / 'scripts/failure_gate')!r});"
            "import run_writer;run_writer.ROOT=Path.cwd();"
            "sys.exit(run_writer.main(['--timeout','1','--',sys.executable,'-c',"
            "\"print('nested writer finished')\"]))"
        )
        # Node's normal child-process boundary closes descriptors >2; the socket
        # capability must transfer the same open lock description to the writer.
        javascript = (
            "const {spawnSync}=require('node:child_process');"
            f"const r=spawnSync({json.dumps(sys.executable)},"
            f"{json.dumps(['-B', '-c', nested])},{{stdio:'inherit'}});"
            "process.exit(r.status ?? 1);"
        )
        policy["tiers"]["test-fast"]["steps"][0]["argv"] = ["node", "-e", javascript]
        atomic_json(self.root / POLICY, policy)
        self.gate.close()
        self.gate = UnifiedGate(self.root)
        admitted = self.gate.provision(self.spec, "nested-writer")
        result = self.gate.required_run(admitted["task_id"], admitted["plan"], "test-fast")
        self.assertEqual(result["assessment"], "PASSED", result)
        from common import writer_lock
        with writer_lock(self.root / ".failure-gate", 1):
            pass

    def test_bound_completion_has_no_native_evidence_dependency(self):
        admitted = self.gate.provision(self.spec, "complete")
        result = self.gate.required_run(admitted["task_id"], admitted["plan"], "test-fast")
        completed = self.gate.complete(admitted["task_id"], admitted["plan"], result["run_id"])
        self.assertEqual(completed["assessment"], "PASS")
        self.assertEqual(completed["nativeAuthorizationObserved"], "NOT_OBSERVED")

    def test_capability_denial_does_not_create_store(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / POLICY).parent.mkdir(parents=True)
            denied = read_json(ROOT / POLICY)
            denied["ordinaryReady"] = False
            atomic_json(root / POLICY, denied)
            with self.assertRaises(Blocked):
                UnifiedGate(root, initialize=True)
            self.assertFalse((root / ".failure-gate").exists())

    def test_production_policy_preserves_owner_selected_workloads_and_limits(self):
        legacy = read_json(ROOT / "docs/validation/failure-gate-policy.json")
        current = read_json(ROOT / POLICY)
        self.assertEqual(legacy["limits"], current["limits"])
        self.assertEqual(legacy["tiers"]["static"]["steps"], current["tiers"]["test-fast"]["steps"])
        self.assertEqual(legacy["tiers"]["standard"]["steps"], current["tiers"]["test-standard"]["steps"])
        self.assertIs(type(current["ordinaryReady"]), bool)
        self.assertFalse(current["tiers"]["test-heavy"]["available"])
        self.assertFalse(current["tiers"]["test-standard-plus"]["available"])

    def test_changed_context_blocks_existing_instance_and_cli_uses_local_guard(self):
        import cli
        spec = self.root / "candidate.json"
        atomic_json(spec, self.spec)
        args = ["gate", "unified-admit", "--plan", "candidate.json", "--retry-key", "cli-retry"]
        with patch.object(cli, "ROOT", self.root), patch.object(sys, "argv", args), redirect_stdout(io.StringIO()):
            self.assertEqual(cli.main(), 0)
        admitted = self.gate.provision(self.spec, "existing")
        target = self.root / PACKAGE / "references/gate-maintenance.md"
        target.write_text(target.read_text() + "\n")
        with self.assertRaisesRegex(Blocked, "contract drift"):
            self.gate.required_run(admitted["task_id"], admitted["plan"], "test-fast")

    def test_nonempty_baseline_fails_explicitly_without_consuming_id(self):
        before = self.gate.store.db.execute("SELECT count(*) FROM tasks").fetchone()[0]
        atomic_json(self.root / BASELINE, {"schema": 1, "records": [{"suite": "fixture"}]})
        with self.assertRaisesRegex(Blocked, "invalid or duplicate baseline"):
            self.gate.provision(self.spec, "baseline")
        self.assertEqual(before, self.gate.store.db.execute("SELECT count(*) FROM tasks").fetchone()[0])

    def baseline_fixture(self, disposition):
        record = {"id": "known", "suite": "fixture", "test": "command", "active": True,
                  "signature": hashlib.sha256(b"known fixture\n").hexdigest()}
        atomic_json(self.root / BASELINE, {"schema": 1, "records": [record]})
        policy = read_json(self.root / POLICY)
        policy["tiers"]["test-fast"]["steps"][0]["argv"] = [
            sys.executable, "-c", "print('known fixture');raise SystemExit(1)"]
        atomic_json(self.root / POLICY, policy)
        self.gate.close()
        self.gate = UnifiedGate(self.root)
        return {**self.spec, "baselines": [{"id": "known", "disposition": disposition}]}

    def test_exact_active_ignored_baseline_preserves_raw_failure(self):
        spec = self.baseline_fixture("Ignored baseline")
        admitted = self.gate.provision(spec, "ignored")
        result = self.gate.required_run(admitted["task_id"], admitted["plan"])
        self.assertEqual(result["assessment"], "PASSED")
        self.assertTrue(result["raw_failure"])
        self.assertEqual(result["steps"][0]["outcome"]["raw_exit"], 1)
        self.assertEqual(self.gate.complete(admitted["task_id"], admitted["plan"],
                                           result["run_id"])["assessment"], "PASS")

    def test_owned_baseline_failure_never_becomes_an_ignore(self):
        spec = self.baseline_fixture("Owned baseline repair")
        admitted = self.gate.provision(spec, "owned")
        result = self.gate.required_run(admitted["task_id"], admitted["plan"])
        self.assertEqual(result["assessment"], "FAILED")
        with self.assertRaises(Blocked):
            self.gate.complete(admitted["task_id"], admitted["plan"], result["run_id"])

    def test_mismatch_inactive_and_unrecognized_failure_reports_are_nonpass(self):
        step = {"name": "fixture", "parser": "exit"}
        catalog = {"schema": 1, "records": [
            {"id": "known", "suite": "fixture", "test": "command", "active": False,
             "signature": hashlib.sha256(b"known fixture\n").hexdigest()}]}
        declarations = [{"id": "known", "disposition": "Ignored baseline"}]
        for text in ("known fixture\n", "different failure\n"):
            self.assertEqual(classify(step, text, catalog, declarations)["disposition"],
                             "POTENTIAL_REGRESSION")
        self.assertIsNone(failures({"name": "tests", "parser": "node-native"}, "incomplete"))
        report = ("======================================================================\n"
                  "FAIL: test_example (Fixture)\n----------------------------------------------------------------------\n"
                  "AssertionError: exact detail\n\n"
                  "----------------------------------------------------------------------\n"
                  "Ran 1 test in 0.001s\n\nFAILED (failures=1)\n")
        parsed = failures({"name": "gate-tests", "parser": "gate"}, report)
        self.assertEqual(len(parsed), 1)
        self.assertEqual(parsed[0][:2], ("gate-tests", "test_example (Fixture)"))
        self.assertIsNone(failures({"name": "gate-tests", "parser": "gate"},
                                   report.replace("failures=1", "failures=2")))

    def test_unified_timeout_retains_nonpass(self):
        policy = read_json(self.root / POLICY)
        policy["limits"]["step_seconds"] = 1
        policy["tiers"]["test-fast"]["steps"][0]["argv"] = [
            sys.executable, "-c", "import time;time.sleep(10)"]
        atomic_json(self.root / POLICY, policy)
        self.gate.close()
        self.gate = UnifiedGate(self.root)
        admitted = self.gate.provision(self.spec, "timeout")
        result = self.gate.required_run(admitted["task_id"], admitted["plan"])
        self.assertEqual(result["assessment"], "FAILED")
        with self.assertRaises(Blocked):
            self.gate.complete(admitted["task_id"], admitted["plan"], result["run_id"])

    def test_amendment_cannot_enter_dispatch_preflight_gap(self):
        import unified
        policy = read_json(self.root / POLICY)
        policy["limits"]["queue_seconds"] = 1
        atomic_json(self.root / POLICY, policy)
        self.gate.close()
        self.gate = UnifiedGate(self.root)
        admitted = self.gate.provision(self.spec, "preflight-gap")
        original = unified.Gate.execute

        def attempt():
            with self.assertRaises(Blocked):
                gate = UnifiedGate(self.root)
                try:
                    gate.amend(admitted["task_id"], self.spec, 1)
                finally:
                    gate.close()

        def execute(*args, **kwargs):
            with ThreadPoolExecutor(max_workers=1) as pool:
                pool.submit(attempt).result(timeout=4)
            return original(*args, **kwargs)

        with patch("unified.Gate.execute", side_effect=execute):
            result = self.gate.required_run(admitted["task_id"], admitted["plan"])
        self.assertEqual(result["assessment"], "PASSED")
        self.assertEqual(self.gate.store.task(admitted["task_id"])["auth"], 1)


if __name__ == "__main__":
    unittest.main()
