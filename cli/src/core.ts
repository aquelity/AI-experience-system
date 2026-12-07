import path from 'node:path';
import { randomUUID } from 'node:crypto';
import fs from 'fs-extra';
import { confirm, input, select } from '@inquirer/prompts';
import type {
  AgentsAction,
  AttachProjectOptions,
  EnsureLocalCenterOptions,
  MethodManifest,
  ProjectInstallResult,
  UserConfig
} from './types.js';
import { configFile, registerProject, saveConfig } from './config.js';
import { assertNoLinks, atomicWrite, fingerprint, payloadFingerprint, overlaps, readMethodRoot, validateConfig, withLock } from './safety.js';
import { descriptorFor, isProjectLocal, methodsAssets, type MethodDescriptor } from './catalog.js';
import { assertLanguage, projectBinding } from './binding.js';
import { msg, parseLanguage, type Language } from './i18n.js';
import { composeAgentRules } from './agent-rules.js';
import { projectPayloadFiles } from '../lib/catalog-schema.mjs';

export async function readBundledManifest(language: Language = 'zh-CN', descriptor?: MethodDescriptor): Promise<MethodManifest> {
  const d = descriptor ?? await descriptorFor(language, true);
  if (!d.enabled) throw new Error('LANGUAGE_UNAVAILABLE');
  return readMethodRoot(path.join(methodsAssets, d.packageDirectory), d);
}

export async function ensureLocalCenter(
  config: UserConfig,
  options: EnsureLocalCenterOptions = {}
): Promise<{ config: UserConfig; methodRoot: string; manifest: MethodManifest }> {
  validateConfig(config);
  const descriptor = options.descriptor ?? await descriptorFor(options.language ?? 'zh-CN', true);
  if (!descriptor.enabled) throw new Error('LANGUAGE_UNAVAILABLE');
  const manifest = await readBundledManifest(descriptor.language, descriptor);

  if (options.rootParent) {
    const parent = path.resolve(options.rootParent);
    const aquelityRoot = path.join(parent, 'Aquelity');
    const methodRoot = path.join(aquelityRoot, 'Methods', manifest.packageDirectory);
    await assertNoLinks(methodRoot);
    if (await fs.pathExists(methodRoot)) {
      const installed = await readMethodRoot(methodRoot, descriptor);
      if (installed.methodologyVersion !== manifest.methodologyVersion || installed.baselineVersion !== manifest.baselineVersion) console.log(msg('保留本地方法论包，以本地实际版本为准；未自动升级或覆盖。', 'Keeping the local methodology package and its actual versions; no automatic upgrade or overwrite.'));
      const nextConfig: UserConfig = { ...config, aquelityRoot };
      await saveCenterConfig(nextConfig, config, methodRoot);
      return { config: nextConfig, methodRoot, manifest: installed };
    }
    const proceed = options.yes || await confirm({
      message: msg(`将把方法论安装到以下目录：\n${methodRoot}\n是否继续？`, `Install the methodology at:\n${methodRoot}\nContinue?`),
      default: true
    });
    if (!proceed) throw new Error(msg('用户取消安装。', 'Installation cancelled.'));

    if (!(await fs.pathExists(path.join(methodRoot, 'method.json')))) {
      await fs.ensureDir(path.dirname(methodRoot));
      await installCenter(methodRoot, descriptor);
    }

    const nextConfig: UserConfig = { ...config, aquelityRoot };
    await saveCenterConfig(nextConfig, config, methodRoot);
    return { config: nextConfig, methodRoot, manifest };
  }

  if (config.aquelityRoot) {
    const existingMethodRoot = path.join(config.aquelityRoot, 'Methods', manifest.packageDirectory);
    await assertNoLinks(existingMethodRoot);
    if (await fs.pathExists(existingMethodRoot)) {
      const installed = await readMethodRoot(existingMethodRoot, descriptor);
      if (installed.methodologyVersion !== manifest.methodologyVersion || installed.baselineVersion !== manifest.baselineVersion) console.log(msg('保留本地方法论包，以本地实际版本为准；未自动升级或覆盖。', 'Keeping the local methodology package and its actual versions; no automatic upgrade or overwrite.'));
      return { config, methodRoot: existingMethodRoot, manifest: installed };
    }

    const reuse = options.yes || await confirm({
      message: msg(`已保存的方法论位置缺少此方法论包：\n${existingMethodRoot}\n是否在此安装？`, `This methodology package is missing from your saved location:\n${existingMethodRoot}\nInstall it here?`),
      default: true
    });
    if (reuse) {
      await fs.ensureDir(path.dirname(existingMethodRoot));
      await installCenter(existingMethodRoot, descriptor);
      return { config, methodRoot: existingMethodRoot, manifest };
    }
  }

  if (options.yes && !options.rootParent) throw new Error(msg('非交互首次安装必须提供 --root。', 'The first non-interactive installation requires --root.'));
  const parent = path.resolve(options.rootParent ?? await input({
    message: msg('请输入 Aquelity 方法论的保存目录（将在该目录下创建 Aquelity 文件夹）：', 'Enter a directory for your Aquelity methodologies (an Aquelity folder will be created inside it):'),
    validate: value => value.trim().length > 0 || msg('目录不能为空', 'The directory cannot be empty')
  }));
  const aquelityRoot = path.join(parent, 'Aquelity');
  const methodRoot = path.join(aquelityRoot, 'Methods', manifest.packageDirectory);

  const proceed = options.yes || await confirm({
    message: msg(`将把方法论安装到以下目录：\n${methodRoot}\n是否继续？`, `Install the methodology at:\n${methodRoot}\nContinue?`),
    default: true
  });
  if (!proceed) throw new Error(msg('用户取消安装。', 'Installation cancelled.'));

  await fs.ensureDir(path.dirname(methodRoot));
  await installCenter(methodRoot, descriptor);

  const nextConfig: UserConfig = { ...config, aquelityRoot };
  await saveCenterConfig(nextConfig, config, methodRoot);
  return { config: nextConfig, methodRoot, manifest };
}

