#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { input, select } from '@inquirer/prompts';
import { loadConfig } from './config.js';
import { attachProject, ensureLocalCenter, printInstallSummary } from './core.js';
import { printStatus } from './status.js';
import { printSyncResults, runSync } from './sync.js';
import type { SyncOptions } from './sync.js';
import { descriptorFor, readCatalog } from './catalog.js';
import { assertLanguage, projectBinding } from './binding.js';
import { msg, parseLanguage, withUi, type Language, type UiLanguage } from './i18n.js';
import type { UserConfig } from './types.js';

const CLI_VERSION = (JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }).version;
const program = new Command();
let effectiveUi: UiLanguage = 'bilingual';
const rawUi = process.argv.slice(2).find(a => a.startsWith('--ui-lang='))?.slice('--ui-lang='.length)
  ?? (process.argv.includes('--ui-lang') ? process.argv[process.argv.indexOf('--ui-lang') + 1] : undefined);
let explicitUi: Language | undefined;
// Help and bootstrap errors remain understandable without reading user configuration.
try { explicitUi = rawUi === undefined ? undefined : withUi('bilingual', () => parseLanguage(rawUi)); }
catch (error) { console.error(String(error)); process.exit(1); }
effectiveUi = explicitUi ?? 'bilingual';
const label = (zh: string, en: string) => withUi(effectiveUi, () => msg(zh, en));
async function inUi<T>(config: UserConfig, content: Language | undefined, projects: string[], action: () => Promise<T>, methodId = 'ai-experience-system'): Promise<T> {
  const actual = new Set<Language>();
  let unknown = false;
  if (!content) for (const project of projects) {
    try {
      const binding = await projectBinding(project, undefined, methodId);
      if (binding) actual.add(binding.descriptor.language); else unknown = true;
    } catch { unknown = true; }
  }
  effectiveUi = explicitUi ?? content ?? (!unknown && actual.size === 1 ? [...actual][0] : undefined) ?? config.uiLanguage ?? 'bilingual';
  return withUi(effectiveUi, action);
}

function validateNonInteractive(yes: boolean | undefined, project: string | undefined, root?: string): void {
  if (project !== undefined && !project.trim()) throw new Error(msg('项目路径不能为空。', 'The project path cannot be empty.'));
  if (root !== undefined && !root.trim()) throw new Error(msg('Aquelity 方法论保存目录不能为空。', 'The Aquelity methodology storage directory cannot be empty.'));
  if ((yes || !process.stdin.isTTY) && !project) throw new Error(msg('非交互执行必须提供 --project。', 'Non-interactive execution requires --project.'));
}

