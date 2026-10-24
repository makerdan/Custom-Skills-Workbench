"""Disposable source-maintenance fixtures. No live coordinator access."""
import ast
import hashlib
import shutil
import tempfile
import unittest
from pathlib import Path

from common import Blocked, read_json
from unified_contract import FILES, PACKAGE, SELECTED, SNAPSHOT, inspect_unified, verify_package

ROOT = Path(__file__).resolve().parents[2]


class UnifiedPreparationTests(unittest.TestCase):
    def test_selected_core_and_both_references_match_snapshot(self):
        value = inspect_unified(ROOT)
        self.assertEqual(value["content"]["digest"], SELECTED)
        self.assertEqual(set(value["content"]["files"]), set(FILES))
        self.assertEqual(value["ordinaryAdmission"], "BLOCKED")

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

    def test_inspection_does_not_create_a_coordinator(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copytree(ROOT / PACKAGE, root / PACKAGE)
            shutil.copytree(ROOT / SNAPSHOT, root / SNAPSHOT)
            before = sorted(str(p.relative_to(root)) for p in root.rglob("*"))
            inspect_unified(root)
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