async function saveCenterConfig(next: UserConfig, previous: UserConfig, methodRoot: string): Promise<void> {
  try { await saveConfig(next, previous); }
  catch (error) { throw new Error(msg(`本地方法论包已创建或保留：${methodRoot}\n保存安装位置失败，请先检查此目录，勿直接重复安装：${String(error)}`, `The local methodology package was created or retained: ${methodRoot}\nIts location could not be saved. Inspect this directory before retrying installation: ${String(error)}`)); }
}

async function installCenter(methodRoot: string, descriptor: MethodDescriptor): Promise<void> {
  const bundledMethodRoot = path.join(methodsAssets, descriptor.packageDirectory);
  await assertNoLinks(methodRoot);
  if (overlaps(methodRoot, bundledMethodRoot)) throw new Error(msg('方法论保存目录与 CLI 自带的安装文件目录不能相同或相互嵌套，请换一个保存位置。', 'The methodology storage directory and the files bundled with the CLI must not overlap. Choose a different location.'));
  await fs.ensureDir(path.dirname(methodRoot));
  await withLock(`${methodRoot}.lock`, async () => {
    if (await fs.pathExists(methodRoot)) throw new Error(msg('目标方法论目录已存在，未覆盖；请检查其完整性。', 'The target methodology directory already exists; it was not overwritten. Check its integrity.'));
    const staging = `${methodRoot}.staging-${randomUUID()}`;
    try {
      await fs.copy(bundledMethodRoot, staging, { overwrite: false, errorOnExist: true });
      for (const file of ['LICENSE', 'NOTICE.md']) await fs.copy(path.join(bundledMethodRoot, file), path.join(staging, file));
      await readMethodRoot(staging, descriptor);
      await fs.rename(staging, methodRoot);
    } finally { await fs.remove(staging); }
  });
}

