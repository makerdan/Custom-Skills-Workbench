/** Inert source-proposal boundary. Authored in Pair 01; NOT_RUN.
 * This checks documents/bytes, never grants operational authority or runtime PASS. */
import { createHash } from 'node:crypto';

const EXPECTED = {
  "rows": [
    {
      "id": "C01",
      "fixedExpectedOutcome": "Transactional permanent local IDs, namespace/tombstones and restore non-reuse",
      "nextGate": "02 source; 03 actual allocation; 05 restore",
      "coreSections": "3, 8",
      "coreRetainedOutcome": "Transactional unique permanent local IDs, namespaces, tombstones and restore non-reuse"
    },
    {
      "id": "C02",
      "fixedExpectedOutcome": "One authoritative task and authorized registered tier; suspended/terminal deny all",
      "nextGate": "02 model; 04 installed behavior",
      "coreSections": "3, 4",
      "coreRetainedOutcome": "One authoritative task record and one authorized registered tier; suspended/terminal tasks deny all"
    },
    {
      "id": "C03",
      "fixedExpectedOutcome": "Exact task/plan/decision/version/digest/tier/parameter/policy bindings; actual run snapshots separate",
      "nextGate": "02 model; 04 decisions/runs",
      "coreSections": "3, 4, 5",
      "coreRetainedOutcome": "Exact plan/decision/version/digest/tier/parameter/policy bindings; separate actual run snapshots"
    },
    {
      "id": "C04",
      "fixedExpectedOutcome": "Genuine supported approval or approved deterministic policy, current decisions and atomic audit",
      "nextGate": "01 discovery; 04 installed approval",
      "coreSections": "3, 5",
      "coreRetainedOutcome": "Authentic supported approval or approved deterministic policy; current decisions and atomic audit"
    },
    {
      "id": "C05",
      "fixedExpectedOutcome": "Coverage-preserving registered checks and separate bounded draft guards; no arbitrary tiers/all-tier sweeps",
      "nextGate": "04",
      "coreSections": "3, 4",
      "coreRetainedOutcome": "Coverage-preserving registered checks and separate bounded pre-activation guards; no arbitrary tiers or all-tier sweeps"
    },
    {
      "id": "C06",
      "fixedExpectedOutcome": "Independently approved finite whole-entry/attempt/resource bounds; original retained consumption/deadlines",
      "nextGate": "02 source; 03 bootstrap; 04–05 integration",
      "coreSections": "4",
      "coreRetainedOutcome": "Independently approved finite whole-entry, attempt/resource bounds and retained consumption/deadlines"
    },
    {
      "id": "C07",
      "fixedExpectedOutcome": "Independent whole-entry supervisor, registration before dispatch, stall and owner/supervisor-loss coverage",
      "nextGate": "02 source; 03 actual proof",
      "coreSections": "4, 9",
      "coreRetainedOutcome": "Independent whole-entry supervisor and pre-dispatch registration covering stalls and owner/supervisor loss"
    },
    {
      "id": "C08",
      "fixedExpectedOutcome": "Exact transitive owned-child containment and bounded cleanup; uncertainty retains exclusion",
      "nextGate": "02 source; 03–05 actual proof",
      "coreSections": "4, 8",
      "coreRetainedOutcome": "Exact transitive owned-child containment and bounded cleanup; uncertainty retains exclusion"
    },
    {
      "id": "C09",
      "fixedExpectedOutcome": "Valid configuration/bounded reads, actual input/environment identity, complete native raw results; incomplete/late-zero rejects",
      "nextGate": "03 capture; 04 adapters",
      "coreSections": "4, 5",
      "coreRetainedOutcome": "Valid configuration/bounded reads, actual inputs/environment and complete native raw results; incomplete/late-zero rejects"
    },
    {
      "id": "C10",
      "fixedExpectedOutcome": "Atomic single-flight, queued revalidation, cross-task resources and child-aware release",
      "nextGate": "02 source; 03–04 installed races",
      "coreSections": "4",
      "coreRetainedOutcome": "Atomic single-flight, queued revalidation, cross-task resource exclusion and child-aware release"
    },
    {
      "id": "C11",
      "fixedExpectedOutcome": "Durable indexed decision/intent/confirmed-start/finish/denial/uncertainty evidence and bounded lookup",
      "nextGate": "03–05",
      "coreSections": "5",
      "coreRetainedOutcome": "Minimal durable indexed decision/intent/confirmed-start/finish/denial/uncertainty evidence and bounded lookup"
    },
    {
      "id": "C12",
      "fixedExpectedOutcome": "Retain raw failures and repair obligations; no ignored/provenance/flaky acceptance or lucky-retry erasure",
      "nextGate": "04–05",
      "coreSections": "6",
      "coreRetainedOutcome": "Raw failures and repair obligations retained; no ignores, provenance/flaky acceptance or lucky-retry erasure"
    },
    {
      "id": "C13",
      "fixedExpectedOutcome": "Current checked post-edit results and effective installed final-writer race proof",
      "nextGate": "05",
      "coreSections": "6, 9",
      "coreRetainedOutcome": "Current checked post-edit evidence and effective installed final-writer race proof"
    },
    {
      "id": "C14",
      "fixedExpectedOutcome": "Separate authentic owner-direction closure; unchanged assessments/repairs, safe permission release and mode-aware readers",
      "nextGate": "05",
      "coreSections": "7",
      "coreRetainedOutcome": "Separate authentic owner-direction closure, unchanged assessments/repairs and mode-aware readers"
    },
    {
      "id": "C15",
      "fixedExpectedOutcome": "Durable restart and actual authorized isolated host-format restore, post-backup IDs and old-writer fencing",
      "nextGate": "02 source; 05 actual drill",
      "coreSections": "8, 9",
      "coreRetainedOutcome": "Durable restart and actual isolated host-format restore with post-backup IDs and old-writer fencing"
    },
    {
      "id": "C16",
      "fixedExpectedOutcome": "Separately authorized exact bounded retained-error recovery and durable acknowledgement; no resets/uncertain replacement",
      "nextGate": "02 source; 03/05 actual proof",
      "coreSections": "8",
      "coreRetainedOutcome": "Separately authorized exact bounded retained-error recovery and durable acknowledgement; no resets or uncertain replacement"
    },
    {
      "id": "C17",
      "fixedExpectedOutcome": "Genuine independent callers retain authority, commands, coverage and reports; not checked evidence or arbitrary-writer attestation",
      "nextGate": "01 inventory; 04–06 actual integration",
      "coreSections": "1, 4, 6, 9",
      "coreRetainedOutcome": "Genuine independent callers, coverage/reports/authority preserved; no checked evidence or arbitrary-writer attestation"
    },
    {
      "id": "C18",
      "fixedExpectedOutcome": "Complete finalized payload/readbacks, actual dependency/delivery, uncertain-write reconciliation and independent post-repair acceptance",
      "nextGate": "All pairs",
      "coreSections": "9",
      "coreRetainedOutcome": "Complete finalized payloads, independently checked dependencies/delivery, unknown-write reconciliation and fresh post-repair acceptance before advancement"
    },
    {
      "id": "C19",
      "fixedExpectedOutcome": "Singular separately authorized cutover only after retained-scope proof; no competing authority/platform-completion dependency",
      "nextGate": "06",
      "coreSections": "1, 2, 9",
      "coreRetainedOutcome": "Singular separately authorized ordinary cutover after full retained-scope proof; no competing authority or platform-completion dependency"
    },
    {
      "id": "C20",
      "fixedExpectedOutcome": "Explicit adoption/version and source reconciliation, historical record/grant preservation and only affected binding renewals",
      "nextGate": "01; 06 final recheck",
      "coreSections": "1, 2, 3",
      "coreRetainedOutcome": "Explicit adopted profile/version and source reconciliation; historical records/grants preserved, only affected bindings/evidence renewed"
    }
  ],
  "stages": [
    "Discovery/inert source",
    "Inert foundations",
    "Separately authorized actual bootstrap",
    "Bootstrap integration; no ordinary cutover",
    "Separately bounded completion/recovery/isolated restore",
    "06-I preparation; 06-V independent pre-cutover acceptance, genuine transition decision, independent post-transition acceptance"
  ],
  "payloads": [
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-01-i.md.txt",
      "bytes": 12894,
      "sha256": "677cf2eae7ce0a2724177ab3bdb616702465886b620a8449ac028cf0437467d1",
      "member": "failure-gate-core6/tasks/core6-01-i.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-01-v.md.txt",
      "bytes": 14817,
      "sha256": "d29dd35c18f74112adf2e33bafa7956e845a5b39756e30ff507badba9dbd3e09",
      "member": "failure-gate-core6/tasks/core6-01-v.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-02-i.md.txt",
      "bytes": 13416,
      "sha256": "c2b1cf656a66e894b2763419467a2bf22a94d976ebe3a6efe1d24e4d5ba43f0d",
      "member": "failure-gate-core6/tasks/core6-02-i.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-02-v.md.txt",
      "bytes": 15369,
      "sha256": "8da3f67f15f82adbc9566f026728ddf34038b386334305ce803dcac3fc0e7336",
      "member": "failure-gate-core6/tasks/core6-02-v.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-03-i.md.txt",
      "bytes": 13514,
      "sha256": "b2ab34ee15b5976ceffe6a69e47877b377447e58637362e40fdb27a8fff5a7a8",
      "member": "failure-gate-core6/tasks/core6-03-i.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-03-v.md.txt",
      "bytes": 15467,
      "sha256": "36f98ad4745958b9108a5e4cde768c699c744da7958edd18d411a5f6e84be716",
      "member": "failure-gate-core6/tasks/core6-03-v.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-04-i.md.txt",
      "bytes": 14041,
      "sha256": "a61cfc4f98030ada755bb0438bb4e7a3f31b61431b0cb3ed42ac9d824ff20190",
      "member": "failure-gate-core6/tasks/core6-04-i.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-04-v.md.txt",
      "bytes": 15994,
      "sha256": "7e2729c23d57b61bc1636d75d7f4d908b605e89d5fbbfbf9757545ea7eaede4e",
      "member": "failure-gate-core6/tasks/core6-04-v.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-05-i.md.txt",
      "bytes": 14030,
      "sha256": "ecf3daa7abce56196c5cab0fd6d455f40c7a4bb8c19842ed9ebee98a2d4fc0b8",
      "member": "failure-gate-core6/tasks/core6-05-i.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-05-v.md.txt",
      "bytes": 15983,
      "sha256": "20357d190350bd0400af6113055403721209a66b43ef5de8ccb563bb6721e073",
      "member": "failure-gate-core6/tasks/core6-05-v.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-06-i.md.txt",
      "bytes": 14071,
      "sha256": "d32b471b7449860b0ad2f5002e3a89df64461170a13a364f265178c40d70248c",
      "member": "failure-gate-core6/tasks/core6-06-i.md"
    },
    {
      "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/tasks/core6-06-v.md.txt",
      "bytes": 16988,
      "sha256": "4f34c15df53d5f40d8353e9d64c455ff76405cf080e509b4bbd4e86214a816b1",
      "member": "failure-gate-core6/tasks/core6-06-v.md"
    }
  ],
  "exclusions": [
    "baseline ignores/catalogs",
    "provenance/flakiness/auxiliary diagnostic dispatch",
    "pre-existing or unrelated process reclaim",
    "portable evidence export/import",
    "automatic progression/pruning",
    "remote/distributed dispatch"
  ],
  "coreHash": "ac545015b1f54686c9dd2ac9776d5f38b3ba31dc1d3c378f453f11fbf29b8322",
  "historicalCoreHash": "712559320ce2234d6c7954ca12dca173e618089becf83901f9d15cd572c2aac4",
  "primaryHash": "35359b85bd50546c468e87bcc9221b58e10919e2f6888e37a3f7df5e19f90adf"
};