interface InstallOptions { root?: string; project?: string; yes?: boolean; lang?: string }
async function install(method: string, positional: string | undefined, options: InstallOptions, first: boolean): Promise<void> {
  if (!(await readCatalog()).methods.some(d => d.methodId === method)) throw new Error(label(`当前版本不支持方法论：${method}`, `Unsupported methodology: ${method}`));
  const requested = options.lang === undefined ? undefined : withUi(explicitUi ?? 'bilingual', () => parseLanguage(options.lang!));
  const config = await withUi(explicitUi ?? requested ?? 'bilingual', loadConfig);
  await inUi(config, requested, [], async () => {
    let project = options.project ?? positional;
    validateNonInteractive(options.yes, project, options.root);
    // Explicit unavailable language must fail before any center/config/project writes.
    if (requested) await descriptorFor(requested, true, undefined, method);
    let binding = project ? await projectBinding(path.resolve(project), undefined, method) : undefined;
    if (requested) assertLanguage(binding, requested);
    let language = requested ?? binding?.descriptor.language;
    const nonInteractive = options.yes || !process.stdin.isTTY;
    if (!language) {
      if (nonInteractive) throw new Error(withUi('bilingual', () => msg('LANGUAGE_REQUIRED：新项目非交互安装必须提供 --lang zh-CN 或 --lang en-US。', 'LANGUAGE_REQUIRED: a new non-interactive installation requires --lang zh-CN or --lang en-US.')));
      const catalog = await readCatalog();
      console.log('使用方向键选择，按 Enter 确认，Ctrl+C 取消\nUse arrow keys to select, Enter to confirm, Ctrl+C to cancel');
      language = await select<Language>({
        message: '请选择方法论语言 / Choose a methodology language',
        choices: catalog.methods.filter(d => d.methodId === method).map(d => ({
          name: d.language === 'zh-CN' ? '简体中文' : 'English', value: d.language,
          disabled: !d.enabled ? '暂不可用 / Unavailable' : false
        }))
      });
    }
    const descriptor = await descriptorFor(language, true, undefined, method);
    await inUi(config, language, [], async () => {
      if (!project) project = await input({ message: msg('请输入需要接入的项目根目录：', 'Enter the project root directory:'), validate: v => !!v.trim() || msg('目录不能为空', 'The directory cannot be empty') });
      project = path.resolve(project);
      binding = await projectBinding(project, undefined, method);
      assertLanguage(binding, language!);
      if (!first && !config.aquelityRoot) throw new Error(msg('尚未设置方法论保存位置，请先执行 init。', 'No methodology storage location is configured; run init first.'));
      if (nonInteractive && !options.root && !config.aquelityRoot) throw new Error(msg('非交互首次安装必须提供 --root。', 'The first non-interactive installation requires --root.'));
      const center = await ensureLocalCenter(config, { rootParent: options.root, yes: nonInteractive, language, descriptor });
      let attached;
      try { attached = await attachProject(center.config, center.methodRoot, center.manifest, { projectPath: project, yes: nonInteractive, descriptor }); }
      catch (error) { throw new Error(msg(`本地方法论包已就绪并保留：${center.methodRoot}\n项目未完成接入：${String(error)}`, `The local methodology package is ready and retained: ${center.methodRoot}\nProject setup did not complete: ${String(error)}`)); }
      await printInstallSummary(center.methodRoot, attached.result);
    });
  });
}

program
  .name('aquelity')
  .description('Aquelity Human–AI Operating Methods CLI')
  .version(CLI_VERSION)
  .option('--ui-lang <language>', label('仅控制界面语言：zh-CN / en-US；不改变内容', 'Interface language only: zh-CN / en-US; does not change content'));

program
  .command('list')
  .description(label('查看 CLI 内置的方法论和内容语言', 'List bundled methodologies and content languages'))
  .action(async () => {
    for (const d of (await readCatalog()).methods) {
      console.log(`${d.methodId} [${d.language}] — ${d.enabled ? label('可安装', 'Available') : label('暂不可用', 'Unavailable')}`);
    }
  });

program
  .command('init')
  .argument('[method]', label('方法论 ID', 'Methodology ID'), 'ai-experience-system')
  .argument('[projectPath]', label('可选：首个项目根目录', 'Optional first project root'))
  .option('--root <path>', label('Aquelity 方法论保存目录；将在其下创建 Aquelity 文件夹', 'Directory for Aquelity methodologies; an Aquelity folder is created inside it'))
  .option('--project <path>', label('首个项目根目录；优先于位置参数', 'First project root; takes precedence over the positional argument'))
  .option('--lang <language>', label('内容语言：zh-CN / en-US', 'Content language: zh-CN / en-US'))
  .option('--yes', label('跳过交互确认；保留已有项目内容，不覆盖未知来源目录', 'Skip prompts; keep existing project contents and never overwrite unknown directories'))
  .description(label('首次安装方法论包，并接入第一个项目', 'Install a methodology package and connect the first project'))
  .action((method: string, project: string | undefined, options: InstallOptions) => install(method, project, options, true));

program
  .command('add-project')
  .argument('[method]', label('方法论 ID', 'Methodology ID'), 'ai-experience-system')
  .argument('[projectPath]', label('可选：项目根目录', 'Optional project root'))
  .option('--project <path>', label('项目根目录；优先于位置参数', 'Project root; takes precedence over the positional argument'))
  .option('--lang <language>', label('内容语言：zh-CN / en-US', 'Content language: zh-CN / en-US'))
  .option('--yes', label('跳过交互确认；保留已有项目内容，不覆盖未知来源目录', 'Skip prompts; keep existing project contents and never overwrite unknown directories'))
  .description(label('把已安装的方法论接入第二个或后续项目', 'Connect an installed methodology to another project'))
  .action((method: string, project: string | undefined, options: InstallOptions) => install(method, project, options, false));

