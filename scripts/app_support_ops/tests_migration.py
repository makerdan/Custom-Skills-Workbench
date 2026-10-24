"""Read-only definition/instruction regressions; never application acceptance."""
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
PACKAGE = ROOT / ".agents/skills/app-support-ops"
PIN = "8781ba01304581db0ec981ea5964762edf07b087ba82298513edf4e16d972b29"
SNAPSHOT = ROOT / "docs/validation/app-support-ops-contracts" / PIN
ARCHIVE = ROOT / "docs/validation/archive/app-support-ops/de57d054bcd39880-20261024"
spec = importlib.util.spec_from_file_location("support_package_verifier",
                                              Path(__file__).with_name("verify-package.py"))
verifier = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verifier)
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
CHECK_PROTECTED = "--check-protected" in sys.argv
if CHECK_PROTECTED:
    sys.argv.remove("--check-protected")


class DefinitionMigrationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "package"
        shutil.copytree(PACKAGE, self.root)

    def test_selected_package_and_complete_snapshot(self):
        self.assertEqual(verifier.EXPECTED, PIN)
        for directory in (PACKAGE, SNAPSHOT):
            result = verifier.verify(directory)
            self.assertEqual(result["safetyPackageSha256"], PIN)
            self.assertFalse(result["authorizationEstablished"])
            self.assertFalse(result["runtimeAcceptanceEstablished"])
        files = {str(p.relative_to(PACKAGE)) for p in PACKAGE.rglob("*") if p.is_file()}
        self.assertEqual(files, {str(p.relative_to(SNAPSHOT)) for p in SNAPSHOT.rglob("*")
                                 if p.is_file()})
        self.assertEqual(len(files), 7)
        for name in files:
            self.assertEqual((PACKAGE / name).read_bytes(), (SNAPSHOT / name).read_bytes())

    def test_each_identity_member_drift_is_rejected(self):
        manifest = json.loads((self.root / "PACKAGE-MANIFEST.json").read_text())
        for name in manifest["identityFiles"]:
            with self.subTest(name=name):
                path = self.root / name
                original = path.read_bytes()
                path.write_bytes(original + b"\nchanged\n")
                with self.assertRaises(ValueError):
                    verifier.verify(self.root)
                path.write_bytes(original)

    def test_self_updated_manifest_cannot_replace_selected_pin(self):
        path = self.root / "application-prompt.txt"
        path.write_bytes(path.read_bytes() + b"\nChanged\n")
        path = self.root / "PACKAGE-MANIFEST.json"
        manifest = json.loads(path.read_text())
        for entry in manifest["files"]:
            file = self.root / entry["path"]
            entry.update(bytes=file.stat().st_size, sha256=sha(file))
        hashes = {entry["path"]: entry["sha256"] for entry in manifest["files"]}
        manifest["safetyPackageSha256"] = hashlib.sha256("".join(
            name + "\0" + hashes[name] + "\n" for name in manifest["identityFiles"]).encode()).hexdigest()
        path.write_text(json.dumps(manifest))
        with self.assertRaisesRegex(ValueError, "pin mismatch"):
            verifier.verify(self.root)

    def test_missing_reference_duplicate_entry_and_symlink_fail_closed(self):
        path = self.root / "reference/integration-contract.md"
        path.unlink()
        with self.assertRaises(OSError):
            verifier.verify(self.root)
        path.symlink_to(PACKAGE / "reference/integration-contract.md")
        with self.assertRaisesRegex(ValueError, "Symlink"):
            verifier.verify(self.root)
        path.unlink()
        shutil.copyfile(PACKAGE / "reference/integration-contract.md", path)
        manifest_path = self.root / "PACKAGE-MANIFEST.json"
        manifest = json.loads(manifest_path.read_text())
        manifest["files"].append(manifest["files"][0])
        manifest_path.write_text(json.dumps(manifest))
        with self.assertRaises(ValueError):
            verifier.verify(self.root)

    def test_prior_source_archive(self):
        receipt = json.loads((ARCHIVE / "SOURCE-MANIFEST.json").read_text())
        self.assertEqual(receipt["selectedPackage"], PIN)
        self.assertEqual(receipt["formerSkillSha256"],
                         "de57d054bcd39880e741975f29a9cf0f38c300912f35791511a6b471d4d73983")
        for entry in receipt["files"]:
            file = ARCHIVE / entry["path"]
            self.assertEqual(sha(file), entry["sha256"])
            self.assertEqual(file.stat().st_size, entry["bytes"])
    @unittest.skipUnless(CHECK_PROTECTED, "migration-only current-source comparison, not a permanent freeze")
    def test_migration_preserved_protected_boundaries(self):
        receipt = json.loads((ARCHIVE / "SOURCE-MANIFEST.json").read_text())
        for name, expected in receipt["unchanged"].items():
            with self.subTest(boundary=name):
                self.assertEqual(sha(ROOT / name), expected)

    def test_routing_is_definition_first_and_mode_scoped(self):
        # Retired router catalogs are not target-policy authority. Read the
        # actual selected package and keep mode/companion assertions intact.
        command = " ".join((PACKAGE / "SKILL.md").read_text().split())
        for required in ("Installing this skill does not select an application mode",
                         "reference/integration-contract.md",
                         "A bare port-conflict request",
                         ".agents/skills/port-authority/SKILL.md",
                         "not independent Help or Analytics"):
            self.assertIn(required, command)
        self.assertNotIn("Port-Authority-Heavy", command)
        self.assertNotIn("Apply the complete `app-support-ops` contract", command)
        protocol = (PACKAGE / "reference/integration-contract.md").read_text()
        self.assertIn("historical", protocol)
        historical = Path(".agents/skills/skill-application-router/references/custom-skill-command-manifest.json")
        retired = ROOT / "docs/validation/archive/skill-application-router/20261024-definition-migration" / historical
        self.assertEqual(retired.read_bytes(), (ARCHIVE / historical).read_bytes())

    def test_scenario_rubric_preserves_nineteen_distinct_cases(self):
        cases = json.loads((PACKAGE / "evals/evals.json").read_text())["evals"]
        self.assertEqual([row["id"] for row in cases], list(range(1, 20)))
        for case in cases:
            self.assertTrue(case["prompt"])
            self.assertTrue(case["expected_output"])
            self.assertTrue(case["expectations"])
        # Structural coverage, NOT a model evaluation or actual app-mode test.
        text = " ".join((PACKAGE / "reference/integration-contract.md").read_text().split())
        for fragment in ("definition-only", "Separate independent verification is not selected",
                         "scope", "Preserve sealed plans", "actual runner commands"):
            self.assertIn(fragment, text)


if __name__ == "__main__":
    unittest.main(verbosity=2)
