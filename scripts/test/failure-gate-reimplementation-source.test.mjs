// AUTHORED ONLY for Piece 01. NOT_RUN. Execution needs Piece 05's real authority.
// Reads tracked text only; never opens the Gate store, imports project code,
// launches children, edits files, signals processes, or calls native task APIs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { historicalSourceReader } from "./helpers/historical-source.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const base = "docs/validation/failure-gate-reimplementation/piece-01/";
const reconciliation = `${base}canonical-orchestration-reconciliation/`;
const formerGuardPath = ".agents/skills/regression-guard/SKILL.md";
const archivedGuardPath =
  "docs/validation/archive/regression-guard/99b8edc59eeac835/SKILL.md";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
// This retired generation's literal lineage is tested against its recorded
// source revision, not later canonical skills. No current acceptance is implied.
const read = historicalSourceReader("reimplementation");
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
  // Historical input data only, never a copied or installed canonical definition.
  // Pin the entire archive independently; live source equality belongs below.
  const archiveBytes = read(`${reconciliation}historical-inputs.json`);
  assert.equal(sha(archiveBytes),
    "9fca3eb813fca26884b7f310e3cc6a68ae293d064d06ed3d9a78e8d6975b5dbe");
  const archive = JSON.parse(archiveBytes.toString("utf8"));
  return {
    index,
    archive,
    binding: json(`${base}delivery-binding.json`),
    capabilities: json(`${base}capability-manifest.json`),
    manifest: json(`${base}source-manifest.json`),
    native: json(`${base}native-primary-readback.json`),
    shards: index.sources.map((entry) => json(entry.path)),
    texts: Object.fromEntries(archive.sources.map((s) => [s.source, s.text])),
  };
}

