"""Disposable source-maintenance fixtures. No live coordinator access."""
import ast
import hashlib
import shutil
import tempfile
import unittest
from pathlib import Path

from common import Blocked, atomic_json, read_json
from unified_contract import FILES, PACKAGE, SELECTED, SNAPSHOT, inspect_unified, verify_package

ROOT = Path(__file__).resolve().parents[2]


class UnifiedPreparationTests(unittest.TestCase):
    def test_selected_core_and_both_references_match_snapshot(self):
        value = inspect_unified(ROOT)
        self.assertEqual(value["content"]["digest"], SELECTED)
        self.assertEqual(set(value["content"]["files"]), set(FILES))
        ready = read_json(ROOT / "docs/validation/unified-policy.json")["ordinaryReady"]
        self.assertEqual(value["ordinaryAdmission"],
                         "AVAILABLE" if ready and value["environment"]["ready"] else "BLOCKED")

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
