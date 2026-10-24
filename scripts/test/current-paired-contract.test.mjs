import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL(
  "../../.agents/skills/paired-task-orchestration/SKILL.md", import.meta.url), "utf8");
const normalized = source.replace(/\s+/g, " ");

test("current durable submission boundary preserves authority and readback", () => {
  for (const clause of [
    "outside `.local` that survive task delivery/merge",
    "Only a demonstrably required host submission path",
    "Preserve and fully read back the complete authoritative tracked plan",
    "The temporary copy cannot be the only deliverable",
    "independently read back the full persisted plan, actual dependencies and required versions",
    "Unavailable/mismatched persisted readback blocks the affected handoff/claims",
    "This exception grants no extra creation, execution, validation, approval",
  ]) assert.ok(normalized.includes(clause), clause);
});

test("current paired work keeps actual authorization and uncertainty safeguards", () => {
  for (const clause of [
    "Do not approve it just to establish this barrier",
    "Reconcile uncertain writes",
    "fully read back confirmed finalized primary contents",
    "Fully read back verifier/dependency; recheck primary around linkage",
    "Actual protected-plan changes",
    "their real amendment route",
  ]) assert.ok(normalized.includes(clause), clause);
});
