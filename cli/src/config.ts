import path from 'node:path';
import fs from 'fs-extra';
import envPaths from 'env-paths';
import type { UserConfig } from './types.js';
import { assertNoLinks, atomicWrite, validateConfig, withLock } from './safety.js';
import { msg } from './i18n.js';

const paths = envPaths('aquelity');
export const configFile = path.join(process.env.AQUELITY_CONFIG_DIR ? path.resolve(process.env.AQUELITY_CONFIG_DIR) : paths.config, 'config.json');

export async function loadConfig(): Promise<UserConfig> {
  if (!(await fs.pathExists(configFile))) {
    return { schemaVersion: 1, methods: {} };
  }

  await assertNoLinks(configFile);
  return validateConfig(await fs.readJson(configFile));
}

export async function saveConfig(config: UserConfig, expected?: UserConfig): Promise<void> {
  validateConfig(config);
  await assertNoLinks(configFile);
  await fs.ensureDir(path.dirname(configFile));
  await withLock(`${configFile}.lock`, async () => {
    if (expected && JSON.stringify(await loadConfig()) !== JSON.stringify(expected)) throw new Error(msg('用户配置已被其他操作修改，请重新运行。', 'Another operation changed user configuration; run the command again.'));
    await atomicWrite(configFile, `${JSON.stringify(config, null, 2)}\n`);
  });
}

export function registerProject(config: UserConfig, methodId: string, projectRoot: string): UserConfig {
  const normalized = path.resolve(projectRoot);
  const projects = config.methods[methodId]?.projects ?? [];
  const unique = new Map<string, string>();
  for (const project of [...projects, normalized]) {
    const resolved = path.resolve(project);
    const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
    if (!unique.has(key)) unique.set(key, resolved);
  }
  const deduplicated = [...unique.values()];

  return {
    ...config,
    methods: {
      ...config.methods,
      [methodId]: { projects: deduplicated }
    }
  };
}