async function findAgentsFile(projectRoot: string): Promise<string | undefined> {
  const entries = await fs.readdir(projectRoot);
  const matches = entries.filter(name => name.toLowerCase() === 'agents.md');
  if (matches.length > 1) {
    throw new Error(msg(`检测到多个大小写不同的 AGENTS.md：${matches.join(', ')}。请人工整理后重试。`, `Multiple case variants of AGENTS.md exist: ${matches.join(', ')}. Resolve them manually before retrying.`));
  }
  return matches.length === 1 ? path.join(projectRoot, matches[0]) : undefined;
}

export async function planAgents(projectRoot: string, sourceAgentsPath: string, methodId = 'ai-experience-system'): Promise<{ path: string; action: AgentsAction; before?: string; after: string }> {
  await assertNoLinks(sourceAgentsPath);
  const source = await fs.readFile(sourceAgentsPath, 'utf8');
  const existingPath = await findAgentsFile(projectRoot);

  if (!existingPath) {
    const target = path.join(projectRoot, 'AGENTS.md');
    return { path: target, action: 'created', after: composeAgentRules('', source, methodId) };
  }

  await assertNoLinks(existingPath);
  if (!(await fs.stat(existingPath)).isFile()) throw new Error(msg(`AGENTS.md 不是普通文件：${existingPath}`, `AGENTS.md is not a regular file: ${existingPath}`));
  const current = await fs.readFile(existingPath, 'utf8');
  const after = composeAgentRules(current, source, methodId);
  const action: AgentsAction = after === current ? 'unchanged' : current.includes(`<!-- AQUELITY:${methodId.toUpperCase()}:START -->`) ? 'updated' : 'appended';
  return { path: existingPath, action, before: current, after };
}

export async function mergeAgents(projectRoot: string, sourceAgentsPath: string, methodId = 'ai-experience-system'): Promise<{ path: string; action: AgentsAction }> {
  const plan = await planAgents(projectRoot, sourceAgentsPath, methodId);
  if (plan.action !== 'unchanged') await atomicWrite(plan.path, plan.after);
  return { path: plan.path, action: plan.action };
}

