import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'fs-extra';
import { confirm } from '@inquirer/prompts';
import type { MethodManifest, UserConfig } from './types.js';
import { configFile } from './config.js';
import { commitProject } from './core.js';
import { countPending } from './status.js';
import { assertNoLinks, fingerprint, overlaps, payloadFingerprint, readMethodRoot, validateConfig, validateProjectManifest } from './safety.js';
import { descriptorFor, readCatalog, type MethodCatalog, type MethodDescriptor } from './catalog.js';
import { projectBinding } from './binding.js';
import { msg, type Language } from './i18n.js';

const canonical = (value: string): string => process.platform === 'win32' ? path.resolve(value).toLowerCase() : path.resolve(value);
const inside = (root: string, target: string): boolean => {
  const relative = path.relative(canonical(root), canonical(target));
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
};

export interface SyncSource {
  root: string; payload: string; snapshot: string; payloadHash: string; manifest: MethodManifest; descriptor: MethodDescriptor;
}
export interface SyncPlan {
  project: string; target: string; state: 'ready' | 'unchanged' | 'confirmation-required';
  reason: string; token: string; snapshot: string; backup: string; baselineVersion: string; pending: number;
}
export interface SyncOptions { dryRun?: boolean; yes?: boolean; confirmMerged?: string[]; language?: Language; catalog?: MethodCatalog; assertProjectLanguage?: boolean }
export interface SyncResult {
  project: string; state: 'ready' | 'unchanged' | 'confirmation-required' | 'synced' | 'blocked' | 'failed' | 'cancelled';
  reason: string; backup?: string; token?: string;
}

function displayState(state: SyncResult['state']): string {
  const labels: Record<SyncResult['state'], string> = {
    ready: msg('可分发', 'Ready'),
    unchanged: msg('无需更新', 'Unchanged'),
    'confirmation-required': msg('待确认本地改动', 'Local changes need confirmation'),
    synced: msg('已分发', 'Synced'),
    blocked: msg('已阻止', 'Blocked'),
    failed: msg('失败', 'Failed'),
    cancelled: msg('已取消', 'Cancelled')
  };
  return labels[state];
}

export async function prepareSync(config: UserConfig, language: Language = 'zh-CN', catalog?: MethodCatalog): Promise<SyncSource> {
  validateConfig(config);
  const descriptor = await descriptorFor(language, true, catalog);
  if (!config.aquelityRoot) throw new Error(msg('尚未初始化本地基线库，请先执行 init。', 'The local baseline library has not been initialized; run init first.'));
  const root = path.join(config.aquelityRoot, 'Methods', descriptor.packageDirectory);
  const manifest = await readMethodRoot(root, descriptor);
  const payload = path.join(root, manifest.projectPayloadDirectory);
  if (await fs.pathExists(path.join(payload, '.aquelity-method.json'))) throw new Error(msg('基线库包含项目安装记录，不能作为分发源。', 'The baseline library contains a project installation record and cannot be used as a distribution source.'));
  const pending = await countPending(root, manifest.projectPayloadDirectory, descriptor);
  if (pending.total || pending.warnings.length) throw new Error(msg(`基线库仍有待处理增量或扫描异常，已停止分发。请先完成合并并检查增量区：${pending.total} 条；${pending.warnings.join('；')}`, `The baseline library has pending increments or scan warnings; distribution stopped. Complete the merge and check its increment sections first: ${pending.total}; ${pending.warnings.join('; ')}`));
  return { root, payload, manifest, descriptor, snapshot: await fingerprint(root), payloadHash: await payloadFingerprint(payload) };
}

export async function verifySyncSource(source: SyncSource): Promise<void> {
  if (source.manifest.methodId !== 'ai-experience-system' || source.manifest.workflow === 'project-local' || source.descriptor.workflow === 'project-local') throw new Error('METHOD_SYNC_UNSUPPORTED');
  await assertNoLinks(source.root);
  if (await fingerprint(source.root) !== source.snapshot) throw new Error(msg('分发期间源基线发生变化，请重新预览。', 'The source baseline changed during distribution; preview again.'));
}

