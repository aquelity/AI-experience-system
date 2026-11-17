# SP-003 Layered Troubleshooting for pnpm Installation Failures on Windows

> A public specialized experience example selected from the author’s working baseline, `AES-ZH-0.3`. The source ID and original metadata are retained, with wording adapted for public use. This is not an addition to the default template’s formal experience, nor a repair script for AI to execute unconditionally.

| Field | Content |
| ----- | ------- |
| ID | SP-003 |
| Tags | Windows, pnpm, node_modules, EPERM, dependency management |
| Submitted | 2026-08-10 21:27 (Beijing time, UTC+8) |
| Updated by | GPT-5 Codex |

## 1. When to Use

Use this workflow when `pnpm install`, `pnpm add`, or dependency imports on Windows show one of these symptoms:

- ndjson logs contain an unexpected `bareSpecifier` absent from the project manifest and lockfile;
- installation ends with an `UNKNOWN` error opening a dependency’s `package.json`, possibly even with exit code 0, while the package is incomplete;
- repeated `EPERM` errors occur during `copyfile`, `importPackage`, or imports from the pnpm store;
- subsequent commands report `ERR_MODULE_NOT_FOUND`, missing local executables, or unreadable type declarations.

## 2. Handling

1. Record the Node and pnpm versions, project `packageManager`, store path, `node-linker`, and original exit code. Use `pnpm install --reporter=ndjson` to capture the first real failure; do not start by changing application code. Run installation commands only in the authorized target project.
2. If logs consistently indicate a parsing defect in a particular pnpm version, and `package.json`, the lockfile, and `.npmrc` contain no matching input, pin a compatible version with a verified fix at project level. Do not start by changing the global PATH or downgrading across major versions.
3. If opening package manifests repeatedly fails in isolated linker mode and the evidence points to file locks or linking behavior, temporarily test `--config.node-linker=hoisted`. Decide whether to persist `node-linker=hoisted` in the project’s `.npmrc` only after verifying the result.
4. If pnpm and the store are correct but `copyfile` or `importPackage` keeps failing with `EPERM`, obtain confirmation before moving the existing `node_modules` to a backup location verified to be inside the workspace or a designated temporary directory. Then use the confirmed pnpm executable and store to run `pnpm install --offline --frozen-lockfile --package-import-method copy`. Do not recursively relax ACLs.
5. Change only one variable within one branch at a time. After each reinstall, rerun the original failing command so that stacked workarounds do not obscure the cause.

## 3. Completion Criteria

- Installation exits with code 0 and no `UNKNOWN`, `EPERM`, or parsing errors.
- `pnpm list` locates the key dependencies, and the local `.bin` entry points exist.
- The originally failing import, typecheck, test, or build actually passes.
- The manifest and lockfile agree; global pnpm, store settings, and directory permissions were not changed without evidence.
- If only a temporary linker or copy-based installation works, the report records the environment difference and ongoing maintenance cost.

## 4. Risks and Boundaries

- Exit code 0 does not prove that dependencies are complete. Verify the actual import or build.
- Offline installation requires the necessary packages and metadata to be cached locally. If they are missing, record the gap and separately confirm whether network installation is allowed; do not repeatedly retry or claim success.
- `hoisted` changes dependency visibility and can hide undeclared dependencies. Preserve lockfile discipline and application-level verification.
- Resolve and verify absolute paths before moving or cleaning `node_modules`. Never recursively delete the workspace root or a path derived from an unchecked variable. Without authorization, report the need rather than moving or cleaning files yourself.
- No branch is guaranteed to apply to every Windows or pnpm version. Follow the real logs, rather than treating one project’s workaround as a universal cause.

[Back to the README examples](../../README.md#what-does-an-experience-entry-look-like)
