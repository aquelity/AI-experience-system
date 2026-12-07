import path from 'node:path';
import fs from 'fs-extra';
import type { PendingScanResult, UserConfig } from './types.js';
import { assertNoLinks, readMethodRoot, validateConfig } from './safety.js';
import { descriptorFor, readCatalog, type MethodCatalog, type MethodDescriptor } from './catalog.js';
import { projectBinding } from './binding.js';
import { msg, type Language } from './i18n.js';
import { inspectAgentRules, parseAgentTemplate } from './agent-rules.js';
import { projectPayloadFiles } from '../lib/catalog-schema.mjs';

async function readMarkdownWithoutComments(filePath: string): Promise<string> {
  if (!(await fs.pathExists(filePath))) return '';
  const text = await fs.readFile(filePath, 'utf8');
  return text.replace(/<!--[\s\S]*?-->/g, '');
}

function collectIds(text: string, pattern: RegExp): string[] {
  return [...text.matchAll(pattern)].map(match => match[1].toUpperCase());
}

function findDuplicates(ids: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
}

async function inspectAgents(projectRoot: string, methodId = 'ai-experience-system', requireCheck = false): Promise<boolean> {
  await assertNoLinks(projectRoot);
  const candidates = (await fs.readdir(projectRoot)).filter(name => name.toLowerCase() === 'agents.md');
  let state = candidates.length === 0 ? msg('不存在', 'Missing') : msg('存在多个大小写版本', 'Multiple case variants');
  let valid = false;
  if (candidates.length === 1) {
    const file = path.join(projectRoot, candidates[0]);
    await assertNoLinks(file);
    if (!(await fs.stat(file)).isFile()) throw new Error(msg('AGENTS.md 不是普通文件', 'AGENTS.md is not a regular file'));
    const text = await fs.readFile(file, 'utf8');
    valid = inspectAgentRules(text, methodId, requireCheck);
    state = valid ? msg('托管块有效（不代表 Agent 已加载）', 'Managed block valid (not proof the Agent has loaded it)') : msg('未接入或托管块异常', 'Not connected or invalid managed block');
  }
  console.log(`   AGENTS.md：${state}`);
  return valid;
}

