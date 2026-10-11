# Fresh independent verifier delivery locator

The original entries below describe the primary delivery. Fresh current native
mapping, actual delivery access, before-repair gaps and resolved allocations are
in [verification.md](verification.md), [verification-binding.json](verification-binding.json),
[verification-host-inventory.md](verification-host-inventory.md) and
[verification-ledger.json](verification-ledger.json).
The complete native entry/gate readbacks and raw source hashes remain accessible
beside this index. [verification-snapshot.sha256](verification-snapshot.sha256)
binds repaired inputs separately from the original delivery snapshot.
No runtime evidence, approval or independent post-repair acceptance is supplied
by this locator. Independent disposition remains pending the actual host review.

# Fresh Piece 01 evidence index

This is the **single locator index for this delivery**, not an authorization
registry or replacement for the historical runtime index. Tracked source
evidence is readable directly from the repository; every required path is
outside `.local/`. Immutable baseline locators and delivered byte bindings are
in `source-manifest.json` and `delivery-snapshot.sha256`.

## Delivered records

| Path relative to this directory | Availability | Meaning / safe access |
|---|---|---|
| `installer-handoff.md` | present | Fixed primary delivery report; direct text read |
| `discovery-report.md` | present | Actual source-stage results, raw denial mapping, before-repair gaps |
| `source-manifest.json` | present | Immutable canonical/host/original/native source bindings and closure edges |
| `requirement-ledger.md`, `requirement-ledger.json`, `ledger/source-01.json` through `source-28.json` | present | Complete exact clause/case records, owning pieces/roles/methods; no execution pass |
| `capability-manifest.json` | present | Present/missing/unavailable/unknown discovery states and exact owner/action/gate |
| `policy-caller-inventory.md` | present | Actual caller strings, transitive source branches, coverage and writer boundaries |
| `installation-proposal.md` | present | Exact missing inputs, proposed admission, named gates; authorizes nothing |
| `native-primary-plan.md`, `native-primary-readback.json` | present | Full actual native plan/record and selected board/query readback, not approval/finalization |
| `native-primary-closeout-readback.json` | present | Fresh full primary read immediately before source closeout, unchanged full text; no attachment or native mutation |
| `delivery-binding.json` | present | Fresh task/stage identity, explicit absence of grants/inheritance/advancement |
| `delivery-readback.json` | present | Full delivered-shard readback metadata, 1,961 actual retained source units; not guard execution or independent disposition |
| `delivery-snapshot.sha256` | present | Delivered raw byte bindings; index excludes its own digest to avoid self-reference |
| `../../../../scripts/test/failure-gate-reimplementation-source.test.mjs` | present source | From this directory, repository guard is `scripts/test/failure-gate-reimplementation-source.test.mjs`; direct source read ONLY now; fixture NOT_RUN |

The relative guard link above is a textual repository locator; the authoritative
workspace-relative guard path is the explicit one in `delivery-binding.json`.

## Runtime/history locators — not opened in this task

Historical `docs/validation/failure-gate-evidence-index.md` remains the runtime
locator. Its claims/results are history, not this generation's proof.

| Capability | Source-described locator | Fresh availability / safe access restriction |
|---|---|---|
| Allocator/namespace/task/decision/repair/run index | `.failure-gate/coordinator.sqlite3` | unknown integrity/current contents. No opening, copying, importing or initialization here. Only actual separately approved bounded inspection route later. |
| Durable events | `.failure-gate/events/<event UUID>.json`, SQLite sequence index | unknown current contents/lineage. Do not treat absent sidecar as stop/health acknowledgement. |
| Raw step/capture/snapshot records | `.failure-gate/runs/<run UUID>/<step>/raw.log` plus recorded payload | unknown current evidence. Raw reports must remain at original source with access/privacy bounds; no fresh tested run exists. |
| Historical bootstrap/continuation/rechecks | Historical index's exact named episodes/approval files | historical locators only; no allowance, acceptance or recovery inheritance. Current original incidents remain untouched/unobserved. |
| Catalog/corroboration | No fresh authentic catalog/decision supplied | unknown current availability; historical description says never_collected. No ignore authority. |
| Backups/isolated restoration | Source `Store.checkpoint` / `restore_fenced` | never_collected for this fresh operation; actual scope/real format/later-ID proof belongs to 15. Do not merge a live binary store. |
| Fresh scoped approval/grant/accounting | No supplied authoritative source for this operation | never_collected; limits/consumed/remaining UNESTABLISHED. Tool timeouts/code ceilings not grants. |
| Protected reclaim providers | PA `scripts/host-capabilities.mjs` | unavailable in inspected source; real provider existence elsewhere unknown. Runtime NOT_RUN; dependent action blocked17. |
| Installed writer/outer-supervisor proof | Source wrappers and watchdog files | present source, unknown installed proof. Editor/Agent/merge/external writers and remote descendants are blind spots. |
| Independent caller/remote/platform telemetry | Actual package/workflow configuration | present source; actual executions never_collected here; remote/other caller coverage unknown. |
| Sanitized export/health/retention | Source Gate health/export and historical index | present source, actual fresh result never_collected. Read-only health/export cannot authorize dispatch or prune history. |
| Native verifier/independent disposition | Original complete `docs/validation/task-plans/failure-gate-reimplementation/fg-r01-v.md` | present draft; actual attachment/finalized key/independent report unavailable. Primary finalization UNESTABLISHED. |

## Absence, retention and invalidation

Allowed evidence availability is present / never_collected / unavailable /
expired / pruned / corrupt / unknown. No expired/pruned/corrupt classification is
invented when the underlying store was not read. Loss/drift of any input/report/
source/plan invalidates dependent claims; it does not rewrite earlier failures,
acknowledgements, IDs or approvals. No pruning, retention jobs, recovery or
automatic history merge is enabled. Restore/reclaim need their distinct scopes.

The discovery custodian delivers tracked text and snapshot to the independent
verifier workspace. Missing paths retain AWAITING_DELIVERY with those paths and
one invocation-driven readback; status/dependency release is not delivery.
No indefinite polling, auto-merge or recursive verifier creation.
