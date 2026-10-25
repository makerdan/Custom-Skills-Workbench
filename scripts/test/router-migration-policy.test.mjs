// Definition/instruction checks only. Never dispatches work or publishes tasks.
import "../../.agents/skills/skill-application-router/tests/policy.test.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../../", import.meta.url);
const base = ".agents/skills/skill-application-router/";
const pin = "bd8513c3b168b5cc6eafc0c7fc904028702cb43a74a8d4700204e84e70c096ce";
const archive = "docs/validation/archive/skill-application-router/20261024-definition-migration/";
const snapshot = `docs/validation/skill-application-router-contracts/${pin}/`;
const read = path => readFileSync(new URL(path, root));
const text = path => read(path).toString("utf8");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

test("the complete supplied router package matches its independent contract pin and snapshot", () => {
  const manifest = JSON.parse(text(base + "PACKAGE-MANIFEST.json"));
  assert.deepEqual(manifest.identityFiles, [
    "SKILL.md", "references/migration-boundaries.md", "tests/policy.test.mjs",
  ]);
  assert.equal(manifest.safetyPackageSha256, pin);
  const identity = manifest.identityFiles.toSorted().map(path =>
    `${path}\0${sha(read(base + path))}\n`).join("");
  assert.equal(sha(Buffer.from(identity)), pin);
  for (const entry of manifest.files) {
    assert.equal(read(base + entry.path).length, entry.bytes);
    assert.equal(sha(read(base + entry.path)), entry.sha256);
    assert.deepEqual(read(base + entry.path), read(snapshot + entry.path));
  }
  assert.deepEqual(read(base + "PACKAGE-MANIFEST.json"),
    read(snapshot + "PACKAGE-MANIFEST.json"));
  assert.equal(existsSync(new URL(base + "main/SKILL.md", root)), false);
});

test("retired catalogs and reviewer defaults cannot compete with optional routing", () => {
  const core = text(base + "SKILL.md");
  for (const path of [
    "references/custom-skill-commands.md",
    "references/custom-skill-command-manifest.json",
    "CHANGELOG.md",
  ]) {
    assert.equal(existsSync(new URL(base + path, root)), false);
    assert.ok(read(archive + base + path).length);
  }
  for (const path of [
    "custom-skill-commands.md", "installation-verification-plan.md",
    "handoff-binding-and-recovery.md", "delivery-reconciliation.md",
  ]) assert.equal(core.includes(`](${path})`) ||
    core.includes(`](references/${path})`), false);
  assert.ok(core.includes("This router contains no reviewer orchestration engine"));
});

test("approved legacy review consumers retain byte-identical supported protocol paths", () => {
  for (const path of [
    "references/installation-verification-plan.md",
    "references/handoff-binding-and-recovery.md",
    "references/delivery-reconciliation.md",
    "references/router-task-handoff-acceptance.md",
  ]) assert.deepEqual(read(base + path), read(archive + base + path));
  const selection = text("replit.md").replace(/\s+/g, " ");
  assert.ok(selection.includes("solely for consumers bound to those older obligations"));
  assert.ok(selection.includes("Unknown remaining review consumers defer their removal"));
  assert.ok(selection.includes("They are not default routing instructions"));
});

test("definition selection preserves inactive routing independently of admission readiness", () => {
  const selection = text("replit.md").replace(/\s+/g, " ");
  assert.ok(selection.includes("Project-wide routing remains inactive"));
  assert.ok(selection.includes(pin));
  assert.ok(selection.includes("Actual target companions, adopted controls and authorized current-task bookkeeping still apply"));
  assert.equal(typeof JSON.parse(text("docs/validation/unified-policy.json")).ordinaryReady, "boolean");
  assert.ok(selection.includes("No old task, review, ID, seal or result was amended"));
});

test("archived authored sources retain their original hashes without freezing unrelated current files", () => {
  const receipt = JSON.parse(text(archive + "SOURCE-MANIFEST.json"));
  for (const entry of receipt.sourceFiles) {
    assert.equal(read(archive + entry.path).length, entry.bytes);
    assert.equal(sha(read(archive + entry.path)), entry.sha256);
  }
  // Protected-current comparisons belong to this migration's acceptance, not
  // recurring checks after later owner-authorized source changes.
});
