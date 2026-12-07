# scripts 脚本索引

## 📋 更新日志

| 版本号 | 更新时间（北京时间） | 更新人 | 更新摘要 |
| ------ | -------------------- | ------ | -------- |
| V1.0 | 2026-11-08 11:25 | GPT-5（Codex） | 登记中文画像生成、校验和维护边界 |
| V1.1 | 2026-11-08 11:46 | GPT-5（Codex） | 登记 B 稿渲染模块、保留 A 稿及新的顶部放置约束 |
| V1.2 | 2026-11-08 12:14 | GPT-5（Codex） | 中文视觉获确认，支持英文画像与正文评分标准生成；顶部改为图片和章节链接 |
| V1.3 | 2026-11-08 13:48 | GPT-5（Codex） | 登记中文短入口与 00 详细规则契约测试，说明 CLI 资源构建前置 |
| V1.4 | 2026-11-12 10:36 | GPT-5 Codex | 英文包已补齐，登记双语包与路径、版本和画像一致性测试 |
| V1.5 | 2026-11-18 12:53 | GPT-5（Codex） | 登记双语 README 品牌资源、大标题及徽章顺序检查 |
| V1.6 | 2026-11-18 16:35 | GPT-5（Codex） | 第五维度展示名统一为成果延续性／Output Continuity，保留机器字段和五档，增加防回退测试 |
| V1.7 | 2026-11-20 11:16 | GPT-5（Codex） | 展示名调整为成果作用域／Output Scope，双语限定说明与五档保持完整 |
| V1.8 | 2026-11-20 11:21 | GPT-5（Codex） | 英文维度名按最终确认改为 Scope of Effect，生成图片及正文同步 |
| V1.9 | 2026-12-07 18:51 | GPT-5（Codex） | 登记 Git 换行契约与真实隔离检出、负对照及篡改拒绝回归 |

## 一、运行入口

以下命令在公开仓库根目录执行，使用 Node.js 22 或更高版本。画像生成与画像测试无需额外依赖；入口契约测试须先构建 CLI 资源，见表中前置要求。脚本按自身路径定位文件，从其他目录使用脚本绝对路径执行也有效。

| 命令 | 用途 | 是否修改文件 | 适用范围 |
| ---- | ---- | ------------ | -------- |
| `node ./scripts/generate-method-profile.mjs` | 从中文包 `method.json.profile` 校验并生成画像 | 是，仅中文 SVG 与中文 README 两组托管块 | 中文画像 |
| `node ./scripts/generate-method-profile.mjs --check` | 检查数据、SVG 和顶部摘要是否一致 | 否 | 本地交付、发布前检查 |
| `node ./scripts/generate-method-profile.mjs --lang en-US` | 共用同一份评分、比例和角色 ID，生成英文画像及说明 | 是，仅英文 SVG 与英文 README 两组托管块 | 英文画像，不翻译内层方法论包 |
| `node ./scripts/generate-method-profile.mjs --check --lang en-US` | 检查英文产物一致性 | 否 | 英文发布前检查 |
| `node --test ./tests/method-profile.test.mjs` | 数据、转义、生成和写入保护测试 | 只写系统临时测试目录 | 中英文画像回归 |
| `node --test ./tests/readme-brand.test.cjs` | 双语 Banner、大标题、深浅色资源与七枚徽章顺序检查 | 否 | README 品牌回归，无额外依赖；不替代 GitHub 页面渲染检查 |
| `node --test ./tests/git-line-endings.test.mjs` | 真实 Git 克隆验证 autocrlf true／false、快照字节、资源构建和 README 检查；负对照重现旧问题，篡改仍失败 | 只写并清理系统临时测试目录 | 公开源码交付回归；需要 Git 和 Node，无需下载依赖或访问远端 |
| `node --test ./tests/experience-entry.test.mjs` | 检查短入口、下沉规则、相对路径、版本及 CLI 资源一致性 | 否 | 中文规则回归；先在 cli 目录执行 `pnpm build` 生成 assets，该构建需要 CLI 开发依赖 |
| `node --test ./tests/bilingual-delivery.test.mjs` | 检查两种语言包完整性、版本、托管自检、合并协议、画像翻译快照、相对链接及当前交付说明 | 否 | 双语交付回归；先构建 CLI 资源 |

仅画像命令无需额外依赖；执行包含入口契约检查的全套 `node --test ./tests/*.test.mjs` 前，必须先构建 CLI 资源。

## 二、维护步骤

1. 修改 `AI经验体系方法论/method.json` 中的 `profile`，每项评分保留依据；数值变更先经作者确认。
2. 校验协议位于同目录 `method-profile.schema.json`；校验器实际读取该 Schema，支持文件中使用的关键字子集及比例合计约束，不是通用完整 JSON Schema 引擎。新增关键字必须同步支持和测试，不得绕过校验。
3. 运行生成命令、测试与 `--check`。生成器通过 `lib/render-method-profile.mjs` 更新 `assets/method-profile-v2.zh-CN.svg`（B 稿）和中文 README 的 `AQUELITY:METHOD-PROFILE:ZH-CN` 标记块；不要手改生成产物。原 `assets/method-profile.zh-CN.svg` 保留为 A 稿审阅快照，不再自动更新，也不是现行数据源。
4. 顶部 `METHOD-PROFILE` 标记放在痛点导语和目录前，只包含图片及章节链接；正文 `PROFILE-SCORING` 标记放在目录之后。两组均须完整唯一。标记缺失、重复、倒序或位置错误时先人工核对，不让脚本猜位置；标记外的内容不会被脚本更新。
5. 英文输出为 `assets/method-profile.en-US.svg`；翻译文案在 `lib/method-profile.en-US.mjs`，中英文五维定义和 1–5 档量表在 `lib/profile-scoring.mjs`。修改中文依据时须同步核对英文翻译，未翻译的场景／特征标签会失败退出。
6. 在桌面、窄屏及明暗背景检查图片与正文，再更新方法论版本和对应变更说明。正式基线内容没有变化时不自动升级基线版本。

默认只更新中文，显式 `--lang en-US` 才更新英文。中英文画像分别生成和检查，共用中文画像事实源及翻译表。英文方法论包已补齐；其 manifest 画像为分发快照，双语交付测试核对数值与翻译一致性。

## 三、写入与失败边界

- 校验和托管边界检查全部通过后才写文件；输入错误时保留现有产物。
- 单个文件使用同目录临时文件替换；不是 SVG 与 README 的跨文件事务。第二个文件写入失败时需处理错误后重跑，`--check` 会报告漂移。
- 输出目标必须是普通文件，图片目录不得为符号链接；不修改用户级配置、项目代码、数据库或网络资源。
- 版本、比例和评分是维护者确认的作者评估，不保证不同 Agent 在实际任务中达到固定投入比例。
