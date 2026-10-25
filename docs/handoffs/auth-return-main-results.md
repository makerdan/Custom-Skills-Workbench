# Authentication return safety — main delivery

## Outcome and actual local identity

**Implementation and validation completed in main; native task status
reconciliation remains.**

This is existing native **#199 — Reject External Auth Return URLs**, not a
replacement task. The owner authorized relocation to Custom Skills Workbench
main, confirmed its isolated executor would remain idle, and expressly authorized
proceeding without the inaccessible isolated handoff.

- Actual main-allocated Gate identity: **FG-00000004**, revision **1**.
- Exactly one bound tier: **test-standard**.
- Coordinator namespace: `d63a3d51-4dea-4a99-9e6a-d01410b7e017`.
- Sealed local plan: `.local/tasks/FG-00000004.unified.json`.
- Complete preparation specification: `docs/validation/task-plans/auth-return-main.json`.
- Successful bound run: `658c7d2b-9ee9-4e18-94f0-513509c50e9b`.
- Supported `unified-complete`: **PASS**, with native authorization observation
  **NOT_OBSERVED**. The owner's actual instruction authorized execution; that
  observation field is not a native authorization verdict.

The complete original native application plan was read and preserved:
SHA-256 `1518798a1bb463d7a7ea02b7f9166187c2415961e17736162ab96a67c656a945`.
The preparation record is `docs/validation/auth-return-main-preparation.md`.
This delivery document is outside the measured preparation inputs; it does
not rewrite the successfully tested snapshot.

## Separate waiver and honest reconciliation limits

**Normal workspace restart/resume behavior remains UNVERIFIED and expressly
owner-waived only for this project, native #199 and its exact approved scope—not
passed or inherited from #197/#198.** Normal provisioning/sealing bound that
independent scope to the actual local identity above. Native #199 is association
metadata, not a Gate identity or independent approval proof.

Before admission, main had a clean working tree, **zero uncertain runs** and
**no #199 admission in its own coordinator**. The existing #197/#198 local
executions were completed and their merged application repairs were intact.

**The isolated handoff, changes and admission records could not be inspected.**
Main's observations do not establish that the isolated environment contains no
changes/records, or that cross-environment reconciliation occurred. The owner
explicitly authorized using main's reconciled records despite that limitation.
The isolated environment remains preserved and must stay idle: no resumption,
merge, overwrite, deletion, ledger copy/reset or historical identity guessing
was performed. No concrete conflicting work, admission or shared-state ownership
was observed during main's execution.

The current canonical contracts, empty baseline catalog, unchanged registered
workload and complete repaired main runner were checked. Existing scoped-seal,
wrong-ID/tier, stale-plan, active-plan propagation and nested writer maintenance
evidence was reused. No gate mechanism changed or additional maintenance run was
needed. Normal admission and the sealed local guard passed before app edits.
No shared-skill amendment, global readiness bypass, workload/budget change,
baseline entry or replacement/reviewer task occurred.

## Application delivery

`artifacts/api-server/src/routes/auth.ts` now uses one origin-aware policy for
all three existing application return consumers:

1. Login's query-decoded `returnTo` cookie.
2. Callback's independently decoded `return_to` cookie.
3. Logout's application `post_logout_redirect_uri`.

The policy retains the established root-relative navigation contract, rejects
slash/backslash authority forms, network-path references and raw C0/C1 controls,
then checks browser-equivalent URL resolution against the request's application
origin. Rejected or malformed values use `/`.

Valid paths, queries, fragments and safe percent-encoded path/query values are
preserved. Percent escapes are not recursively decoded into new delimiters.
Backslashes inside a non-authority path can retain their existing browser
navigation semantics without allowing an origin change.

Logout still redirects to the configured provider endpoint; only its nested
application return URL is constrained. Provider configuration, session
architecture, mobile authentication and forwarded-host/proxy policy are
unchanged. This repair does not claim to validate the independent trust policy
for origin headers.

## Regression Guard requirement-to-delivery mapping

The planned normal guard is delivered in
`artifacts/api-server/test/auth-return.test.ts`: **33 offline regressions**.
The existing API runner builds it as a separate test bundle with provider/auth
boundaries in `test/support/mock-oidc.ts` and `test/support/mock-auth.ts`.
The original API bundle and its dependencies remain unchanged.

