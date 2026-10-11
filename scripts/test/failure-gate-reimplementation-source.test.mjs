// AUTHORED ONLY for Piece 01. NOT_RUN. Execution needs Piece 05's real authority.
// Reads tracked text only; never opens the Gate store, imports project code,
// launches children, edits files, signals processes, or calls native task APIs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const base = "docs/validation/failure-gate-reimplementation/piece-01/";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const read = (relative) => readFileSync(path.join(root, relative));
const json = (relative) => JSON.parse(read(relative).toString("utf8"));
const expectedSources = [
  ".agents/skills/failure-gate-v4/SKILL.md",
  ...[
    "acceptance", "authorized-continuation", "evidence-and-recovery",
    "execution-monitoring", "implementation-autonomy-examples",
    "implementation-autonomy", "implementation", "owner-directed-closure",
    "runtime-reclaim", "staging-and-lifecycle", "task-plan-template",
    "validation-budgets",
  ].map((name) => `.agents/skills/failure-gate-v4/reference/${name}.md`),
  ".agents/skills/failure-gate-v4/reference/adapters/posix-writer-lock/README.md",
  ".agents/skills/paired-task-orchestration/SKILL.md",
  ...["acceptance-and-confirmation", "host-hook-contract", "series-state-and-handoff"]
    .map((name) => `.agents/skills/paired-task-orchestration/references/${name}.md`),
  ".agents/skills/port-authority/SKILL.md",
  ".agents/skills/port-authority/reference/runtime-contract.md",
  ".agents/skills/regression-guard/SKILL.md",
  ".agents/skills/skill-application-router/SKILL.md",
  ...[
    "delivery-reconciliation", "handoff-binding-and-recovery",
    "installation-verification-plan", "router-task-handoff-acceptance",
  ].map((name) => `.agents/skills/skill-application-router/references/${name}.md`),
  `${base}native-primary-plan.md`,
  "docs/validation/failure-gate-reimplementation-specification.md",
];

function loadDelivery() {
  const index = json(`${base}requirement-ledger.json`);
  return {
    index,
    binding: json(`${base}delivery-binding.json`),
    capabilities: json(`${base}capability-manifest.json`),
    manifest: json(`${base}source-manifest.json`),
    native: json(`${base}native-primary-readback.json`),
    shards: index.sources.map((entry) => json(entry.path)),
    texts: Object.fromEntries(expectedSources.map((p) => [p, read(p).toString("utf8")])),
  };
}

