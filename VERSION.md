# AI Experience System 版本口径 / Version Guide

## 当前版本 / Current Versions

本项目只定义两套方法论内容版本，CLI 软件版本独立维护；仓库根目录不再增加第三套内容版本。

This project has two methodology-content version layers. CLI software is versioned separately; the repository root does not add another content version.

| 语言 / Language | 方法论版本 / Methodology | 随包起始经验模板 / Bundled starter baseline |
| --------------- | ----------------------- | ----------------------------- |
| 简体中文 / Chinese | `AES-ZH-1.0` | `AES-ZH-0.4` |
| English | `AES-EN-1.0` | `AES-EN-0.1` |

中英文方法论公开展示均为 **1.0**。表中经验版本只标识随包起始模板，不代表用户个人经验库的当前版本；使用者引入后自行积累并维护自己的基线。CLI 校验所需语言族前缀保留，顶部 README 不展示起始基线版本。

Both language editions display methodology version **1.0**. The baseline values above identify only the bundled starter template, not a user's current personal library. Users accumulate experience and maintain their own baseline versions after onboarding. Language-family prefixes remain for CLI validation; README headers do not display starter baseline versions.

CLI 独立发布，最新版本见 [npm](https://www.npmjs.com/package/@aquelity/methods)；安装命令默认使用 `@latest`。支持中英文安装、项目接入、只读状态、统一自检区、单项目和批量镜像分发。CLI 更新不要求同步升级方法论或经验基线版本；中英文内容版本分别追踪，不要求数字一致。

The CLI is released independently; see [npm](https://www.npmjs.com/package/@aquelity/methods) for the latest version. Installation commands use `@latest` by default. It supports Chinese and English installation, project onboarding, read-only status, shared completion checks, and single-project or batch mirror distribution. CLI updates do not require a methodology or experience-baseline version bump. Chinese and English content versions are tracked independently; matching numbers are not required.

## 内容范围 / Package Contents

中英文包均包含规则入口、初始化提示词、跨项目合并提示词、合并方法论、完整内层经验模板、method.json 与画像 Schema。README、assets、examples、LICENSE 和 NOTICE 位于公开仓库根目录。示例目录用于展示，不表示所有示例都并入默认基线。

Both language packages include Agent rules, an initialization prompt, a merge prompt and methodology, the complete inner experience system, a manifest, and a profile schema. Shared README files, assets, public examples, LICENSE, and NOTICE live at the repository root. Public examples are not all included in the starter baseline.

两种语言合并均要求 UTF-8 JSON 落盘、逐项去向、部分纳入和无变更不升级。默认独立手动使用；仅在收到完整工具任务协议时按该协议执行，不因此宣称附带管理器或独立校验软件。

两个外层方法论包携带同一份 `assets/series/seed.aqf` 系列材料；它不进入项目经验镜像，也不影响方法论正常使用。

Both merge workflows require a UTF-8 JSON report, per-input decisions, explicit partial outcomes, and no version bump without formal changes. Standalone manual use is the default; manager mode requires a complete supplied task protocol. These documents do not claim to include manager or validation software.

Both outer methodology packages carry the same series material at `assets/series/seed.aqf`. It is excluded from project experience mirrors and does not affect normal methodology use.

## 版本规则 / Version Rules

- 方法论版本记录在各语言包的 `VERSION.md`；经验基线记录在各自内层总索引；两者分别维护。
- 只更新外层规则、提示词、说明或交付结构：升级方法论版本。
- 正式经验新增、修改、废弃或合并：只升级经验基线版本。
- 内层结构、索引结构、编号、录入、模板字段或增量机制变化：同时升级两者。
- 单纯展示更新不自动升级经验基线。详细规则见各语言包。

Methodology versions live in each package's `VERSION.md`; baseline versions live in its inner master index. Outer rule, prompt, documentation, or delivery changes advance the methodology version. Formal-experience changes advance only the baseline version. Inner structural, ID, intake, template-field, or incremental-mechanism changes advance both. Presentation-only changes do not automatically advance the baseline.

AI Experience System 由 Brooks 创建和维护，是 Aquelity Human–AI Operating Methods Series 的 Methodology 01。

Created and maintained by Brooks as Methodology 01 of the Aquelity Human–AI Operating Methods Series.