export async function countPending(projectRoot: string, payloadDirectory = 'AI经验体系', descriptor?: MethodDescriptor): Promise<PendingScanResult> {
  const d = descriptor ?? (await readCatalog()).methods.find(d => d.projectPayloadDirectory === payloadDirectory);
  if (!d) throw new Error(msg('无法确认经验载荷布局。', 'Cannot determine the experience payload layout.'));
  if (d.workflow === 'project-local') throw new Error('METHOD_INCREMENTS_UNSUPPORTED');
  const root = path.join(projectRoot, payloadDirectory);
  const warnings: string[] = [];
  if (!(await fs.pathExists(root)) || !(await fs.stat(root)).isDirectory()) {
    return { tw: 0, se: 0, sp: 0, total: 0, warnings: [msg('经验目录缺失或不是目录，增量状态未知', 'The experience directory is missing or invalid; pending increments are unknown')] };
  }
  await assertNoLinks(root);
  for (const file of [d.files.pitfalls, d.files.shortExperience, d.files.index]) {
    await assertNoLinks(path.join(root, file));
    if (!(await fs.pathExists(path.join(root, file)))) warnings.push(msg(`必要文件缺失，增量状态不完整：${file}`, `A required file is missing; increment status is incomplete: ${file}`));
  }
  const twText = await readMarkdownWithoutComments(path.join(root, d.files.pitfalls));
  const seText = await readMarkdownWithoutComments(path.join(root, d.files.shortExperience));
  const indexText = await readMarkdownWithoutComments(path.join(root, d.files.index));

  const twIds = collectIds(twText, /^(?:\|\s*|#{1,6}\s+)(INC-TW-\d+)\b/gim);
  const seIds = collectIds(seText, /^(?:\|\s*|#{1,6}\s+)(INC-SE-\d+)\b/gim);
  const indexIds = collectIds(indexText, /^\|\s*(INC-(?:TW|SE|SP)-\d+)\s*\|/gim);
  const tw = new Set(twIds).size;
  const se = new Set(seIds).size;
  const specialDir = path.join(root, d.files.specialDirectory);
  const spIds: string[] = [];
  await assertNoLinks(specialDir);
  if (await fs.pathExists(specialDir)) {
    const files = await fs.readdir(specialDir);
    for (const file of files) {
      const match = file.match(/^(INC-SP-\d+).*\.md$/i);
      if (match) {
        const target = path.join(specialDir, file);
        await assertNoLinks(target);
        if (!(await fs.stat(target)).isFile()) warnings.push(msg(`专项条目不是文件：${file}`, `A specialized entry is not a file: ${file}`));
        else spIds.push(match[1].toUpperCase());
      }
    }
  } else warnings.push(msg('专项经验目录缺失，增量状态不完整', 'The specialized experiences directory is missing; increment status is incomplete'));

  for (const id of findDuplicates([...twIds, ...seIds, ...spIds])) {
    warnings.push(msg(`内容区发现重复增量编号：${id}`, `Duplicate increment ID in content: ${id}`));
  }
  for (const id of findDuplicates(indexIds)) {
    warnings.push(msg(`总索引发现重复增量编号：${id}`, `Duplicate increment ID in the index: ${id}`));
  }

  const allContentIds = new Set([...twIds, ...seIds, ...spIds]);
  const allIndexIds = new Set(indexIds);
  for (const id of allContentIds) {
    if (!allIndexIds.has(id)) warnings.push(msg(`总索引缺少增量编号：${id}`, `Increment ID missing from the index: ${id}`));
  }
  for (const id of allIndexIds) {
    if (!allContentIds.has(id)) warnings.push(msg(`总索引存在但内容区未找到：${id}`, `Indexed increment ID not found in content: ${id}`));
  }

  const sp = new Set(spIds).size;
  return { tw, se, sp, total: tw + se + sp, warnings };
}

async function printExperienceStatus(config: UserConfig, cliVersion = 'unknown', language?: Language, catalog?: MethodCatalog): Promise<boolean> {
  validateConfig(config);
  const resources = catalog ?? await readCatalog();
  console.log('Aquelity Human–AI Operating Methods\n');
  console.log(`${msg('CLI 版本', 'CLI version')}：${cliVersion}\n`);

  if (!config.aquelityRoot) {
    console.log(msg('尚未设置方法论保存位置，请先执行 init。', 'No methodology storage location is configured; run init first.'));
    return true;
  }

  console.log(msg('Aquelity 方法论保存位置', 'Aquelity methodology location'));
  console.log('────────────────────────────────');
  console.log(`${msg('位置', 'Location')}：${config.aquelityRoot}`);
  console.log(`${msg('状态', 'Status')}：${await fs.pathExists(config.aquelityRoot) ? msg('可访问', 'Accessible') : msg('不可访问', 'Inaccessible')}`);

  const projects = config.methods['ai-experience-system']?.projects ?? [];
  let totalPending = 0;
  let invalidPaths = 0;
  let healthy = true;
  let installed = 0;
  for (const d of resources.methods.filter(d => d.methodId === 'ai-experience-system' && (!language || d.language === language))) {
    const methodDir = path.join(config.aquelityRoot, 'Methods', d.packageDirectory);
    if (!await fs.pathExists(methodDir)) continue;
    installed++;
    try {
      await descriptorFor(d.language, true, resources);
      const manifest = await readMethodRoot(methodDir, d);
      console.log(`\n[${d.language}] ${msg('已安装方法论', 'Installed methodology')}\n${methodDir}\n${msg('方法论版本', 'Methodology version')}：${manifest.methodologyVersion}\n${msg('经验基线版本', 'Experience baseline version')}：${manifest.baselineVersion}`);
    } catch (error) { healthy = false; console.log(msg(`基线库无效：${String(error)}`, `Invalid baseline library: ${String(error)}`)); }
  }
  if (!installed) { healthy = false; console.log(msg('AI 经验体系：未找到符合当前语言筛选的方法论包', 'AI Experience System: no methodology package found for the current language filter')); }
  console.log(`\n${msg('已接入项目（按语言显示）', 'Registered projects (by language)')}\n────────────────────────────────`);
  const grouped: { root: string; binding: Awaited<ReturnType<typeof projectBinding>> }[] = [];
  // Resolve all registrations before filtering: unknown membership must remain visible.
  for (const projectRoot of projects) {
    try {
      const binding = await projectBinding(projectRoot, resources);
      if (!binding) throw new Error(msg('项目 manifest 缺失，不能确认接入版本', 'The project manifest is missing; its installed version is unknown'));
      if (!language || binding.record.language === language) grouped.push({ root: projectRoot, binding });
    } catch (error) {
      healthy = false; invalidPaths++;
      console.log(msg(`[unknown] 无法确定语言筛选归属：${projectRoot}；${String(error)}`, `[unknown] Cannot determine language filter membership: ${projectRoot}; ${String(error)}`));
      try { await inspectAgents(projectRoot); } catch (e) { console.log(`${msg('规则检查失败', 'Rule inspection failed')}: ${String(e)}`); }
    }
  }

  for (const { root: projectRoot, binding } of grouped.sort((a, b) => a.binding!.descriptor.language.localeCompare(b.binding!.descriptor.language))) {
    try {
    console.log(`[${binding!.descriptor.language}] ${projectRoot}\n   ${msg('项目经验基线版本', 'Project experience baseline version')}：${binding!.record.baselineVersion}`);
    await descriptorFor(binding!.descriptor.language, true, resources);
    const methodRoot = path.join(config.aquelityRoot, 'Methods', binding!.descriptor.packageDirectory);
    const manifest = await readMethodRoot(methodRoot, binding!.descriptor);
    const template = parseAgentTemplate(await fs.readFile(path.join(methodRoot, manifest.agentRulesFile), 'utf8'), manifest.methodId);
    if (!await inspectAgents(projectRoot, manifest.methodId, template.checkBlock !== null)) healthy = false;

    const pending = await countPending(projectRoot, binding!.descriptor.projectPayloadDirectory, binding!.descriptor);
    totalPending += pending.total;
    console.log(`   ${msg('待合并增量', 'Pending increments')}：TW ${pending.tw} / SE ${pending.se} / SP ${pending.sp}`);
    for (const warning of pending.warnings) {
      console.log(`   ${msg('警告', 'Warning')}：${warning}`);
      healthy = false;
    }
    } catch (error) { healthy = false; console.log(msg(`   警告：项目状态检查失败，增量未知：${String(error)}`, `   Warning: project status check failed; pending increments unknown: ${String(error)}`)); }
  }

  console.log(`\n${msg('汇总', 'Summary')}`);
  console.log('────────────────────────────────');
  console.log(`${msg('已登记项目', 'Registered projects')}：${projects.length}；${msg('匹配语言', 'Matching language')}：${grouped.length}`);
  console.log(`${msg('无法确认安装状态的项目', 'Projects with unverified installation status')}：${invalidPaths}`);
  console.log(`${msg('待合并增量', 'Pending increments')}：${totalPending}`);
  if (!healthy) console.log(msg('部分项目状态未知或不完整，汇总仅包含可读取的数据。', 'Some project states are unknown or incomplete; totals include readable data only.'));
  return healthy;
}

async function printLocalStatus(config: UserConfig, resources: MethodCatalog, methodId: string, language?: Language): Promise<boolean> {
  const projects = config.methods[methodId]?.projects ?? [];
  let healthy = true;
  let installed = 0;
  console.log(`\n${methodId} ${msg('（项目独立维护）', '(maintained per project)')}`);
  for (const d of resources.methods.filter(d => d.methodId === methodId && (!language || d.language === language))) {
    const root = path.join(config.aquelityRoot!, 'Methods', d.packageDirectory);
    if (!await fs.pathExists(root)) continue;
    installed++;
    try {
      await descriptorFor(d.language, true, resources, methodId);
      const manifest = await readMethodRoot(root, d);
      console.log(`[${d.language}] ${root}\n${msg('方法论版本', 'Methodology version')}：${manifest.methodologyVersion}`);
    } catch (error) { healthy = false; console.log(`${msg('方法论包异常', 'Invalid methodology package')}：${String(error)}`); }
  }
  if (!installed) { healthy = false; console.log(msg('未找到符合当前语言筛选的方法论包。', 'No methodology package matches the current language filter.')); }
  let matching = 0;
  for (const project of projects) {
    try {
      const binding = await projectBinding(project, resources, methodId);
      if (!binding) throw new Error('PROJECT_LOCAL_RECORD_MISSING');
      if (language && binding.record.language !== language) continue;
      matching++;
      const d = binding.descriptor;
      await descriptorFor(d.language, true, resources, methodId);
      const root = path.join(config.aquelityRoot!, 'Methods', d.packageDirectory);
      const source = await readMethodRoot(root, d);
      const template = parseAgentTemplate(await fs.readFile(path.join(root, source.agentRulesFile), 'utf8'), methodId);
      console.log(`[${d.language}] ${project}\n   ${msg('接入时方法论版本', 'Methodology version at onboarding')}：${binding.record.methodologyVersion}`);
      for (const name of projectPayloadFiles(d)) {
        const file = path.join(binding.payload, name);
        await assertNoLinks(file);
        const stat = await fs.stat(file);
        if (!stat.isFile() || !stat.size || (name !== d.files.personal && !(await fs.readFile(file, 'utf8')).trim())) throw new Error(`PROJECT_LOCAL_INCOMPLETE: ${name}`);
      }
      if (!await inspectAgents(project, methodId, template.checkBlock !== null)) healthy = false;
      console.log(msg(`   ${projectPayloadFiles(d).length} 份体系文件存在且非空；不代表 AI 已初始化、核验或维护其内容。`, `   ${projectPayloadFiles(d).length} system files present and nonempty; this does not prove AI initialization, factual verification, or maintenance.`));
    } catch (error) {
      healthy = false;
      console.log(`[unknown] ${project}：${String(error)}`);
    }
  }
  console.log(`${methodId === 'project-memory-system' ? msg('记忆体系已登记项目', 'Registered memory projects') : msg('本体系已登记项目', 'Registered projects for this methodology')}：${projects.length}；${msg('匹配语言', 'Matching language')}：${matching}`);
  return healthy;
}

export async function printStatus(config: UserConfig, cliVersion = 'unknown', language?: Language, catalog?: MethodCatalog, methodId?: string): Promise<boolean> {
  validateConfig(config);
  const resources = catalog ?? await readCatalog();
  if (methodId && !resources.methods.some(d => d.methodId === methodId)) throw new Error('METHOD_UNSUPPORTED');
  if (!config.aquelityRoot) return printExperienceStatus(config, cliVersion, language, resources);
  const selected = async (id: string): Promise<boolean> => {
    if (methodId) return methodId === id;
    if (config.methods[id]?.projects.length) return true;
    for (const d of resources.methods.filter(d => d.methodId === id)) {
      if (await fs.pathExists(path.join(config.aquelityRoot!, 'Methods', d.packageDirectory))) return true;
    }
    return false;
  };
  const experience = await selected('ai-experience-system');
  const localIds = [];
  for (const id of new Set(resources.methods.filter(d => d.workflow === 'project-local').map(d => d.methodId))) if (await selected(id)) localIds.push(id);
  let healthy = true;
  if (experience || !localIds.length) healthy = await printExperienceStatus(config, cliVersion, language, resources);
  else console.log(`Aquelity Human–AI Operating Methods\n${msg('CLI 版本', 'CLI version')}：${cliVersion}`);
  for (const id of localIds) healthy = await printLocalStatus(config, resources, id, language) && healthy;
  return healthy;
}
