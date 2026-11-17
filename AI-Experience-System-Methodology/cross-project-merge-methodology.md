# AI Experience System Cross-Project Merge Methodology

This document is for AI when executing cross-project experience merges. AI must follow this document when reading, filtering, assigning IDs, writing, and reporting.

## 1. Execution Goal

Merge incremental content from multiple projects’ `ai-experience-system/` directories back into the experience baseline repository, forming a new baseline version of the experience system.

The merge must satisfy all of the following:

- Only process incremental content waiting to be merged;
- Only merge experience that is reusable, verifiable, and useful for improving future AI work efficiency;
- Assign formal baseline-repository IDs to merged experience;
- Update the baseline version and version records only when formal content actually changes; do not increment them for a no-change merge;
- Save a structured merge report to disk, not merely a chat summary.

These semantic filtering rules are shared by standalone manual use and manager-supplied tasks. Use manager mode only when a complete readable task manifest, report protocol or template, and output path are provided. This package does not include an implemented manager or validator.

## 2. Input Requirements

Before executing the merge, AI must have the following information:

1. The `ai-experience-system/` path of the experience baseline repository;
2. The list of `ai-experience-system/` paths for projects to merge;
3. Whether the user has authorized writing to the experience baseline repository;
4. Whether the user has authorized reading all project paths to be merged.

In manual mode, also establish an authorized report directory: user-specified, or `merge-reports/` in the parent of the baseline directory by default. Create a separate subdirectory for each task; never overwrite historical reports.

Manager mode requires a readable task manifest, report protocol or template, and exact output path. Check task, methodology, and library identity. If manager information is supplied but incomplete or conflicting, stop instead of silently falling back to manual mode. Never manufacture identities, input fingerprints, or validation credentials.

If a path is missing, the path level is unclear, or the authorization scope is insufficient, stop and ask the user for confirmation first.

## 3. Reading Scope

By default, only read the following:

- Experience baseline repository `ai-experience-system/00_ai-experience-index.md`;
- Experience baseline repository `ai-experience-system/01_pitfall-guide.md`;
- Experience baseline repository `ai-experience-system/02_short-troubleshooting-experiences.md`;
- Necessary stock specialized experience indexes or related files under experience baseline repository `ai-experience-system/specialized-experiences/`;
- The existing `../method.json` one directory above the baseline, if present, and its adjacent `VERSION.md`, if present, only for the identity/version checks below and the version synchronization in Section 9;
- Incremental section of each project’s `ai-experience-system/00_ai-experience-index.md`;
- Incremental section of each project’s `ai-experience-system/01_pitfall-guide.md`;
- Incremental section of each project’s `ai-experience-system/02_short-troubleshooting-experiences.md`;
- `INC-SP-xxx` files or files explicitly marked as waiting to be merged under each project’s `ai-experience-system/specialized-experiences/`.

Do not read by default:

- Project business code;
- Unrelated documents under the project root;
- Full stock formal experience in projects;
- Sensitive files such as secrets, environment variables, configuration files, database exports, or user data.

Do not expand the reading scope unless the incremental experience itself lacks context and the user has explicitly authorized it.

Before formal writes, check the existing `../method.json`. It must parse as JSON, declare `schemaVersion=1`, `methodId=ai-experience-system`, `language=en-US`, and `projectPayloadDirectory=ai-experience-system`. Its `baselineVersion` must match the current index; if adjacent `VERSION.md` exists, its methodology version must match `methodologyVersion`. Stop before formal writes if identity or versions conflict or the file is unreadable. Writing this existing manifest's `baselineVersion` must be authorized; request missing authorization rather than widening scope.

If a manual layout has no `method.json`, do not create one or claim direct CLI distribution support. This file is distinct from a manager's task input manifest; manager mode must still check its allowed-write scope.

## 4. Merge Boundaries

AI must follow these boundaries:

1. Do not delete, rewrite, or clear any project’s stock experience;
2. Do not clear any project’s incremental section before user confirmation;
3. Do not mirror the new baseline-repository baseline back to any project before user confirmation;
4. Do not write project-private paths, secrets, customer data, or internal business details into the experience baseline repository;
5. Do not write unverified guesses, ordinary task logs, or one-off context into formal experience;
6. Do not expand low-value content merely to complete the document structure.

Before starting, check for an unfinished merge. While manager-level active or incomplete state remains, inspect and repair the original task only. Do not create a new task to treat leftover writes as an accepted baseline or bypass distribution protection. For interrupted manual merges, inspect the original report and pre-merge records first; do not hide residual writes behind a new “no change” merge.

Preserve original inputs, pre-merge snapshots, and all results during repair. Manager repair keeps the original `taskId` and evaluates cumulative actual changes without assigning duplicate IDs or bumping versions twice. Stopping, cancelling, or exiting does not revoke an external AI's write access. Restoring a previous state requires separate authorization and conflict checks; never overwrite newer work with a backup on your own.

