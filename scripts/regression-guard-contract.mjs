import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import path from "node:path";

export const REGRESSION_GUARD_CONTRACT_SHA256 =
  "1e19c766f4eb453d7a123df93a10ea43925dc520a10f6fa078b9143d1d2bf4a3";

const PACKAGE_DIRECTORY = ".agents/skills/regression-guard";
const NORMATIVE_FILES = [
  "SKILL.md",
  "reference/delivery-handoff.md",
  "reference/enforcement-contract.md",
].sort();
const MAX_FILE_BYTES = 128 * 1024;
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

function readBoundedRegularFile(root, relativePath) {
  const parts = relativePath.split("/");
  if (
    path.isAbsolute(relativePath) ||
    relativePath.includes("\\") ||
    parts.some((part) => !part || part === "." || part === "..")
  ) {
    throw new Error("unsafe Regression Guard contract path");
  }

  let current = root;
  for (const part of parts) {
    current = path.join(current, part);
    const info = lstatSync(current);
    if (info.isSymbolicLink()) {
      throw new Error(`symlink refused in Regression Guard contract: ${relativePath}`);
    }
  }

  const info = lstatSync(current);
  if (!info.isFile() || info.size > MAX_FILE_BYTES) {
    throw new Error(`unbounded or non-regular Regression Guard file: ${relativePath}`);
  }
  const bytes = readFileSync(current);
  if (bytes.length !== info.size) {
    throw new Error(`incomplete Regression Guard file read: ${relativePath}`);
  }
  return bytes;
}

export function verifyRegressionGuardContract(projectRoot) {
  const packageRoot = path.resolve(projectRoot, PACKAGE_DIRECTORY);
  const packageParent = path.resolve(projectRoot, ".agents/skills");
  for (const directory of [path.resolve(projectRoot, ".agents"), packageParent, packageRoot]) {
    if (lstatSync(directory).isSymbolicLink()) {
      throw new Error("symlink refused in Regression Guard package path");
    }
  }

  const manifestBytes = readBoundedRegularFile(packageRoot, "PACKAGE-MANIFEST.json");
  let manifest;
  try {
    manifest = JSON.parse(manifestBytes.toString("utf8"));
  } catch {
    throw new Error("invalid Regression Guard package manifest");
  }

  if (
    manifest?.schemaVersion !== 1 ||
    manifest.skill !== "regression-guard" ||
    !Array.isArray(manifest.normativeFiles) ||
    JSON.stringify([...manifest.normativeFiles].sort()) !==
      JSON.stringify(NORMATIVE_FILES)
  ) {
    throw new Error("Regression Guard package manifest does not match the selected contract");
  }

  const fileHashes = new Map();
  const contractInput = [];
  for (const relativePath of NORMATIVE_FILES) {
    const bytes = readBoundedRegularFile(packageRoot, relativePath);
    const fileHash = hash(bytes);
    fileHashes.set(relativePath, { bytes: bytes.length, sha256: fileHash });
    contractInput.push(`${relativePath}\0${fileHash}\n`);
  }

  const actual = hash(Buffer.from(contractInput.join(""), "utf8"));
  const manifestRows = Array.isArray(manifest.files) ? manifest.files : [];
  const rowsMatch = NORMATIVE_FILES.every((relativePath) => {
    const matching = manifestRows.filter((row) => row?.path === relativePath);
    const actualFile = fileHashes.get(relativePath);
    return matching.length === 1 &&
      matching[0].role === "normative" &&
      matching[0].bytes === actualFile.bytes &&
      matching[0].sha256 === actualFile.sha256;
  });

  if (
    actual !== REGRESSION_GUARD_CONTRACT_SHA256 ||
    manifest.normativeContractSha256 !== REGRESSION_GUARD_CONTRACT_SHA256 ||
    manifest.canonicalSkillSha256 !== fileHashes.get("SKILL.md").sha256 ||
    !rowsMatch
  ) {
    throw new Error(
      `Regression Guard contract pin mismatch: expected ${REGRESSION_GUARD_CONTRACT_SHA256}, found ${actual}`,
    );
  }

  return {
    normativeContractSha256: actual,
    files: Object.fromEntries(fileHashes),
  };
}
