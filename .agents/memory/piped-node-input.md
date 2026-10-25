---
name: Piped Node input
description: Process pipes in this task host may be nonblocking even when a child expects ordinary stdin.
---

Do not assume cross-process stdin is a blocking regular-file-like descriptor in
this execution environment.

**Why:** A bounded Node child reading a piped candidate encountered `EAGAIN` only
when input exceeded the pipe buffer. Small-input success did not establish that
the transport worked for the supported maximum.

**How to apply:** Exercise piped input above pipe-buffer size and near the actual
input limit when introducing cross-language validators or CLI adapters. Keep the
overall operation finite; distinguish transport failure from content rejection.
