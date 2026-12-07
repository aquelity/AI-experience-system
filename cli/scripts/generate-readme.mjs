import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const body = text => text.replace(/\r\n/g, '\n').split('\n')
  .filter(line => line !== '# @aquelity/methods' && !line.startsWith('[English]('))
  .join('\n').trim().replace(/^(#{2,5}) /gm, '$1# ');
export async function generateReadme(check = false) {
  const zh = await readFile(path.join(root, 'docs/README.zh-CN.md'), 'utf8');
  const en = await readFile(path.join(root, 'docs/README.en-US.md'), 'utf8');
  const next = '# @aquelity/methods\n\n[English](#english) | [简体中文](#简体中文)\n\n## English\n\n'
    + body(en) + '\n\n---\n\n## 简体中文\n\n' + body(zh) + '\n';
  const file = path.join(root, 'README.md');
  const current = await readFile(file, 'utf8');
  if (check && current !== next) throw new Error('Bilingual README is stale; run pnpm build:readme');
  if (!check && current !== next) await writeFile(file, next, 'utf8');
  return { check, changed: current !== next };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(await generateReadme(process.argv.includes('--check')))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