function verifyDelivery(data) {
  const { binding: b, capabilities: c, manifest: m, index, shards, texts } = data;
  assert.equal(b.project, "https://github.com/makerdan/Custom-Skills-Workbench");
  assert.equal(b.root, "/home/runner/workspace");
  assert.equal(b.nativeTaskRef, "#158");
  assert.equal(b.generation, "Custom-Skills-Workbench/failure-gate-v4/reimplementation-18-piece");
  assert.equal(data.native.record.taskRef, "#158");
  assert.equal(data.native.record.description, texts[`${base}native-primary-plan.md`]);
  assert.equal(sha(Buffer.from(texts[`${base}native-primary-plan.md`])), b.nativePlanSha256);
  assert.equal(b.nativePlanSha256, m.native.sha256);
  assert.equal(b.primaryFinalization, "UNESTABLISHED");
  assert.equal(b.finalizedPrimaryRevision, null);
  assert.equal(b.verifierRef, null);
  assert.equal(b.localId, null);
  assert.equal(b.stage, "Planning/discovery");
  assert.equal(b.executionAuthorized, false);
  assert.equal(b.projectExecutionPerformed, false);
  assert.equal(b.automaticProgression, false);
  for (const key of ["tier", "grant", "decision"]) assert.equal(b[key], null);
  for (const key of ["inheritedApprovals", "inheritedAcceptance", "laterNativeCards"]) {
    assert.deepEqual(b[key], []);
  }
  assert.equal(b.effectiveConsumed, "UNESTABLISHED");
  assert.equal(b.effectiveRemaining, "UNESTABLISHED");
  assert.equal(b.guardPath, "scripts/test/failure-gate-reimplementation-source.test.mjs");
  assert.equal(b.guardOutcome, "NOT_RUN");
  assert.equal(b.runtimeOutcome, "NOT_RUN");
  assert.equal(b.independentAcceptance, "PENDING");
  assert.equal(b.futureRuntimeGate, 5);
  assert.equal(b.recoveryGate, 15);
  assert.equal(b.reclaimGate, 17);
  assert.equal(b.cutoverGate, 18);
  assert.equal(c.governance, "UNKNOWN");
  assert.equal(c.executionPermission, "NONE");
  assert.equal(c.fixtureOutcome, "NOT_RUN");
  assert.equal(c.independentAcceptance, "PENDING");
  assert.equal(index.runtime, "NOT_RUN");
  assert.equal(index.independentAcceptance, "PENDING");
  assert.deepEqual(index.pieces.map((p) => p.piece), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.ok(index.pieces.every((p) => p.nativeTask === null));
  assert.deepEqual(index.sources.map((s) => s.source).sort(), [...expectedSources].sort());
  assert.equal(shards.length, expectedSources.length);
  assert.ok(m.referenceEdges.every((edge) => !edge.state.startsWith("not in")));
  const expectedPlans = Array.from({ length: 18 }, (_, n) => n + 1).flatMap((n) =>
    ["i", "v"].map((role) =>
      `docs/validation/task-plans/failure-gate-reimplementation/fg-r${String(n).padStart(2, "0")}-${role}.md`,
    ),
  );
  assert.deepEqual(m.planPayloadBindings.map((p) => p.path).sort(), expectedPlans.sort());
  for (const plan of m.planPayloadBindings) {
    assert.equal(plan.nativeRef, null, "future labels are not native task IDs");
    assert.equal(sha(read(plan.path)), plan.sha256, `stale full payload ${plan.path}`);
  }
  assert.equal(m.originalPlans.primary.path, expectedPlans.find((p) => p.endsWith("01-i.md")));
  assert.equal(m.originalPlans.verifier.path, expectedPlans.find((p) => p.endsWith("01-v.md")));

  const ids = new Set();
  const allocatedPieces = new Set();
  let count = 0;
  for (let i = 0; i < shards.length; i++) {
    const shard = shards[i], locator = index.sources[i];
    assert.equal(shard.source, locator.source);
    assert.equal(shard.records.length, locator.count);
    const text = texts[shard.source], lines = text.split("\n");
    assert.equal(sha(Buffer.from(text)), shard.sourceSha256);
    assert.equal(shard.sourceSha256, locator.sourceSha256);
    const sourceBinding = m.sourceBindings.find((s) => s.path === shard.source);
    if (sourceBinding) assert.equal(sourceBinding.sha256, shard.sourceSha256);
    const covered = new Set();
    for (const r of shard.records) {
      count++;
      assert.ok(!ids.has(r.id), `duplicate ${r.id}`);
      ids.add(r.id);
      assert.equal(r.source, shard.source);
      assert.equal(r.sourceSha256, shard.sourceSha256);
      assert.equal(r.text, lines.slice(r.startLine - 1, r.endLine).join("\n"));
      assert.ok(r.text.trim(), `empty obligation ${r.id}`);
      assert.ok(r.pieces.length > 0);
      assert.ok(r.pieces.every((p) => Number.isInteger(p) && p >= 1 && p <= 18));
      r.pieces.forEach((p) => allocatedPieces.add(p));
      assert.ok(r.owner && r.outcome && r.resume && r.evidence.length);
      assert.ok(r.evidence.every((p) => p.startsWith(base) && !p.includes("/.local/")));
      assert.deepEqual(r.methodRefs, r.pieces.map((p) => `P${String(p).padStart(2, "0")}`));
      assert.equal(r.execution, "NOT_RUN");
      assert.notEqual(r.verificationStatus, "verified", "allocation is not independent acceptance");
      if (r.directPiece) assert.ok(r.pieces.includes(r.directPiece));
      for (let n = r.startLine; n <= r.endLine; n++) {
        assert.ok(!covered.has(n), `overlapping source ${shard.source}:${n}`);
        covered.add(n);
      }
    }
    // Independent coverage check: do not reuse the author's unit-extraction code.
    lines.forEach((line, n) => {
      if (!line.trim() || /^#{1,6}\s/.test(line) || /^\|[\s|:-]+$/.test(line)) return;
      assert.ok(covered.has(n + 1), `unallocated ${shard.source}:${n + 1}`);
    });
  }
  assert.equal(count, index.requirementCount);
  assert.equal(allocatedPieces.size, 18);
  assert.equal(b.originalPrimarySha256, m.originalPlans.primary.sha256);
  assert.equal(b.originalVerifierSha256, m.originalPlans.verifier.sha256);
  assert.equal(sha(read(m.originalPlans.primary.path)), b.originalPrimarySha256);
  assert.equal(sha(read(m.originalPlans.verifier.path)), b.originalVerifierSha256);
  const reclaim = c.capabilities.find((cap) => cap.id === "protected-reclaim-providers");
  assert.equal(reclaim.availability, "unavailable");
  assert.equal(reclaim.requirementStatus, "blocked");
  assert.equal(reclaim.laterGate, 17);
}

// This is a harness ceiling, not a grant, outer supervision, or launch authority.
const options = { timeout: 1000 };
test("complete actual source allocation and fixed source-only/native bindings", options, () => {
  verifyDelivery(loadDelivery());
});

const unsafeMutations = [
  ["removed canonical acceptance shard", (d) => {
    const n = d.index.sources.findIndex((s) => s.source.endsWith("/reference/acceptance.md"));
    d.index.sources.splice(n, 1); d.shards.splice(n, 1);
  }],
  ["omitted complete later backlog payload", (d) => { d.manifest.planPayloadBindings.pop(); }],
  ["later label treated as actual native ID", (d) => { d.manifest.planPayloadBindings[2].nativeRef = "#invented"; }],
  ["omitted real acceptance case with matching rewritten counts", (d) => {
    const n = d.shards.findIndex((s) => s.source.endsWith("/reference/acceptance.md"));
    const i = d.shards[n].records.findIndex((r) => r.text.startsWith("| Policy states |"));
    assert.ok(i >= 0);
    d.shards[n].records.splice(i, 1);
    d.index.sources[n].count--; d.index.requirementCount--;
  }],
  ["weakened exact source clause", (d) => { d.shards[0].records[0].text = "PASS"; }],
  ["unassigned clause", (d) => { d.shards[0].records[0].pieces = []; }],
  ["borrowed historical grant", (d) => { d.binding.inheritedApprovals.push("old owner approval"); }],
  ["borrowed historical acceptance", (d) => { d.binding.inheritedAcceptance.push("old PASS"); }],
  ["implicit execution", (d) => { d.binding.projectExecutionPerformed = true; }],
  ["premature tier grant", (d) => { d.binding.tier = "standard"; }],
  ["guard passing label instead of permitted source stage", (d) => { d.binding.guardOutcome = "PASSED"; }],
  ["fabricated governance from staged docs", (d) => { d.capabilities.governance = "ACTIVE"; }],
  ["unavailable applicable provider mislabeled N/A", (d) => {
    d.capabilities.capabilities.find((c) => c.id === "protected-reclaim-providers").requirementStatus = "not applicable";
  }],
  ["later native card", (d) => { d.binding.laterNativeCards.push("#made-up"); }],
  ["local allocator ID from platform task", (d) => { d.binding.localId = "FG-158"; }],
  ["status-derived primary finalization", (d) => { d.binding.primaryFinalization = "IN_PROGRESS"; }],
  ["self-accepted independent review", (d) => { d.binding.independentAcceptance = "ACCEPTED"; }],
  ["stale plan/full readback", (d) => { d.native.record.description += "\nchanged"; }],
];
for (const [name, mutate] of unsafeMutations) {
  test(`rejects ${name}`, options, () => {
    const data = structuredClone(loadDelivery());
    mutate(data);
    assert.throws(() => verifyDelivery(data));
  });
}

// Fresh verifier supplement: original delivery is history, not a live registry.
// This version is AUTHORED / NOT_RUN; changed guard input needs fresh binding
// and real independent review before its separately authorized Piece 05 use.
function loadVerification() {
  const index = json(`${base}verification-ledger.json`);
  return {
    index,
    shards: index.sources.map((entry) => json(entry.path)),
    binding: json(`${base}verification-binding.json`),
    readback: json(`${base}verification-gate-readback.json`),
    inventory: read(`${base}policy-caller-inventory.md`).toString("utf8"),
  };
}

// Concrete omission regressions: a syntactically complete allocation is not
// enough if the actual implementing piece is missing. These fixed case owners
// cannot be weakened by changing the supplemental policy or a PASS label.
const requiredIntegrationOwners = {
  "R01-0011": [3],
  "R01-0012": [3, 6, 7, 9],
  "R01-0014": [3, 6, 7],
  "R01-0020": [3, 7, 9],
  "R02-0017": [8, 17],
  "R02-0064": [4, 9, 15],
  "R02-0077": [18],
  "R02-0081": [6, 7, 9],
  "R02-0091": [3, 6, 7],
  "R02-0096": [8, 13],
  "R02-0099": [8, 13],
  "R02-0102": [3, 7],
  "R02-0105": [8, 13],
  "R02-0130": [3, 7, 8, 9],
  "R02-0146": [3, 15],
  "R02-0152": [3, 16],
};

function verifySupplement(data, original) {
  const { binding: b, readback, index, shards } = data;
  assert.deepEqual(b.project, {
    repository: "https://github.com/makerdan/Custom-Skills-Workbench",
    root: "/home/runner/workspace",
  });
  assert.equal(b.native.namespace, "current-project scope of the verified project task interface");
  const duplicateBinding = {
    version: 1,
    project: b.project,
    targetSkill: "failure-gate-v4",
    primary: { namespace: b.native.namespace, taskRef: b.native.primaryRef },
    primaryPlanSha256: b.native.primaryPlanSha256,
    verificationScope: "Custom-Skills-Workbench/failure-gate-v4/reimplementation-18-piece/FG-R01/planning-discovery-independent-verification-and-scoped-repair",
  };
  assert.equal(sha(Buffer.from(JSON.stringify(duplicateBinding))),
    "1d5c6dfa86ac868c2b1ea63fa4b0691a9dee24c7c5debe5a3eeb19292c360aff");
  assert.equal(b.native.duplicateKeySha256,
    "1d5c6dfa86ac868c2b1ea63fa4b0691a9dee24c7c5debe5a3eeb19292c360aff");
  assert.equal(b.native.primaryRef, "#158");
  assert.equal(b.native.verifierRef, "#160");
  assert.deepEqual(b.native.verifierDependencies, ["#158"]);
  assert.deepEqual(b.native.primaryDependencies, []);
  assert.equal(readback.primary.taskRef, "#158");
  assert.equal(readback.verifier.taskRef, "#160");
  assert.deepEqual(readback.verifier.dependsOn, ["#158"]);
  assert.deepEqual(readback.primary.dependsOn, []);
  assert.equal(readback.primary.description, original.texts[`${base}native-primary-plan.md`]);
  assert.equal(readback.verifier.description, read(`${base}native-verifier-plan.md`).toString("utf8"));
  assert.equal(sha(Buffer.from(readback.primary.description)), b.native.primaryPlanSha256);
  assert.equal(sha(Buffer.from(readback.verifier.description)), b.native.verifierPlanSha256);
  assert.equal(b.delivery.primaryFinalization, "COMMITTED_PUBLICATION_EQUIVALENT");
  assert.equal(b.delivery.atomicCrossWriterExclusion, false);
  assert.equal(b.delivery.immutableNativeRevision, null);
  for (const key of ["localId", "tier", "grant", "decision"]) assert.equal(b[key], null);
  for (const key of ["inheritedApprovals", "inheritedAcceptance", "laterNativeCards"]) {
    assert.deepEqual(b[key], []);
  }
  assert.equal(b.projectExecutionPerformed, false);
  assert.equal(b.executionAuthorized, false);
  assert.equal(b.automaticProgression, false);
  assert.equal(b.governance, "UNKNOWN");
  assert.equal(b.fixtureOutcome, "NOT_RUN");
  assert.equal(b.guardOutcome, "NOT_RUN");
  assert.equal(b.independentAcceptance, "PENDING", "authored binding cannot self-accept");
  assert.equal(b.runtimeGate, 5);
  assert.equal(index.independentAcceptance, "PENDING");
  assert.equal(index.runtime, "NOT_RUN");
  assert.ok(index.pieces.every((p) => p.nativeTask === null));
  assert.deepEqual(index.sources.map((s) => s.source).sort(), [...expectedSources].sort());
  assert.equal(shards.length, original.shards.length);
  const originalRows = new Map(original.shards.flatMap((s) => s.records).map((r) => [r.id, r]));
  const seen = new Set();
  for (const shard of shards) {
    for (const r of shard.records) {
      const prior = originalRows.get(r.id);
      assert.ok(prior && !seen.has(r.id), `missing/duplicate original ${r.id}`);
      seen.add(r.id);
      for (const key of ["source", "sourceSha256", "startLine", "endLine", "section"]) {
        assert.equal(r[key], prior[key]);
      }
      assert.equal(r.expected, prior.text);
      assert.deepEqual(r.originalPieces, prior.pieces);
      assert.ok(r.effectivePieces.includes(1), `missing discovery ${r.id}`);
      assert.ok(prior.pieces.every((p) => r.effectivePieces.includes(p)), `reduced coverage ${r.id}`);
      assert.ok(r.requiredSemanticOwners.every((p) => r.effectivePieces.includes(p)));
      assert.ok(r.effectivePieces.every((p) => Number.isInteger(p) && p >= 1 && p <= 18));
      assert.deepEqual(r.ownerByPiece.map((p) => p.piece), r.effectivePieces);
      for (const owner of r.ownerByPiece) {
        assert.ok(owner.role);
        assert.equal(owner.runtimeProofGate, owner.piece === 1 ? null :
          owner.piece <= 4 ? 5 : owner.piece);
      }
      assert.equal(r.fixtureOutcome, "NOT_RUN");
      assert.ok(r.evidence.length && r.resume);
      assert.ok(r.evidence.every((p) => p.startsWith(base) && !p.includes("/.local/")));
      assert.notEqual(r.requirementStatus, "verified", "repair author cannot supply independent acceptance");
      for (const p of requiredIntegrationOwners[r.id] ?? []) {
        assert.ok(r.effectivePieces.includes(p), `missing implementing piece ${p}: ${r.id}`);
      }
    }
  }
  assert.deepEqual([...seen].sort(), [...originalRows.keys()].sort());
  assert.ok(data.inventory.includes(
    "bash -c 'pnpm install --frozen-lockfile && pnpm --filter db push'",
  ), "preserve actual post-merge argv; do not normalize its filter");
}

test("fresh complete source allocation and current native handoff supplement", options, () => {
  verifySupplement(loadVerification(), loadDelivery());
});

for (const [name, mutate] of [
  ["semantic owner removed while all clauses/counts remain", (d) => {
    const r = d.shards.flatMap((s) => s.records).find((r) => r.id === "R01-0012");
    r.effectivePieces = r.effectivePieces.filter((p) => p !== 9);
    r.requiredSemanticOwners = r.requiredSemanticOwners.filter((p) => p !== 9);
    r.ownerByPiece = r.ownerByPiece.filter((p) => p.piece !== 9);
  }],
  ["fresh native dependency dropped", (d) => { d.readback.verifier.dependsOn = []; }],
  ["native namespace mapped to another repository", (d) => { d.binding.project.repository += "-other"; }],
  ["fresh source execution claimed", (d) => { d.binding.projectExecutionPerformed = true; }],
  ["fresh repair self-accepted", (d) => { d.binding.independentAcceptance = "ACCEPTED"; }],
  ["old acceptance copied into new binding", (d) => { d.binding.inheritedAcceptance.push("old PASS"); }],
  ["future piece receives native card", (d) => { d.index.pieces[1].nativeTask = "#invented"; }],
  ["source guard converted to runtime pass", (d) => { d.binding.guardOutcome = "PASSED"; }],
  ["caller string normalized instead of read back", (d) => {
    d.inventory = d.inventory.replace("--filter db push", "--filter @workspace/db push");
  }],
]) {
  test(`fresh supplement rejects ${name}`, options, () => {
    const data = structuredClone(loadVerification());
    mutate(data);
    assert.throws(() => verifySupplement(data, loadDelivery()));
  });
}
