# Current project truth and rules in force

Purpose: recover current effective conclusions, rules, retired approaches, and actual status.

## 0. Current truth entry point

### 0.1 Responsibility

This file stores current conclusions and their actual status, not a task log. An approved but unimplemented target must not appear as completed.

Memory is an entry point, not a substitute for verification. If current instructions, this file, and verified facts disagree, distinguish intent from actual state and record the evidence in section 7. Do not change implementation or approved decisions to make them match. Ordinary stale memory may be updated with sufficient evidence; confirm changes in direction with the project owner. Follow section 6 of `00_project-memory-index.md`.

Suitable content includes project goals, audience and scope, work structure and responsibilities, fact sources, external commitments and dependencies, resources and risks, applicable security/privacy/financial boundaries, explicitly retired approaches, and actual completion or uncertainty.

Routine task logs, unverified ideas, active technical debt and future plans, personal reminders, and isolated test results do not belong here.

### 0.2 Effective decisions

Register each real decision in `00_project-memory-index.md`. Topic sections below hold background facts; if a decision is fully maintained here, link to it elsewhere instead of duplicating its text.

The following is a writing example, not a real decision. Use only applicable fields. A first decision does not need a retired alternative.

#### DEC-<DOMAIN>-<NUMBER> Decision title

**Current effective conclusion**: What governs now.

**Basis / source**: Owner confirmation, an actual project material, or verified fact. Mark an unknown source as pending confirmation.

**Effective date or phase**: A real date, phase, or version; otherwise pending confirmation.

**Implementation and verification, when applicable**: Distinguish approved intent, partial work, actual completion, and external verification. Use status language relevant to the project; non-software projects do not need production states.

**Retired approach, if any**: What no longer applies.

**Reason for retirement, if any**: One sentence explaining the risk, cost, experience, or practical limit. Reference the full trade-off and immunity evidence in decision history rather than maintaining it twice.

**History reference, if any**: The corresponding section of `00_CONVERSATION_MEMORY.md` or another actual source; do not copy the full narrative here.

## 1. Project positioning

Replace relevant instructions with evidenced project facts: name, audience/readers/partners, core scenario, current outputs and delivery form, applicable business model or platform, current scope and explicit non-goals, and the project owner's current priorities. Do not guess missing facts.

## 2. Current structure and responsibility boundaries

Describe relevant modules, phases, chapters, or work units and their relationships; what the project owns versus external dependencies; authoritative materials; and summaries, copies, or derived artifacts. Software architecture is an optional example, not a requirement for other projects.

## 3. External commitments and delivery boundaries

Record actual commitments, collaboration, delivery and acceptance criteria, externally visible states, internal matters not promised externally, and applicable third-party, copyright, or service terms. Software projects may include public APIs, login, uploads, payments, callbacks, and internal details callers must not depend on. Do not force this section when there are no external commitments.

## 4. Current risks and constraints

Use applicable constraints: budget, time, staffing, equipment, service quotas, security, privacy, compliance, copyright, platform rules, financial boundaries, experience/content/quality red lines, AI costs, and delivery/change/recovery discipline. Servers, bandwidth, and deployment are optional software examples.

## 5. Current tools and ways of working

Record actual tools, material formats, workflows, collaboration, output standards, locked dependencies or tools, and changes that require evaluation. Language, framework, package manager, database, ORM, UI framework, deployment, and SDK choices apply only when relevant; do not adopt them because the template mentions them.

## 6. Document entry points

These rows describe material types, not required companion systems. During initialization retain applicable rows with real paths only; do not create missing systems to fill this table.

| Document or directory | Purpose | Note |
| --------------------- | ------- | ---- |
| Existing planning or task materials | Tasks, future plans, reminders, applicable debt | Use the actual location, if enabled |
| `project-memory-system/` | Current truth and decision history | This directory |
| Existing phase or delivery materials | Process, versions, deliverables | Actual location |
| Existing testing, review, or acceptance evidence | Verification rules and evidence | If enabled |
| Existing configuration references | Configuration source of truth | If enabled |

## 7. Unresolved gaps

Only list discrepancies affecting current conclusions, actual status, or long-term constraints. Ordinary tasks belong in existing task records. Follow section 6 of `00_project-memory-index.md`. Reference existing detailed analysis where useful; a new gap report is not required. Remove the empty row when real gaps are added.

| ID | Type | Observation | Evidence | Suggested action |
| -- | ---- | ----------- | -------- | ---------------- |
| None yet | None yet | None yet | None yet | None yet |
