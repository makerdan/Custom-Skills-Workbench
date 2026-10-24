import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  REGRESSION_GUARD_CONTRACT_SHA256,
  verifyRegressionGuardContract,
} from "../regression-guard-contract.mjs";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const installedPackage = path.join(
  projectRoot,
  ".agents",
  "skills",
  "regression-guard",
);

function withPackageFixture(run) {
  const temporary = mkdtempSync(path.join(os.tmpdir(), "regression-guard-contract-"));
  const fixtureRoot = path.join(temporary, "project");
  const fixturePackage = path.join(fixtureRoot, ".agents", "skills", "regression-guard");
  try {
    mkdirSync(path.dirname(fixturePackage), { recursive: true });
    cpSync(installedPackage, fixturePackage, { recursive: true });
    run(fixtureRoot, fixturePackage);
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

test("pins the complete core-plus-two-reference contract, not only the manifest", () => {
  const result = verifyRegressionGuardContract(projectRoot);
  assert.equal(result.normativeContractSha256, REGRESSION_GUARD_CONTRACT_SHA256);
  assert.deepEqual(Object.keys(result.files).sort(), [
    "SKILL.md",
    "reference/delivery-handoff.md",
    "reference/enforcement-contract.md",
  ]);
});

test("reference-only drift fails even when the adjacent manifest is unchanged", () => {
  withPackageFixture((_root, packageRoot) => {
    const reference = path.join(packageRoot, "reference", "enforcement-contract.md");
    writeFileSync(reference, `${readFileSync(reference, "utf8")}\n`);
    assert.throws(
      () => verifyRegressionGuardContract(_root),
      /Regression Guard contract pin mismatch/,
    );
  });
});

test("editing only the package manifest cannot select a different project contract", () => {
  withPackageFixture((fixtureRoot, packageRoot) => {
    const manifestPath = path.join(packageRoot, "PACKAGE-MANIFEST.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.normativeContractSha256 = "0".repeat(64);
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    assert.throws(
      () => verifyRegressionGuardContract(fixtureRoot),
      /Regression Guard contract pin mismatch/,
    );
  });
});