| Approved requirement / F-001 recurrence | Actual detecting assertions |
|---|---|
| Decoded slash/backslash and network-path returns cannot escape | Twenty unsafe cases traverse real query parsing, policy, login cookie encoding, callback redirect and logout consumer; final application URLs must resolve to the application origin and `/` |
| Unsafe controls are rejected before browser normalization | Tabs, CR, LF, CRLF, NUL, DEL, embedded controls and a C1 control all produce the safe fallback |
| Callback is not protected solely by login sanitization | Each matrix case injects the original unsanitized value directly into a cookie, then uses the actual cookie parser and callback handler |
| Valid navigation remains intact | Ten valid cases compare final URL hrefs for root/path/query/fragment, Unicode encodings, percent-encoded delimiters/controls and a non-authority backslash path |
| Non-string decoded values cannot bypass policy | Non-string unit cases, duplicate real query values and JSON-decoded cookies fall back safely |
| Login cookie survives legitimate callback round-trip | A real encoded login cookie is passed unchanged through the real callback parser; the resulting browser-equivalent destination retains query and fragment |
| Legitimate provider logout is preserved | Actual logout Location stays on the offline provider endpoint while `post_logout_redirect_uri` resolves to the required safe application destination; session clearing is observed only at the inert boundary |

These tests execute the real Express auth router, query/cookie processing and
redirect encoder using IncomingMessage/ServerResponse objects. Only transport
completion is intercepted; no listening or connected socket is created. The
provider and session/database boundaries are inert, use synthetic hosts, and do
not persist user/session data. Global fetch is additionally blocked in this
separate test worker. No real issuer contact, live session, external exploitation
or production failure injection occurred.

As a detecting negative control, the originally vulnerable slash/backslash value
resolves off-origin under URL semantics; restoring the old prefix-only policy
would fail the matrix's policy/callback/logout origin and fallback assertions.
No unsafe behavior was reintroduced into live resources.

## Actual required validation and target

The complete unchanged registered workload ran through **unified-run** with the
admitted sealed plan and bound test-standard tier. No filters, skipped steps,
substitute maintenance results, tier switching or enlarged limits were used.
The first full run passed; no failed attempt was reclassified or hidden.

| Required check | Observed result |
|---|---|
| `pnpm typecheck` | Passed |
| `pnpm test` — scripts | 227 passed |
| `pnpm test` — API | 113 passed, including 33 new auth-return cases |
| `pnpm test` — Workbench Node | 45 passed |
| `pnpm test` — Workbench Vitest | 20 passed across 3 files |
| `python3 -B scripts/failure_gate/tests.py` | 102 passed |
| Supported `unified-complete` | PASS for FG-00000004 |
| `git diff --check` | Passed |

All successful steps reported complete capture and healthy release. Durable
raw logs, step digests and per-file evidence remain under
`.failure-gate/runs/658c7d2b-9ee9-4e18-94f0-513509c50e9b/`.

Tested complete source/dependency snapshot:
`41954aa6bd8f87ab39a86891487736982d65e73e637f95e3f2a4c6e6f898efc4`.
Tested application target:
`2372cb079f334099413091599649d844c516ec13f6e92eda953fb249bf2ad45e`.

The #197 pool-error and #198 download implementation files were not changed.
Their existing regressions remain passing in the original API test bundle.
Historical admissions and failure records remain intact.

## Runtime and native task-status reconciliation

Only the managed API service was restarted to load the code. Build/startup
succeeded; proxied `/api/healthz` returned `{"status":"ok"}` and the public
Workbench landing preview rendered without browser errors. No live auth journey
was initiated. This API process restart is not the waived workspace restart/
resume observation and does not establish database readiness.

The supported native completion callback requires the currently assigned task;
this main conversation is not assigned the isolated executor's task. Main's
execution evidence can be appended to the existing #199 description, but local
PASS is not a native completion/merge transition. Native task-board reconciliation
remains separate; do not resume stale isolated implementation to duplicate work.

No deployment, automatic cancellation, unrelated cleanup, separate review or
shared-skill amendment occurred.
