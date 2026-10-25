---
name: Task environment readiness
description: Reconcile main-workspace readiness reports with isolated task checkouts without treating process restarts as workspace restarts.
---

Main-workspace readiness evidence does not automatically establish readiness in
an isolated task checkout. Inspect source drift, the selected contract and the
actual execution target before retrying admission.

**Why:** An isolated task retained pre-repair policy and runner files while main
reported admission available. Main's acceptance record explicitly covered only
fresh gate processes, not the workspace restart required by the contract governing
that observation. Later prospective adoption does not change what it proved.

**How to apply:** Reuse existing maintenance authorization and observations for
their actual targets. Do not copy only the readiness Boolean, treat workflow or
interpreter restarts as workspace restarts, or request maintenance authorization
again when it already applies. If the host exposes no supported non-disruptive
isolated workspace restart/resume operation, report that specific capability
gap without resetting the ledger or weakening required safety. Do not carry an
obsolete universal prerequisite into a newer contract; preserve explicit
owner-selected historical requirements for their actual dependent operations.
