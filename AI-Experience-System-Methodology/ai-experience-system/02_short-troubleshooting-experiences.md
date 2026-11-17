# Short Troubleshooting Experience

These entries help AI quickly diagnose and resolve a problem after it appears. Keep them concise, precise, and verifiable—not long tutorials.

## 1. Usage Rules

When errors, unexpected behavior, garbled text, failed commands, broken formatting, or tool anomalies appear, search `00_ai-experience-index.md` by the original error, symptoms, tool, environment, and goal. Then read the matching entry.

Each entry needs an ID, symptoms, applicable environment, remedy, verification, submission time, and updater.

## 2. Formal Short Experience

### SE-001 Specify UTF-8 explicitly when reading text in PowerShell

| Field | Content |
| ----- | ------- |
| ID | SE-001 |
| Tags | Windows, PowerShell, Encoding |
| Symptoms | Markdown, JSON, YAML, TypeScript, JavaScript, CSV, or other text reads show garbled characters, question marks, replacement characters, or unexpected sequences such as `馃` and `鏇` |
| Environment | Windows PowerShell, especially projects with non-ASCII paths or content |
| Remedy | Explicitly specify UTF-8 when reading text, for example: `Get-Content -LiteralPath 'path\to\file.md' -Encoding UTF8` |
| Verification | Reread the file and confirm non-ASCII text, emoji, and special characters display correctly before interpreting the content |
| Submitted at | 2026-07-10 09:38 |
| Updated by | GPT-5 Codex |

### SE-002 Avoid piping Python source containing non-ASCII text on Windows

| Field | Content |
| ----- | ------- |
| ID | SE-002 |
| Tags | Windows, Python, PowerShell, Encoding |
| Symptoms | Passing Python source containing non-ASCII text, multiple lines, or file operations through a PowerShell pipeline to `python -` produces question marks, garbled text, or unrecognized paths |
| Environment | Windows PowerShell and Python; non-ASCII source, multi-line logic, or text-file operations |
| Remedy | Do not pipe complex Python source. Use a standalone script file and specify `encoding="utf-8"` for Python text reads and writes |
| Verification | Run the script and inspect its output and target files to confirm the non-ASCII content remains intact |
| Submitted at | 2026-07-10 09:38 |
| Updated by | GPT-5 Codex |

## 3. Pending Incremental Short Experience

Record new short experience here first. The experience baseline repository assigns formal `SE-xxx` IDs during a cross-project merge.

<!-- No incremental short experience yet. Start with INC-SE-001 when adding the first real entry. -->

## 4. Intake Criteria

Record problems with clear symptoms and remedies, verified commands or workflows, and troubleshooting experience that can be reused in similar tasks.

Do not record problems with neither reproducibility nor a verification method, one-task context, lengthy process logs, or exploration without a conclusion.
