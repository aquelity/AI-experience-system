# SP-001 Troubleshoot Multi-Layer Escaping in Remote Commands

## 1. Basic Information

| Field | Content |
| ----- | ------- |
| ID | SP-001 |
| Title | Troubleshoot multi-layer escaping in remote commands |
| Tags | SSH, Shell, SQL, Remote servers, Escaping |
| Applies when | Complex commands, SQL, or multi-line scripts sent over SSH lose quotes, expand variables too early, or break case-sensitive SQL identifiers |
| Does not apply when | Simple single-line commands without variables, quotes, redirection, multi-line scripts, or SQL |
| Submitted at | 2026-07-10 09:38 |
| Updated by | GPT-5 Codex |

## 2. Problem to Solve

The local Shell, SSH, remote Shell, and database client introduce multiple parsing layers. Directly concatenating complex commands can cause:

- Variables to expand in the local Shell.
- Quotes to disappear in transit.
- Special characters to be interpreted again remotely.
- Case-sensitive SQL identifiers to change.
- Misleading errors that appear to indicate missing tables or commands.

## 3. Preconditions

Confirm the local Shell (such as PowerShell, Bash, or Zsh), remote Shell (such as Bash or Sh), whether production data is involved, whether a read-only transaction is required, and whether the command contains `$`, quotes, backslashes, multi-line SQL, or case-sensitive identifiers. Check whether a temporary-file workflow is safer.

## 4. Workflow

1. A simple single-line command may be executed directly after checking local Shell syntax.
2. For complex SQL, multi-line scripts, or nested quoting, stop tweaking here-doc syntax.
3. Prefer: prepare a local script or SQL file, encode or securely transfer it, execute it remotely as a file, then remove the temporary file.
4. Use a read-only transaction for read-only audits and roll it back after inspection.
5. Preserve required quotes around case-sensitive database table or column names.
6. After a failure, identify which parsing layer damaged the command before concluding that a remote environment or database object is missing.

## 5. Verification

- Inspect a safe, reviewable version of the final remote script or SQL first.
- Confirm variables, quotes, and case-sensitive identifiers remain intact.
- Execute the intended command only after those checks.
- Check its exit code, target output, and temporary-file cleanup.
- For read-only audits, confirm the transaction was rolled back.

## 6. Common Mistakes

- Repeatedly changing quotes after the first here-doc failure.
- Treating a local Shell error as a remote error.
- Treating `relation does not exist` caused by lost SQL quotes as proof of a missing table.
- Running unverified multi-line commands in production.
- Leaving remote temporary files behind.

## 7. Sanitized Example

For a read-only SQL audit over SSH: prepare the SQL file locally, confirm it uses a read-only transaction, securely transfer it to a remote temporary path, execute it through the database client as a file, inspect the output, and remove the remote file.

Do not concatenate complex SQL with nested quotes and variables into one SSH command.