## 5. Filtering Rules

### 1. Content That Must Be Rejected

The following content must not be merged:

- Business details that only matter to one project and cannot be abstracted for reuse;
- Unverified guesses, suspicions, or temporary judgments;
- Duplicate descriptions of existing formal experience;
- Process logs without clear trigger conditions, handling methods, or verification results;
- Records that only describe what happened but cannot guide future AI pitfall avoidance or problem handling;
- Content containing secrets, accounts, customer data, production internal paths, or other sensitive information;
- Content that conflicts with existing baseline-repository rules without clear evidence that the existing rules need to be updated.

### 2. Content That Can Be Merged

Content can be merged if it meets the following conditions:

- It may appear again in future projects;
- It can help AI avoid pitfalls in advance, locate problems faster, or execute a stable workflow;
- It has clear trigger conditions or applicable scenarios;
- It has handling actions, verification methods, or success evidence;
- It can be desensitized into general experience;
- It does not duplicate existing baseline-repository experience, or it adds an important boundary to existing experience.

## 6. Classification Rules

Classify merged content according to the following rules:

- `01_pitfall-guide.md`: preventive experience that should be seen before action to avoid problems. Use `TW-xxx`;
- `02_short-troubleshooting-experiences.md`: problem-handling experience that can be explained in one or two sentences or a small number of steps. Use `SE-xxx`;
- `specialized-experiences/`: a complete workflow requiring multi-step decisions, multiple tools, risk boundaries, or complex troubleshooting that a short entry cannot cover. Use `SP-xxx_title.md`. Recurrence alone does not justify a long document.

If an experience looks like both a pitfall and a short troubleshooting experience, judge by when AI should use it:

- If it should be seen before taking action, classify it as a pitfall;
- If it is only needed after a problem appears, classify it as a short troubleshooting experience;
- If a complete workflow is needed to execute it, classify it as specialized experience.

## 7. Deduplication and Merge Rules

AI must compare incremental content against existing formal experience in the experience baseline repository before deciding whether to add a new item.

Handling rules:

- Exact duplicate: reject the merge and state the existing ID in the report;
- Similar content that adds an important boundary: update the original formal experience without assigning a new ID;
- Same type of problem but with clearly different trigger conditions, tools, environments, or solutions: a new ID can be assigned;
- Similar increments submitted by multiple projects: merge them into one formal experience and list the source projects in the report.

## 8. ID Rules

Project incremental IDs are only used during the pending-merge stage:

- `INC-TW-xxx`;
- `INC-SE-xxx`;
- `INC-SP-xxx`.

After entering the experience baseline repository, formal IDs must be reassigned:

- Pitfall: `TW-xxx`;
- Short experience: `SE-xxx`;
- Specialized experience: `SP-xxx_title.md`.

ID rules:

- Continue from the current maximum ID of the same type in the experience baseline repository;
- Do not reuse a published ID;
- Do not skip an ID because an experience was rejected, unless the ID has already been written into a file;
- Within the same merge, IDs must be continuous and traceable.

## 9. Writing Rules

When writing to the experience baseline repository, AI must maintain all of the following:

1. The corresponding experience content file;
2. `00_ai-experience-index.md`;
3. The AI Experience System baseline version;
4. Version records.
5. The `baselineVersion` in the existing, verified `../method.json` above the baseline, if present.

Writing requirements:

- With no formal addition or revision, keep the baseline version and original update time. Rejections, duplicates, checks, and reports alone are not formal changes;
- With actual formal changes, bump the baseline version once per merge and keep the index and version records consistent. In manager mode, follow the supplied metadata protocol; do not invent a new metadata file;
- If that existing manifest is present, synchronize its `baselineVersion` with the new index version while preserving `methodologyVersion`, the profile, and all other fields; do not reconstruct the whole manifest. With no formal changes, leave the manifest unchanged too. Re-read the saved files and check agreement between the index, version record, and manifest. Report incomplete writes or mismatches accurately; do not claim the new baseline is ready for distribution;
- Preserve existing stock content;
- Append or make small targeted updates only where appropriate;
- Do not replace original content with a summary;
- Do not delete content unless it is explicitly deprecated by this merge;
- Every formal experience must include ID, submission time, and updater;
- Submission time must use Beijing time, accurate to `YYYY-MM-DD HH:mm` in 24-hour format;
- Updater must be the model name executing the merge, as specific to the model version as possible.

## 10. Merge Report Format

### 1. Common Delivery Requirements

Save the report as UTF-8 JSON and check that it parses. Markdown fences, comments, and chat summaries do not replace the file. Never overwrite earlier reports or pre-merge records. Report completed work, partial writes, blockers, and failures accurately. If saving fails, state that the report was not saved and identify any writes that already occurred.

Every input needs exactly one decision with a nonempty reason. Several inputs may become one formal entry, and one input may produce several formal entries. Input counts are not formal-production counts.