const SOURCE_INPUTS = [
  {
    "path": ".agents/skills/failure-gate-core/SKILL.md",
    "bytes": 28256,
    "sha256": "ac545015b1f54686c9dd2ac9776d5f38b3ba31dc1d3c378f453f11fbf29b8322"
  },
  {
    "path": ".agents/skills/paired-task-orchestration/SKILL.md",
    "bytes": 21651,
    "sha256": "4969e8a40b2db21c1e2309e55158b682b81f4269fdae62b6d23e1cb86bb8cd0f"
  },
  {
    "path": ".agents/skills/paired-task-orchestration/references/acceptance-and-confirmation.md",
    "bytes": 10666,
    "sha256": "802e160b21502b08eafeffd98bd97c713cf587ca8f058a57cc8e96324bf5c415"
  },
  {
    "path": ".agents/skills/paired-task-orchestration/references/host-hook-contract.md",
    "bytes": 10464,
    "sha256": "bfd9cce8553cb1a6a67dbee60b265e2ad4e01a3227050ff261b8d4b39ade3185"
  },
  {
    "path": ".agents/skills/paired-task-orchestration/references/series-state-and-handoff.md",
    "bytes": 12644,
    "sha256": "90a7e8357bdb3dec3a47015336fdc3ae128422f426563c55f559a927d812e4c6"
  },
  {
    "path": ".agents/skills/regression-guard/SKILL.md",
    "bytes": 20467,
    "sha256": "99b8edc59eeac835656b1098402d18b53525163fd763e18f832c6ebda2f91285"
  },
  {
    "path": ".agents/skills/skill-application-router/CHANGELOG.md",
    "bytes": 1725,
    "sha256": "5fdc24c93ff3db13866f6d80e37df10f780be4fa292b5476e4818cf1e6885b51"
  },
  {
    "path": ".agents/skills/skill-application-router/README.md",
    "bytes": 4954,
    "sha256": "873ea815bfbd1d0f88834e0e2c6a5b66b69d39bc21681f21d4bfa51bb1da6a12"
  },
  {
    "path": ".agents/skills/skill-application-router/SKILL.md",
    "bytes": 23381,
    "sha256": "49e3db86b0f5b8c7efba871d7404c40336cb3caf544427a429065b1088f6586f"
  },
  {
    "path": ".agents/skills/skill-application-router/references/custom-skill-commands.md",
    "bytes": 23452,
    "sha256": "b65b8d5ff288b289fc7ab0ca2d11cc9bd45ae7a0cc6d22045d73016208260bd2"
  },
  {
    "path": ".agents/skills/skill-application-router/references/delivery-reconciliation.md",
    "bytes": 11454,
    "sha256": "fd908bd54a3d2db4d25cc6a3f2e6fbdfece0e9276a28e02db48d5dcfdfa3f3ca"
  },
  {
    "path": ".agents/skills/skill-application-router/references/handoff-binding-and-recovery.md",
    "bytes": 13829,
    "sha256": "7e95d74645e0c1184b2ae24488ffd5936237fb6fc1d9596734a3e57bb1fe0ff5"
  },
  {
    "path": ".agents/skills/skill-application-router/references/installation-verification-plan.md",
    "bytes": 23323,
    "sha256": "99bc98079967ed47f8f524c187b9823fc99dddca55d4b61a9220dcbb5b3f8cb9"
  },
  {
    "path": ".agents/skills/skill-application-router/references/router-task-handoff-acceptance.md",
    "bytes": 16089,
    "sha256": "811bc5201d5067a4dc09d74c73880c4798f3407d7955182a923c95b3b897c849"
  },
  {
    "path": ".agents/skills/skill-install-confirmation/SKILL.md",
    "bytes": 15816,
    "sha256": "a613efe2bea3476b8770b665dd9f0b0b440a320f5aae627a79a815ea6cf6b82a"
  },
  {
    "path": ".replit",
    "bytes": 376,
    "sha256": "5b7e1b668f20ccbb1fb44189d3a4fe146d9ac5a84c05b7571fe5e6d8fbc40528"
  },
  {
    "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/complete-six-pair-plan.md.txt",
    "bytes": 195160,
    "sha256": "57a7b13cc19a5ae6d67c3f5b554ddc36bc998d0a12aad3ac733da8aee23e9199"
  },
  {
    "path": "docs/validation/failure-gate-core-migration/inputs/failure-gate-core6/installation-plan.md.txt",
    "bytes": 18451,
    "sha256": "7b0f3791e528e6533f8a7a7843a49f9e7a98b6608663d955d3ec5cdba0b7faa3"
  },
  {
    "path": "docs/validation/failure-gate-core-migration/inputs/owner-migration-instruction.txt",
    "bytes": 9112,
    "sha256": "8050ab1b5310a66e89c8336dd83615cbac90d11eebf218f7f1eb76944c073dd2"
  },
  {
    "path": "docs/validation/failure-gate-reimplementation/piece-01/canonical-orchestration-reconciliation/historical-inputs.json",
    "bytes": 609437,
    "sha256": "9fca3eb813fca26884b7f310e3cc6a68ae293d064d06ed3d9a78e8d6975b5dbe"
  },
  {
    "path": "package.json",
    "bytes": 1092,
    "sha256": "959946dcd0b7bb8139a72a66f189fd079443097c2e38825208a03b88baeabeed"
  },
  {
    "path": "replit.md",
    "bytes": 4867,
    "sha256": "06fa5146701bc8d662ceefb62fbdc667793d3777a491c861be57e992f0ef773a"
  },
  {
    "path": "scripts/package.json",
    "bytes": 367,
    "sha256": "4699bc7ea87558f3efbe3726180b41dd85311d3b47f4711e0663f565ee65a174"
  },
  {
    "path": "scripts/post-merge.sh",
    "bytes": 151,
    "sha256": "fcab762be8addc1cff99ca3745b023103e807dde3d68914056c91d7a94579b25"
  },
  {
    "path": "scripts/failure_gate/core6/README.md",
    "bytes": 7470,
    "sha256": "bc6f1e4492b8957e2663630c751c8d84bb133a7f1c7e8e31d13850cae720cea4"
  },
  {
    "path": "scripts/failure_gate/core6/__init__.py",
    "bytes": 80,
    "sha256": "0064658ae1510fc4110377fcf14222d5ef05362215182297a0813fce7ecb481c"
  },
  {
    "path": "scripts/failure_gate/core6/capture.py",
    "bytes": 1939,
    "sha256": "a29d7c35e1df6cad043008e120f44ca1ebaa526e4d4f4bb59ea70d856beae774"
  },
  {
    "path": "scripts/failure_gate/core6/migration.py",
    "bytes": 19843,
    "sha256": "17c38ba0bd09d96804041f4166c0ced960ef3dacc67d6af3827a748277224c0d"
  },
  {
    "path": "scripts/failure_gate/core6/model.py",
    "bytes": 8864,
    "sha256": "a860972409e327b28450278b789f2786fef97a24d22a2aa21033ce01c02a83ef"
  },
  {
    "path": "scripts/failure_gate/core6/provider.py",
    "bytes": 5710,
    "sha256": "f71ebf5cb21bfe7f77a415b370cd5eb8bc76823752f5ce088efd332e52e358e2"
  },
  {
    "path": "scripts/failure_gate/core6/schema.sql",
    "bytes": 8894,
    "sha256": "de2a4da259f76e1257f6bab16e21038c3940da1c52ce5b4360840e5e7ccd3d60"
  },
  {
    "path": "scripts/failure_gate/core6/store.py",
    "bytes": 25594,
    "sha256": "7a574172ac374bb8b59a92022854a3eb13c9c0cfb06deead225389168fefe829"
  },
  {
    "path": "scripts/failure_gate/core6/tests_foundation.py",
    "bytes": 40067,
    "sha256": "11159c56c6ad8f34c38364affc7ed84acab8cc9464ea1f5f9673202dd194adac"
  },
  {
    "path": "docs/validation/task-plans/failure-gate-core6/core6-02-i.md",
    "bytes": 22114,
    "sha256": "fb57d5cecbf690794ea0fd3e627c1050265741649e66987cfcec64e84677b8ce"
  },
  {
    "path": "docs/validation/task-plans/failure-gate-core6/core6-02-v.md",
    "bytes": 25310,
    "sha256": "45121eadd004e3b8c3e822e6a7768e0ead0d0b5f4a1e989c0ce03b5c94333f8b"
  },
  {
    "path": "docs/validation/task-plans/failure-gate-core-definition-update/primary.md",
    "bytes": 58004,
    "sha256": "cf63c37c36015c980b04038a6beb4859b7a3380c1e212f732824ee75dbf3c4ab"
  },
  {
    "path": "docs/validation/task-plans/failure-gate-core-definition-update/confirmation.md",
    "bytes": 8804,
    "sha256": "dbdbf5b5c5249f220e6c72abe78cff57ea7ce36b861b9b9115e41558b020a701"
  },
  {
    "path": "docs/validation/failure-gate-core6/README.md",
    "bytes": 10353,
    "sha256": "70bf91aa56347baf139255bd8ed090aac3ec94e73e409df0ab8196c0c1695a20"
  },
  {
    "path": "docs/validation/failure-gate-core6/pair-02-acceptance.md",
    "bytes": 24353,
    "sha256": "43c67eafde4487b619ab8304f0026a27cb944dea7ae5fd399bff7e28f26cc566"
  },
  {
    "path": "docs/validation/failure-gate-core6/source-acceptance-reconciliation.md",
    "bytes": 7395,
    "sha256": "36d74d1169c71b36924fbee9612a21563b424336bcd09e09e64559e6830d1c99"
  },
  {
    "path": "docs/validation/failure-gate-core6/source-acceptance-reconciliation-gaps.md",
    "bytes": 3734,
    "sha256": "261abcde3d3e4a357d5833eb7e6aa482fbf74166eb57a09298681434bd5750b5"
  }
];
const SOURCE_CRITERIA = [
  {
    "criterion": "Current discovery",
    "fixedExpectedOutcome": "Project and sources are accurately bound; unrelated historical evidence retained",
    "requiredProof": "Actual readbacks and current/frozen differences; no invented namespace or current-store state"
  },
  {
    "criterion": "Fixed standalone contract",
    "fixedExpectedOutcome": "All C01-C20 outcomes remain covered; full-v4 exclusions expressly visible",
    "requiredProof": "Source-to-requirement matrix plus profile proposal; omission of Task ID non-reuse must reject"
  },
  {
    "criterion": "Authentic authority",
    "fixedExpectedOutcome": "Real adoption status and routes distinguished from proposals",
    "requiredProof": "Actual decision reference if present; missing adoption/approval remains pending, not approved"
  },
  {
    "criterion": "Dependency exclusions",
    "fixedExpectedOutcome": "No retained route silently requires deferred reclaim or remote dispatch",
    "requiredProof": "Actual alias/consumer graph and scoped remediation proposal; unavailable provider alone never N/A"
  },
  {
    "criterion": "Source-stage exit",
    "fixedExpectedOutcome": "Accurate complete proposal may accept as source/discovery; no runtime readiness",
    "requiredProof": "Inert guard source and independent current-source assessment; later authority blockers have named owner/action"
  }
];

