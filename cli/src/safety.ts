import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { open } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import fs from 'fs-extra';
import type { MethodManifest, UserConfig } from './types.js';
import { descriptorFor, methodsAssets, type MethodDescriptor } from './catalog.js';
import { msg, parseLanguage } from './i18n.js';
import { validateCatalog, validatePackage } from '../lib/catalog-schema.mjs';

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f]/u.test(value);
const component = (value: unknown): value is string => text(value) && value !== '.' && value !== '..' && !/[\\/:]/u.test(value);

function registeredDescriptor(methodId: unknown, language: unknown): MethodDescriptor | undefined {
  return validateCatalog(JSON.parse(readFileSync(path.join(methodsAssets, 'catalog.json'), 'utf8'))).methods
    .find(d => d.methodId === methodId && d.language === language);
}

export function validateManifest(value: unknown): MethodManifest {
  if (!object(value) || value.schemaVersion !== 1) throw new Error(msg('方法论 manifest 身份或 schemaVersion 无效。', 'Invalid methodology manifest identity or schemaVersion.'));
  const descriptor = registeredDescriptor(value.methodId, value.language);
  if (!descriptor) throw new Error('METHOD_IDENTITY_INVALID');
  const local = descriptor.workflow === 'project-local';
  if ((value.workflow ?? 'baseline-cycle') !== (local ? 'project-local' : 'baseline-cycle') || (local && value.baselineVersion !== undefined)) throw new Error('METHOD_WORKFLOW_INVALID');
  for (const field of ['displayName', 'methodologyVersion', 'language', 'methodologyNumber', ...(!local ? ['baselineVersion'] : [])]) {
    if (!text(value[field])) throw new Error(msg(`方法论 manifest 缺少有效字段：${field}`, `Invalid methodology manifest field: ${field}`));
  }
  for (const field of ['packageDirectory', 'projectPayloadDirectory', 'agentRulesFile']) {
    if (!component(value[field])) throw new Error(msg(`方法论 manifest 路径字段无效：${field}`, `Invalid methodology manifest path: ${field}`));
  }
  parseLanguage(value.language as string);
  return value as unknown as MethodManifest;
}

export function validateConfig(value: unknown): UserConfig {
  if (!object(value) || value.schemaVersion !== 1 || !object(value.methods)) throw new Error(msg('用户配置格式或 schemaVersion 无效，未修改配置。', 'Invalid user configuration or schemaVersion; configuration was not changed.'));
  if (value.aquelityRoot !== undefined && (!text(value.aquelityRoot) || !path.isAbsolute(value.aquelityRoot))) throw new Error(msg('配置中的 Aquelity 方法论位置必须使用完整路径。', 'The configured Aquelity methodology location must be an absolute path.'));
  if (value.uiLanguage !== undefined) parseLanguage(value.uiLanguage as string);
  for (const [method, entry] of Object.entries(value.methods)) {
    if (!text(method) || !object(entry) || !Array.isArray(entry.projects) || !entry.projects.every(p => text(p) && path.isAbsolute(p))) throw new Error(msg('用户配置的项目登记无效。', 'Invalid project registration in user configuration.'));
  }
  return value as unknown as UserConfig;
}

export type ProjectManifest = Pick<MethodManifest, 'schemaVersion' | 'methodId' | 'methodologyVersion' | 'baselineVersion' | 'language' | 'workflow'> & { baselineFingerprint?: string };

export function validateProjectManifest(value: unknown, expectedMethodId = 'ai-experience-system'): ProjectManifest {
  if (!object(value)) throw new Error(msg('项目 manifest 无效。', 'Invalid project manifest.'));
  const descriptor = registeredDescriptor(expectedMethodId, value.language);
  const local = descriptor?.workflow === 'project-local';
  if (!descriptor || value.schemaVersion !== 1 || value.methodId !== expectedMethodId || !['methodologyVersion', 'language', ...(!local ? ['baselineVersion'] : [])].every(field => text(value[field]))) throw new Error(msg('项目 manifest 无效。', 'Invalid project manifest.'));
  if (local && (value.workflow !== 'project-local' || value.baselineVersion !== undefined || value.baselineFingerprint !== undefined)) throw new Error('PROJECT_WORKFLOW_INVALID');
  parseLanguage(value.language as string);
  if (value.baselineFingerprint !== undefined && (typeof value.baselineFingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(value.baselineFingerprint))) throw new Error(msg('项目基线指纹无效。', 'Invalid project baseline fingerprint.'));
  return value as unknown as ProjectManifest;
}

