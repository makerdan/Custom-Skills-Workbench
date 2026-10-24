---
name: Supervisor observation limits
description: A process-observation failure is blocked evidence even if a workload began or may have finished.
---

A standalone supervised diagnostic can lose trustworthy observation when a
short-lived process disappears during process inspection. Partial test output
does not establish a completed result.

**Why:** an observed process-lookup race aborted a source-comparison watchdog
after only a TAP header, with a retained-exclusion disposition.

**How to apply:** retain that failure as BLOCKED, inspect only actual owned-process
and exclusion evidence through read-only routes, and do not infer PASS, clear an
uncertain lock, repair unrelated supervision or blindly dispatch another run.
Report limits separately from earlier complete checks.
