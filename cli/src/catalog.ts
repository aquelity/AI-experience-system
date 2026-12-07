import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'fs-extra';
import { validateCatalog } from '../lib/catalog-schema.mjs';
import { msg, type Language } from './i18n.js';

export interface MethodDescriptor {
  methodId: string; language: Language; enabled: boolean;
  workflow?: 'baseline-cycle' | 'project-local';
  sourceLocation?: 'cli';
  sourceSnapshot?: string;
  payloadKeys?: string[];
  sourcePackageDirectory: string; packageDirectory: string; projectPayloadDirectory: string;
  files: Record<string, string>;
  versionLabels: { methodology: string; baseline?: string };
}
export interface MethodCatalog { schemaVersion: 1; methods: MethodDescriptor[] }
export const methodsAssets = fileURLToPath(new URL('../assets/methods/', import.meta.url));
export async function readCatalog(): Promise<MethodCatalog> {
  return validateCatalog(await fs.readJson(path.join(methodsAssets, 'catalog.json')));
}
export async function descriptorFor(language: Language, requireEnabled = false, catalog?: MethodCatalog, methodId = 'ai-experience-system'): Promise<MethodDescriptor> {
  const descriptor = (catalog ?? await readCatalog()).methods.find(d => d.methodId === methodId && d.language === language);
  if (!descriptor || (requireEnabled && !descriptor.enabled)) throw new Error(msg(`LANGUAGE_UNAVAILABLE：${language} 方法论内容暂不可用，未改用其他语言。`, `LANGUAGE_UNAVAILABLE: the ${language} methodology package is unavailable. No other language was installed.`));
  return descriptor;
}

export const isProjectLocal = (d: MethodDescriptor): boolean => d.workflow === 'project-local';