export async function assertNoLinks(target: string): Promise<void> {
  let current = path.resolve(target);
  while (true) {
    const stat = await fs.lstat(current).catch(error => {
      if (error.code === 'ENOENT') return undefined;
      throw error;
    });
    if (stat?.isSymbolicLink()) throw new Error(msg(`不支持通过符号链接或 junction 写入：${current}`, `Symbolic links and junctions are not supported: ${current}`));
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
}

export function overlaps(a: string, b: string): boolean {
  const normalize = (p: string) => process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
  const inside = (root: string, target: string) => {
    const relative = path.relative(root, target);
    return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
  };
  return inside(normalize(a), normalize(b)) || inside(normalize(b), normalize(a));
}

export async function fingerprint(target: string, excludeRootFiles: readonly string[] = []): Promise<string> {
  const hash = createHash('sha256');
  async function walk(file: string, relative: string): Promise<void> {
    const stat = await fs.lstat(file);
    if (stat.isSymbolicLink()) throw new Error(msg(`载荷中不允许链接：${file}`, `Links are not allowed in payloads: ${file}`));
    hash.update(JSON.stringify([relative, stat.isDirectory() ? 'dir' : 'file', stat.mode, stat.isFile() ? stat.size : 0]));
    if (stat.isDirectory()) {
      for (const entry of (await fs.readdir(file)).sort()) {
        if (relative === '' && excludeRootFiles.includes(entry)) continue;
        await walk(path.join(file, entry), `${relative}/${entry}`);
      }
    } else if (stat.isFile()) hash.update(await fs.readFile(file));
    else throw new Error(msg(`不支持的文件类型：${file}`, `Unsupported file type: ${file}`));
  }
  if (!(await fs.pathExists(target))) return 'missing';
  await walk(target, '');
  return hash.digest('hex');
}

export const payloadFingerprint = (target: string): Promise<string> => fingerprint(target, ['.aquelity-method.json']);

export async function atomicWrite(file: string, content: string | Buffer): Promise<void> {
  await assertNoLinks(file);
  const temporary = `${file}.tmp-${randomUUID()}`;
  let created = false;
  try {
    await fs.writeFile(temporary, content, { flag: 'wx' });
    created = true;
    const existing = await fs.stat(file).catch(error => { if (error.code === 'ENOENT') return undefined; throw error; });
    if (existing) await fs.chmod(temporary, existing.mode);
    await fs.rename(temporary, file);
  } finally {
    if (created) await fs.remove(temporary);
  }
}

export async function withLock<T>(file: string, action: () => Promise<T>): Promise<T> {
  await assertNoLinks(file);
  const handle = await open(file, 'wx').catch(error => {
    if (error.code === 'EEXIST') throw new Error(msg(`操作锁已存在，请确认没有其他安装进程；异常退出后需人工核查：${file}`, `An operation lock already exists. Check other processes and investigate interrupted operations manually: ${file}`));
    throw error;
  });
  try { return await action(); }
  finally { await handle.close(); await fs.remove(file); }
}

export async function readMethodRoot(root: string, descriptor?: MethodDescriptor): Promise<MethodManifest> {
  await assertNoLinks(root);
  await assertNoLinks(path.join(root, 'method.json'));
  const manifest = validateManifest(await fs.readJson(path.join(root, 'method.json')));
  const layout = descriptor ?? await descriptorFor(parseLanguage(manifest.language), false, undefined, manifest.methodId);
  try { return await validatePackage(root, layout); }
  catch (error) {
    if (error instanceof Error && error.message === 'PACKAGE_VERSION_MISMATCH') throw new Error(msg('method.json 与方法论／基线版本正文不一致。', 'method.json disagrees with the methodology or baseline version text.'));
    throw new Error(msg(`方法论资源校验失败（身份、完整性或版本正文）：${String(error)}`, `Methodology resource validation failed (identity, completeness or version text): ${String(error)}`));
  }
}