function assertNotDowngrade(source: string, target: string): void {
  const a = source.match(/^(.*?)(\d+(?:\.\d+)*)$/);
  const b = target.match(/^(.*?)(\d+(?:\.\d+)*)$/);
  if (!a || !b || a[1] !== b[1]) throw new Error(msg(`版本不可比较，需人工核查：${target} → ${source}`, `Versions are not comparable; manual review is required: ${target} → ${source}`));
  const aa = a[2].split('.').map(BigInt);
  const bb = b[2].split('.').map(BigInt);
  for (let i = 0; i < Math.max(aa.length, bb.length); i++) {
    if ((aa[i] ?? 0n) > (bb[i] ?? 0n)) return;
    if ((aa[i] ?? 0n) < (bb[i] ?? 0n)) throw new Error(msg(`禁止降级：${target} → ${source}`, `Downgrades are not allowed: ${target} → ${source}`));
  }
}

export async function planSync(config: UserConfig, source: SyncSource, projectPath: string): Promise<SyncPlan> {
  await verifySyncSource(source);
  if (!projectPath.trim()) throw new Error(msg('项目路径不能为空。', 'The project path cannot be empty.'));
  const project = path.resolve(projectPath);
  const registered = config.methods[source.manifest.methodId]?.projects ?? [];
  if (!registered.some(p => canonical(p) === canonical(project))) throw new Error(msg('项目未登记，请先执行 add-project；未接管未知目录。', 'The project is not registered; run add-project first. Unknown directories are not adopted.'));
  await assertNoLinks(project);
  if (!(await fs.stat(project)).isDirectory()) throw new Error(msg('项目路径不是目录。', 'The project path is not a directory.'));
  if (overlaps(project, source.root)) throw new Error(msg('项目与基线库不能相同或相互嵌套。', 'The project and baseline library must not overlap.'));
  const binding = await projectBinding(project);
  if (!binding || binding.record.language !== source.manifest.language) throw new Error(msg('源与项目语言不一致或无法确认。', 'The source and project languages differ or cannot be determined.'));
  const target = path.join(project, source.manifest.projectPayloadDirectory);
  await assertNoLinks(target);
  if (overlaps(target, configFile)) throw new Error(msg('用户配置与载荷路径冲突。', 'The user configuration and payload paths conflict.'));
  for (const other of registered) {
    if (canonical(other) === canonical(project)) continue;
    const layouts = (await readCatalog()).methods.filter(d => d.methodId === source.manifest.methodId);
    if (inside(target, other) || layouts.some(d => inside(path.join(path.resolve(other), d.projectPayloadDirectory), project))) throw new Error(msg(`载荷覆盖范围与另一项目冲突：${other}`, `The payload replacement scope conflicts with another project: ${other}`));
  }
  if (!(await fs.stat(target)).isDirectory()) throw new Error(msg('经验载荷不是目录。', 'The experience payload is not a directory.'));
  const recordFile = path.join(target, '.aquelity-method.json');
  await assertNoLinks(recordFile);
  const record = validateProjectManifest(await fs.readJson(recordFile));
  if (record.language !== source.manifest.language) throw new Error(msg('源与项目语言不一致。', 'The source and project languages differ.'));
  assertNotDowngrade(source.manifest.methodologyVersion, record.methodologyVersion);
  assertNotDowngrade(source.manifest.baselineVersion!, record.baselineVersion!);
  const index = await fs.readFile(path.join(target, source.descriptor.files.index), 'utf8');
  if (!index.includes(`${source.descriptor.versionLabels.baseline}\x60${record.baselineVersion}\x60`)) throw new Error(msg('项目安装记录与基线版本正文不一致。', 'The project installation record and baseline version text disagree.'));
  const pending = await countPending(project, source.manifest.projectPayloadDirectory, source.descriptor);
  if (pending.warnings.length) throw new Error(msg(`项目增量扫描异常：${pending.warnings.join('；')}`, `Project increment scan failed: ${pending.warnings.join('; ')}`));
  const snapshot = await fingerprint(target);
  const payloadHash = await payloadFingerprint(target);
  const same = payloadHash === source.payloadHash && record.baselineVersion === source.manifest.baselineVersion && record.methodologyVersion === source.manifest.methodologyVersion;
  const reasons: string[] = [];
  if (pending.total) reasons.push(msg(`项目有 ${pending.total} 条增量，须先确认已合并到基线库或另行保存`, `This project has ${pending.total} increments; confirm they were merged into the baseline library or saved separately`));
  if (!record.baselineFingerprint) reasons.push(msg('旧安装缺少内容校验记录，无法确认项目经验是否被修改', 'This older installation has no content verification record; local changes cannot be determined'));
  else if (record.baselineFingerprint !== payloadHash) reasons.push(msg('项目经验文件有改动（不限于增量区），替换前须先检查并保存', 'Project experience files have local changes (not limited to increment sections); review and save them before replacement'));
  const state = same ? 'unchanged' : reasons.length ? 'confirmation-required' : 'ready';
  const token = createHash('sha256').update(JSON.stringify(['sync-v2', source.manifest.methodId, source.manifest.language, canonical(project), canonical(source.root), source.snapshot, snapshot])).digest('hex');
  await verifySyncSource(source);
  return { project, target, state, reason: same ? msg('内容与版本均一致', 'Contents and versions match') : reasons.join('; ') || msg('可更新到源基线', 'Ready to update to the source baseline'), token, snapshot,
    backup: `${target}.backup-${randomUUID()}`, baselineVersion: record.baselineVersion!, pending: pending.total };
}