export async function attachProject(
  config: UserConfig,
  methodRoot: string,
  manifest: MethodManifest,
  options: AttachProjectOptions = {}
): Promise<{ config: UserConfig; result: ProjectInstallResult }> {
  validateConfig(config);
  const descriptor = options.descriptor ?? await descriptorFor(parseLanguage(manifest.language), true, undefined, manifest.methodId);
  if (!descriptor.enabled) throw new Error('LANGUAGE_UNAVAILABLE');
  manifest = await readMethodRoot(methodRoot, descriptor);
  if (options.yes && !options.projectPath) throw new Error(msg('非交互项目接入必须提供 --project。', 'Non-interactive project setup requires --project.'));
  if (options.projectPath !== undefined && !options.projectPath.trim()) throw new Error(msg('项目路径不能为空。', 'The project path cannot be empty.'));
  const projectRoot = path.resolve(options.projectPath ?? await input({
    message: msg('请输入需要接入的项目根目录：', 'Enter the project root directory:'),
    validate: value => value.trim().length > 0 || msg('目录不能为空', 'The directory cannot be empty')
  }));

  if (!(await fs.pathExists(projectRoot))) throw new Error(msg(`项目目录不存在：${projectRoot}`, `The project directory does not exist: ${projectRoot}`));
  const stat = await fs.stat(projectRoot);
  if (!stat.isDirectory()) throw new Error(msg(`目标不是目录：${projectRoot}`, `The target is not a directory: ${projectRoot}`));
  await assertNoLinks(projectRoot);
  if (overlaps(projectRoot, methodRoot) || overlaps(projectRoot, methodsAssets)) throw new Error(msg('项目与方法论源不能相同或相互嵌套。', 'The project and methodology source must not overlap.'));

  const binding = await projectBinding(projectRoot, undefined, manifest.methodId);
  assertLanguage(binding, descriptor.language);

  const sourcePayload = path.join(methodRoot, manifest.projectPayloadDirectory);
  const targetPayload = path.join(projectRoot, manifest.projectPayloadDirectory);
  await assertNoLinks(targetPayload);
  const agents = await planAgents(projectRoot, path.join(methodRoot, manifest.agentRulesFile), manifest.methodId);
  if (overlaps(targetPayload, configFile) || path.resolve(agents.path) === path.resolve(configFile)) throw new Error(msg('用户配置路径与项目安装目标冲突。', 'The user configuration path conflicts with a project installation target.'));
  let replace = false;
  let actualManifest = manifest;

  if (await fs.pathExists(targetPayload)) {
    if (!(await fs.stat(targetPayload)).isDirectory()) throw new Error(msg('同名体系路径不是目录，未覆盖。', 'The existing payload path is not a directory; it was not overwritten.'));
    if (binding && isProjectLocal(descriptor)) {
      // 项目独立体系永不通过重新安装替换；原版本与内容保留。
      actualManifest = { ...manifest, ...binding.record };
      for (const name of projectPayloadFiles(descriptor)) {
        const file = path.join(targetPayload, name);
        await assertNoLinks(file);
        const stat = await fs.stat(file);
        if (!stat.isFile() || !stat.size || (name !== descriptor.files.personal && !(await fs.readFile(file, 'utf8')).trim())) throw new Error('PROJECT_LOCAL_INCOMPLETE');
      }
    } else if (binding) {
      const choice = options.yes ? 'keep' : await select({
        message: msg('该项目已接入 AI 经验体系，请选择处理方式：', 'This project already uses AI Experience System. Choose an action:'),
        choices: [
          { name: msg('保留现有经验，仅更新 AGENTS.md 与项目登记', 'Keep existing experiences; update AGENTS.md and project registration only'), value: 'keep' },
          { name: msg('备份项目现有经验，再用本地基线库替换', 'Back up the project experiences, then replace them with the local baseline'), value: 'backup' },
          { name: msg('取消', 'Cancel'), value: 'cancel' }
        ]
      });
      if (choice === 'cancel') throw new Error(msg('用户取消项目接入。', 'Project setup cancelled.'));
      replace = choice === 'backup';
      if (!replace) actualManifest = { ...manifest, ...binding.record };
    } else {
      throw new Error('PROJECT_LANGUAGE_UNKNOWN');
    }
  } else {
    replace = true;
  }

  const nextConfig = { ...registerProject(config, manifest.methodId, projectRoot), uiLanguage: descriptor.language };
  await commitProject({ config, nextConfig, projectRoot, sourcePayload, targetPayload, manifest, replace, agents, descriptor,
    verifySource: async () => {
      const current = await projectBinding(projectRoot, undefined, manifest.methodId);
      assertLanguage(current, descriptor.language);
      if (JSON.stringify(current?.record) !== JSON.stringify(binding?.record)) throw new Error(msg('预检后项目安装记录发生变化，停止安装。', 'The project installation record changed after preflight; installation stopped.'));
    }
  });
  if (!replace) console.log(isProjectLocal(descriptor)
    ? msg('已保留现有项目内容与接入版本，仅维护规则和项目登记。', 'Kept existing project contents and onboarding versions; only rules and project registration were maintained.')
    : msg('已保留现有项目经验与版本，仅维护规则和项目登记。', 'Kept existing project experiences and versions; only rules and project registration were maintained.'));

  return {
    config: nextConfig,
    result: {
      projectRoot,
      payloadPath: targetPayload,
      agentsPath: agents.path,
      agentsAction: agents.action,
      manifest: actualManifest
    }
  };
}

