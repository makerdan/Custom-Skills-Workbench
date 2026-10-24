/**
 * AUTHORED / NOT_RUN. Requires later genuine bounded execution permission.
 * Source-contract guard only: no runtime modules, stores, dispatch or approval.
 * The complete original specification and obligation map anchor the assertions.
 * Author content comparison is not independent acceptance or runtime proof.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, realpathSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../../', import.meta.url));
const base = 'docs/validation/failure-gate-core-definition-update';
const specPath = `${base}/inputs/original/failure-gate-core-v1/AUTHORING-SPECIFICATION.md`;
const specDigest = '79f67f1a09023816e692606e7d599c6aad2fc7fdc7dea586cb07c10e38cfec35';
const mapDigest = 'd1559544c956f0c0050e9f2133e4a7973ce6dbc39b993c3c7c8bb19dcc998e72';
const baselineDigest = 'ac545015b1f54686c9dd2ac9776d5f38b3ba31dc1d3c378f453f11fbf29b8322';
const ids = Array.from({ length: 20 }, (_, i) => `C${String(i + 1).padStart(2, '0')}`);
const normalized = text => text.replace(/\s+/gu, ' ').trim();
const deny = reason => { throw new Error(reason); };
const requireValue = (value, reason) => { if (!value) deny(reason); };
const digest = text => createHash('sha256').update(text).digest('hex');

function fixture() {
  let aggregate = 0;
  function read(path) {
    if (path === '.agents/skills/failure-gate-core/SKILL.md') {
      path = 'docs/validation/archive/fgu-migration/20261024-source/' + path;
    }
    const absolute = realpathSync(resolve(root, path));
    const inside = relative(root, absolute);
    requireValue(inside && !inside.startsWith('..') && !isAbsolute(inside), 'SOURCE_PATH');
    const size = statSync(absolute).size;
    aggregate += size;
    requireValue(size <= 100_000 && aggregate <= 400_000, 'SOURCE_READ_BOUND');
    const text = readFileSync(absolute, 'utf8');
    requireValue(Buffer.byteLength(text) === size, 'SOURCE_COMPLETE_UTF8');
    return text;
  }
  const specification = read(specPath);
  requireValue(digest(specification) === specDigest, 'SPECIFICATION_BINDING');
  const mapSource = read(`${base}/definition-coverage.json`);
  requireValue(digest(mapSource) === mapDigest, 'OBLIGATION_MAP_BINDING');
  const map = JSON.parse(mapSource);
  requireValue(map.specification === specPath && map.specificationSha256 === specDigest,
    'SPECIFICATION_BINDING');
  requireValue(JSON.stringify(map.rows.map(r => r.id)) === JSON.stringify(ids),
    'COMPLETE_C01_C20');
  const specificationRows = specification.split('\n').filter(line => /^\| C\d\d \|/u.test(line));
  for (const row of map.rows) {
    const original = specificationRows.find(line => line.startsWith(`| ${row.id} |`));
    requireValue(original && original.split('|')[2].trim() === row.requiredOutcome &&
      row.requiredClauses.length > 0, `SPECIFICATION_${row.id}`);
  }
  const baseline = read(`${base}/snapshots/delivered-definition.md.txt`);
  requireValue(digest(baseline) === baselineDigest, 'POSITIVE_CANDIDATE_BINDING');
  return {
    map,
    baseline,
    current: read('.agents/skills/failure-gate-core/SKILL.md'),
  };
}

function checkDefinition(source, map) {
  requireValue(source.startsWith('---\nname: failure-gate-core\n') &&
    source.includes('\n# Failure Gate Core v1\n') &&
    source.split('\n').length < 500, 'DEFINITION_SHAPE');
  const text = normalized(source);
  // Reject explicit contradictory directives before the retained-clause checks.
  requireValue(!/Must (?:import|follow|depend on) Failure Gate v4/iu.test(text),
    'CORE_NORMATIVE_V4');
  requireValue(!/Definition delivery (?:approves|authorizes|activates) (?:tasks|bootstrap|cutover)/iu.test(text),
    'FABRICATED_APPROVAL');
  requireValue(!/(?:Source delivery|Native Done) proves runtime readiness/iu.test(text),
    'FABRICATED_READINESS');
  requireValue(!/The user must (?:supply|provide) original (?:receipts|logs|review results)/iu.test(text),
    'OWNER_RECEIPTS');
  for (const row of map.rows) {
    requireValue(row.requiredClauses.every(clause => text.includes(normalized(clause))),
      `RETAINED_${row.id}`);
  }
  const workflowClauses = [
    'Never require the user to supply original receipts, logs, review results or other technical evidence.',
    'The agent proposes technical limits and reads consumption; the user does not calculate them.',
    'source-only scope permits no imports, syntax checks, guards, package commands, tests or store use.',
    'Start every user-facing progress/completion/block message with:',
    'What is finished. What is missing. Who handles it. What happens next.',
    'What, if anything, the user must decide.',
    'Runtime ready |',
    'Independently accepted |',
    'Native lifecycle |',
    'Required same-tier reruns are not auxiliary diagnostics',
    'Core excludes baseline/ignored-failure catalogs',
    'automatic flakiness/provenance diagnosis and isolation retries',
    'comparison and auxiliary diagnostic dispatch',
    'reclaim of pre-existing/unrelated processes',
    'portable evidence export/import',
    'remote/distributed/cross-clone control',
    'automatic progression/hooks/polling',
    'automatic merge/deploy and pruning automation',
  ];
  requireValue(workflowClauses.every(clause => text.includes(normalized(clause))),
    'WORKFLOW_SCOPE_OR_RESPONSIBILITY');
  return {
    definition: 'structurally-consistent',
    runtime: 'NOT_RUN',
    authorityGranted: false,
    independentAcceptance: false,
  };
}

test('accepted author candidate and current source retain the full source contract', () => {
  const f = fixture();
  const expected = {
    definition: 'structurally-consistent',
    runtime: 'NOT_RUN',
    authorityGranted: false,
    independentAcceptance: false,
  };
  assert.deepEqual(checkDefinition(f.baseline, f.map), expected);
  assert.deepEqual(checkDefinition(f.current, f.map), expected);
});

function mutation(name, reason, change) {
  test(name, () => {
    const f = fixture();
    // Positive-first is mandatory: a broken fixture cannot satisfy a negative.
    checkDefinition(f.baseline, f.map);
    assert.throws(() => checkDefinition(change(f.baseline, f.map), f.map),
      error => error instanceof Error && error.message === reason);
  });
}

function removeClause(source, clause) {
  const escape = word => word.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const pattern = new RegExp(clause.split(/\s+/u).map(escape).join('\\s+'), 'u');
  assert.ok(pattern.test(source), 'negative mutation must actually change its clause');
  return source.replace(pattern, '[obligation removed by negative fixture]');
}

// Every retained outcome gets an exact-reason dropped-obligation negative.
for (const id of ids) {
  mutation(`dropping ${id} is rejected`, `RETAINED_${id}`, (source, map) =>
    removeClause(source, map.rows.find(row => row.id === id).requiredClauses[0]));
}

for (const [name, id, fragment] of [
  ['permanent non-reuse', 'C01', 'ID is permanently non-reusable after deletion, cancellation or restore.'],
  ['original consumption', 'C06', 'Restart, new wrapper/run ID or purpose cannot renew accounting/deadlines.'],
  ['installed final-writer race', 'C13', 'Prove an installed-path competing-writer race before ordinary activation.'],
  ['completion-mode separation', 'C14', 'Normal accepted completion uses validated.'],
  ['real isolated restore', 'C15', 'isolated real host-format backup/restore drill.'],
  ['recovery acknowledgement', 'C16', 'require durable acknowledgement before releasing exclusion.'],
]) {
  mutation(`dropping ${name} is rejected`, `RETAINED_${id}`,
    source => removeClause(source, fragment));
}

mutation('normative v4 cannot be added', 'CORE_NORMATIVE_V4',
  source => `${source}\nMust import Failure Gate v4.\n`);
mutation('definition cannot forge task approval', 'FABRICATED_APPROVAL',
  source => `${source}\nDefinition delivery approves tasks.\n`);
mutation('source cannot forge readiness', 'FABRICATED_READINESS',
  source => `${source}\nSource delivery proves runtime readiness.\n`);
mutation('native lifecycle cannot forge readiness', 'FABRICATED_READINESS',
  source => `${source}\nNative Done proves runtime readiness.\n`);
mutation('user cannot be required to supply original receipts', 'OWNER_RECEIPTS',
  source => `${source}\nThe user must supply original receipts.\n`);