export const sha256 = text => createHash('sha256').update(text).digest('hex');
const VERIFIER_PLAN = 'docs/validation/task-plans/failure-gate-core6/core6-01-v.md';
const VERIFIER_HASH = 'b4dd09530b335562f3f71b7a5c2868589bc57c0299ae0e5693c3c6d4fdff964b';
const deny = reason => { throw new Error(reason); };
const requireValue = (condition, reason) => { if (!condition) deny(reason); };

export function validateSourceProposal({ manifest, matrix, backlog, texts }) {
  requireValue(manifest.project.root === '/home/runner/workspace' &&
    manifest.project.origin === 'https://github.com/makerdan/Custom-Skills-Workbench',
    'PROJECT_BINDING');
  requireValue(manifest.stage === 'discovery-inert-source' &&
    matrix.stage === manifest.stage, 'SOURCE_STAGE');
  requireValue(JSON.stringify(manifest.contract.normativeSources) ===
    JSON.stringify(['.agents/skills/failure-gate-core/SKILL.md']),
    'CORE_NORMATIVE_DEPENDENCY');
  requireValue(manifest.contract.sha256 === EXPECTED.coreHash &&
    sha256(texts['.agents/skills/failure-gate-core/SKILL.md']) === EXPECTED.coreHash,
    'CORE_SOURCE_BINDING');
  requireValue(manifest.contract.frozenPlanningSha256 === EXPECTED.historicalCoreHash,
    'FROZEN_PLANNING_IDENTITY');
  requireValue(EXPECTED.exclusions.every(x => manifest.excludedCapabilities.includes(x)),
    'EXCLUDED_SCOPE');
  requireValue(matrix.rows.length === EXPECTED.rows.length, 'RETAINED_OUTCOME');
  for (const expected of EXPECTED.rows) {
    const matches = matrix.rows.filter(r => r.id === expected.id);
    requireValue(matches.length === 1, 'RETAINED_OUTCOME');
    const row = matches[0];
    requireValue(Object.entries(expected).every(([k, v]) => row[k] === v),
      'RETAINED_OUTCOME');
    requireValue(['present', 'missing', 'unavailable'].includes(row.capability),
      'CAPABILITY_AVAILABILITY');
    requireValue(row.assessment === 'blocked' && row.runtimeOutcome === 'NOT_RUN',
      'SOURCE_IS_NOT_RUNTIME');
    requireValue(Boolean(row.owner?.trim()) && Boolean(row.nextAction?.trim()) &&
      Boolean(row.binding) && Boolean(row.evidenceRef), 'CAPABILITY_OWNER_ACTION');
  }
  const authority = manifest.authority;
  requireValue(authority.governance === 'UNKNOWN' && authority.adoption === 'PENDING' &&
    authority.adoptionReceipt === null && authority.bootstrapGrant === null &&
    authority.cutoverGrant === null && authority.localId === null &&
    authority.tier === null && authority.policy === 'PROPOSED_ONLY' &&
    authority.limits === 'UNESTABLISHED' && authority.admittedGraph === 'NONE',
    'BORROWED_AUTHORITY');
  requireValue(manifest.historicalEvidenceAcceptedAsCurrent === false, 'HISTORICAL_PASS');
  requireValue(manifest.runtime === 'NOT_RUN' && manifest.cutover === 'NOT_RUN' &&
    matrix.runtime === 'NOT_RUN', 'SOURCE_IS_NOT_RUNTIME');
  const currentReview = manifest.currentSourceReview;
  if (manifest.sourceAcceptance === 'VERIFIED_SOURCE_ONLY') {
    const pair01Review = currentReview?.pairs?.['01'];
    const pair02Review = currentReview?.pairs?.['02'];
    const hasCurrentSnapshot = review => {
      const snapshot = review?.reviewedSnapshot;
      const pin = manifest.inputBindings.find(input => input.path === snapshot?.path);
      return typeof snapshot?.path === 'string' && snapshot.path.length > 0 &&
        typeof snapshot.sha256 === 'string' && snapshot.sha256.length === 64 &&
        snapshot.coreSha256 === EXPECTED.coreHash && pin?.sha256 === snapshot.sha256 &&
        typeof texts[snapshot.path] === 'string' &&
        Buffer.byteLength(texts[snapshot.path]) === pin.bytes &&
        sha256(texts[snapshot.path]) === snapshot.sha256;
    };
    requireValue(currentReview?.status === 'VERIFIED_SOURCE_ONLY' &&
      currentReview.currentCoreSha256 === EXPECTED.coreHash &&
      pair01Review?.status === 'VERIFIED_SOURCE_ONLY' &&
      pair01Review.currentCoreSha256 === EXPECTED.coreHash &&
      pair01Review.decision === 'ACCEPTED' &&
      typeof pair01Review.decisionRef === 'string' &&
      pair01Review.decisionRef.length > 0 &&
      pair01Review.reviewerIndependent === true &&
      pair01Review.decisionRecordAvailable === true &&
      hasCurrentSnapshot(pair01Review) &&
      pair01Review.fixedCriteria.includes('C01–C20/six-pair obligations') &&
      pair02Review?.status === 'VERIFIED_SOURCE_ONLY' &&
      pair02Review.currentCoreSha256 === EXPECTED.coreHash &&
      pair02Review.decision === 'ACCEPTED' &&
      typeof pair02Review.decisionRef === 'string' &&
      pair02Review.decisionRef.length > 0 &&
      pair02Review.reviewerIndependent === true &&
      pair02Review.decisionRecordAvailable === true &&
      hasCurrentSnapshot(pair02Review) &&
      JSON.stringify(pair02Review.fixedCriteria) === JSON.stringify(
        ['C01', 'C02', 'C03', 'C06', 'C07', 'C08', 'C10', 'C15', 'C16', 'C18',
          'SOURCE_ONLY_EXIT']) &&
      matrix.sourceAssessment === 'VERIFIED_SOURCE_ONLY' &&
      matrix.sourceCriteria.every(row => row.assessment === 'verified') &&
      backlog.pairs[0].stageAcceptance === 'VERIFIED_SOURCE_ONLY' &&
      backlog.pairs[1].stageAcceptance === 'VERIFIED_SOURCE_ONLY',
      'SOURCE_ACCEPTANCE_EVIDENCE');
  } else {
    requireValue(manifest.sourceAcceptance === 'BLOCKED_CURRENT_BINDING_REVIEW' &&
      currentReview?.status === 'BLOCKED_CURRENT_BINDING_REVIEW' &&
      currentReview.currentCoreSha256 === EXPECTED.coreHash &&
      currentReview.decision === null &&
      currentReview.decisionRecordAvailable === false &&
      currentReview.reviewedSnapshot === null &&
      currentReview.pairs?.['01']?.status === 'BLOCKED_CURRENT_BINDING_REVIEW' &&
      currentReview.pairs['01'].currentCoreSha256 === EXPECTED.coreHash &&
      currentReview.pairs['01'].decision === null &&
      currentReview.pairs['01'].decisionRecordAvailable === false &&
      currentReview.pairs['01'].reviewedSnapshot === null &&
      currentReview.pairs?.['02']?.status ===
        'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE' &&
      currentReview.pairs['02'].currentCoreSha256 === EXPECTED.coreHash &&
      currentReview.pairs['02'].decision === null &&
      currentReview.pairs['02'].decisionRecordAvailable === false &&
      currentReview.pairs['02'].reviewedSnapshot === null &&
      currentReview.pairs['02'].historicalFinalSnapshotCoreSha256 ===
        EXPECTED.historicalCoreHash &&
      manifest.historicalSourceAcceptance?.coreSha256 === EXPECTED.historicalCoreHash &&
      manifest.historicalSourceAcceptance?.status === 'VERIFIED_SOURCE_ONLY' &&
      manifest.sourceReview?.coreSha256 === EXPECTED.historicalCoreHash &&
      manifest.sourceReview?.status === 'VERIFIED_SOURCE_ONLY' &&
      matrix.sourceAssessment === 'BLOCKED_CURRENT_BINDING_REVIEW' &&
      matrix.sourceCriteria.every(row => row.assessment === 'blocked') &&
      backlog.pairs[0].stageAcceptance === 'BLOCKED_CURRENT_BINDING_REVIEW' &&
      backlog.pairs[1].stageAcceptance ===
        'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE',
      'CURRENT_SOURCE_ACCEPTANCE_BINDING');
  }
  const pair02Review = manifest.pair02Verifier.freshIndependentAcceptance;
  const reconciliation = manifest.currentSourceReconciliation;
  const pair02Native = reconciliation.currentNativeReadback;
  const pair02Task = pair02Native.records.find(record => record.ref === '#170');
  const finalReconciliationReview = reconciliation.finalReconciliationReview;
  requireValue(finalReconciliationReview?.status ===
      'BLOCKED_NONAUTHOR_ACCEPTANCE_UNAVAILABLE' &&
    finalReconciliationReview.decision === null &&
    finalReconciliationReview.receiptAvailable === false &&
    finalReconciliationReview.reviewedSnapshot === null &&
    finalReconciliationReview.responsibleRoute ===
      'Independent host completion-review owner' &&
    matrix.sourceAcceptanceReconciliation.finalReconciliationAcceptance ===
      'BLOCKED_NONAUTHOR_ACCEPTANCE_UNAVAILABLE',
    'FINAL_RECONCILIATION_REVIEW');
  requireValue(reconciliation.currentCore.sha256 === EXPECTED.coreHash &&
    reconciliation.pair02.status ===
      'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE' &&
    reconciliation.pair02.reviewDecision === null &&
    reconciliation.pair02.reviewDecisionRecordAvailable === false &&
    reconciliation.pair02.historicalSnapshotCoreSha256 === EXPECTED.historicalCoreHash &&
    reconciliation.pair02.currentFinalSnapshot === null &&
    manifest.pair02Verifier.status ===
      'BLOCKED_STALE_BINDING_AND_REVIEW_RECORD_UNAVAILABLE' &&
    pair02Review?.status === 'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE' &&
    pair02Review.decision === null && pair02Review.receipt === null &&
    pair02Review.decisionRecordAvailable === false &&
    pair02Review.nativeLifecycle === 'MERGED; not source acceptance' &&
    pair02Review.reviewedSnapshotCoreSha256 === EXPECTED.historicalCoreHash &&
    pair02Review.currentCoreSha256 === EXPECTED.coreHash &&
    pair02Review.currentFinalSnapshot === null &&
    pair02Native.reviewDecisionFieldsReturned === false &&
    pair02Task?.state === 'MERGED',
    'PAIR02_ACCEPTANCE_RECEIPT');
  const pair02MatrixRows = matrix.rows.filter(row => row.pair02Source);
  requireValue(pair02MatrixRows.length === 10 && pair02MatrixRows.every(row =>
    row.pair02Source.status ===
      'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE' &&
    row.pair02Source.historicalStatus ===
      'AUTHORED_PENDING_INDEPENDENT_SOURCE_ACCEPTANCE' &&
    row.pair02Source.bindingScope?.includes('not a current final review snapshot') &&
    row.pair02Source.currentReviewNextOwner ===
      'Independent host completion-review owner' &&
    row.pair02Source.currentReviewNextAction?.includes('actual #170 decision') &&
    row.pair02Source.runtime === 'NOT_RUN'), 'PAIR02_CURRENT_MATRIX');
  const pair02FixedRows = manifest.pair02Foundation.fixedRows;
  requireValue(pair02FixedRows.length === 6 && pair02FixedRows.every(row =>
    row.independent ===
      'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE' &&
    row.historicalIndependent === 'PENDING' &&
    row.currentReviewDecision === null &&
    row.currentReviewDecisionAvailable === false &&
    row.currentFinalSnapshot === null &&
    row.bindingScope?.includes('not a current final review snapshot') &&
    row.currentReviewNextOwner === 'Independent host completion-review owner' &&
    row.currentReviewNextAction?.includes('actual #170 decision') &&
    row.runtime === 'NOT_RUN'), 'PAIR02_CURRENT_MATRIX');
  const matrixPair02FixedRows = matrix.pair02Foundation.fixedRows;
  requireValue(matrixPair02FixedRows.length === 6 && matrixPair02FixedRows.every(row =>
    row.independent ===
      'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE' &&
    row.historicalIndependent === 'PENDING' &&
    row.currentReviewDecision === null &&
    row.currentReviewDecisionAvailable === false &&
    row.currentFinalSnapshot === null &&
    row.bindingScope?.includes('not a current final review snapshot') &&
    row.currentReviewNextOwner === 'Independent host completion-review owner' &&
    row.currentReviewNextAction?.includes('actual #170 decision') &&
    row.runtime === 'NOT_RUN'), 'PAIR02_CURRENT_MATRIX');
  const pair03Gate = manifest.pair03Eligibility;
  const pair03BacklogGate = backlog.pairs[2].eligibility;
  requireValue(pair03Gate?.eligible === false && pair03BacklogGate?.eligible === false &&
    pair03Gate.currentPair01SourceAcceptance === 'BLOCKED_CURRENT_BINDING_REVIEW' &&
    pair03Gate.currentPair02SourceAcceptance ===
      'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE' &&
    pair03Gate.separateBootstrapAuthority === 'UNESTABLISHED' &&
    pair03Gate.approvedFiniteBoundsAndRemainingAllowance === 'UNESTABLISHED' &&
    pair03Gate.safeIndependentCarrier === 'UNESTABLISHED' &&
    pair03BacklogGate.separateBootstrapAuthority === 'UNESTABLISHED' &&
    pair03BacklogGate.approvedFiniteBoundsAndRemainingAllowance === 'UNESTABLISHED' &&
    pair03BacklogGate.safeIndependentCarrier === 'UNESTABLISHED',
    'PAIR03_ADMISSION');
  requireValue(manifest.native.primary.ref === '#167' &&
    JSON.stringify(manifest.native.primary.dependsOn) === JSON.stringify(['#166']) &&
    manifest.native.primary.sha256 === EXPECTED.primaryHash &&
    sha256(texts[manifest.native.primary.plan]) === EXPECTED.primaryHash,
    'PRIMARY_PAYLOAD_BINDING');
  // Current complete persisted payload, not the primary's earlier absent-verifier
  // observation or a staged draft. Lifecycle is not an acceptance receipt.
  requireValue(manifest.native.verifier.ref === '#168' &&
    manifest.native.verifier.dependency === '#167' &&
    manifest.native.verifier.authoritativePlan === VERIFIER_PLAN &&
    manifest.native.verifier.sha256 === VERIFIER_HASH &&
    manifest.native.verifier.bytes === 34210 &&
    manifest.native.verifier.persistedCompleteTextCompared === true &&
    Boolean(manifest.native.verifier.owner) && Boolean(manifest.native.verifier.nextAction),
    'VERIFIER_READINESS');
  requireValue(typeof texts[VERIFIER_PLAN] === 'string' &&
    Buffer.byteLength(texts[VERIFIER_PLAN]) === 34210 &&
    sha256(texts[VERIFIER_PLAN]) === VERIFIER_HASH, 'VERIFIER_PAYLOAD_BINDING');
  const dependencyIds = ['legacy-bootstrap-closure', 'legacy-fixture-imports',
    'legacy-reclaim-cli', 'port-authority-provider', 'remote-boundary'];
  for (const id of dependencyIds) {
    requireValue(manifest.dependencies.some(d => d.id === id), 'HIDDEN_DEPENDENCY');
  }
  for (const d of manifest.dependencies) {
    requireValue(d.state === 'BLOCKED_FOR_CORE' && Boolean(d.binding) &&
      Boolean(d.owner?.trim()) && Boolean(d.nextAction?.trim()), 'HIDDEN_DEPENDENCY');
  }
  requireValue(backlog.pairs.length === 6 && backlog.pairs.every((p, i) =>
    p.pair === String(i + 1).padStart(2, '0') && p.stage === EXPECTED.stages[i] &&
    p.nativeVerifier === (i === 0 ? '#168' : null) &&
    p.nativePrimary === (i === 0 ? '#167' : null) &&
    (i === 0 ? p.stageAcceptance === 'BLOCKED_CURRENT_BINDING_REVIEW' &&
        p.historicalStageAcceptance === 'VERIFIED_SOURCE_ONLY' :
      i === 1 ? p.stageAcceptance ===
        'BLOCKED_STALE_FINAL_BINDING_AND_REVIEW_RESULT_UNAVAILABLE' :
        p.stageAcceptance === 'PENDING')), 'STAGE_ORDER_OR_ADVANCEMENT');
  const payloads = backlog.pairs.flatMap(p => [p.primary, p.verifier]);
  for (const expected of EXPECTED.payloads) {
    const matches = payloads.filter(p => p?.path === expected.path);
    requireValue(matches.length === 1, 'PAYLOAD_MISSING');
    const payload = matches[0];
    requireValue(payload.sha256 === expected.sha256 && payload.bytes === expected.bytes &&
      payload.member === expected.member && typeof texts[expected.path] === 'string' &&
      Buffer.byteLength(texts[expected.path]) === expected.bytes &&
      sha256(texts[expected.path]) === expected.sha256, 'PAYLOAD_TRUNCATED_OR_CHANGED');
    requireValue(texts[expected.path].includes('## Fixed acceptance matrix') &&
      texts[expected.path].includes('## Validation') &&
      texts[expected.path].includes('## Regression Guard'), 'PAYLOAD_SCOPE');
  }
  for (const pin of SOURCE_INPUTS) {
    const matches = manifest.inputBindings.filter(p => p.path === pin.path);
    requireValue(matches.length === 1 && matches[0].sha256 === pin.sha256 &&
      matches[0].bytes === pin.bytes, 'INPUT_SOURCE_BINDING');
  }
  requireValue(matrix.sourceCriteria.length === SOURCE_CRITERIA.length &&
    SOURCE_CRITERIA.every(expected => matrix.sourceCriteria.some(row =>
      Object.entries(expected).every(([key, value]) => row[key] === value) &&
       row.assessment === 'blocked' &&
       Boolean(row.owner) && Boolean(row.nextAction))),
    'SOURCE_CRITERIA');
  for (const input of manifest.inputBindings) {
    if (input.availability === 'missing') continue;
    requireValue(typeof texts[input.path] === 'string' &&
      Buffer.byteLength(texts[input.path]) === input.bytes &&
      sha256(texts[input.path]) === input.sha256, 'INPUT_SOURCE_BINDING');
  }
  requireValue(manifest.originalArchiveMemberComparisons.length === 15 &&
    manifest.originalArchiveMemberComparisons.every(p => p.exactMemberBytes === true),
    'ARCHIVE_RETENTION');
  requireValue(manifest.historicalRepair.length === 2 && manifest.historicalRepair.every(p =>
    p.exactImmutableBytes === true && p.actualSha256 === p.declaredSha256),
    'HISTORICAL_REPAIR_BINDING');
  requireValue(manifest.storeObservation.state === 'unavailable' &&
    Boolean(manifest.storeObservation.owner) && Boolean(manifest.storeObservation.nextAction),
    'STORE_OBSERVATION_AUTHORITY');
  return { sourceProposal: 'structurally-consistent', runtime: 'NOT_RUN',
    authorityGranted: false, independentAcceptance: false };
}
