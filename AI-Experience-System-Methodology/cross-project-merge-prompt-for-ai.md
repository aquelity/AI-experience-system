# AI Experience System Cross-Project Merge Prompt

Copy the prompt below to AI to start a cross-project experience merge. `cross-project-merge-methodology.md` defines the AI-facing principles and boundaries; this file helps you supply paths and launch the task.

By default, process only pending increments under each project's `ai-experience-system/`. Do not scan entire projects, clear increments, or distribute a new baseline before confirmation.

The result must be saved as JSON; a chat summary is not enough. Manual mode is the default. Manager mode requires a complete task manifest, report protocol or template, and output path supplied by the manager. This methodology package does not include manager software.

## Path Examples

Windows:

~~~text
Experience baseline repository:
D:\AI-Experience-Source\AI-Experience-System-Methodology\ai-experience-system

Project payloads to merge:
D:\Projects\AppA\ai-experience-system
D:\Projects\AppB\ai-experience-system
D:\Projects\AppC\ai-experience-system
~~~

macOS / Linux:

~~~text
Experience baseline repository:
/Users/you/AI-Experience-Source/AI-Experience-System-Methodology/ai-experience-system

Project payloads to merge:
/Users/you/projects/app-a/ai-experience-system
/Users/you/projects/app-b/ai-experience-system
/Users/you/projects/app-c/ai-experience-system
~~~

Point each path directly to the `ai-experience-system` directory, not merely the project root.

Manual reports default to `merge-reports/` in the baseline directory's parent, with a new subdirectory per task—not inside `ai-experience-system/`. You may specify another report directory below. Manager mode must use the system-provided path.

## Prompt to Send to AI

Replace the input fields below, then send this section to AI.

Follow `../cross-project-merge-methodology.md` in the parent of the experience baseline repository and merge the following projects' AI Experience System increments into the baseline repository.

If a complete manager task manifest, report protocol or template, and exact output path accompany this task, verify them and use manager mode. Otherwise use manual mode. If manager information was supplied but is incomplete, conflicting, or unreadable, stop and explain; do not bypass checks by falling back to manual mode.

Experience baseline repository path:

~~~text
Fill in the baseline repository's ai-experience-system directory path
~~~

Project payload paths:

~~~text
Fill in project A's ai-experience-system directory path
Fill in project B's ai-experience-system directory path
Fill in project C's ai-experience-system directory path
~~~

Report output directory (optional in manual mode; otherwise use the default):

~~~text
Fill in a report directory, or leave this instruction to use the default
~~~

Execution requirements:

1. Read the baseline's `00_ai-experience-index.md`, then `../cross-project-merge-methodology.md` in its parent. Complete the existing-manifest, version, and authorization checks in step 7 before any formal writes.
2. Read only pending incremental sections in the project payloads.
3. Do not scan entire projects or read unrelated files.
4. Deduplicate, filter, classify, and assess the increments.
5. Do not merge low-value, unverified, project-private, or duplicate content.
6. Write eligible content to formal baseline sections and assign formal IDs.
7. Before changing formal experience, check the existing `../method.json` one directory above the baseline, if present. It must parse as JSON, declare `schemaVersion=1`, `methodId=ai-experience-system`, `language=en-US`, and `projectPayloadDirectory=ai-experience-system`, and its `baselineVersion` must match the current index. If `VERSION.md` exists beside it, its methodology version must also match `methodologyVersion`. Stop before writes if identity or versions conflict or the file cannot be read. Only when formal experience changes, advance the index baseline version, version record, and this existing manifest's `baselineVersion` once, keeping them consistent. Preserve `methodologyVersion`, the profile, and all other fields. With no formal changes, preserve versions, the original update time, and the manifest. If a manual layout has no `method.json`, do not create one or claim CLI distribution readiness. Manager mode must still honor its allowed-write protocol; do not invent `baseline.json`.
8. Save a UTF-8 JSON report under Section 10 of the methodology:
   - Manual mode: create a distinct, non-conflicting task subdirectory under the specified report directory or the default parent `merge-reports/`, and save `merge-report.json`. This prompt authorizes writes only to the baseline, the `baselineVersion` of the existing `../method.json` verified in step 7, and that report scope. If additional task restrictions do not authorize that manifest, stop before changing formal experience and request the missing authorization. Source projects remain read-only. If the directory is unwritable, stop and explain; do not silently choose another location.
   - Set `reportMode=manual` and `managerValidation=not_performed`. Account for each source path and original increment ID; do not fabricate task IDs, library identities, or tool credentials.
   - Manager mode: read the supplied task manifest and output template, give exactly one decision per `inputId`, and write only authorized baseline files, explicitly authorized baseline metadata, and the designated report. Do not modify task input manifests, backups, or validation records.
   - Explain incorporated, duplicate, rejected, and deferred inputs individually. Use `partially_incorporated` when a real formal write leaves unresolved content; keep formal references and explain what remains.
   - Save actual before/after versions and times, formal change mappings, blockers, and risks. Several inputs combined into one entry do not count as several new formal entries.
   - Report failures, blockers, and partial writes accurately. If saving fails, say the report was not saved and identify writes already made; do not claim a manager received it.
9. Do not clear project increments before I confirm.
10. Do not distribute the new baseline to projects before I confirm.
11. Do not delete or rewrite project formal experience.
12. Check for an unfinished merge before starting. Repair the original task rather than treating residual writes as accepted content in a new task. Manager repair keeps the original `taskId` and snapshots. Stopping or cancelling does not revoke an external Agent's existing write permissions.
13. Check that JSON parses and mappings agree with actual files. Do not fill in software validation, user acceptance, or distribution authorization. In chat, acknowledge only the report path, execution state, and blockers; in manager mode, direct the user back to the software for checking.
