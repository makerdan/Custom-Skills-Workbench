---
name: Large input readback
description: Completeness and serialization limits when reading large archive payloads through tool callbacks.
---

Do not treat a callback's `truncated: false` alone as complete readback of a
large combined archive payload. A combined serialized ZIP-member read was
incomplete despite that flag; bounded member/chunk reads preserved all input.
Use real member sizes/hashes and successful parsing to establish completeness.

**Why:** incomplete tool transport can otherwise silently omit controlling
requirements or corrupt JSON before source reconciliation.

**How to apply:** Split large reads and chained writes into comfortably bounded
successful calls. Serialization can consume more file-operation budget than
raw on-disk sizes suggest. After a budget-failed execution, verify notebook data
exists before relying on it; retain scratch data outside the workspace when
needed instead of repeatedly dumping large payloads.

Use visible delimiters for machine-readable shell callback output and preserve
leading whitespace when parsing Git porcelain. A callback transport observation
removed tab separators; trimming the whole porcelain response also removed the
first record's status spacing and shifted its path.

**Why:** a byte-complete response can still differ from an assumed output format.

**How to apply:** Use an explicit visible separator such as `|`, reject malformed
records, and split Git lines before trimming anything. Do not infer missing files
from an incorrectly parsed path.
