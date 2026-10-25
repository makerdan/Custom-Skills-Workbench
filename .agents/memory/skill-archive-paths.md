---
name: Skill archive path collisions
description: Path normalization and duplicate handling for uploaded skill archives.
---

Uploaded archive paths must be safe relative paths. Treat paths that collide after NFC normalization and case folding as duplicates.

**Why:** Skill files may be processed on filesystems with different case and Unicode-normalization behavior, where visually or canonically equivalent names can shadow one another.

**How to apply:** Keep browser parsing and server-side upload validation aligned on the same path-safety and duplicate-detection rules.

Preserve strict server content policy rather than silently omitting unsupported entries in browser preflight. A macOS directory name alone is not grounds to omit supported text.

**Why:** A browser manifest that drops entries cannot match the original archive on authoritative finalization; blanket directory rejection would also change previously accepted server content.

**How to apply:** Validate every non-directory entry by extension and actual UTF-8/NUL policy, and guide users to remove metadata and rebuild the archive when it fails.