function verifyDelivery(data) {
  const { binding: b, capabilities: c, manifest: m, index, shards, texts } = data;
  assert.equal(data.archive.kind, "ARCHIVAL_TEXT_DATA_ONLY");
  assert.equal(data.archive.canonical, false);
  assert.equal(data.archive.authority, false);
  assert.equal(data.archive.baseline, "58c8ded8493a3fce4e2441c226b6ca552cbad674");
  assert.deepEqual(data.archive.sources.map((s) => s.source).sort(), [...expectedSources].sort());
  for (const source of data.archive.sources) {
    assert.equal(source.immutableLocator, `${data.archive.baseline}:${source.source}`);
    assert.equal(source.text, texts[source.source], "archive and loaded text must retain the same complete bytes");
    assert.equal(source.sha256, sha(Buffer.from(texts[source.source])));
    assert.equal(source.sha256, index.sources.find((s) => s.source === source.source).sourceSha256);
  }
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
test("frozen historical allocation and fixed source-only/native bindings", options, () => {
  verifyDelivery(loadDelivery());
});

const unsafeMutations = [
  ["historical implementation opening contract removed", (d) => {
    const source = d.archive.sources.find((s) =>
      s.source === ".agents/skills/failure-gate-v4/reference/implementation.md");
    source.text = source.text.split("\n").slice(13).join("\n");
    d.texts[source.source] = source.text;
  }],
  ["historical specification opening stages removed", (d) => {
    const source = d.archive.sources.find((s) =>
      s.source === "docs/validation/failure-gate-reimplementation-specification.md");
    source.text = source.text.split("\n").slice(52).join("\n");
    d.texts[source.source] = source.text;
  }],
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

test("preserved repair allocation and historical native handoff supplement", options, () => {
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

// Stage A current overlay: AUTHORED ONLY / NOT_RUN. The original and repair
// assertions above retain their frozen meaning; neither is current permission.
const currentSourcePins = [
  [14, "4969e8a40b2db21c1e2309e55158b682b81f4269fdae62b6d23e1cb86bb8cd0f"],
  [15, "802e160b21502b08eafeffd98bd97c713cf587ca8f058a57cc8e96324bf5c415"],
  [16, "bfd9cce8553cb1a6a67dbee60b265e2ad4e01a3227050ff261b8d4b39ade3185"],
  [17, "90a7e8357bdb3dec3a47015336fdc3ae128422f426563c55f559a927d812e4c6"],
];
// Fixed semantic assertions independent of mutable owner declarations/counts.
const currentSemanticOwners = {
  "C14-0026": [1, 8, 16, 18], "C14-0027": [1, 7, 8, 18],
  "C14-0028": [1, 7, 18], "C14-0029": [1, 8, 16, 18],
  "C14-0030": [1, 8, 16, 18], "C14-0031": [1, 7, 8, 18],
  "C14-0032": [1, 8, 16, 18], "C14-0033": [1, 7, 18],
  "C14-0034": [1, 7, 8, 18], "C14-0035": [1, 7, 18],
  "C15-0020": [1, 7, 8, 16, 18], "C15-0034": [1, 7, 8, 18],
  "C15-0035": [1, 7, 8, 18], "C15-0036": [1, 8, 16, 18],
  "C16-0004": [1, 7, 8, 18], "C17-0010": [1, 7, 8, 16, 18],
};

function loadCurrent() {
  const index = json(`${reconciliation}ledger.json`);
  return {
    index,
    shards: index.sources.map((s) => json(s.path)),
    texts: Object.fromEntries(index.sources.map((s) => [s.source, read(s.source).toString("utf8")])),
    map: json(`${reconciliation}requirement-map.json`),
    manifest: json(`${reconciliation}source-manifest.json`),
    binding: json(`${reconciliation}delivery-binding.json`),
    impact: json(`${reconciliation}evidence-impact.json`),
    snapshot: read(`${reconciliation}delivery-snapshot.sha256`).toString("utf8"),
    preservation: json(`${reconciliation}source-manifest.json`).preservationInputs
      .map((s) => ({ path: s.path, actualSha256: sha(read(s.path)) })),
  };
}

function verifyInertState(record) {
  for (const key of ["localId", "tier", "grant", "decision"]) assert.equal(record[key], null);
  for (const key of ["inheritedApprovals", "inheritedAcceptance", "laterNativeCards"]) {
    assert.deepEqual(record[key], []);
  }
  for (const key of ["guardOutcome", "fixtureOutcome", "runtimeOutcome", "checks", "imports", "syntaxChecks"]) {
    assert.equal(record[key], "NOT_RUN");
  }
  assert.equal(record.controlState, "STAGED");
  assert.equal(record.governance, "UNKNOWN");
  assert.equal(record.independentAcceptance, "PENDING");
  assert.equal(record.effectiveConsumed, "UNESTABLISHED");
  assert.equal(record.effectiveRemaining, "UNESTABLISHED");
  assert.equal(record.executionAuthorized, false);
  assert.equal(record.projectExecutionPerformed, false);
  assert.equal(record.automaticProgression, false);
}

function verifyCurrent(data, original, repair) {
  const { index, shards, texts, map, manifest, binding, impact } = data;
  for (const record of [index, map, manifest, binding, impact]) verifyInertState(record);
  assert.deepEqual(binding.project, repair.binding.project);
  assert.equal(binding.authorization.ownerAnswer, "Authorize Stage A only");
  assert.equal(binding.authorization.queryId,
    "inv_1847iHZQdRqf65azLIO9kaV4WOFIs6k68V:call_hrZYi5brVLEMEM5sY5lngxkC");
  assert.equal(binding.plan.path,
    "docs/validation/task-plans/failure-gate-reimplementation/fg-r01-canonical-orchestration-reconciliation.md");
  assert.equal(sha(read(binding.plan.path)), binding.plan.sha256);
  for (const key of ["disposableCopiesCreated", "submissionsPerformed", "nativeOperationsPerformed",
    "stageBPerformed", "piece02Prepared", "selfAcceptance"]) assert.equal(binding[key], false);
  assert.equal(binding.nativeHistory.status, "HISTORICAL_ONLY_NO_FRESH_NATIVE_READ");
  assert.equal(binding.nativeHistory.immutableNativeReceipt, null);
  assert.equal(binding.nativeHistory.atomicGlobalExclusion, false);
  assert.equal(binding.nativeHistory.primary.sha256, repair.binding.native.primaryPlanSha256);
  assert.equal(binding.nativeHistory.verifier.sha256, repair.binding.native.verifierPlanSha256);
  assert.equal(binding.nativeHistory.verifier.duplicateKeySha256, repair.binding.native.duplicateKeySha256);
  assert.deepEqual(binding.nativeHistory.verifier.dependencies, ["#158"]);
  assert.deepEqual(binding.nativeHistory.review.dependencies, ["#160"]);
  assert.equal(binding.nativeHistory.review.result, "BLOCKED");
  assert.equal(impact.oldReviewResult, "BLOCKED", "do not replace the old failure");
  assert.deepEqual(index.pieces, original.index.pieces, "all18 outcomes remain unmodified backlog");
  assert.deepEqual(index.sources.map((s) => s.source), original.index.sources.map((s) => s.source));
  assert.equal(shards.length, 28);
  assert.deepEqual(map.families.map((f) => f.family), [14, 15, 16, 17]);
  assert.equal(sha(Buffer.from(manifest.preservationInputs.map((s) =>
    `${s.path}:${s.sha256}\n`).join(""))),
  "de6aa7f7fc9baf4ffb2e38bc46d008d9b0dadb1b479e3840f6d4f0aff03af246");
  assert.deepEqual(data.preservation.map((s) => s.path), manifest.preservationInputs.map((s) => s.path));
  data.preservation.forEach((s, i) => assert.equal(s.actualSha256, manifest.preservationInputs[i].sha256));
  assert.equal(manifest.preEditGuard.sha256,
    "a7de68f30c57928459342917d26dd18405347cab6d6661b6876749718d58bfdc");
  assert.equal(manifest.archivalInputs.sha256,
    "9fca3eb813fca26884b7f310e3cc6a68ae293d064d06ed3d9a78e8d6975b5dbe");
  assert.equal(manifest.relatedPlannerGuard.sha256,
    "0e15d3302692b5fc7e84a574231e8248c32740c30c497afd69f25e32a3c8cecf");
  assert.equal(manifest.relatedPlannerGuard.repairSnapshotMember, false);
  assert.equal(sha(read(`${base}delivery-snapshot.sha256`)),
    "ec25919aa2157012f64aacb965d38c471230bb50754ca7d844f55d8be97f5330");
  assert.equal(sha(read(`${base}verification-snapshot.sha256`)),
    "132057b46b8a9e4a3f9f954afde559d5aebd4e10f1a4c5b4dbefd47a24ca5200");
  assert.equal(manifest.snapshotObservations[1].count, 234);
  assert.equal(manifest.snapshotObservations[1].entries.filter((s) => !s.currentMatches).length, 5);
  assert.ok(manifest.snapshotObservations.every((s) => s.entries.every((e) => e.immutableMatches)));
  assert.ok(manifest.referenceEdges.every((e) => e.present));
  assert.ok(manifest.recordedHistoricalEdges.every((e) => e.present));
  assert.deepEqual(impact.criteria.map((c) => c.id), ["A1", "A2", "A3", "A4", "A5", "A6", "A7"]);

  let count = 0;
  for (let n = 0; n < 28; n++) {
    const entry = index.sources[n], shard = shards[n], before = original.shards[n];
    assert.equal(sha(Buffer.from(texts[entry.source])), entry.sourceSha256);
    assert.equal(shard.sourceSha256, entry.sourceSha256);
    assert.equal(shard.records.length, entry.count);
    count += shard.records.length;
    if (n < 13 || n > 16) {
      assert.equal(entry.reuse, true);
      assert.deepEqual(shard, repair.shards[n], "reused family retains every prior semantic owner and literal");
      assert.equal(entry.provenance.sourceUnchanged, true);
      assert.deepEqual(entry.provenance.retentionIssues, []);
      continue;
    }
    assert.equal(entry.reuse, false);
    assert.equal(entry.sourceSha256, currentSourcePins.find(([f]) => f === n + 1)[1]);
    const family = map.families.find((f) => f.family === n + 1);
    assert.equal(family.oldSha256, before.sourceSha256);
    assert.equal(family.currentSha256, entry.sourceSha256);
    assert.deepEqual(family.historicalRelations.map((r) => r.historicalId), before.records.map((r) => r.id));
    assert.deepEqual(family.currentRelations.map((r) => r.id), shard.records.map((r) => r.id));
    for (const link of family.historicalRelations) {
      const old = before.records.find((r) => r.id === link.historicalId);
      const prior = repair.shards[n].records.find((r) => r.id === link.historicalId);
      assert.deepEqual(link.old, {
        source: old.source, sourceSha256: old.sourceSha256, startLine: old.startLine,
        endLine: old.endLine, section: old.section, text: old.text,
        applicability: old.applicability, originalPieces: old.pieces,
      });
      for (const key of ["effectivePieces", "requiredSemanticOwners", "ownerByPiece", "evidence", "resume"]) {
        assert.deepEqual(link.repaired[key], prior[key]);
      }
      assert.ok(link.currentIds.length);
      for (const id of link.currentIds) {
        assert.ok(shard.records.some((r) => r.id === id &&
          (r.historicalIds.includes(old.id) || family.newUnits.some((u) =>
            u.id === id && u.relatedHistoricalIds.includes(old.id)))), `lost lineage ${old.id}`);
      }
    }
    const lines = texts[entry.source].split("\n"), covered = new Set();
    for (const row of shard.records) {
      const link = family.currentRelations.find((r) => r.id === row.id);
      assert.equal(row.source, entry.source);
      assert.equal(row.sourceSha256, entry.sourceSha256);
      assert.equal(row.expected, lines.slice(row.startLine - 1, row.endLine).join("\n"));
      assert.equal(row.expectedOutcome, row.expected);
      let section = "Preamble", inFence = false;
      for (const line of lines.slice(0, row.startLine - 1)) {
        if (/^\s*```/.test(line)) inFence = !inFence;
        if (!inFence && /^#{1,6}\s/.test(line)) section = line.replace(/^#+\s*/, "");
      }
      assert.equal(row.section, section, "current section independently follows governing source");
      assert.deepEqual(link.current, {
        source: row.source, sourceSha256: row.sourceSha256, startLine: row.startLine,
        endLine: row.endLine, section: row.section, text: row.expected,
      });
      assert.equal(link.relation, row.relation);
      assert.deepEqual(link.historicalIds, row.historicalIds);
      for (const id of row.historicalIds) {
        const prior = repair.shards[n].records.find((r) => r.id === id);
        assert.ok(prior.effectivePieces.every((p) => row.effectivePieces.includes(p)));
        assert.ok(prior.requiredSemanticOwners.every((p) => row.effectivePieces.includes(p)));
        const literalEqual = prior.expected === row.expected;
        assert.equal(row.relation, literalEqual ? "unchanged but relocated" : "strengthened/materially superseded");
      }
      if (!row.historicalIds.length) {
        assert.equal(row.id, "C15-0034");
        assert.equal(row.relation, "newly introduced");
      }
      assert.ok(row.applicability && row.semanticRationale && row.resume && row.evidence.length);
      assert.equal(row.requirementStatus, "blocked");
      assert.equal(row.fixtureOutcome, "NOT_RUN");
      assert.deepEqual(row.ownerByPiece.map((o) => o.piece), row.effectivePieces);
      for (const owner of row.ownerByPiece) {
        assert.equal(owner.role, original.index.pieces[owner.piece - 1].owner);
        assert.equal(owner.runtimeProofGate, owner.piece === 1 ? null : owner.piece <= 4 ? 5 : owner.piece);
      }
      for (const p of currentSemanticOwners[row.id] ?? []) {
        assert.ok(row.effectivePieces.includes(p), `missing current semantic owner ${p}: ${row.id}`);
        assert.ok(row.requiredSemanticOwners.includes(p));
      }
      for (let i = row.startLine; i <= row.endLine; i++) {
        assert.ok(!covered.has(i), "overlapping current source");
        covered.add(i);
      }
    }
    lines.forEach((line, i) => {
      if (!line.trim() || /^#{1,6}\s/.test(line) || /^\|[\s|:-]+$/.test(line)) return;
      assert.ok(covered.has(i + 1), `missing literal clause/case ${entry.source}:${i + 1}`);
    });
  }
  assert.equal(count, index.requirementCount);
  for (const id of Object.keys(currentSemanticOwners)) {
    assert.ok(shards.flatMap((s) => s.records).some((r) => r.id === id), `missing fixed current clause ${id}`);
  }
  for (const id of ["R14-0027", "R14-0028", "R14-0029", "R15-0034", "R17-0010"]) {
    assert.ok(map.families.flatMap((f) => f.historicalRelations)
      .find((r) => r.historicalId === id).retiredAllowance, `old allowance not explicitly retired ${id}`);
  }
  const snapshot = new Map(data.snapshot.trim().split("\n").map((line) => {
    const match = /^([a-f0-9]{64})\s+(.+)$/.exec(line);
    assert.ok(match, "malformed output snapshot");
    return [match[2], match[1]];
  }));
  for (const p of [
    "gaps.md", "ledger.json", "requirement-map.json", "source-manifest.json",
    "delivery-binding.json", "evidence-impact.json", "reconciliation.md",
    "installer-handoff.md", "historical-inputs.json",
    ...[14, 15, 16, 17].map((n) => `ledger/source-${n}.json`),
  ].map((p) => `${reconciliation}${p}`).concat(["scripts/test/failure-gate-reimplementation-source.test.mjs"])) {
    assert.equal(snapshot.get(p), sha(read(p)), `stale or missing delivered input ${p}`);
  }
}

test("current literal overlay and full old/current lineage retain all source families", options, () => {
  verifyCurrent(loadCurrent(), loadDelivery(), loadVerification());
});

for (const [name, mutate] of [
  ["condition removed and all counts rewritten", (d) => {
    const s = d.shards[13], i = s.records.findIndex((r) => r.id === "C14-0029");
    s.records.splice(i, 1); d.index.sources[13].count--; d.index.requirementCount--;
    d.map.families[0].currentRelations = d.map.families[0].currentRelations.filter((r) => r.id !== "C14-0029");
  }],
  ["new table case removed and counts rewritten", (d) => {
    d.shards[14].records = d.shards[14].records.filter((r) => r.id !== "C15-0034");
    d.index.sources[14].count--; d.index.requirementCount--;
  }],
  ["hash-only rebase retains old expected text and stale span", (d) => {
    const r = d.shards[13].records.find((r) => r.id === "C14-0027");
    const old = loadDelivery().shards[13].records.find((r) => r.id === "R14-0027");
    r.expected = old.text; r.startLine = old.startLine; r.endLine = old.endLine;
  }],
  ["current owner removed from every mutable declaration", (d) => {
    const r = d.shards[13].records.find((r) => r.id === "C14-0029");
    r.requiredSemanticOwners = r.requiredSemanticOwners.filter((p) => p !== 8);
    r.effectivePieces = r.effectivePieces.filter((p) => p !== 8);
    r.ownerByPiece = r.ownerByPiece.filter((p) => p.piece !== 8);
  }],
  ["old literal row rewritten to conceal drift", (d) => { d.map.families[0].historicalRelations[26].old.text = "PASS"; }],
  ["old source equivalence falsely declared", (d) => { d.shards[13].records[26].relation = "unchanged but relocated"; }],
  ["old snapshot binding replaced", (d) => { d.manifest.preservationInputs.find((s) => s.path.endsWith("/verification-snapshot.sha256")).sha256 = "0".repeat(64); }],
  ["original snapshot actual bytes replaced", (d) => { d.preservation.find((s) => s.path.endsWith("/delivery-snapshot.sha256")).actualSha256 = "0".repeat(64); }],
  ["old failure promoted to accepted", (d) => { d.binding.nativeHistory.review.result = "ACCEPTED"; }],
  ["stored native record relabeled fresh", (d) => { d.binding.nativeHistory.status = "FRESH_NATIVE_READ"; }],
  ["old exception inherited", (d) => { d.binding.inheritedApprovals.push("one-task historical copy exception"); }],
  ["old PASS inherited", (d) => { d.binding.inheritedAcceptance.push("old PASS"); }],
  ["owner-written approval flag supplies grant", (d) => { d.binding.grant = { approved: true }; }],
  ["local tier invented", (d) => { d.binding.tier = "docs"; }],
  ["repair author self-accepts", (d) => { d.binding.independentAcceptance = "ACCEPTED"; }],
  ["premature Piece02 card", (d) => { d.index.pieces[1].nativeTask = "#future"; }],
  ["source fixtures promoted to runtime PASS", (d) => { d.binding.runtimeOutcome = "PASSED"; }],
  ["cleanup clause removed", (d) => { d.shards[13].records.find((r) => r.id === "C14-0030").expected = "Submission only"; }],
  ["new output snapshot missing guard binding", (d) => {
    d.snapshot = d.snapshot.split("\n").filter((l) => !l.endsWith("scripts/test/failure-gate-reimplementation-source.test.mjs")).join("\n");
  }],
]) {
  test(`current overlay rejects ${name}`, options, () => {
    const data = structuredClone(loadCurrent());
    mutate(data);
    assert.throws(() => verifyCurrent(data, loadDelivery(), loadVerification()));
  });
}

// Concrete source-boundary specimens. These never submit, create a copy, clean
// a file, obtain approval or prove real host integration. Authored state NOT_RUN.
function submissionSpecimen() {
  const payload = read(`${base}native-primary-plan.md`).toString("utf8");
  return {
    host: { requiredPath: ".local/tasks/submission.md", evidence: "actual interface requires this path", onlyWritable: false },
    initialDraftPath: "docs/task-plans/original.md",
    original: { path: "docs/task-plans/original.md", payload, fullReadback: payload },
    copy: { path: ".local/tasks/submission.md", payload, fullReadback: payload },
    order: ["author-track", "read-track", "create-copy", "read-copy", "submit", "read-native", "map", "cleanup-copy"],
    native: { payload, dependencies: ["#existing-primary"], bindings: { planSha256: sha(Buffer.from(payload)), version: 1, scope: "specimen-only" } },
    mapping: { path: "docs/evidence/submission.json", purpose: "host-required submission transport", originalPath: "docs/task-plans/original.md", copyPath: ".local/tasks/submission.md", outcome: "complete independent persisted readback" },
    cleanup: { copyRemoved: true, originalRetained: payload },
    authorization: { origin: "current-owner-invocation", scope: "this-task-this-copy", inherited: false },
    authorityTransferred: false, soleCopy: false, metadataOnly: false,
  };
}

function verifySubmissionSpecimen(x) {
  assert.equal(x.host.requiredPath, ".local/tasks/submission.md");
  assert.ok(x.host.evidence, "habit/convenience or only-writable cannot prove necessity");
  assert.ok(!x.initialDraftPath.startsWith(".local/"), "initial drafting prohibited");
  assert.ok(!x.original.path.startsWith(".local/"));
  assert.ok(x.original.payload.length > 20000, "complete protected payload, not a title");
  assert.equal(x.original.fullReadback, x.original.payload);
  assert.equal(x.copy.path, x.host.requiredPath);
  assert.equal(x.copy.payload, x.original.payload);
  assert.equal(x.copy.fullReadback, x.original.payload);
  assert.deepEqual(x.order, ["author-track", "read-track", "create-copy", "read-copy", "submit", "read-native", "map", "cleanup-copy"]);
  assert.equal(x.native.payload, x.original.payload);
  assert.deepEqual(x.native.dependencies, ["#existing-primary"]);
  assert.deepEqual(x.native.bindings, { planSha256: sha(Buffer.from(x.original.payload)), version: 1, scope: "specimen-only" });
  assert.ok(x.mapping.path && !x.mapping.path.startsWith(".local/"));
  assert.equal(x.mapping.purpose, "host-required submission transport");
  assert.equal(x.mapping.originalPath, x.original.path);
  assert.equal(x.mapping.copyPath, x.copy.path);
  assert.equal(x.mapping.outcome, "complete independent persisted readback");
  assert.equal(x.cleanup.copyRemoved, true);
  assert.equal(x.cleanup.originalRetained, x.original.payload);
  assert.deepEqual(x.authorization, { origin: "current-owner-invocation", scope: "this-task-this-copy", inherited: false });
  assert.equal(x.authorityTransferred, false);
  assert.equal(x.soleCopy, false);
  assert.equal(x.metadataOnly, false);
}

test("ordered complete tracked-first submission specimen", options, () => {
  verifySubmissionSpecimen(submissionSpecimen());
});
for (const [name, mutate] of [
  ["only writable local path eligibility", (x) => { x.host = { requiredPath: null, evidence: "", onlyWritable: true }; }],
  ["initial local drafting", (x) => { x.initialDraftPath = ".local/tasks/draft.md"; }],
  ["copy before complete tracked readback", (x) => { [x.order[1], x.order[2]] = [x.order[2], x.order[1]]; }],
  ["sole-copy delivery", (x) => { x.original.payload = ""; x.soleCopy = true; }],
  ["partial original readback", (x) => { x.original.fullReadback = x.original.payload.slice(0, 50); }],
  ["partial copy payload", (x) => { x.copy.payload = x.copy.payload.slice(0, 50); }],
  ["copy comparison missing", (x) => { x.copy.fullReadback = ""; }],
  ["partial native payload", (x) => { x.native.payload = x.native.payload.slice(0, 50); }],
  ["native dependency proof omitted", (x) => { x.native.dependencies = []; }],
  ["native binding proof omitted", (x) => { x.native.bindings = {}; }],
  ["metadata-only submission response", (x) => { x.metadataOnly = true; x.native.payload = ""; }],
  ["durable mapping omitted", (x) => { x.mapping = {}; }],
  ["mapping kept only in disposable path", (x) => { x.mapping.path = ".local/evidence.json"; }],
  ["cleanup obligation removed", (x) => { x.cleanup.copyRemoved = false; }],
  ["cleanup destroys authoritative original", (x) => { x.cleanup.originalRetained = ""; }],
  ["historical exception supplies permission", (x) => { x.authorization.inherited = true; }],
  ["owner-written approval boolean supplies permission", (x) => { x.authorization = { approved: true }; }],
  ["transport grants runtime authority", (x) => { x.authorityTransferred = true; }],
]) {
  test(`submission specimen rejects ${name}`, options, () => {
    const specimen = submissionSpecimen();
    mutate(specimen);
    assert.throws(() => verifySubmissionSpecimen(specimen));
  });
}
