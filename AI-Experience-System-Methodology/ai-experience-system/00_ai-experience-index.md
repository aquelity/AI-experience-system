# AI Experience Index

## 1. AI Experience System Baseline Version

**Current AI Experience System baseline version: `AES-EN-0.1`**

This version identifies the experience baseline actually used in this project, making onboarding, cross-project merges, and distribution traceable.

The methodology version is recorded separately in the parent `VERSION.md`. The two versions do not have to match. Presentation-only changes, such as method-profile updates, do not require a new experience baseline version.

### Version Records

| Version | Time | Type | Summary |
| ------- | ---- | ---- | ------- |
| AES-EN-0.1 | 2026-11-12 10:36 | Initial English baseline | English counterpart of the Chinese AES-ZH-0.4 structure, maintenance rules, and five verified starter entries; no project increments |

## 2. Purpose

Capture verified, reusable pitfalls and experience from development, design, documentation, deployment, troubleshooting, third-party platform configuration, content production, and project maintenance.

The system serves four goals:

1. Help AI know which experience is available.
2. Recognize relevant high-risk warnings before acting.
3. Match tasks, errors, symptoms, and environments to useful experience when a problem occurs.
4. Locate the content quickly by stable ID and path, apply it, and verify the result.

Every structure and maintenance rule must serve these goals. Do not expand documents for completeness alone.

## 3. File Routing

| File | Purpose | When to read |
| ---- | ------- | ------------ |
| `01_pitfall-guide.md` | Preventive warnings | Before high-risk actions, complex tools, production work, cross-platform operations, or recurring problems |
| `02_short-troubleshooting-experiences.md` | Quickly diagnose and resolve an existing problem | Errors, unexpected behavior, garbled text, failed commands, broken formatting, or tool anomalies |
| `specialized-experiences/` | Complete workflows for complex scenarios | A short entry cannot cover the required diagnosis, execution, verification, recovery, or delivery |

### Reading Triggers and Paths

`AGENTS.md` keeps only standing trigger hooks. This index is the single entry point for detailed use and maintenance rules. `ai-experience-system/00_ai-experience-index.md` is relative to the current project root; experience paths below are relative to `ai-experience-system/`. Neither an external absolute path nor the location of an Agent rules file changes this convention.

Ordinary tasks do not require a lookup every time. If this index has already been read during the task and has not changed, do not reread it in full. Consult it before relevant work when any of these apply:

- Production, releases, payments, permissions, data, remote servers, or third-party cloud platforms.
- Windows PowerShell, SSH, remote Linux, databases, Shell escaping, or nested command construction.
- Complex design workflows, presentation generation, bulk document maintenance, or cross-tool collaboration.
- Git history lookup, locating accidentally deleted directories, or targeted recovery.
- A previously encountered problem, or a user request to consult past experience.
- An anomaly during execution that may match experience, or a proposed experience addition or revision.

### Search, Apply, and Verify

1. Before acting, search formal and incremental indexes by action, tool, environment, and goal. Check matching pitfalls first, including trigger scenarios in `01_pitfall-guide.md` when needed; do not overlook preventive warnings by searching only for remedies.
2. For an existing problem, search using the original error, symptoms, tools, environment, and goal. Match the stated benefit and applicability boundaries. Never scan or load all entry bodies by default.
3. Read only the matching entries by ID and path before proposing commands, configuration, or a solution. Both formal entries and project increments can help solve the current task.
4. Verify the result using the required actions or checks in the entry. A command having run does not prove the problem is solved.
5. If nothing matches but the task produces verified, reusable experience, assess intake under Sections 8–10. Do not write just to fill documents.
6. Verifiable current facts take precedence over conflicting experience. Record corrections or review suggestions as increments; authorized baseline maintenance handles formal updates, deprecation, and version changes.

## 4. ID Rules