program
  .command('status')
  .alias('doctor')
  .option('--method <id>', label('仅检查指定方法论', 'Inspect only the specified methodology'))
  .option('--lang <language>', label('按内容语言筛选；不指定则显示全部', 'Filter by content language; omit to show all'))
  .description(label('查看方法论包、版本、已接入项目和待合并增量', 'Show packages, versions, registered projects and pending increments'))
  .action(async (options: { lang?: string; method?: string }) => {
    const language = options.lang === undefined ? undefined : withUi(explicitUi ?? 'bilingual', () => parseLanguage(options.lang!));
    const config = await withUi(explicitUi ?? language ?? 'bilingual', loadConfig);
    const projects = Object.entries(config.methods).filter(([id]) => !options.method || id === options.method).flatMap(([, entry]) => entry.projects);
    await inUi(config, language, projects, async () => {
      if (!await printStatus(config, CLI_VERSION, language, undefined, options.method)) process.exitCode = 1;
    }, options.method);
  });

for (const batch of [false, true]) {
  const command = program.command(batch ? 'sync-all' : 'sync-project')
    .argument('[method]', label('方法论 ID', 'Methodology ID'), 'ai-experience-system')
    .option('--lang <language>', batch ? label('按内容语言筛选', 'Filter by content language') : label('校验项目语言；不会迁移语言', 'Assert project language; never migrate content'))
    .option('--dry-run', label('只预览，不写入', 'Preview only; no writes'))
    .option('--yes', label('跳过普通分发确认；本地改动仍须单独确认', 'Skip the general distribution prompt; local changes still require separate confirmation'))
    .option('--confirm-merged <token>', label('确认对应改动已合并到基线库或另行保存；每个项目使用预览给出的确认码，可重复提供', 'Confirm changes were merged into the baseline library or saved separately; use each project\'s preview token; repeatable'), (value: string, previous: string[]) => [...previous, value], [])
    .description(batch ? label('按实际语言向所有登记项目分发基线', 'Distribute baselines to registered projects by actual language') : label('向一个登记项目分发对应语言基线', 'Distribute the matching baseline to one registered project'));
  if (!batch) command.requiredOption('--project <path>', label('已登记的项目根目录', 'Registered project root'));
  command.action(async (method: string, options: SyncOptions & { project?: string; lang?: string }) => {
    if (method !== 'ai-experience-system') throw new Error(label(`METHOD_SYNC_UNSUPPORTED：${method} 不支持经验基线分发。项目独立体系由各项目自行维护。`, `METHOD_SYNC_UNSUPPORTED: ${method} does not support experience-baseline distribution. Project-local systems are maintained independently.`));
    const language = options.lang === undefined ? undefined : withUi(explicitUi ?? 'bilingual', () => parseLanguage(options.lang!));
    const config = await withUi(explicitUi ?? language ?? 'bilingual', loadConfig);
    const projects = batch ? config.methods[method]?.projects ?? [] : [options.project!];
    await inUi(config, language, projects, async () => {
      if (!options.dryRun && !options.yes && !process.stdin.isTTY) throw new Error(msg('非交互分发必须提供 --yes；本地改动仍需快照确认。', 'Non-interactive distribution requires --yes; local changes still require snapshot confirmation.'));
      if (!batch && !options.project?.trim()) throw new Error(msg('项目路径不能为空。', 'The project path cannot be empty.'));
      const results = await runSync(config, projects, { ...options, language, assertProjectLanguage: !batch });
      if (!printSyncResults(results, options.dryRun)) process.exitCode = 1;
    });
  });
}

program.parseAsync(process.argv).catch(error => {
  const reason = error?.name === 'ExitPromptError' ? label('操作已取消，未继续执行。', 'Operation cancelled; no further action was taken.') : error instanceof Error ? error.message : String(error);
  console.error(chalk.red(`\n${withUi(effectiveUi, () => msg('错误', 'Error'))}: ${reason}\n`));
  process.exitCode = 1;
});
