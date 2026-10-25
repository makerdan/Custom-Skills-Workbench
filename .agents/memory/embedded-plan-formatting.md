---
name: Embedded plan formatting
description: Preserve complete source requirements without making embedded Markdown into duplicate validation declarations.
---

When preserving a complete original plan inside another sealed plan, render the
embedded headings as plain labeled text and its applicability comment as text,
not executable Markdown declarations.

**Why:** The plan checker also searches literal section names and metadata inside
quoted text; blockquotes alone did not isolate an embedded full plan. The original
requirements must remain complete, but their formatting must not introduce a
second guard declaration or an earlier relevant-files section.

**How to apply:** Prepare this formatting before admission. If discovered after
sealing, use the supported formatting-only amendment, preserving the task identity,
entire scope, tier and authorization. Do not change the checker to accept duplicate
declarations or truncate the original scope.