| Type | Formal ID | Incremental ID | Meaning |
| ---- | --------- | -------------- | ------- |
| Pitfall | `TW-xxx` | `INC-TW-xxx` | Trouble Warning: a reminder before action |
| Short experience | `SE-xxx` | `INC-SE-xxx` | Short Experience: a concise remedy after a problem appears |
| Specialized experience | `SP-xxx_title.md` | `INC-SP-xxx_title.md` | Specialized Practice: a complex workflow |

The experience baseline repository assigns formal IDs. New project experience first enters incremental sections; projects do not claim formal IDs directly.

## 5. Experience Applicable to This Project

AI may fill this table during project initialization to identify priority experience from the actual project context.

| Tag | Applicable? | Notes |
| --- | ----------- | ----- |
| Windows | Not assessed | PowerShell, non-ASCII paths, or encoding |
| Remote servers | Not assessed | SSH, remote Linux, or remote databases |
| Databases | Not assessed | SQL, migrations, or production data |
| Third-party platforms | Not assessed | Cloud platforms, payments, authentication, or API integration |
| Bulk document maintenance | Not assessed | Long documents, rules, or knowledge-base synchronization |
| Design and content production | Not assessed | UI, presentations, images, copy, or asset workflows |

## 6. Formal Experience Index

### Pitfalls

| ID | Title | Tags | What it prevents | Path |
| -- | ----- | ---- | ---------------- | ---- |
| TW-001 | Never replace long-document content with omission placeholders | Documents, AI collaboration | Content loss caused by replacing original text with placeholders | `01_pitfall-guide.md` |
| TW-002 | Confirm the active Shell before writing cross-platform commands | Commands, Windows, Linux | Mixing Bash and PowerShell syntax | `01_pitfall-guide.md` |

### Short Troubleshooting Experience

| ID | Title | Tags | What it solves | Path |
| -- | ----- | ---- | -------------- | ---- |
| SE-001 | Specify UTF-8 explicitly when reading text in PowerShell | Windows, Encoding | Garbled Markdown, JSON, or source-code reads | `02_short-troubleshooting-experiences.md` |
| SE-002 | Avoid piping Python source containing non-ASCII text on Windows | Windows, Python, Encoding | Garbled characters and broken paths when source passes through a PowerShell pipeline | `02_short-troubleshooting-experiences.md` |

### Specialized Experience

| ID | Title | Tags | What it solves | Path |
| -- | ----- | ---- | -------------- | ---- |
| SP-001 | Troubleshoot multi-layer escaping in remote commands | SSH, SQL, Shell | Interference between local Shell, SSH, remote Shell, and SQL parsing | `specialized-experiences/SP-001_remote-command-escaping.md` |

## 7. Pending Increment Index

Register new project experience here first. Cross-project merges process incremental sections by default.

### Incremental Pitfalls

| ID | Title | Submitted at | Updated by | Status | Merge recommendation |
| -- | ----- | ------------ | ---------- | ------ | -------------------- |
<!-- No incremental pitfalls yet. Start with INC-TW-001 when adding the first real entry. -->

### Incremental Short Experience

| ID | Title | Submitted at | Updated by | Status | Merge recommendation |
| -- | ----- | ------------ | ---------- | ------ | -------------------- |
<!-- No incremental short experience yet. Start with INC-SE-001 when adding the first real entry. -->

### Incremental Specialized Experience

| ID | Title | Submitted at | Updated by | Status | Merge recommendation |
| -- | ----- | ------------ | ---------- | ------ | -------------------- |
<!-- No incremental specialized experience yet. Start with INC-SP-001 when adding the first real entry. -->

## 8. Intake Principles

Before recording, confirm that the experience is verified, reusable, and useful for future AI work. Search both formal entries and increments to avoid duplication. Read the target file for its fields and template; a title without actionable content is insufficient.

An entry must do at least one of the following:

- Prevent a recurring pitfall.
- Resolve a reproducible or likely-to-recur problem.
- Help AI find the right workflow faster for a complex task.
- Reduce token consumption or unnecessary full-document reads.
- Support reuse across projects or tasks.

Do not record one-off logs, unverified guesses, private business details, generic advice without triggers, duplicate wording, secrets, account details, customer data, or private internal paths.

