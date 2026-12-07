import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, writeFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { generateReadme } from '../scripts/generate-readme.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFile(path.join(root, file), 'utf8');

test('正式源清单和运行清单只开放获准的01/02四个语言包', async () => {
  for (const file of ['catalog/methods.json', 'assets/methods/catalog.json']) {
    const catalog = JSON.parse(await read(file));
    assert.equal(catalog.methods.length, 4);
    assert.deepEqual([...new Set(catalog.methods.map(d => d.methodId))].sort(), ['ai-experience-system', 'project-memory-system']);
    assert.ok(catalog.methods.every(d => d.enabled));
  }
  assert.deepEqual((await readdir(path.join(root, 'assets/methods'))).sort(), ['01_AI-Experience-System-Methodology', '01_AI经验体系方法论', '02_Project-Memory-System-Methodology', '02_项目记忆体系方法论', 'LICENSE', 'NOTICE.md', 'catalog.json'].sort());
});

test('未发布03不展示且init/add-project拒绝，不创建方法论或配置', async t => {
  const base = await mkdtemp(path.join(tmpdir(), 'aquelity-approved-release-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const project = path.join(base, 'project'); await mkdir(project);
  await writeFile(path.join(project, 'business.txt'), 'keep', 'utf8');
  const config = path.join(base, 'config');
  const run = args => spawnSync(process.execPath, [path.join(root, 'dist/index.js'), ...args], { encoding: 'utf8', timeout: 15000, env: { ...process.env, AQUELITY_CONFIG_DIR: config } });
  const listed = run(['list']); assert.equal(listed.status, 0); assert.doesNotMatch(listed.stdout, /project-memo-system|项目备忘/);
  for (const command of ['init', 'add-project']) {
    const r = run([command, 'project-memo-system', '--project', project, '--lang', 'zh-CN', '--yes']);
    assert.equal(r.status, 1); assert.match(r.stderr, /不支持方法论|Unsupported methodology/);
  }
  await assert.rejects(access(config), { code: 'ENOENT' });
  assert.deepEqual(await readdir(base), ['project']);
  assert.deepEqual(await readdir(project), ['business.txt']);
  assert.equal(await readFile(path.join(project, 'business.txt'), 'utf8'), 'keep');
});

test('npm默认README同页包含完整双语，语言入口不依赖相对文件链接', async () => {
  const text = await read('README.md');
  assert.ok(text.includes('[English](#english) | [简体中文](#简体中文)'));
  assert.equal(text.split('\n## English\n').length, 2);
  assert.equal(text.split('\n## 简体中文\n').length, 2);
  assert.ok(text.indexOf('\n## English\n') < text.indexOf('\n## 简体中文\n'), '国际发布默认先展示英文');
  assert.ok(text.includes('### Quick Start') && text.includes('### 语言选择 / Language selection'));
  assert.doesNotMatch(text, /\]\(README(?:\.[\w-]+)?\.md\)/);
  for (const file of ['README.md', 'docs/README.zh-CN.md', 'docs/README.en-US.md']) assert.doesNotMatch(await read(file), /project-memo-system|项目备忘|\bMemo\b/);
  assert.deepEqual(await generateReadme(true), { check: true, changed: false });
});

test('双语快速开始并列展示01和02的正式npx命令与仓库', async () => {
  for (const [file, lang, quick, next] of [['docs/README.en-US.md', 'en-US', '## Quick Start', '## Language Selection'], ['docs/README.zh-CN.md', 'zh-CN', '## 快速开始', '## 语言选择']]) {
    const text = await read(file);
    const start = text.indexOf(quick);
    const end = text.indexOf(next);
    assert.ok(start > 0 && end > start, file);
    const section = text.slice(start, end);
    for (const id of ['ai-experience-system', 'project-memory-system']) assert.ok(section.includes(`npx @aquelity/methods@latest init ${id} --lang ${lang}`), `${file}: ${id}`);
    assert.ok(text.slice(0, start).includes('https://github.com/aquelity/AI-experience-system'));
    assert.ok(text.slice(0, start).includes('https://github.com/aquelity/project-memory-system'));
    assert.doesNotMatch(section, /node dist\/index\.js/);
    assert.match(section, /Node\.js 22/);
  }
});

test('公开包信息链接到实际CLI目录和已存在的组织入口', async () => {
  const pkg = JSON.parse(await read('package.json'));
  assert.equal(pkg.homepage, 'https://aquelity.com/#open-source');
  assert.equal(pkg.repository.url, 'git+https://github.com/aquelity/AI-experience-system.git');
  assert.equal(pkg.repository.directory, 'cli');
  assert.equal(pkg.bugs.url, 'https://github.com/aquelity/AI-experience-system/issues');
});

test('根目录只保留双语README，防止npm选中单语言源文件', async () => {
  assert.deepEqual((await readdir(root)).filter(name => /^README(?:\.|$)/i.test(name)), ['README.md']);
  const pkg = JSON.parse(await read('package.json'));
  assert.ok(pkg.files.includes('docs/README.en-US.md'));
  assert.ok(pkg.files.includes('docs/README.zh-CN.md'));
  assert.ok(!pkg.files.includes('README.en-US.md') && !pkg.files.includes('README.zh-CN.md'));
});
