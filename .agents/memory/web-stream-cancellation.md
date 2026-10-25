---
name: Web stream cancellation observers
description: Distinguish expected bridge cancellation from an uncaught API error in HTTP stream tests.
---

Cancelling a Web/Node stream bridge can emit an expected `AbortError` on its
underlying Node stream. A promise from `events.once(stream, "close")` rejects
on that error even when the adapter handled it and the server stayed healthy.

**Why:** This runtime behavior can make a successful cancellation look like a
production crash and tempt a change that weakens correct stream cleanup.

**How to apply:** Observe actual upstream close/destruction separately from
request settlement and subsequent server health. Distinguish an observer's
rejected promise from a genuinely uncaught error; do not suppress arbitrary
errors or change cancellation semantics merely to satisfy the observer.