export async function applySync(source: SyncSource, plan: SyncPlan, tokens: readonly string[] = []): Promise<SyncResult> {
  await verifySyncSource(source);
  await assertNoLinks(plan.target);
  if (await fingerprint(plan.target) !== plan.snapshot) throw new Error(msg('预检后项目内容发生变化，请重新预览。', 'Project contents changed after preflight; preview again.'));
  const binding = await projectBinding(plan.project);
  if (!binding || binding.record.language !== source.manifest.language) throw new Error('PROJECT_LANGUAGE_CONFLICT');
  if (plan.state === 'unchanged') return { project: plan.project, state: 'unchanged', reason: plan.reason };
  if (plan.state === 'confirmation-required' && !tokens.includes(plan.token)) return { project: plan.project, state: 'confirmation-required', reason: plan.reason, token: plan.token };
  await verifySyncSource(source);
  await commitProject({ projectRoot: plan.project, sourcePayload: source.payload, targetPayload: plan.target,
    manifest: source.manifest, replace: true, expectedTarget: plan.snapshot, backupPath: plan.backup,
    descriptor: source.descriptor,
    verifySource: async () => {
      await verifySyncSource(source);
      const current = await projectBinding(plan.project);
      if (!current || current.record.language !== source.manifest.language) throw new Error('PROJECT_LANGUAGE_CONFLICT');
    } });
  return { project: plan.project, state: 'synced', reason: msg('已替换并校验；未修改业务文件、AGENTS 或用户配置', 'Replaced and verified; business files, AGENTS and user configuration were not changed'), backup: plan.backup };
}

export async function runSync(config: UserConfig, projects: string[], options: SyncOptions = {}): Promise<SyncResult[]> {
  validateConfig(config);
  const catalog = options.catalog ?? await readCatalog();
  const groups = new Map<Language, string[]>();
  const results: SyncResult[] = [];
  for (const project of [...new Map(projects.map(p => [canonical(p), p])).values()]) {
    try {
      const binding = await projectBinding(project, catalog);
      if (!binding) throw new Error(msg('项目安装记录缺失，无法确定语言筛选归属。', 'The installation record is missing; language filter membership cannot be determined.'));
      if (options.language && binding.descriptor.language !== options.language) {
        if (options.assertProjectLanguage) throw new Error('PROJECT_LANGUAGE_MISMATCH');
        continue;
      }
      const language = binding.descriptor.language;
      groups.set(language, [...groups.get(language) ?? [], project]);
    } catch (error) { results.push({ project, state: 'blocked', reason: msg(`无法确定或匹配语言筛选归属：${String(error)}`, `Cannot determine or match language filter membership: ${String(error)}`) }); }
  }
  const sources = new Map<Language, SyncSource>();
  for (const [language, members] of groups) {
    try { sources.set(language, await prepareSync(config, language, catalog)); }
    catch (error) {
      // Keep the existing single-source API fail-closed contract; mixed groups can continue.
      if (groups.size === 1 && results.length === 0) throw error;
      results.push(...members.map(project => ({ project, state: 'blocked' as const, reason: String(error) })));
    }
  }
  for (const [language, source] of sources) {
    console.log(`\n[${language}]`);
    results.push(...await runLanguageGroup(config, source, groups.get(language)!, options));
  }
  const order = new Map([...new Set(projects.map(canonical))].map((project, i) => [project, i]));
  return results.sort((a, b) => order.get(canonical(a.project))! - order.get(canonical(b.project))!);
}

