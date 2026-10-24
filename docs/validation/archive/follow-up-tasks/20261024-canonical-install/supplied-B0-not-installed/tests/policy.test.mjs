import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const skill = await readFile(new URL("../SKILL.md", import.meta.url), "utf8");
const normalizedSkill = skill.replace(/\s+/g, " ");

test("follow-up instructions place admission before the display-producing callback", () => {
  const checkpoint = skill.indexOf("## Before suggestions are shown: admission checkpoint");
  const route = skill.indexOf("## Dedicated proposal route and limits");
  const callback = skill.indexOf("proposeFollowUpTasks({");
  assert.ok(checkpoint > 0 && route > checkpoint && callback > route);
  for (const obligation of [
    "Prepare Failure Gate admission", "Prepare Regression Guard coverage",
    "Seal and guard every candidate", "Check the dedicated publication capability",
    "Refuse incomplete publication",
  ]) assert.ok(skill.includes(obligation), obligation);
  assert.match(skill, /do not call the proposal\s+API for that batch/);
});

test("follow-up instructions preserve the dedicated API lifecycle and recovery restrictions", () => {
  for (const obligation of [
    "up to 3", "automatic current-task parent linkage", "required `category`",
    "already lists downstream dependent tasks", "one-shot per assigned project task",
    "Never repeat it after uncertain or partial outcomes",
    "reconcile uncertainty using available platform",
    "unresolved outcomes are not success",
    "no custom association",
    "system reminder explicitly offers it", "one call per offer",
    "markFollowUpTaskObsolete", "archived suggestions",
    "not `bulkCreateProjectTasks` or", "`createProjectTask`",
  ]) assert.ok(skill.includes(obligation), obligation);
  assert.doesNotMatch(skill, /Associate returned references separately|complete exact host readback/);
});

test("follow-up instructions prohibit manufacturing unsupported host capabilities", () => {
  assert.match(normalizedSkill,
    /Do not manufacture host support with environment flags, fixture results or a general creation adapter\./);
  assert.match(normalizedSkill,
    /Use only actual supported host capabilities; this safeguard does not introduce custom host-evidence prerequisites\./);
  assert.match(normalizedSkill, /Use the supported live schema, not invented gate fields\./);
  assert.match(normalizedSkill,
    /No unsupported fields, truncated contract, pointer-only substitute, placeholder task, fabricated native reference or fallback to general task creation\./);
});

test("ordinary publication does not depend on custom intent, readback or association mechanisms", () => {
  assert.match(normalizedSkill,
    /No custom publication\/readback\/association or native-approval evidence is required\./);
  assert.match(normalizedSkill,
    /Custom publication intent, exact host readback and a separate association route are not prerequisites\./);
  assert.match(normalizedSkill,
    /Missing custom readback or association integration alone does not block publication\./);

  // Reject the attachment's conflicting requirements even if the compatible
  // statements above remain elsewhere in the skill.
  for (const conflictingRequirement of [
    /verify its supported fields and payload limits, full current readback and separate association route/i,
    /persist publication intent with expected revision\/context/i,
    /reconcile each item using complete exact host readback/i,
    /associate returned references separately/i,
    /missing, conflicting or ambiguous readback blocks association and execution/i,
  ]) assert.doesNotMatch(normalizedSkill, conflictingRequirement);
});

test("follow-up instructions require scope-based guard review and post-Start preflight without invented authority", () => {
  for (const obligation of [
    "every material component", "exactly one",
    "justified permitted N/A", "pure-test-only self-satisfaction",
    "Wholly excluded work", "verifiable applicable approval",
    "first\naction after Start",
    "before implementation or validation workloads",
    "required revision-bound requirement-to-delivery handoff",
    "verification is\noptional", "owner-directed gate-maintenance exception",
    "not native\nStart interception",
  ]) assert.ok(skill.includes(obligation), obligation);
});
