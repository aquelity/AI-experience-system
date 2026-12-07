# @aquelity/methods

[English](#english) | [简体中文](#简体中文)

## English

Shared command-line installer for the Aquelity Harnessing AI Methodology Series.


The CLI provides bilingual interaction, local installation, project onboarding, read-only diagnostics, and shared completion checks. AI Experience System uses a baseline cycle; Project Memory is maintained independently per project, without cross-project merging or redistribution.

### Available Methodologies

| No. | Methodology | What it does | Languages |
| --- | ----------- | ------------ | --------- |
| 01 | [AI Experience System](https://github.com/aquelity/AI-experience-system) | Turns verified pitfalls and fixes into reusable experience, with cross-project merging and distribution. | English / 简体中文 |
| 02 | [Project Memory System](https://github.com/aquelity/project-memory-system) | Keeps current truth and decision evolution distinct so new AI sessions understand what governs now and why. | English / 简体中文 |

Both are available in this published CLI. Each methodology has its own version and can be used independently or alongside the other in one project.

### Quick Start

Requires **Node.js 22+**, which includes npm. No source checkout, build step, or separate pnpm installation is needed.

Choose a methodology and run its command; the CLI will ask where to save it and which project to onboard.

#### 01 · AI Experience System

```bash
npx @aquelity/methods@latest init ai-experience-system --lang en-US
```

#### 02 · Project Memory System

```bash
npx @aquelity/methods@latest init project-memory-system --lang en-US
```

For an ongoing project, installation only adds the template and rules. Use the installed [scenario prompts](https://github.com/aquelity/project-memory-system/blob/main/Project-Memory-System-Methodology/five-scenario-prompts-for-ai.md) to have AI review actual materials and initialize memory. It does not reconstruct project history automatically.

#### Explicit paths and additional projects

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

### Language Selection

The first prompt is bilingual: `请选择方法论语言 / Choose a methodology language`. Available content languages depend on the selected methodology: Experience and Memory both provide Chinese and English. An English interface does not imply English content availability. No automatic fallback or language migration occurs.

| Command | Meaning of `--lang` | When omitted |
| ------- | ------------------ | ------------ |
| `init`, `add-project` | Content language to install | Ask for a new project; inherit an existing project's actual language |
| `status` | Filter by content language | Show all language groups; unknown projects still report errors |
| `sync-project` | Assert the target project's language | Use its actual language |
| `sync-all` | Filter by content language | Use each project's language-specific local baseline |

`--ui-lang` is a global option placed before the command. It changes interface text only, not content, project filtering, or stored preferences. Interface priority is: explicit UI override, current explicit or selected content language, uniquely identified project language, last successful onboarding preference, then bilingual. Read-only checks, previews, cancellation, and failures do not save a new language preference.

Each methodology within a project uses one content language. Different methodologies have independent bindings. Conflicting directories or records, dual-language payloads for the same methodology, or unknown provenance cause a stop without modifying rules or taking over unknown content.

### Agent Rules and Completion Checks

The CLI merges this method's rules and check into project-root `AGENTS.md`, preserving existing rules, line endings, other methodologies, and handwritten checks. Repeated onboarding does not duplicate content.

One `AQUELITY:COMPLETION-CHECKS` region contains independently managed `AQUELITY:CHECK:<method-id>` blocks. Damaged, repeated, reversed, overlapping, or out-of-region markers cause a stop rather than guessed repair. The methodology's own `AGENTS.md` remains the source of check text.

Checks are performed afresh for every task, not permanently ticked. `status` checks the managed blocks required by the installed local package; it cannot prove that an Agent loaded or executed them. The CLI does not automatically configure `CLAUDE.md`, Cursor rules, or other private tool entry points. Merge or reference the rules there as your tool requires.

### Baseline Distribution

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

### Installation Safety

- Experience support is mirror-mode installation, onboarding, status, and distribution. Memory supports independent installation, onboarding, and diagnostics, not baseline replacement. Neither provides shared-baseline mode or automatic semantic merging.
- Reusing a valid local methodology package preserves its actual installed baseline; the bundled version does not silently overwrite it.
- Unattended repeat onboarding preserves existing experience and versions. Interactive replacement requires a backup. Unknown directories are not taken over.
- Attachment failures attempt to revert changes from that operation without overwriting concurrent work. Recovery errors and backup paths are reported. A methodology package already installed locally is retained if project attachment later fails; these outcomes are reported separately.
- Symlinks and Windows junctions are not supported for installation. Existing operation locks require inspection; the CLI does not steal them.
- No uninstall command is exposed. Internal text-composition support for removing one managed block is not automatic uninstall or support for methodologies outside the catalog.
- A newly installed complete baseline package includes the content LICENSE and NOTICE; only the runtime payload goes into the project.

Configuration lives in the operating system's user configuration directory. For isolated tests, set `AQUELITY_CONFIG_DIR` to a separate directory; this is not the experience-content directory. Never run destructive acceptance tests on real projects.

### Local Development

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm pack --pack-destination ./package-artifacts
node dist/index.js --help
```

`assets/` is generated; do not edit it. Build and runtime share `catalog/methods.json` and the same package identity, required-file, and version checks. Only enabled packages enter the published payload.

### Publishing

Use pnpm to build, pack, and verify the actual package. Extract it into a clean candidate directory, then use `npm publish <candidate-directory> --ignore-scripts` for publication. This step deliberately uses npm: pnpm 10.x converts directory input back into a temporary tarball, which can leak local resolution fields into public metadata. Do not publish a local tarball directly. After publication, check both package contents and registry metadata: version, integrity, and any `_from`, `_resolved`, or local-path fields. Do not withdraw an old version before its replacement passes online verification.

### Licensing

CLI code is Apache-2.0; bundled methodology content remains CC BY 4.0. The npm package includes both `assets/methods/LICENSE` and `assets/methods/NOTICE.md`. Methodology, experience baseline, and CLI versions are independent. Aquelity names, logos, and series marks are excluded from the license grant. See [LICENSE](https://github.com/aquelity/AI-experience-system/blob/main/cli/LICENSE). In the source repository, the content notice is the repository-root `NOTICE.md` (`../NOTICE.md` from this directory); in the installed npm package, it is `assets/methods/NOTICE.md`. These locations differ between the two distributions.

### Choosing a Methodology and Project Memory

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

---

## 简体中文

Aquelity AI 驾驭方法论系列的共享命令行安装器。

提供双语交互、本地安装、项目接入、只读诊断和统一任务自检区。AI 经验体系采用基线循环；项目记忆按项目独立维护，不使用经验合并或再次分发。

### 已支持的方法论

| 编号 | 方法论 | 用途 | 语言 |
| ---- | ------ | ---- | ---- |
| 01 | [AI 经验体系](https://github.com/aquelity/AI-experience-system) | 将验证过的避坑和解决方法沉淀为经验，支持跨项目合并与分发。 | 简体中文 / English |
| 02 | [项目记忆体系](https://github.com/aquelity/project-memory-system) | 分开维护当前真相与决策演进，让新接手的 AI 知道现在以什么为准，也理解为什么。 | 简体中文 / English |

这两套方法论均已包含在正式 CLI 中，版本分别维护；可以独立使用，也可以在同一项目配合使用。

### 快速开始

需要 **Node.js 22 或更高版本**（自带 npm），无需下载源码、构建或另外安装 pnpm。

选择一套方法论执行，随后按提示选择方法论保存目录和目标项目目录。

#### 01 · AI 经验体系

```bash
npx @aquelity/methods@latest init ai-experience-system --lang zh-CN
```

#### 02 · 项目记忆体系

```bash
npx @aquelity/methods@latest init project-memory-system --lang zh-CN
```

已有项目安装后只完成模板与规则接入；还需使用配套[场景提示词](https://github.com/aquelity/project-memory-system/blob/main/项目记忆体系方法论/五大场景提示词_AI用.md)，让 AI 基于实际材料初始化记忆，不会自动恢复项目历史。

#### 其他常用命令

```bash
npx @aquelity/methods@latest add-project ai-experience-system
npx @aquelity/methods@latest status
npx @aquelity/methods@latest sync-project ai-experience-system --project "./your-project" --dry-run
npx @aquelity/methods@latest sync-all ai-experience-system --dry-run
```

非交互示例：

```bash
npx @aquelity/methods@latest init ai-experience-system --root "D:\OpenSource" --project "D:\Projects\middle-platform" --lang zh-CN --yes
npx @aquelity/methods@latest add-project ai-experience-system --project "D:\Projects\project-b" --lang zh-CN --yes
```

`--root` 指定 Aquelity 方法论的保存目录，CLI 会在该目录下创建 `Aquelity` 文件夹，再将各语言方法论包保存到其中的 `Methods` 目录。确认时会显示最终完整路径。`--project` 指定要接入的项目根目录；两者不是同一个用途，不需要放在一起。

### 语言选择 / Language selection

新项目交互安装时，CLI 会显示双语选择：`请选择方法论语言 / Choose a methodology language`。可选内容语言由当前方法论清单决定；经验与记忆均提供中英文。选择后安装对应语言包，不自动回退或混用；英文界面不等于英文内容可用。

`--lang` 接受精确值 `zh-CN`、`en-US`。新项目使用 `--yes` 或无交互终端安装时必须显式提供；已接入项目可省略并沿用其安装记录中的语言。不会根据操作系统、路径或历史界面偏好猜测新项目的内容语言。

| 命令 | `--lang` 的含义 | 省略时 |
| ---- | -------------- | ------ |
| `init`、`add-project` | 安装的内容语言 | 新项目弹出选择；已接入项目沿用实际语言 |
| `status` | 按内容语言筛选 | 按语言显示全部；未知语言的项目仍报告异常 |
| `sync-project` | 校验目标项目语言 | 使用目标项目的实际语言 |
| `sync-all` | 按内容语言筛选 | 按每个项目的实际语言分别使用对应基线 |

全局 `--ui-lang` 只改变界面，不选择内容、不筛选项目，也不保存为下次偏好。例如，用英文界面安装中文内容：

```bash
npx @aquelity/methods@latest --ui-lang en-US init ai-experience-system --root "./AquelityMethods" --project "./your-project" --lang zh-CN --yes
```

界面优先级：`--ui-lang`、本次明确或选定的内容语言、可唯一确定的项目语言、最近成功接入的内容语言偏好、双语。只读查询、预览、取消或失败不会保存新的语言偏好。

同一项目只接入本方法论的一种语言。`--lang` 不会执行跨语言迁移；目录和安装记录冲突、存在双语言载荷或无法确认来源时停止，不更新规则或接管未知目录。

The first language prompt is bilingual. Content languages depend on the selected methodology; use `list` to inspect availability. For unattended onboarding, supply an available `--lang` and `--yes`. `--ui-lang en-US` selects an English interface only; it does not change the content language. One project uses one content language per methodology; regular commands do not migrate it.

### 安全边界

- 经验体系支持镜像模式的安装、接入、只读状态及基线分发；项目记忆支持独立安装、接入与只读诊断，不支持跨项目合并或基线替换。均不支持共享基线模式或自动语义合并。
- 复用已保存的方法论包时以实际已安装的有效版本为准，不自动覆盖用户基线，不冒充内置新版本。
- 已接入项目在 `--yes` 下保留原经验和版本；交互重新复制有效载荷时必须先备份。无法确认来源或语言的同名目录不自动接管。
- `--yes` 或无交互终端时必须提供项目路径；新项目还需 `--lang`，首次非交互安装还需 `--root`。
- AGENTS 标记残缺、重复或倒序时停止，不继续追加；只修改有效托管块，保留其他规则和换行。
- 使用规则按方法论ID独立托管；自检项合并到唯一的 `AQUELITY:COMPLETION-CHECKS` 区内，以 `AQUELITY:CHECK:<方法论ID>` 标记。重复安装不重复追加，更新只改本方法论条目，其他条目和项目手写检查保留。标记交叉或子块落在公共区外时停止。
- 自检内容仍来自方法论自己的 `AGENTS.md`，不维护第二份文本源。每个任务重新判断，不要求AI永久勾选或修改规则文件；`status`核对当前本地方法论要求的自检项是否存在，不代表AI实际执行过。
- 当前 CLI 未提供卸载命令；内部文本合成支持按 ID 移除单项，不等于开放自动卸载或支持清单之外的方法论。
- 失败时尝试恢复本次项目改动，保留已有内容；其他进程已修改的数据不强行覆盖。若恢复失败会给出备份路径及错误，不能继续宣称成功。
- 方法论包已安装到本地但项目接入失败时，本地包会保留；错误输出会区分这两种状态。
- 当前不支持通过符号链接或 Windows junction 安装；操作锁已存在时需先人工确认其他进程或中断状态，不自动抢锁。
- `status` 的“托管块有效”不代表 Agent 已实际加载规则；缺失、损坏或不可读的项目会显示异常，不当作健康零增量。
- 新安装的完整方法论包携带 CC BY 4.0 的 LICENSE 和 NOTICE；项目内仅放运行载荷。

默认配置位于系统用户配置目录。测试或隔离使用时可显式设置 `AQUELITY_CONFIG_DIR` 指定独立配置目录；它不是经验内容目录。不要对真实项目执行未经确认的覆盖测试。

备份和失败恢复是进程内保护，不承诺跨多个文件在断电时整体原子。

### 新基线分发

先用合并提示词让 AI 筛选项目增量、分配正式编号，同步总索引与现有 `method.json` 的基线版本，并保存 JSON 报告，再由你审核实际变化。合并不自动授权清空来源项目增量；仅在单独确认后处理已完成的条目，部分纳入、待处理及合并后新增的内容不得顺带删除。随后预览并确认分发；来源项目有增量不等于必须先清空，CLI 会要求对应项目的快照确认。基线库母本自身的待处理增量则须先完成处理，才能作为分发源。CLI **不判断经验在语义上是否已经合并**，也不会把 npm 内置模板替代你的本地母本。

预览并分发：

```bash
npx @aquelity/methods@latest sync-all ai-experience-system --dry-run
npx @aquelity/methods@latest sync-all ai-experience-system --yes
```

只分发一个已登记项目：

```bash
npx @aquelity/methods@latest sync-project ai-experience-system --project "./your-project" --dry-run
npx @aquelity/methods@latest sync-project ai-experience-system --project "./your-project" --yes
```

- `--dry-run` 不写项目、配置、锁、暂存或备份。预览输出来源、版本、目标、增量、拟用备份位置和风险。
- 源必须是已配置且有效的本地基线库，源增量区必须为空且扫描无异常。目标必须是 CLI 已登记且安装记录有效的项目；手动接入的未知目录不会被自动接管。
- 项目有增量、正式区等本地改动，或旧安装缺少基线指纹时，需单独确认。核对当前差异已回流或妥善保留后，使用预览给出的 `--confirm-merged <token>`；批量可重复提供该选项。不要未经核对就复制确认码。
- 确认码绑定方法论、语言、项目、源和目标文件快照，任一内容变化后旧码失效。旧确认码不能用于新的协议。`--yes` 只确认普通分发，不绕过上述保护；非交互实际写入必须提供 `--yes`。
- 替换前完整备份到项目内 `<对应语言载荷目录>.backup-<唯一标识>`（中文为 `AI经验体系`，英文为 `ai-experience-system`），成功后不自动删除备份；同步只替换对应载荷及安装记录，不更新 AGENTS、业务文件或用户配置。
- 批量先按项目实际语言分组，分别使用对应基线。单项目失败不拖垮其他项目；某语言源不可用只阻止该组，源中途变化会停止该组剩余写入。不是整批全有或全无的事务。未知语言或冲突项目不会被筛选器悄悄忽略，整体仍返回非零退出码。
- 降级、不可比较版本、语言冲突、索引异常、链接、载荷嵌套和操作锁均失败关闭。请暂停其他 AI 对涉及经验目录的写入；锁不能约束不遵守它的外部编辑器。
- 退出码：全部同步／未变为 `0`；预览全部就绪／未变也为 `0`；有需确认、阻止、取消或失败则为 `1`。失败后先检查逐项结果和备份，不要把非零退出码理解为整批未写入。

遇到失败会尝试恢复旧目录；若新目录已被其他操作改动，则保留新内容和旧备份并报告恢复失败，不强删并发成果。恢复失败后须人工核查，不能直接反复重试。

### 发布原则

- 方法论内容只在正式方法论目录维护；
- CLI 发布时自动生成 `assets/`；
- 发布前用 pnpm 完成构建、打包与实际包验收，将已验收包解压到干净候选目录，再以 `npm publish <候选目录> --ignore-scripts` 发布；此步骤使用 npm 是为了避免 pnpm 10.x 将目录再次转为临时 tarball，使本地解析字段进入公开元数据。不要直接发布本地 tarball；
- 发布后同时检查包内容和公开 registry 元数据，不得只检查 tarball；核对版本、摘要及是否含 `_from`、`_resolved` 或本机路径。新版本验收前不撤下旧版；
- npm 包版本、方法论版本和经验基线版本相互独立；
- CLI 代码采用 Apache-2.0；方法论内容继续遵循其原有 CC BY 4.0 授权；
- npm 包内的方法论资源会同时包含 `assets/methods/LICENSE` 和 `assets/methods/NOTICE.md`；
- 源码仓库的内容声明位于仓库根目录 `NOTICE.md`（从本目录看是 `../NOTICE.md`）；安装后的 npm 包内声明位于 `assets/methods/NOTICE.md`，两者不是同一分发路径；
- Aquelity 名称、Logo 和系列标识不包含在开源授权内。

实际规则与经验由安装后方法论包中的索引和提示词维护；CLI 不代替 AI 做语义合并，也不会自动修改各 Agent 的私有规则入口。

### 方法论选择与项目记忆

`list` 列出方法论及语言。`init` 和 `add-project` 可指定 `ai-experience-system`、`project-memory-system`；省略 ID 仍默认经验体系。同一项目可接入多种方法论，各自记录语言和版本，共用一个自检区。

直接使用已发布的项目记忆命令：

```bash
npx @aquelity/methods@latest list
npx @aquelity/methods@latest init project-memory-system --lang zh-CN
npx @aquelity/methods@latest add-project project-memory-system --lang zh-CN
npx @aquelity/methods@latest status --method project-memory-system
npx @aquelity/methods@latest doctor --method project-memory-system
```

项目记忆只复制索引、当前真相和决策历史三份 Markdown，并保存隐藏安装记录。重复接入保留记忆和原版本，不提供模板覆盖选项。同名目录来源未知或内容不完整时停止；不要删除自己的记忆来“修复”安装，手动接入仍按方法论说明操作。

进行中的项目在安装后将摘要给出的初始化提示词交给 AI；CLI 不生成项目事实。新项目逐步积累实际决策，不补造历史。`doctor` 是 `status` 的只读诊断别名，不自动修复或证明 AI 已初始化。`sync-project`、`sync-all` 对项目记忆明确拒绝。

### 本地开发

仅维护者需要以下构建流程；普通用户直接使用上面的 npx 命令。

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm pack --pack-destination ./package-artifacts
```

也可从本地构建结果直接执行：

```bash
node dist/index.js --help
node dist/index.js init ai-experience-system --root "./local-methods" --project "./your-project" --lang zh-CN --yes
node dist/index.js add-project ai-experience-system --project "./another-project" --lang zh-CN --yes
node dist/index.js status
```

`assets/` 为构建产物，不允许人工维护。构建和运行共用 `catalog/methods.json` 中的资源布局；`pnpm build:assets` 校验并复制其中启用的正式方法论包，禁用的草稿不进入发布载荷。文件身份、必需文件和版本正文使用同一校验器。

项目记忆内容在独立方法论仓库维护，修改后显式刷新快照：

```bash
node scripts/stage-memory-sources.mjs --source "path-to-project-memory-public-root"
pnpm build
```

`method-sources/` 是可跟踪的生成快照，不是第二份人工内容源；只含双语白名单资源、对应 LICENSE／NOTICE 和文件摘要，不记录私有源路径。常规构建只依赖公开源码内的快照并校验摘要，不依赖私有 Workspace 或其他仓库。不要手改快照，上游变化后重新导入。每个安装包使用自己来源的授权声明。
