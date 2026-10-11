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
