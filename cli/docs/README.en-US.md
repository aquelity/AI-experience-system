# @aquelity/methods

Shared command-line installer for the Aquelity Harnessing AI Methodology Series.

[English](https://www.npmjs.com/package/@aquelity/methods#english) | [简体中文](https://www.npmjs.com/package/@aquelity/methods#简体中文)

The CLI provides bilingual interaction, local installation, project onboarding, read-only diagnostics, and shared completion checks. AI Experience System uses a baseline cycle; Project Memory is maintained independently per project, without cross-project merging or redistribution.

## Available Methodologies

| No. | Methodology | What it does | Languages |
| --- | ----------- | ------------ | --------- |
| 01 | [AI Experience System](https://github.com/aquelity/AI-experience-system) | Turns verified pitfalls and fixes into reusable experience, with cross-project merging and distribution. | English / 简体中文 |
| 02 | [Project Memory System](https://github.com/aquelity/project-memory-system) | Keeps current truth and decision evolution distinct so new AI sessions understand what governs now and why. | English / 简体中文 |

Both are available in this published CLI. Each methodology has its own version and can be used independently or alongside the other in one project.

## Quick Start

Requires **Node.js 22+**, which includes npm. No source checkout, build step, or separate pnpm installation is needed.

Choose a methodology and run its command; the CLI will ask where to save it and which project to onboard.

### 01 · AI Experience System

```bash
npx @aquelity/methods@latest init ai-experience-system --lang en-US
```

### 02 · Project Memory System

```bash
npx @aquelity/methods@latest init project-memory-system --lang en-US
```

For an ongoing project, installation only adds the template and rules. Use the installed [scenario prompts](https://github.com/aquelity/project-memory-system/blob/main/Project-Memory-System-Methodology/five-scenario-prompts-for-ai.md) to have AI review actual materials and initialize memory. It does not reconstruct project history automatically.

### Explicit paths and additional projects

Example with paths supplied:

```bash
npx @aquelity/methods@latest --ui-lang en-US init ai-experience-system --root "./AquelityMethods" --project "./your-project" --lang en-US
```

Add another project and inspect status:

```bash
npx @aquelity/methods@latest --ui-lang en-US add-project ai-experience-system --project "./another-project" --lang en-US
npx @aquelity/methods@latest --ui-lang en-US status
```

`--root` specifies where to store your Aquelity methodologies. The CLI creates an `Aquelity` folder inside that directory, with language-specific methodology packages under `Methods`. The confirmation shows the final full path. `--project` is the project to connect; it serves a different purpose and need not share the same location. Add `--yes` for unattended installation; a new unattended installation requires both paths and an explicit content language.

## Language Selection

The first prompt is bilingual: `请选择方法论语言 / Choose a methodology language`. Available content languages depend on the selected methodology: Experience and Memory both provide Chinese and English. An English interface does not imply English content availability. No automatic fallback or language migration occurs.

| Command | Meaning of `--lang` | When omitted |
| ------- | ------------------ | ------------ |
| `init`, `add-project` | Content language to install | Ask for a new project; inherit an existing project's actual language |
| `status` | Filter by content language | Show all language groups; unknown projects still report errors |
| `sync-project` | Assert the target project's language | Use its actual language |
| `sync-all` | Filter by content language | Use each project's language-specific local baseline |

`--ui-lang` is a global option placed before the command. It changes interface text only, not content, project filtering, or stored preferences. Interface priority is: explicit UI override, current explicit or selected content language, uniquely identified project language, last successful onboarding preference, then bilingual. Read-only checks, previews, cancellation, and failures do not save a new language preference.

Each methodology within a project uses one content language. Different methodologies have independent bindings. Conflicting directories or records, dual-language payloads for the same methodology, or unknown provenance cause a stop without modifying rules or taking over unknown content.

## Agent Rules and Completion Checks

The CLI merges this method's rules and check into project-root `AGENTS.md`, preserving existing rules, line endings, other methodologies, and handwritten checks. Repeated onboarding does not duplicate content.

One `AQUELITY:COMPLETION-CHECKS` region contains independently managed `AQUELITY:CHECK:<method-id>` blocks. Damaged, repeated, reversed, overlapping, or out-of-region markers cause a stop rather than guessed repair. The methodology's own `AGENTS.md` remains the source of check text.

Checks are performed afresh for every task, not permanently ticked. `status` checks the managed blocks required by the installed local package; it cannot prove that an Agent loaded or executed them. The CLI does not automatically configure `CLAUDE.md`, Cursor rules, or other private tool entry points. Merge or reference the rules there as your tool requires.

## Baseline Distribution

First use the merge prompt to have AI assess project increments, deduplicate them, assign formal IDs, synchronize the baseline version in the index and existing `method.json`, and save its JSON report. Review the actual changes. A merge does not authorize clearing source-project increments: handle completed entries only after a separate explicit decision, and retain partially incorporated, deferred, and newly added content. Then preview and confirm distribution. Projects do not have to clear their increments first; local changes require project-specific snapshot confirmation. The baseline library itself must have no unresolved pending increments before it can be distributed. The CLI does not judge semantic merge correctness and never replaces a personal baseline with an npm starter template.

Preview and distribute to registered projects:

```bash
npx @aquelity/methods@latest --ui-lang en-US sync-all ai-experience-system --dry-run
npx @aquelity/methods@latest --ui-lang en-US sync-all ai-experience-system --yes
```

For one registered project:

```bash
npx @aquelity/methods@latest --ui-lang en-US sync-project ai-experience-system --project "./your-project" --dry-run
npx @aquelity/methods@latest --ui-lang en-US sync-project ai-experience-system --project "./your-project" --yes
```

- `--dry-run` writes no project files, configuration, locks, staging, or backups. It shows source, versions, target, increments, proposed backup path, and risks.
- The source must be the configured, valid local baseline with no pending increments or scan warnings. Targets must be CLI-registered projects with valid installation records. Unknown manually copied directories are not automatically adopted.
- Pending increments, local edits outside incremental sections, or a missing baseline fingerprint require separate snapshot confirmation. After confirming that work was merged or safely retained, supply the preview's `--confirm-merged <token>`. Repeat the option for multiple projects. Never copy a token without reviewing the corresponding difference.
- Tokens bind the method, language, project, source, and target snapshots. Changed content invalidates old tokens. `--yes` does not bypass this protection; noninteractive writes require it as well.
- Before replacement, the complete old payload is backed up inside the project as `<payload-directory>.backup-<unique-id>`. The payload is `ai-experience-system` for English or `AI经验体系` for Chinese. Backups are retained after success. Sync changes only the payload and installation record, not Agent rules, business files, or user configuration.
- Batch operations group projects by actual language and use the matching baseline. One failure does not stop other projects; an unavailable language source blocks that group, and a source changed mid-run stops its remaining writes. The batch is not an all-or-nothing transaction.
- Unknown or conflicting projects remain visible even with a language filter. Downgrades, incomparable versions, broken indexes, links, nested payloads, and operation locks fail closed. Pause other AI writes to affected directories; locks cannot restrain external editors that ignore them.
- Exit code `0`: all synced or unchanged, or a preview with all ready or unchanged. Exit code `1`: any confirmation required, blocked, cancelled, or failed item. A nonzero code does not mean nothing was written in the batch.

On failure, the CLI attempts to restore the previous directory. If another writer changed the new content, it preserves that content and the old backup and reports recovery failure rather than deleting concurrent work. Inspect results and backups before retrying. These are process-level protections, not a cross-file power-loss atomicity guarantee.

## Installation Safety

- Experience support is mirror-mode installation, onboarding, status, and distribution. Memory supports independent installation, onboarding, and diagnostics, not baseline replacement. Neither provides shared-baseline mode or automatic semantic merging.
- Reusing a valid local methodology package preserves its actual installed baseline; the bundled version does not silently overwrite it.
- Unattended repeat onboarding preserves existing experience and versions. Interactive replacement requires a backup. Unknown directories are not taken over.
- Attachment failures attempt to revert changes from that operation without overwriting concurrent work. Recovery errors and backup paths are reported. A methodology package already installed locally is retained if project attachment later fails; these outcomes are reported separately.
- Symlinks and Windows junctions are not supported for installation. Existing operation locks require inspection; the CLI does not steal them.
- No uninstall command is exposed. Internal text-composition support for removing one managed block is not automatic uninstall or support for methodologies outside the catalog.
- A newly installed complete baseline package includes the content LICENSE and NOTICE; only the runtime payload goes into the project.

Configuration lives in the operating system's user configuration directory. For isolated tests, set `AQUELITY_CONFIG_DIR` to a separate directory; this is not the experience-content directory. Never run destructive acceptance tests on real projects.

## Local Development

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm pack --pack-destination ./package-artifacts
node dist/index.js --help
```

`assets/` is generated; do not edit it. Build and runtime share `catalog/methods.json` and the same package identity, required-file, and version checks. Only enabled packages enter the published payload.

## Publishing

Use pnpm to build, pack, and verify the actual package. Extract it into a clean candidate directory, then use `npm publish <candidate-directory> --ignore-scripts` for publication. This step deliberately uses npm: pnpm 10.x converts directory input back into a temporary tarball, which can leak local resolution fields into public metadata. Do not publish a local tarball directly. After publication, check both package contents and registry metadata: version, integrity, and any `_from`, `_resolved`, or local-path fields. Do not withdraw an old version before its replacement passes online verification.

## Licensing

CLI code is Apache-2.0; bundled methodology content remains CC BY 4.0. The npm package includes both `assets/methods/LICENSE` and `assets/methods/NOTICE.md`. Methodology, experience baseline, and CLI versions are independent. Aquelity names, logos, and series marks are excluded from the license grant. See [LICENSE](https://github.com/aquelity/AI-experience-system/blob/main/cli/LICENSE). In the source repository, the content notice is the repository-root `NOTICE.md` (`../NOTICE.md` from this directory); in the installed npm package, it is `assets/methods/NOTICE.md`. These locations differ between the two distributions.

## Choosing a Methodology and Project Memory

`list` shows bundled methods and languages. `init` and `add-project` accept `ai-experience-system` or `project-memory-system`; omitting the ID still defaults to experience. Multiple methodologies may coexist in one project, with independent language/version records and a shared completion-check region.

Use Project Memory directly from the published CLI:

```bash
npx @aquelity/methods@latest --ui-lang en-US list
npx @aquelity/methods@latest init project-memory-system --lang en-US
npx @aquelity/methods@latest add-project project-memory-system --lang en-US
npx @aquelity/methods@latest --ui-lang en-US status --method project-memory-system
npx @aquelity/methods@latest --ui-lang en-US doctor --method project-memory-system
```

Memory installs three Markdown files (index, current truth, history) and a hidden installation record. Repeat onboarding preserves memory and its version; no template-replacement option is offered. Unknown or incomplete existing directories cause a stop. Do not delete valuable memory to make installation proceed; manual onboarding remains available under the methodology instructions.

For an ongoing project, give the installed initialization prompt to AI; the CLI does not invent project facts. New projects accumulate actual decisions, not fictitious history. `doctor` is a read-only `status` alias, not automatic repair or proof of AI initialization. Baseline `sync-project` and `sync-all` explicitly reject memory. The baseline-distribution and interactive replacement instructions above apply only to AI Experience System.

Edit memory content in its own methodology repository, then explicitly refresh the snapshot:

```bash
node scripts/stage-memory-sources.mjs --source "path-to-project-memory-public-root"
pnpm build
```

Tracked `method-sources/` files are generated snapshots, not a second editorial source. They contain only allowlisted bilingual materials, corresponding LICENSE/NOTICE files, and file hashes, never private source paths. Normal builds verify the snapshot inside the public checkout without another repository or private Workspace. Re-export instead of editing snapshots by hand. Each installed package uses its own source's licensing declarations.

