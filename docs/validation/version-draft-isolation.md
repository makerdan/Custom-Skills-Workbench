# Version draft isolation delivery

## Context

Assigned task: 190, “Keep Version Drafts Skill-Scoped”; governing scope is the
assigned task description (F-001). This is a material existing-behavior and
data-integrity fix. The normal Regression Guard declaration in that plan applies;
there is no exception, scope amendment or deferred requirement.

Canonical guidance: `.agents/skills/regression-guard/SKILL.md` and
`reference/delivery-handoff.md`, as selected in `replit.md`. Unified ordinary
execution readiness is disabled in `docs/validation/unified-policy.json`; no
local task identity, tier binding or admission is claimed. Preflight confirmed
the existing shared-state path and the planned UI-level regression assertions.
Separate read-only verification was not selected.

## Requirement-to-delivery map

| Requirement | Planned guard | Actual delivery / evidence | Disposition |
| --- | --- | --- | --- |
| Switching cards must not expose another skill's ZIP or label | Two-skill UI case in `SkillsLibraryFlow.test.tsx` | `keeps version ZIPs, labels, errors and retry submissions tied to their skill` selects Alpha's draft, opens Beta, asserts default label and absent ZIP, then returns to Alpha and asserts its original draft | Delivered |
| Version submissions must use the shown skill and only its draft | Inspect create-version mutation arguments | Same case asserts exact skill IDs, trimmed labels, filenames, object paths and extracted files for Beta, Alpha and Alpha retry; missing Beta ZIP cannot submit | Delivered |
| Failure feedback and retry remain skill-scoped | Error isolation and retry assertions | Same case rejects Alpha's mutation, confirms Alpha's retained ZIP and error, absence of error in Beta and the new-skill form, then successful Alpha retry and clearing of its ZIP/error | Delivered |

## Observed validation

- Before the production change, the focused UI suite ran through
  `bash scripts/failure_gate/run_pnpm.sh --filter @workspace/skills-workbench exec vitest run --config vitest.config.ts src/components/SkillsLibraryFlow.test.tsx`.
  Four existing cases passed; the regression failed because Beta displayed
  Alpha's ` 3.0-alpha ` label rather than `1.1.0`.
- After the production change,
  `bash scripts/failure_gate/run_pnpm.sh --filter @workspace/skills-workbench run test`
  passed: 45 Node tests and 7 Vitest tests (2 files).
- The wrapped package `run typecheck` could not complete because its inner writer
  lock request expired. No code error was reported by that attempt. The equivalent
  single-wrapper command
  `bash scripts/failure_gate/run_pnpm.sh --filter @workspace/skills-workbench exec tsc -p tsconfig.json --noEmit`
  then passed.
- `git diff --check` passed. The managed frontend workflow restarted successfully
  and reported Vite ready. Preview screenshot showed the unauthenticated sign-in
  surface; it does not prove the authenticated form behavior. The API workflow
  was not started in this fork, and the browser logged a 502 for an API request.
  Authenticated draft behavior is covered by the component-level tests above,
  not claimed as live end-to-end evidence.

No API, archive validation, storage or version semantics were changed. Drafts
remain in memory only; no reload persistence was added.
