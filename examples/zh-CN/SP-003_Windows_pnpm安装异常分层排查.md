# SP-003 Windows pnpm 安装异常分层排查

> 公开专项经验示例，选自作者实际使用的经验基线 `AES-ZH-0.3`。保留来源编号与原始元数据，按公开阅读需要整理；不属于本仓库默认模板的正式经验新增，也不是让 AI 无条件执行的修复脚本。

| 字段 | 内容 |
| ---- | ---- |
| 编号 | SP-003 |
| 标签 | Windows, pnpm, node_modules, EPERM, 依赖管理 |
| 提交时间 | 2026-08-10 21:27（北京时间） |
| 更新人 | GPT-5 Codex |

## 一、何时使用

Windows 上执行 `pnpm install`、`pnpm add` 或导入依赖时出现以下信号：

- ndjson 日志出现异常的 `bareSpecifier`，而项目清单和锁文件不存在对应内容；
- 安装末尾报打开依赖 `package.json` 的 `UNKNOWN` 错误，甚至退出码为 0，但包未完整写入；
- `copyfile`、`importPackage` 或从 pnpm store 导入依赖时连续出现 `EPERM`；
- 后续出现 `ERR_MODULE_NOT_FOUND`、本地命令缺失或类型文件不可读。

## 二、处理方法

1. 先记录 Node、pnpm、项目 `packageManager`、store 路径、`node-linker` 和原始退出码；用 `pnpm install --reporter=ndjson` 保留第一条真实失败，不先改源码。安装命令须在已授权的目标工程内执行。
2. 如果日志稳定指向某个 pnpm 版本自身的解析异常，并已确认 `package.json`、锁文件和 `.npmrc` 无对应输入，只在项目级把 `packageManager` 固定到已验证修复该问题的兼容版本；不先改全局 PATH，也不跨大版本降级。
3. 如果 isolated 链接模式下反复出现打开包清单失败，且文件锁或链接行为是主要信号，可临时用 `--config.node-linker=hoisted` 验证；确认有效后再决定是否把 `node-linker=hoisted` 写入项目 `.npmrc`。
4. 如果 pnpm/store 均正确，但导入阶段持续出现 `copyfile` 或 `importPackage` 的 `EPERM`，经确认后把现有 `node_modules` 移到已解析并确认位于工作区或指定临时目录的备份位置，再用固定 pnpm 和 store 执行 `pnpm install --offline --frozen-lockfile --package-import-method copy`。不要递归放宽 ACL。
5. 三类分支一次只应用一个最小变量；每次重装后都回到原始失败命令验证，避免多个绕过叠加后无法判断根因。

## 三、完成判断

- 安装命令以退出码 0 完成，且没有 `UNKNOWN`、`EPERM` 或解析异常；
- `pnpm list` 能定位关键依赖，本地 `.bin` 入口存在；
- 原先失败的 import、typecheck、test 或 build 实际通过；
- 项目清单与锁文件一致，未无依据修改全局 pnpm、store 或目录权限；
- 若只能通过临时 linker 或纯复制安装，报告中明确记录环境差异和后续维护成本。

## 四、风险与边界

- 退出码 0 不代表依赖完整，必须验证实际 import 或构建。
- 离线安装要求本地 store 和元数据已齐全；缺少缓存时该命令不能解决问题，应记录缺失并另行确认联网安装条件，不能反复重试或宣称成功。
- `hoisted` 会改变依赖可见性，可能掩盖未声明依赖；启用后要保留锁文件和业务验证。
- 移动或清理 `node_modules` 前必须解析并核对绝对路径，不能对工作区根目录或未确认变量执行递归删除。没有操作授权时先报告，不自行移动或清理。
- 不保证同一分支适用于所有 Windows／pnpm 版本；根据真实日志选择，不把某个项目的绕过当成普遍根因。

[返回 README 示例章节](../../README.zh-CN.md#ai-经验长什么样)
