---
name: Tracked task plan intake
description: Task API constraints when durable plans cannot be written under ignored local directories.
---

The file-based bulk task creator requires plans under `.local/tasks/`, even though its documented parameter examples do not make that enforcement obvious. It rejects tracked documentation paths.

**Why:** This conflicts with the workspace's durable-deliverable constraint. Do not copy deliverable plans into the ignored directory to satisfy the API.

**How to apply:** Keep full plans in tracked project documentation. When explicitly authorized to create tasks and the inline follow-up route is applicable, it accepts descriptions only up to 4,000 characters. Create concise scoped descriptions referencing the tracked full plans, then use the task update route's inline description to persist the full plans. A task update returns summary metadata, not necessarily its description; verify content through task readback.

The host's Plan-mode write restriction can reject tracked plan-file writes through both patch and write callbacks, even when planning instructions allow plan authoring.

**Why:** Observed rejections were mode restrictions, not invalid Markdown or missing directories; the same tracked-file patch succeeded after an explicit switch to Build.

**How to apply:** If this occurs, report the restriction and ask for a temporary Build switch to save only the authorized tracked plans, then return to Plan for task submission. Do not bypass the mode restriction with shell writes or repeatedly retry another write callback.

Inline follow-ups initially depend on their origin task. If the user requested prerequisites for that task, remove the inherited dependency before acceptance; otherwise the task graph blocks prerequisite work behind the work it must enable.

**Why:** Origin association is not the same as a correct execution dependency.

**How to apply:** Explicitly set prerequisite dependency lists using the supported task update route and read back the resulting graph. Task creation and graph changes never supply project-local execution authority.

When comparing a local persisted task plan with its native task description, bind both full records. The local file may include a task-number wrapper heading, blank separator, or trailing blank line that the native description omits; verify any body normalization explicitly and do not describe the two snapshots as byte-identical.

**Why:** A byte-for-byte comparison of `.local/tasks/` against its tracked copy verifies only that copy, not the current platform record. Treating it as native parity can overstate what was actually read back.

**How to apply:** For assigned work, compare the tracked plan to its stated local source and separately capture the full native description by actual task ref. Record both hashes and any exact, verified wrapper normalization.

Historical native rich-text descriptions can flatten a Markdown criterion table into concatenated cell text while another preserved record retains the table delimiters.

**Why:** Treating the missing pipes as missing criteria would incorrectly discard intact original obligations.

**How to apply:** Preserve exact byte bindings for both records. Compare each original cell's content through an explicitly recorded formatting-only normalization, and retain the immutable source and original methods; normalization is not byte parity, acceptance or amendment authority.

The native task read interface exposes full descriptions and lifecycle timestamps, but no immutable plan revision. For an existing-primary Router handoff, assess its permitted committed published-plan equivalent rather than automatically requiring an unavailable revision field.

**Why:** A completed primary can publish its complete native plan in its actual immutable delivery commit; continuing to use its pre-delivery UNESTABLISHED observation can unnecessarily prevent the independent verifier from being prepared.

**How to apply:** Establish actual committed publication/final-write evidence, independently compare the entire published primary plan with the current authoritative native description, and bracket attachment with full primary reads. Retain the exact immutable locator and comparison. Disclose absent native receipts and non-atomic linkage; do not inherit another series's scoped exception. A historical snapshot, two identical reads, or a Merged label alone is insufficient. If publication/finalization equivalence cannot be established, preserve the blocker.
