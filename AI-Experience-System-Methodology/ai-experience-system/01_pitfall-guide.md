# Pitfall Guide

This guide records high-risk reminders AI should see before acting. Its purpose is prevention, not repair after a problem occurs.

## 1. Usage Rules

Before a high-risk action, search this file and `00_ai-experience-index.md` for applicable `TW-xxx` entries.

High-risk actions include:

- Editing long documents, rules, or memory files.
- Running cross-platform commands.
- Changing production configuration, databases, permissions, payments, or release workflows.
- Moving, deleting, or renaming files in bulk.
- Working with third-party platforms or remote servers.
- Producing presentations, designs, or long documents whose structure must remain intact.

## 2. Formal Pitfalls

| ID | Title | Tags | Trigger | Required action | Submitted at | Updated by |
| -- | ----- | ---- | ------- | --------------- | ------------ | ---------- |
| TW-001 | Never replace long-document content with omission placeholders | Documents, AI collaboration | Editing README, rules, memory, methodology, long Markdown, or long source files | Never replace original content with “omitted here,” “same as above,” or “unchanged” placeholders. Locate edits precisely and preserve all untouched content. | 2026-07-10 09:38 | GPT-5 Codex |
| TW-002 | Confirm the active Shell before writing cross-platform commands | Commands, Windows, Linux | Writing commands, scripts, paths, redirection, pipelines, or environment-variable syntax | Confirm the active Shell first and use its syntax. Do not write Bash syntax for Windows PowerShell or PowerShell syntax for Linux Bash. | 2026-07-10 09:38 | GPT-5 Codex |

## 3. Pending Incremental Pitfalls

Record new pitfalls here first. The experience baseline repository assigns formal `TW-xxx` IDs during a cross-project merge.

| ID | Title | Tags | Trigger | Required action | Submitted at | Updated by | Merge status |
| -- | ----- | ---- | ------- | --------------- | ------------ | ---------- | ------------ |
<!-- No incremental pitfalls yet. Start with INC-TW-001 when adding the first real entry. -->

## 4. Intake Criteria

Record:

- Problems that have caused rework, accidental deletion or modification, deployment failure, broken formatting, or permission errors.
- Risks whose consequences are costly enough to warrant a warning before action.
- Recurring risks related to tools, environments, platforms, or AI behavior.

Do not record temporary reminders for one task, vague advice without a required action, or personal preferences that do not improve AI work quality.