### Empty-Section Comments

Remove the corresponding “No incremental … yet” comment when adding the first real entry. Continue IDs sequentially for multiple entries. Do not leave an empty-section comment alongside real entries, and never merge the comment itself. If there is nothing eligible to record, keep the comment; never fabricate experience to remove it.

## 9. Anomalies During Execution and Repeated-Occurrence Assessment

The system captures not only deliberate summaries but also recurring tool, command, environment, and platform anomalies.

When symptoms suggest a familiar pitfall during execution, pause the current diagnosis, search this index, then continue. Lookups are not limited to task start.

Typical symptoms include garbled text, question marks, broken emoji or non-ASCII characters; quoting, escaping, variable expansion, or path problems; unexpected package-manager, command-entry, or environment-variable locations; commands behaving unexpectedly; and unexplained responses from platforms, remote services, or tools. Verify before blaming file corruption, encoding, or business code for a tool anomaly.

On the second occurrence of the same type of anomaly in this project, an experience-capture assessment is mandatory. Write to the incremental section only if intake criteria are met; otherwise explain the reason for not recording it in the final response.

Classify by when and how AI needs the content:

- A warning before action belongs in `01_pitfall-guide.md`.
- A remedy explainable in a sentence or two belongs in `02_short-troubleshooting-experiences.md`.
- A complete workflow with multiple steps or tools, decisions, execution, verification, and risk boundaries belongs in `specialized-experiences/`. Recurrence alone does not justify a long document.

Assess eligibility under Section 8, classify, then follow Section 10 to write the increment and update the index. When recording, state “Recorded in AI Experience System” and its location. Otherwise give the reason; never fabricate experience merely to satisfy a trigger.

Phrases such as “again,” “keeps happening,” “encountered it before,” “not a one-off,” “the second occurrence,” and “requires a workaround every time” signal this assessment.

Never:

- Respond to a second occurrence with only an explanation or workaround and no assessment.
- Blame project-file corruption, encoding, or business code without verification.
- Repeat the same failing commands without searching experience and assessing capture.
- Present a temporary workaround as a verified long-term solution.

## 10. Maintenance Workflow and Write Boundaries

1. **Read rules and templates first**: Assess intake under Section 8, classify under Section 9, and read the target file’s fields. For specialized entries, use `specialized-experiences/SP-000_specialized-experience-template.md`; write only what the workflow needs.
2. **Add project increments only**: Append pitfalls and short experience to their pending sections. Create or update `specialized-experiences/INC-SP-xxx_title.md` for specialized increments. Continue from the highest existing incremental ID of that type; never overwrite IDs.
3. **Fill required fields**: Every entry needs an ID, submission time, updater, and the target template’s triggers or symptoms, actions, and verification. Use Beijing time (UTC+08:00), `YYYY-MM-DD HH:mm`, 24-hour format. Record the actual model name and confirmable exact version, not “AI assistant”; never invent a model version.
4. **Synchronize the index and comments**: Update the body and Section 7 together. Remove the relevant empty-section comment when the first real entry is added. Check IDs, titles, paths, and specialized links.
5. **Preserve both sections and original content**: Keep formal and incremental sections in the index, pitfall guide, and short-experience file. Search both. Make necessary additions or targeted revisions only; never replace content with summaries, placeholders, or omissions. Exclude routine logs, unverified guesses, project-private details, and sensitive data.
6. **Respect baseline boundaries**: Routine project maintenance does not claim formal `TW-xxx`, `SE-xxx`, or `SP-xxx` IDs or change formal content or baseline versions without authorization. Authorized cross-project baseline maintenance processes increments, assigns formal IDs, and updates versions. Its full rules are in `cross-project-merge-methodology.md` in the complete methodology package; project mirrors do not need an extra copy of that outer file.

At task completion, assess whether reusable experience emerged. Report capture only when an entry is actually recorded or the second-occurrence rule applies; do not burden ordinary tasks with meaningless maintenance reports.
