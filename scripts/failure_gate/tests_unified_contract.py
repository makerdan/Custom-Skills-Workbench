"""Disposable source-maintenance fixtures. No live coordinator access."""
import ast
import hashlib
import shutil
import tempfile
import unittest
from pathlib import Path

from common import Blocked, atomic_json, read_json
from unified_contract import (
    FILES,
    HISTORICAL,
    PACKAGE,
    PREVIOUS,
    RETAINED,
    SELECTED,
    SNAPSHOT,
    contract_snapshot,
    inspect_unified,
    verify_package,
)
from unified import policy_for

ROOT = Path(__file__).resolve().parents[2]


class UnifiedPreparationTests(unittest.TestCase):
    def test_selected_core_and_both_references_match_snapshot(self):
        value = inspect_unified(ROOT)
        self.assertEqual(value["content"]["digest"], SELECTED)
        self.assertEqual(set(value["content"]["files"]), set(FILES))
        ready = read_json(ROOT / "docs/validation/unified-policy.json")["ordinaryReady"]
        self.assertEqual(value["ordinaryAdmission"],
                         "AVAILABLE" if ready and value["environment"]["ready"] else "BLOCKED")

    def test_current_and_both_historical_contracts_keep_distinct_policy_bindings(self):
        current = read_json(ROOT / "docs/validation/unified-policy.json")
        self.assertEqual(current["contract"], SELECTED)
        self.assertNotEqual(SELECTED, PREVIOUS)
        self.assertNotEqual(PREVIOUS, HISTORICAL)
        for contract, relative in RETAINED.items():
            with self.subTest(contract=contract):
                self.assertEqual(contract_snapshot(contract), relative)
                self.assertEqual(verify_package(ROOT, relative, contract)["digest"], contract)
                policy = policy_for(ROOT, contract)
                self.assertEqual(policy["contract"], contract)
                self.assertEqual(policy, read_json(ROOT / relative / "EXECUTION-POLICY.json"))

    def test_previous_workspace_and_acceptance_sources_are_sha256_retained(self):
        archive = ROOT / "docs/validation/archive/fgu-bounded-recovery"
        record = read_json(archive / "PREVIOUS-STATE.json")
        for relative, metadata in record["archivedPriorFiles"].items():
            with self.subTest(path=relative):
                data = (archive / "previous" / relative).read_bytes()
                self.assertEqual(
                    hashlib.sha256(data).hexdigest(),
                    metadata["sha256"],
                )

    def test_bounded_recovery_and_separate_maintenance_status_rules_remain_present(self):
        source = " ".join(
            (ROOT / PACKAGE / "references/gate-maintenance.md").read_text().split()
        )
        for required in (
            "**Establish where the failure occurs first.**",
            "Unrelated development services may remain running",
            "Do not require whole-workspace shutdown merely to establish task-executor idleness.",
            "Conduct a bounded search of accessible recovery sources and relevant task/delivery",
            "If no complete candidate is accessible, stop repeating the restoration request.",
            "Future operation after acknowledged state loss is not restoration.",
            '"Implementation delivered; acceptance deferred; activation disabled"',
            "Administrative archival is not a successful validation result",
        ):
            with self.subTest(required=required):
                self.assertIn(" ".join(required.split()), source)

    def test_each_normative_file_tamper_is_rejected(self):
        for name in FILES:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as directory:
                root = Path(directory)
                shutil.copytree(ROOT / PACKAGE, root / PACKAGE)
                target = root / PACKAGE / name
                target.write_bytes(target.read_bytes() + b"\n")
                with self.assertRaisesRegex(Blocked, "contract drift"):
                    verify_package(root, PACKAGE, SELECTED)

    def test_manifest_cannot_select_its_own_revision(self):
        with self.assertRaisesRegex(Blocked, "contract drift"):
            verify_package(ROOT, PACKAGE, "0" * 64)

    def test_explanatory_payload_hashes_are_checked_too(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copytree(ROOT / PACKAGE, root / PACKAGE)
            target = root / PACKAGE / "README.md"
            target.write_bytes(target.read_bytes() + b"\n")
            with self.assertRaisesRegex(Blocked, "payload manifest drift"):
                verify_package(root, PACKAGE, SELECTED)

    def test_pre_update_local_source_and_policy_retention(self):
        archive = ROOT / "docs/validation/archive/fgu-portable-execution"
        record = read_json(archive / "RETENTION.json")
        for relative, expected in record["priorLocalFiles"].items():
            self.assertEqual(hashlib.sha256(
                (archive / "previous" / relative).read_bytes()).hexdigest(), expected)

    def test_inspection_does_not_create_a_coordinator(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copytree(ROOT / PACKAGE, root / PACKAGE)
            shutil.copytree(ROOT / SNAPSHOT, root / SNAPSHOT)
            policy_path = root / "docs/validation/unified-policy.json"
            atomic_json(policy_path, read_json(ROOT / "docs/validation/unified-policy.json"))
            before = sorted(str(p.relative_to(root)) for p in root.rglob("*"))
            for ready in (False, True):
                policy = read_json(policy_path)
                policy["ordinaryReady"] = ready
                policy["readiness"] = "test readiness"
                atomic_json(policy_path, policy)
                value = inspect_unified(root)
                # A copied Boolean/package without local runtime/dependencies
                # and applicable evidence cannot establish environment readiness.
                self.assertEqual(value["ordinaryAdmission"], "BLOCKED")
                self.assertEqual(value["status"], "STAGED_NOT_ADMITTED")
                if not ready:
                    self.assertEqual(value["reason"], "test readiness")
            self.assertEqual(before, sorted(str(p.relative_to(root)) for p in root.rglob("*")))
            self.assertFalse((root / ".failure-gate").exists())

    def test_archived_source_bytes_are_preserved(self):
        archive = ROOT / "docs/validation/archive/fgu-migration/20261024-source"
        for row in read_json(archive / "SOURCE-MANIFEST.json")["files"]:
            data = (archive / row["path"]).read_bytes()
            self.assertEqual(len(data), row["bytes"])
            self.assertEqual(hashlib.sha256(data).hexdigest(), row["sha256"])

    def test_existing_gate_suite_is_parseable_before_runtime_acceptance(self):
        ast.parse((ROOT / "scripts/failure_gate/tests.py").read_text())


if __name__ == "__main__":
    unittest.main()
