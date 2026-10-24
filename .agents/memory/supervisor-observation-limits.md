---
name: Supervisor observation limits
description: A process-observation failure is blocked evidence even if a workload began or may have finished.
---

A failed process observation is not a completed workload result. Partial test
output does not establish completion, even if the child may have finished.

**Why:** an observed process-lookup race aborted a source-comparison watchdog
after only a TAP header, with a retained-exclusion disposition.

**How to apply:** retain that historical failure as BLOCKED. An explicitly
authorized repair and later complete supervised check supply new evidence; they
do not rewrite the old result. Inspect actual ownership/exclusion evidence and
never infer PASS, clear an uncertain lock or blindly dispatch another run.
Report child test failure separately from loss of supervision: a fully captured
nonzero legacy comparison is a completed diagnostic, not an observation failure.