export async function commitProject(options: {
  config?: UserConfig; nextConfig?: UserConfig; projectRoot: string; sourcePayload: string;
  targetPayload: string; manifest: MethodManifest; replace: boolean; agents?: Awaited<ReturnType<typeof planAgents>>;
  expectedTarget?: string; verifySource?: () => Promise<void>; backupPath?: string;
  descriptor?: MethodDescriptor;
}): Promise<void> {
  const { config, nextConfig, projectRoot, sourcePayload, targetPayload, manifest, replace, agents } = options;
  if (manifest.workflow === 'project-local' && replace && await fs.pathExists(targetPayload)) throw new Error('MEMORY_REPLACEMENT_FORBIDDEN');
  const beforePayload = options.expectedTarget ?? await fingerprint(targetPayload);
  const beforeAgents = agents ? await fingerprint(agents.path) : undefined;
  const sourceHash = await fingerprint(sourcePayload);
  const backup = options.backupPath ?? `${targetPayload}.backup-${randomUUID()}`;
  const stage = path.join(projectRoot, `.aquelity-install-${randomUUID()}`);
  await withLock(path.join(projectRoot, '.aquelity-install.lock'), async () => {
    let movedOld = false;
    let wrotePayload = false;
    let wroteAgents = false;
    let committedHash = '';
    try {
      await assertNoLinks(targetPayload);
      await options.verifySource?.();
      if (await fingerprint(targetPayload) !== beforePayload) throw new Error(msg('预检后项目内容发生变化，停止安装。', 'Project contents changed after preflight; installation stopped.'));
      if (await fs.pathExists(backup)) throw new Error(msg('备份路径已存在，停止安装。', 'The backup path already exists; installation stopped.'));
      if (replace) {
        await fs.copy(sourcePayload, stage, { overwrite: false, errorOnExist: true });
        if (await fingerprint(sourcePayload) !== sourceHash) throw new Error(msg('复制期间源基线发生变化，停止安装。', 'The source baseline changed during copying; installation stopped.'));
        const currentManifest = await readMethodRoot(path.dirname(sourcePayload), options.descriptor);
        if (JSON.stringify(currentManifest) !== JSON.stringify(manifest)) throw new Error(msg('复制期间源 manifest 发生变化，停止安装。', 'The source manifest changed during copying; installation stopped.'));
        await fs.writeJson(path.join(stage, '.aquelity-method.json'), {
          schemaVersion: 1, methodId: manifest.methodId, methodologyVersion: manifest.methodologyVersion,
          language: manifest.language,
          ...(manifest.workflow === 'project-local' ? { workflow: manifest.workflow } : {
            baselineVersion: manifest.baselineVersion, baselineFingerprint: await payloadFingerprint(stage)
          })
        }, { spaces: 2 });
        committedHash = await fingerprint(stage);
      }
      if (agents) {
        const freshAgents = await planAgents(projectRoot, path.join(path.dirname(sourcePayload), manifest.agentRulesFile), manifest.methodId);
        if (freshAgents.before !== agents.before || freshAgents.after !== agents.after) throw new Error(msg('预检后规则或规则源发生变化，停止安装。', 'Project rules or their source changed after preflight; installation stopped.'));
        if (await fingerprint(agents.path) !== beforeAgents) throw new Error(msg('预检后项目规则发生变化，停止安装。', 'Project rules changed after preflight; installation stopped.'));
      }
      await options.verifySource?.();
      if (await fingerprint(targetPayload) !== beforePayload) throw new Error(msg('预检后项目内容发生变化，停止安装。', 'Project contents changed after preflight; installation stopped.'));
      if (replace && await payloadFingerprint(stage) !== sourceHash) throw new Error(msg('暂存载荷与源不一致，停止安装。', 'The staged payload differs from its source; installation stopped.'));
      if (replace) {
        if (beforePayload !== 'missing') { await fs.rename(targetPayload, backup); movedOld = true; }
        await fs.rename(stage, targetPayload);
        wrotePayload = true;
      }
      if (replace && await fingerprint(targetPayload) !== committedHash) throw new Error(msg('替换后载荷校验失败。', 'Payload verification failed after replacement.'));
      if (agents && agents.action !== 'unchanged') { await atomicWrite(agents.path, agents.after); wroteAgents = true; }
      if (nextConfig && config) await saveConfig(nextConfig, config);
    } catch (error) {
      const recovery: string[] = [];
      try {
        if (wroteAgents && agents) {
          if (await fs.readFile(agents.path, 'utf8') !== agents.after) throw new Error(msg('规则文件已被其他操作修改，未覆盖该内容', 'Another operation changed the rules file; those changes were not overwritten'));
          if (agents.before === undefined) await fs.remove(agents.path);
          else await atomicWrite(agents.path, agents.before);
        }
      } catch (e) { recovery.push(msg(`规则恢复失败：${String(e)}`, `Rule recovery failed: ${String(e)}`)); }
      try {
        if (wrotePayload) {
          if (await fingerprint(targetPayload) !== committedHash) throw new Error(msg('经验目录已被其他操作修改，未删除该内容', 'Another operation changed the experience directory; those contents were not removed'));
          await fs.remove(targetPayload);
        }
        if (movedOld) await fs.rename(backup, targetPayload);
      } catch (e) { recovery.push(msg(`经验恢复失败：${String(e)}；原目录备份：${backup}`, `Payload recovery failed: ${String(e)}; original directory backup: ${backup}`)); }
      throw new Error(`${String(error)}${recovery.length ? `\n${recovery.join('\n')}` : msg('\n本次项目修改已恢复；此前已安装到本地的方法论包会保留。', '\nProject changes from this operation were rolled back; any methodology package already installed locally is retained.')}`);
    } finally {
      await fs.remove(stage).catch(error => console.error(msg(`暂存清理失败：${stage}；${String(error)}`, `Staging cleanup failed: ${stage}; ${String(error)}`)));
    }
    if (movedOld) console.log(msg(`原经验目录已备份：${backup}`, `The original experience directory was backed up: ${backup}`));
  });
}