async function runLanguageGroup(config: UserConfig, source: SyncSource, projects: string[], options: SyncOptions): Promise<SyncResult[]> {
  const unique = [...new Map(projects.map(p => [canonical(p), p])).values()];
  const plans: (SyncPlan | SyncResult)[] = [];
  console.log(msg(`基线库位置：${source.root}\n方法论版本：${source.manifest.methodologyVersion}；待分发经验基线版本：${source.manifest.baselineVersion}`, `Baseline library: ${source.root}\nMethodology version: ${source.manifest.methodologyVersion}; experience baseline to distribute: ${source.manifest.baselineVersion}`));
  for (const project of unique) {
    try { plans.push(await planSync(config, source, project)); }
    catch (error) { plans.push({ project, state: 'blocked', reason: String(error) }); }
  }
  for (const plan of plans) {
    console.log(`\n[${displayState(plan.state)}] ${plan.project}\n${plan.reason}`);
    if ('target' in plan) {
      console.log(msg(`基线：${plan.baselineVersion} → ${source.manifest.baselineVersion}；增量：${plan.pending}\n目标：${plan.target}`, `Baseline: ${plan.baselineVersion} → ${source.manifest.baselineVersion}; increments: ${plan.pending}\nTarget: ${plan.target}`));
      if (plan.state !== 'unchanged') console.log(`${msg('计划备份位置（执行替换时创建）', 'Planned backup (created when replacement runs)')}: ${plan.backup}`);
      if (plan.state === 'confirmation-required') console.log(msg(`请先检查上述改动，确认已合并到基线库或另行保存，再使用 --confirm-merged ${plan.token}；CLI 不会自动判断是否已完成合并。`, `Review these changes and confirm they were merged into the baseline library or saved separately before using --confirm-merged ${plan.token}. The CLI cannot verify that the merge is complete.`));
    }
  }
  if (options.dryRun) return plans.map(plan => ({ project: plan.project, state: plan.state, reason: plan.reason, ...('token' in plan ? { token: plan.token } : {}) }));
  if (!options.yes && process.stdin.isTTY && plans.some(p => p.state === 'ready' || p.state === 'confirmation-required')) {
    if (!await confirm({ message: msg('是否按上述范围分发基线，替换需要更新的项目经验目录？执行替换前会完整备份旧目录；有本地改动的项目仍须单独确认。', 'Distribute the baseline and replace the experience directories that need updating? Each old directory will be fully backed up before replacement; local changes still require separate confirmation.'), default: false })) {
      return plans.map(p => ({ project: p.project, state: p.state === 'blocked' || p.state === 'unchanged' ? p.state : 'cancelled', reason: p.reason }));
    }
  }
  const results: SyncResult[] = [];
  let sourceChanged = false;
  for (const plan of plans) {
    if (!('target' in plan)) { results.push(plan); continue; }
    if (sourceChanged) { results.push({ project: plan.project, state: 'blocked', reason: msg('源基线已变化，剩余项目未写入', 'The source baseline changed; remaining projects were not written') }); continue; }
    try {
      await verifySyncSource(source);
      const tokens = [...(options.confirmMerged ?? [])];
      if (plan.state === 'confirmation-required' && !tokens.includes(plan.token) && !options.yes && process.stdin.isTTY) {
        if (await confirm({ message: msg(`${plan.project}：是否已确认上述改动已合并到基线库或另行保存，并同意备份后替换此项目的经验目录？`, `${plan.project}: Have you confirmed that these changes were merged into the baseline library or saved separately, and do you agree to back up and replace this project's experience directory?`), default: false })) tokens.push(plan.token);
      }
      results.push(await applySync(source, plan, tokens));
    } catch (error) {
      results.push({ project: plan.project, state: 'failed', reason: String(error) });
      try { await verifySyncSource(source); } catch { sourceChanged = true; }
    }
  }
  return results;
}

export function printSyncResults(results: SyncResult[], dryRun = false): boolean {
  console.log(`\n${dryRun ? msg('预览结果（未写入）', 'Preview results (no writes)') : msg('分发结果', 'Distribution results')}：`);
  const counts = new Map<SyncResult['state'], number>();
  for (const result of results) {
    counts.set(result.state, (counts.get(result.state) ?? 0) + 1);
    console.log(`[${displayState(result.state)}] ${result.project}：${result.reason}${result.backup ? `; ${msg('备份', 'Backup')}: ${result.backup}` : ''}`);
  }
  console.log(results.length ? [...counts].map(([state, count]) => `${displayState(state)} ${count}`).join(' / ') : msg('暂无已登记项目或无匹配语言，未写入。', 'No registered projects or no matching language; no writes.'));
  return results.every(r => r.state === 'synced' || r.state === 'unchanged' || (dryRun && r.state === 'ready'));
}
