// Real existing discovery, instruction artifacts only. No platform operations.
import "../../.agents/skills/follow-up-tasks/tests/policy.test.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../../", import.meta.url));
const pin = "e8b956730577eddd0dc46d48f5c87b041e4047d5a47c83806ac8c34220e5aafe";
const packagePath = ".agents/skills/follow-up-tasks/";
const archive = "docs/validation/archive/follow-up-tasks/20261024-canonical-install/";
const read = path => readFileSync(root + path);
const text = path => read(path).toString("utf8");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

test("Workbench selects canonical follow-up guidance without relaxing deferral", () => {
  const instructions = text("replit.md").replace(/\s+/g, " ");
  for (const expected of [
    "Before preparing or displaying follow-up suggestions, read",
    "`.agents/skills/follow-up-tasks/SKILL.md`",
    "Determine Unified and Regression Guard adoption separately",
    "This project has no verified committed-follow-up and deferral-authorization route",
    "a proposed suggestion cannot satisfy recurrence ownership or deferral authorization",
  ]) assert.ok(instructions.includes(expected), expected);
  assert.ok(instructions.includes("claim to disable their loading"));
  assert.ok(instructions.includes("higher-priority rules or actual tool schemas"));
  assert.ok(instructions.includes(pin));
  // The dedicated route is owned by the current follow-up contract, not by
  // a retired router prompt. Preserve its substantive safeguards.
  const route = text(packagePath + "SKILL.md").replace(/\s+/g, " ");
  assert.ok(route.includes("not `bulkCreateProjectTasks` or `createProjectTask`"));
  assert.ok(route.includes("Do not invoke a writing provisioner just to propose work"));
  assert.ok(route.includes("reference/installation-contract.md"));
  const router = text(".agents/skills/skill-application-router/SKILL.md").replace(/\s+/g, " ");
  assert.ok(router.includes("Actual target/project requirements still apply"));
});

test("complete canonical package and snapshot match the fixed external pin", () => {
  const manifest = JSON.parse(text(packagePath + "PACKAGE-MANIFEST.json"));
  const expected = ["SKILL.md", "reference/installation-contract.md", "tests/policy.test.mjs"];
  assert.deepEqual(manifest.identityFiles, expected);
  const snapshot = `docs/validation/follow-up-tasks-contracts/${pin}/`;
  for (const entry of manifest.files) {
    const bytes = read(packagePath + entry.path);
    assert.equal(bytes.length, entry.bytes);
    assert.equal(sha(bytes), entry.sha256);
    assert.deepEqual(bytes, read(snapshot + entry.path));
  }
  const selected = sha(Buffer.from(expected.map(name =>
    `${name}\0${sha(read(packagePath + name))}\n`).join("")));
  assert.equal(selected, pin);
  assert.equal(manifest.safetyPackageSha256, pin);
  assert.deepEqual(read(packagePath + "PACKAGE-MANIFEST.json"), read(snapshot + "PACKAGE-MANIFEST.json"));
  const files = directory => readdirSync(root + directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile()).length;
  assert.equal(files(packagePath), 6);
  assert.equal(files(snapshot), 6);
});

test("original project instructions remain exact archived history, not overwritten evidence", () => {
  const receipt = JSON.parse(text(archive + "SOURCE-MANIFEST.json"));
  assert.equal(receipt.previousCanonicalPackage, "ABSENT");
  assert.equal(receipt.selectedPackage, pin);
  for (const entry of receipt.sourceFiles) {
    assert.equal(sha(read(archive + entry.path)), entry.sha256);
  }
  assert.ok(text(archive + "replit.md").includes(
    "This project has no verified committed-follow-up and deferral-authorization route"));
  // Current companion hashes are compared once in the migration carrier, not
  // frozen by these recurring tests after a later legitimate policy update.
});
