/**
 * Prospective source-only guard. AUTHORED, NOT_RUN.
 * Running this file requires later genuine bounded authorization.
 * It never imports project runtime modules or initializes a Gate store.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, relative, isAbsolute } from 'node:path';
import { validateSourceProposal } from './failure-gate-core6-source-contract.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const destination = 'docs/validation/failure-gate-core6/';
const maxFileBytes = 1_048_576;
const maxAggregateBytes = 10_485_760;
const formerGuardPath = '.agents/skills/regression-guard/SKILL.md';
const archivedGuardPath =
  'docs/validation/archive/regression-guard/99b8edc59eeac835/SKILL.md';

function fixture() {
  let bytes = 0;
  const texts = {};
  function read(path) {
    const legacyDefinition = /^\.agents\/skills\/failure-gate-(core|v4)\/SKILL\.md$/.test(path);
    const sourcePath = path === formerGuardPath ? archivedGuardPath
      : legacyDefinition ? 'docs/validation/archive/fgu-migration/20261024-source/' + path : path;
    const absolute = resolve(root, sourcePath);
    const inside = relative(root, absolute);
    assert.ok(inside && !inside.startsWith('..') && !isAbsolute(inside),
      'source fixture path escapes project');
    const size = statSync(absolute).size;
    assert.ok(size <= maxFileBytes, 'fixture exceeds authoring read bound');
    bytes += size;
    assert.ok(bytes <= maxAggregateBytes, 'fixture exceeds aggregate read bound');
    const text = readFileSync(absolute, 'utf8');
    assert.equal(Buffer.byteLength(text), size, 'not a complete UTF-8 source');
    return text;
  }
  const manifest = JSON.parse(read(destination + 'installation-manifest.json'));
  const matrix = JSON.parse(read(destination + 'requirements.json'));
  const backlog = JSON.parse(read(destination + 'backlog.json'));
  for (const input of manifest.inputBindings) {
    if (input.availability !== 'missing') texts[input.path] = read(input.path);
  }
  texts[manifest.native.primary.plan] = read(manifest.native.primary.plan);
  texts[manifest.native.verifier.authoritativePlan] = read(manifest.native.verifier.authoritativePlan);
  return { manifest, matrix, backlog, texts };
}

test('complete actual source proposal preserves outcomes and defers runtime', () => {
  assert.deepEqual(validateSourceProposal(fixture()), {
    sourceProposal: 'structurally-consistent',
    runtime: 'NOT_RUN',
    authorityGranted: false,
    independentAcceptance: false,
  });
});

// Each case first validates the same unmutated positive. A targeted exact error
// message, rather than any throw, prevents an already-invalid fixture from
// satisfying an unrelated negative.
function mutation(name, expectedReason, change) {
  test(name, () => {
    const positive = fixture();
    validateSourceProposal(positive);
    const changed = structuredClone(positive);
    change(changed);
    assert.throws(() => validateSourceProposal(changed),
      error => error instanceof Error && error.message === expectedReason);
  });
}

mutation('omitted C01 permanent identity outcome', 'RETAINED_OUTCOME', f => {
  f.matrix.rows = f.matrix.rows.filter(r => r.id !== 'C01');
});
mutation('non-reuse obligation cannot be weakened while keeping C01', 'RETAINED_OUTCOME', f => {
  f.matrix.rows[0].fixedExpectedOutcome =
    'Transactional permanent local IDs, namespace/tombstones';
});
mutation('a missing complete verifier payload is not a metadata match', 'PAYLOAD_MISSING', f => {
  f.backlog.pairs[3].verifier = null;
});
mutation('one omitted byte cannot pass as a complete preserved payload',
  'PAYLOAD_TRUNCATED_OR_CHANGED', f => {
    const path = f.backlog.pairs[5].verifier.path;
    f.texts[path] = f.texts[path].slice(0, -1);
  });
mutation('v4 cannot become a normative dependency', 'CORE_NORMATIVE_DEPENDENCY', f => {
  f.manifest.contract.normativeSources.push('.agents/skills/failure-gate-v4/SKILL.md');
});
mutation('forged adoption is not inferred from an installed definition', 'BORROWED_AUTHORITY', f => {
  f.manifest.authority.adoption = 'APPROVED';
  f.manifest.authority.adoptionReceipt = 'agent-written-approved-flag';
});
mutation('old bootstrap receipt is not current Core launch permission', 'BORROWED_AUTHORITY', f => {
  f.manifest.authority.bootstrapGrant = 'failure-gate-bootstrap-approval.json';
});
mutation('imported historical PASS cannot establish current acceptance', 'HISTORICAL_PASS', f => {
  f.manifest.historicalEvidenceAcceptedAsCurrent = true;
});
mutation('reclaim-dependent integration cannot disappear from allocation', 'HIDDEN_DEPENDENCY', f => {
  f.manifest.dependencies = f.manifest.dependencies.filter(d => d.id !== 'port-authority-provider');
});
mutation('unavailable remote dependency cannot be marked N/A', 'HIDDEN_DEPENDENCY', f => {
  f.manifest.dependencies.find(d => d.id === 'remote-boundary').state = 'N/A';
});
mutation('required unavailable capability must retain a responsible owner',
  'CAPABILITY_OWNER_ACTION', f => {
    f.matrix.rows.find(r => r.id === 'C07').owner = '';
  });
mutation('required capability must retain the exact next action',
  'CAPABILITY_OWNER_ACTION', f => {
    f.matrix.rows.find(r => r.id === 'C15').nextAction = '';
  });
mutation('source review is never runtime PASS', 'SOURCE_IS_NOT_RUNTIME', f => {
  f.manifest.runtime = 'PASS';
});
mutation('source review is never ordinary cutover PASS', 'SOURCE_IS_NOT_RUNTIME', f => {
  f.manifest.cutover = 'PASS';
});
mutation('one runtime row cannot be discharged by source availability',
  'SOURCE_IS_NOT_RUNTIME', f => {
    f.matrix.rows.find(r => r.id === 'C13').assessment = 'verified';
  });
mutation('native lifecycle cannot substitute an invented verifier', 'VERIFIER_READINESS', f => {
  f.manifest.native.verifier.ref = '#invented';
});
mutation('current verifier requires its actual predecessor', 'VERIFIER_READINESS', f => {
  f.manifest.native.verifier.dependency = '#166';
});
mutation('missing actual persisted verifier is not a draft binding', 'VERIFIER_PAYLOAD_BINDING', f => {
  delete f.texts[f.manifest.native.verifier.authoritativePlan];
});
mutation('truncated actual persisted verifier is not complete', 'VERIFIER_PAYLOAD_BINDING', f => {
  const path = f.manifest.native.verifier.authoritativePlan;
  f.texts[path] = f.texts[path].slice(0, -1);
});
mutation('source acceptance requires separately bound review evidence', 'SOURCE_ACCEPTANCE_EVIDENCE', f => {
  f.manifest.sourceAcceptance = 'VERIFIED_SOURCE_ONLY';
});
mutation('stale prior Core binding cannot establish current source acceptance',
  'CURRENT_SOURCE_ACCEPTANCE_BINDING', f => {
    f.manifest.currentSourceReview.currentCoreSha256 =
      f.manifest.historicalSourceAcceptance.coreSha256;
  });
mutation('a Pair 02 MERGED label cannot substitute for a review decision',
  'PAIR02_ACCEPTANCE_RECEIPT', f => {
    f.manifest.pair02Verifier.freshIndependentAcceptance.decision = 'ACCEPTED';
  });
mutation('a reconciliation status label cannot substitute for its non-author receipt',
  'FINAL_RECONCILIATION_REVIEW', f => {
    f.manifest.currentSourceReconciliation.finalReconciliationReview.status =
      'VERIFIED_SOURCE_ONLY';
  });
mutation('a Pair 02 snapshot bound to the old Core is not current acceptance',
  'PAIR02_ACCEPTANCE_RECEIPT', f => {
    f.manifest.pair02Verifier.freshIndependentAcceptance.currentFinalSnapshot =
      'pair-02-verifier-final-snapshot.json';
  });
mutation('Pair 02 matrix rows cannot retain a stale pending-acceptance claim',
  'PAIR02_CURRENT_MATRIX', f => {
    f.matrix.rows.find(r => r.id === 'C01').pair02Source.status =
      'AUTHORED_PENDING_INDEPENDENT_SOURCE_ACCEPTANCE';
  });
mutation('Pair 02 fixed-criteria matrix cannot claim independent acceptance pending',
  'PAIR02_CURRENT_MATRIX', f => {
    f.matrix.pair02Foundation.fixedRows[0].independent = 'PENDING';
  });
mutation('Pair 03 remains blocked without separate bootstrap prerequisites',
  'PAIR03_ADMISSION', f => {
    f.manifest.pair03Eligibility.eligible = true;
    f.backlog.pairs[2].eligibility.eligible = true;
  });
mutation('06-I cannot silently perform the transition', 'STAGE_ORDER_OR_ADVANCEMENT', f => {
  f.backlog.pairs[5].stage = '06-I ordinary cutover';
});
mutation('canonical current inputs cannot drift behind matching labels', 'CORE_SOURCE_BINDING', f => {
  f.texts['.agents/skills/failure-gate-core/SKILL.md'] += '\n';
});
