---
name: Nested writer validation
description: A nested cooperative writer invocation can expire while the outer wrapper holds its lock.
---

Avoid wrapping a package command that itself acquires the cooperative writer lock in another writer wrapper when the nested invocation cannot inherit the lock.

**Why:** A scoped TypeScript command invoked through both the pnpm wrapper and its package-level writer timed out in the writer queue; the same compiler invocation under one writer completed successfully. A queue timeout is not evidence of a TypeScript failure.

**How to apply:** Inspect the package script first. Preserve the cooperative lock with one supported writer invocation around the actual compiler command rather than bypassing locking or repeatedly retrying nested wrappers. This observation does not activate staged task admission or waive validation requirements.
