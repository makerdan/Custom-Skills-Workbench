# Failure Gate Core v1 Orchestration

This package rewrites the instructions and messages. It does not install or start
Failure Gate in an application, approve tests, replace an active system, publish a
workspace skill or change existing project tasks.

## What is different

Tasks must finish their assigned work. The agent handles records, technical
preparation, test settings, progress tracking, safe cleanup and review coordination.
You are asked for meaningful decisions or permission, not original receipts.
Existing decisions are reused when they cover the action.

Messages explain what is finished, what is missing, who handles it and what happens
next. Writing files, checking files, testing the installed system and switching it
into normal use are different milestones.

## How to use it

The canonical definition is `.agents/skills/failure-gate-core/SKILL.md`.
Review changes before replacing an existing definition. Do not copy a second version
into another skill directory or use `.local` as the canonical source.
Keep the current governing rules in force until an actual approved transition.

For a new project installation, use the prompt below. If canonical Paired Task
Orchestration is selected, it handles actual task creation and handoff. Do not create
a fixed number of pairs or assume a scheduler/review service exists.

## Installation prompt

Install standalone Failure Gate Core v1 in this project using the canonical skill.
Discover the real project and current rules first. Plan only the stages actually
needed. Each implementation task must finish its assigned part; each review task
must check that part, repair authorized problems and record the required independent
review result.

Handle technical settings, approval lookup, records, delivery and progress yourself.
Assume I cannot supply original receipts. Do not ask me to design the supervisor,
choose commands or reconstruct earlier test usage. Ask only for a specific decision,
permission or account action I must provide.

Keep file preparation, first setup tests, installed-system verification and normal-use
switching separate. Source-only tasks must not run anything. Prepare concrete bounded
test proposals for approval. Do not run tests without required permission and real
safe containment. Do not replace existing authority, reset usage, add extra features,
create duplicate tasks, automatically advance or deploy.

Explain progress in plain English without assuming programming knowledge.

## Safety retained

One approved set of checks per local task; genuine approval; permanent IDs;
bounded supervised execution; exact owned-process cleanup; preserved history and
consumption; current evidence; separate review after repairs; safe restore/recovery;
and a separate approval before switching normal use remain required.

See SOURCE-MANIFEST.json for original and delivered file fingerprints.
AUTHORING-CHECKS.md describes package checks, not application test results.
