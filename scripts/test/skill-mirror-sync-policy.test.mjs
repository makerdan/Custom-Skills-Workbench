// Instruction and authored-source checks only; no runtime/projector operation.
import "../../.agents/skills/skill-mirror-sync/tests/policy.test.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const pin = "8d4e967240f040797b112a5c26b791c49f5d651a5cbdaceea45a9f9d56fc147c";
const root = new URL("../../", import.meta.url);
const base = ".agents/skills/skill-mirror-sync/";
const archive = "docs/validation/archive/skill-mirror-sync/20261024-retirement/";
const read = path => readFileSync(new URL(path, root));
const text = path => read(path).toString("utf8");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

test("complete canonical source-selection package matches its fixed snapshot and pin", () => {
  const manifest = JSON.parse(text(base + "PACKAGE-MANIFEST.json"));
  assert.deepEqual(manifest.identityFiles, [
    "SKILL.md", "references/optional-pipeline.md", "tests/policy.test.mjs",
  ]);
  assert.equal(manifest.skillIdentity, "skill-mirror-sync");
  assert.equal(manifest.files.length, 5);
  const snapshot = `docs/validation/skill-mirror-sync-contracts/${pin}/`;
  for (const entry of manifest.files) {
    const bytes = read(base + entry.path);
    assert.equal(bytes.length, entry.bytes);
    assert.equal(sha(bytes), entry.sha256);
    assert.deepEqual(bytes, read(snapshot + entry.path));
  }
  const fingerprint = sha(Buffer.from(manifest.identityFiles.map(path =>
    `${path}\0${sha(read(base + path))}\n`).join("")));
  assert.equal(fingerprint, pin);
  assert.equal(manifest.safetyPackageSha256, pin);
  assert.deepEqual(read(base + "PACKAGE-MANIFEST.json"), read(snapshot + "PACKAGE-MANIFEST.json"));
});

test("project instructions and actual router select optional canonical-source guidance", () => {
  const instructions = text("replit.md").replace(/\s+/g, " ");
  assert.ok(instructions.includes("Ordinary canonical skill use does not require `WORKSPACE_SKILLS_SOURCE`"));
  assert.ok(instructions.includes("Do not add synchronization infrastructure or a universal validation gate"));
  assert.ok(instructions.includes("`.agents/skills/skill-mirror-sync/`"));
  assert.ok(instructions.includes(pin));
  const catalog = text(".agents/skills/skill-application-router/references/custom-skill-commands.md");
  const section = catalog.split("## `skill-mirror-sync`\n")[1]?.split("\n## ")[0];
  assert.ok(section);
  assert.ok(section.includes("Only when an actual"));
  assert.ok(section.includes("adopted workspace projection pipeline"));
  assert.ok(section.includes("never automatically clean projections, locks"));
  assert.ok(!section.includes("For status use exactly"));
});

test("retired repository tooling has no command registration and its exact source remains recoverable", () => {
  const config = JSON.parse(text("package.json"));
  assert.equal(Object.hasOwn(config.scripts, "workspace-skill:status"), false);
  for (const path of [
    "scripts/src/workspace-skill-sync.mjs",
    "scripts/workspace-skill-status.mjs",
    "scripts/test/workspace-skill-sync.test.mjs",
  ]) {
    assert.equal(existsSync(new URL(path, root)), false);
    assert.ok(read(archive + path).length > 0);
  }
  const receipt = JSON.parse(text(archive + "SOURCE-MANIFEST.json"));
  for (const entry of receipt.sourceFiles) {
    assert.equal(sha(read(archive + entry.path)), entry.sha256);
  }
  // Historical integrity is recurring; mutable companion-source comparisons
  // belong only to this migration's separately recorded acceptance check.
});
