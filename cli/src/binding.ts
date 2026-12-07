import path from 'node:path';
import fs from 'fs-extra';
import { readCatalog, type MethodCatalog, type MethodDescriptor } from './catalog.js';
import { assertNoLinks, validateProjectManifest, type ProjectManifest } from './safety.js';
import { msg, type Language } from './i18n.js';

export interface ProjectBinding { descriptor: MethodDescriptor; record: ProjectManifest; payload: string }
export async function projectBinding(projectRoot: string, catalog?: MethodCatalog, methodId = 'ai-experience-system'): Promise<ProjectBinding | undefined> {
  await assertNoLinks(projectRoot);
  if (!(await fs.stat(projectRoot)).isDirectory()) throw new Error(msg('项目路径不是目录。', 'The project path is not a directory.'));
  const candidates = [];
  for (const descriptor of (catalog ?? await readCatalog()).methods.filter(d => d.methodId === methodId)) {
    const payload = path.join(projectRoot, descriptor.projectPayloadDirectory);
    await assertNoLinks(payload);
    if (await fs.pathExists(payload)) candidates.push({ descriptor, payload });
  }
  if (candidates.length > 1) throw new Error(msg('PROJECT_LANGUAGE_CONFLICT：同一项目存在多个语言载荷，未修改。', 'PROJECT_LANGUAGE_CONFLICT: multiple language payloads exist in this project; nothing was changed.'));
  if (!candidates.length) return undefined;
  const { descriptor, payload } = candidates[0];
  if (!(await fs.stat(payload)).isDirectory()) throw new Error(msg('项目体系路径不是目录。', 'The project payload path is not a directory.'));
  const file = path.join(payload, '.aquelity-method.json');
  await assertNoLinks(file);
  let record: ProjectManifest;
  try { record = validateProjectManifest(await fs.readJson(file), methodId); }
  catch (error) { throw new Error(msg(`PROJECT_LANGUAGE_UNKNOWN：无法确认来源或语言：${String(error)}`, `PROJECT_LANGUAGE_UNKNOWN: cannot determine payload origin or language: ${String(error)}`)); }
  if (record.language !== descriptor.language) throw new Error(msg('PROJECT_LANGUAGE_CONFLICT：安装记录与载荷路径语言冲突。', 'PROJECT_LANGUAGE_CONFLICT: the installation record and payload path disagree.'));
  return { descriptor, record, payload };
}
export function assertLanguage(binding: ProjectBinding | undefined, language: Language): void {
  if (binding && binding.record.language !== language) throw new Error(msg(`PROJECT_LANGUAGE_MISMATCH：项目使用 ${binding.record.language}，不能改为 ${language}；普通命令不执行语言迁移。`, `PROJECT_LANGUAGE_MISMATCH: the project uses ${binding.record.language}, not ${language}. Regular commands do not migrate content languages.`));
}
