---
name: Historical source checks
description: Separate immutable archive integrity from migration-time comparisons against mutable companion sources.
---

Keep historical source receipts immutable. Check archived bytes in recurring
regressions; compare protected current companion files only for the scoped
migration acceptance that promised not to change them.

**Why:** older historical source assertions expected companion hashes and stage
labels that had legitimately changed, blocking later definition work. Rewriting
historical receipts to make those checks pass would corrupt their meaning.

**How to apply:** distinguish archive integrity, current migration non-interference
and present contract enforcement. Do not permanently freeze unrelated current
skills, workflows or policies to an old snapshot. Preserve and report old
failures instead of fabricating historical acceptance.

### Disposable baseline fixtures

Build a pre-change comparison fixture from the actual authored input closure,
not directory selection alone. Referenced uploaded source inputs may be legitimate
test dependencies; do not copy all uploads or private generated state indiscriminately.

**Why:** a directory-only source fixture omitted an explicitly bound authored
instruction input and produced artificial missing-input failures alongside real
historical failures. Matching failing names alone did not establish matching causes.

**How to apply:** bind the actual pre-edit source, include only its required
authorized inputs, and distinguish incomplete-fixture failures from repository
failures. An interrupted or unobserved comparison remains unverified.