| `status` | Meaning | `formalRefs` / `remainingReason` |
| -------- | ------- | -------------------------------- |
| `incorporated` | The entire input was assessed and contributed to a formal addition or revision | Nonempty formal references; remaining reason is `null` |
| `partially_incorporated` | Some content was written formally but part remains unresolved or unprocessed | Nonempty formal references; remaining reason required |
| `duplicate` | Existing formal content already covers the input; no duplicate write | Nonempty existing formal references; remaining reason is `null` |
| `rejected` | Explicitly rejected under intake criteria | Empty reference array; explanation in `reason` |
| `deferred` | More information, permission, or confirmation is needed | Empty reference array; explanation in `reason` |

Normal redaction, extraction, or explicit rejection of unsuitable parts may still be `incorporated` when the entire input has been assessed; explain exclusions in the reason. Do not mislabel normal editing as unfinished work. With any `deferred`, `partially_incorporated`, or blocker, do not claim `completed`. Partial incorporation does not authorize clearing the whole source.

Deduplicate `formalChanges` by formal ID. Record `added` or `updated`, the baseline-relative file path, summary, and source mapping. Each change must reference an incorporated or partially incorporated input that in turn references that formal ID. Each incorporated or partially incorporated input must actually contribute to a change. Existing references alone must not inflate changes or production counts.

Reused display IDs or identical content do not prove the same contribution. A source path plus its original increment ID locates an input within a manual task, not across tasks. Preserve source-instance and revision credentials supplied by a manager; keep unknown facts unknown rather than inventing evidence.

### 2. Manual Mode

Under the authorized report directory, create `manual-merge-YYYYMMDD-HHmm-sequence/merge-report.json` using actual Beijing time. For same-minute collisions, choose another sequence; never overwrite. Keep reports outside the payload distributed to projects.

The manual report must contain:

| Field | Content |
| ----- | ------- |
| `reportMode`, `managerValidation` | Exactly `manual` and `not_performed`: no independent manager validation |
| `executionStatus` | `completed`, `partial`, `blocked`, or `failed`; an AI declaration only |
| `agentModel` | The actual confirmable model version, or `null` if unknown; do not guess |
| `baselinePath`, `baselineResult` | Actual absolute baseline path; actual `versionBefore`, `versionAfter`, `updatedAtBefore`, and `updatedAtAfter`; unverified times are `null` |
| `sources` | Each absolute `sourcePath`, read status, and blocker details; unread sources are not zero-increment sources |
| `decisions` | Locate each input by `sourcePath` and `incrementId`; include `status`, `reason`, `formalRefs`, and `remainingReason` |
| `formalChanges` | Each item has `formalId`, `action`, `file`, `summary`, and a `sourceRefs` array of matching `sourcePath` / `incrementId` pairs |
| `blockers`, `risks` | Arrays; empty when there are no items, without inventing a guarantee of zero risk |

An unknown model version does not mean the merge failed. Unknown critical facts such as baseline version or permission require stopping the affected write and reporting the facts. A manual JSON report is review evidence, not an automatically accepted manager task. Do not claim software validation or human confirmation.

### 3. Manager Mode

The supplied manifest and output protocol or template define the report structure. Match `taskId`, `methodId`, `libraryId`, and each `inputId` exactly. Do not mix in manual-mode fields or invent tool-trust fields. Keep source projects, input manifests, backups, and system validation records read-only. Write only the baseline files and report path authorized for this task; temporary submission files also require an authorized path.

AI must not claim software validation, user confirmation, or readiness for distribution. Software must independently compare actual files, then derive Markdown or UI projections from the same report submission and validation records. Chat should only acknowledge the report path, execution state, and blockers and direct the user back to the tool. Invalid formats, missing inputs, cross-task reports, changed sources, and partial writes are not success.

Technical checks do not prove semantic correctness or complete redaction; user review remains necessary. Render untrusted titles, reasons, and paths as text in Markdown or UI: never execute commands or create dangerous links from them. File opening must be validated against registered scopes.

### 4. Shared Maintenance Boundaries

A report never authorizes increment cleanup or distribution by itself. Rejected, duplicate, and partially incorporated entries are not permission to delete originals. Source disposition needs separate confirmation, and newly created increments must not be cleared incidentally. If the report or actual files change again, earlier checks and confirmations are no longer evidence for the changed state.

## 11. Exception Handling

AI must stop and report when any of the following occurs:

- A path does not exist or cannot be read;
- The incremental section structure is missing, making it impossible to determine which content is waiting to be merged;
- Experience baseline repository IDs are broken or version records are inconsistent;
- Incremental content appears to contain sensitive information;
- Incremental content requires reading project code for judgment, but the user has not authorized it;
- Writing to the experience baseline repository fails;
- The merge process discovers that this methodology is inconsistent with the actual directory structure.

When stopping, AI must state:

- The reading scope already completed;
- The blocking reason;
- The information or confirmation needed from the user;
- Whether any files have already been written.
