---
name: Gate queue budgets
description: Preserve finite queue limits across coordinator startup and nested shared-lock operations.
---

Apply the caller's queue budget around coordinator startup as well as mutation
and execution. Startup journal verification can acquire the same shared lock
before the caller reaches its explicit operation.

**Why:** a contention check exposed a startup wait using a longer legacy default,
even though the requested operation had a shorter policy budget. Testing only
the operation missed that earlier wait.

**How to apply:** exercise the full exported route, including construction, under
contention. Retain reentrant ownership so nested checks do not restart or enlarge
the queue allowance. Never replace or unlink the shared lock to resolve contention.