export async function printInstallSummary(methodRoot: string, result: ProjectInstallResult): Promise<void> {
  const descriptor = await descriptorFor(parseLanguage(result.manifest.language), false, undefined, result.manifest.methodId);
  const actionLabel: Record<AgentsAction, string> = {
    created: msg('已创建并复制完整规则', 'Created the file with the complete managed rules'),
    appended: msg('已保留原内容，并追加 Aquelity 托管规则块', 'Preserved existing content and appended the Aquelity managed block'),
    updated: msg('已更新已有 Aquelity 托管规则块', 'Updated the existing Aquelity managed block'),
    unchanged: msg('规则已是最新，无需修改', 'Rules are up to date; no change needed')
  };

  console.log(`\n${msg('安装完成', 'Installation complete')}\n────────────────────────────────`);
  console.log(`${msg('方法论', 'Methodology')}：${result.manifest.displayName}`);
  console.log(`${msg('方法论版本', 'Methodology version')}：${result.manifest.methodologyVersion}`);
  if (!isProjectLocal(descriptor)) console.log(`${msg('经验基线版本', 'Experience baseline version')}：${result.manifest.baselineVersion}`);
  console.log(`\n${msg('本地方法论包', 'Local methodology package')}：\n${methodRoot}`);
  console.log(`\n${msg('项目根目录', 'Project root')}：\n${result.projectRoot}`);
  console.log(`\n${isProjectLocal(descriptor) ? msg('项目体系位置', 'Project system location') : msg('经验体系位置', 'Experience system location')}：\n${result.payloadPath}`);
  console.log(`\nAGENTS.md：\n${result.agentsPath}`);
  console.log(`${msg('处理结果', 'Result')}：${actionLabel[result.agentsAction]}`);
  console.log(`\n${msg('Agent 适配提示', 'Agent setup reminder')}：`);
  console.log(msg('请确认当前 Agent 是否直接读取 AGENTS.md。若使用 Cursor、Claude Code、Kilo Code 等，请把同一规则源接入该工具真实的项目 Rules 入口，避免维护多份重复规则。', 'Check whether your Agent reads AGENTS.md directly. For Cursor, Claude Code, Kilo Code and similar tools, connect this rule source to the actual project Rules entry point; avoid maintaining duplicate copies.'));
  console.log(msg(`\n进行中的项目请继续使用初始化提示词：\n${path.join(methodRoot, descriptor.files.initializationPrompt)}\n`, `\nFor an ongoing project, continue with the initialization prompt:\n${path.join(methodRoot, descriptor.files.initializationPrompt)}\n`));
}
