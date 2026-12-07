import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '../scripts/generate-method-profile.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const cases = [
  { language: 'zh-CN', file: 'README.zh-CN.md', toc: '目录', audience: '适合谁', why: '为什么需要自己的 AI 经验体系', scoring: '方法论画像与评分标准', feedback: '反馈与贡献', image: 'method-profile-v2.zh-CN.svg' },
  { language: 'en-US', file: 'README.md', toc: 'Table of Contents', audience: 'Who Is This For', why: 'Why You Need Your Own AI Experience System', scoring: 'Method Profile and Scoring Standards', feedback: 'Feedback and Contributions', image: 'method-profile.en-US.svg' }
];
function inspect(text, c) {
  const normalized = text.replace(/\r\n/g, '\n');
  // 真实大章节在围栏代码之外；不把示例标题当成正文章节。
  const headings = []; let fence;
  for (const [line, value] of normalized.split('\n').entries()) {
    const marker = value.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = undefined;
      continue;
    }
    if (!fence && /^## /.test(value)) headings.push({ line, title: value.slice(3) });
  }
  const titles = headings.map(h => h.title);
  assert.equal(titles[0], c.toc);
  const toc = normalized.slice(normalized.indexOf(`## ${c.toc}\n`), normalized.indexOf(`\n## ${titles[1]}\n`));
  assert.deepEqual([...toc.matchAll(/^- \[([^\]]+)\]\(#[^)]+\)$/gm)].map(m => m[1]), titles.slice(1));
  assert.equal(titles.indexOf(c.why), titles.indexOf(c.audience) + 1);
  assert.equal(titles.indexOf(c.feedback), titles.indexOf(c.scoring) + 1);
  const lines = normalized.split('\n');
  for (const h of headings) {
    assert.equal(lines[h.line - 1], '', `${h.title}: missing second blank line`);
    assert.equal(lines[h.line - 2], '', `${h.title}: missing first blank line`);
    assert.notEqual(lines[h.line - 3], '', `${h.title}: more than two blank lines`);
  }
  const marker = c.language.toUpperCase();
  for (const boundary of ['START', 'END']) assert.equal(normalized.split(`<!-- AQUELITY:PROFILE-SCORING:${marker}:${boundary} -->`).length, 2);
  return normalized.match(/<!-- AQUELITY:METHOD-PROFILE:[\s\S]*?<!-- AQUELITY:METHOD-PROFILE:[^\n]+:END -->/)[0];
}

for (const c of cases) test(`${c.language}: README 目录正文同序、两行空白、顶部不动且重生成保持排版`, async t => {
  const text = await readFile(path.join(root, c.file), 'utf8'); const top = inspect(text, c);
  const temp = await mkdtemp(path.join(tmpdir(), 'aquelity-readme-layout-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  await mkdir(path.join(temp, 'assets')); await mkdir(path.join(temp, 'AI经验体系方法论'));
  for (const file of [c.file, `assets/${c.image}`, 'AI经验体系方法论/method.json', 'AI经验体系方法论/method-profile.schema.json']) await copyFile(path.join(root, file), path.join(temp, file));
  const beforeImage = await readFile(path.join(temp, 'assets', c.image));
  assert.deepEqual((await generate({ root: temp, language: c.language })).changed, []);
  const after = await readFile(path.join(temp, c.file), 'utf8');
  assert.equal(after, text); assert.equal(inspect(after, c), top);
  assert.deepEqual(await readFile(path.join(temp, 'assets', c.image)), beforeImage);
  assert.deepEqual((await generate({ root: temp, language: c.language, check: true })).changed, []);
});
