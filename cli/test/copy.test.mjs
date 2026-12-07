import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, mkdtemp, access, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';
import { withUi } from '../dist/i18n.js';
import { printSyncResults } from '../dist/sync.js';
import { printStatus } from '../dist/status.js';

const cliRoot = fileURLToPath(new URL('../', import.meta.url));
const sourceFile = async name => ts.createSourceFile(name, await readFile(path.join(cliRoot, 'src', name), 'utf8'), ts.ScriptTarget.Latest, true);
function calls(sf, name) {
  const result = [];
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(sf) === name) result.push(node);
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return result;
}

test('用户提示不再使用本地中心或上级目录；保存位置说明包含自动创建的子目录', async () => {
  for (const name of await readdir(path.join(cliRoot, 'src'))) {
    if (!name.endsWith('.ts')) continue;
    const sf = await sourceFile(name);
    for (const call of calls(sf, 'msg').concat(calls(sf, 'label'))) {
      assert.doesNotMatch(call.getText(sf), /本地中心|中心上级目录|上级目录|local (?:Aquelity )?center|parent directory/i, name);
    }
  }
  const sf = await sourceFile('core.ts');
  const directoryInput = calls(sf, 'input').find(call => call.getText(sf).includes('Aquelity'));
  assert.match(directoryInput.getText(sf), /将在该目录下创建 Aquelity 文件夹/);
  assert.match(directoryInput.getText(sf), /an Aquelity folder will be created inside it/);
});

test('安装与分发确认保留原默认值，安装显示实际最终路径，不承诺升级或修复', async () => {
  const core = await sourceFile('core.ts');
  const sync = await sourceFile('sync.ts');
  const confirms = [...calls(core, 'confirm'), ...calls(sync, 'confirm')];
  assert.equal(confirms.length, 5);
  const defaults = confirms.map(call => {
    const property = call.arguments[0].properties.find(p => p.name?.getText() === 'default');
    return property.initializer.kind === ts.SyntaxKind.TrueKeyword;
  });
  assert.deepEqual(defaults, [true, true, true, false, false]);
  for (const call of calls(core, 'confirm')) {
    assert.match(call.getText(core), /\$\{(?:methodRoot|existingMethodRoot)\}/);
    assert.doesNotMatch(call.getText(core), /创建或更新|方法论包不完整/);
  }
  const replacement = calls(sync, 'confirm')[1].getText(sync);
  assert.match(replacement, /合并到基线库或另行保存/);
  assert.match(replacement, /备份后替换此项目的经验目录/);
  assert.match(replacement, /saved separately/);
  const choices = calls(core, 'select')[0].getText(core);
  assert.match(choices, /仅更新 AGENTS.md 与项目登记/);
  assert.match(choices, /备份项目现有经验，再用本地基线库替换/);
});

test('真实中英文帮助清楚解释保存目录与 --yes，帮助操作不写用户配置', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'aquelity-copy-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const config = path.join(root, 'config');
  const outputs = {};
  for (const language of ['zh-CN', 'en-US']) {
    const result = spawnSync(process.execPath, [path.join(cliRoot, 'dist', 'index.js'), '--ui-lang', language, 'init', '--help'], {
      encoding: 'utf8', timeout: 15000, env: { ...process.env, AQUELITY_CONFIG_DIR: config }
    });
    assert.equal(result.status, 0, result.stderr);
    // 帮助会按终端宽度自动折行；保留词句校验，但不把换行当成语义变化。
    outputs[language] = result.stdout.replace(/\s+/g, ' ');
  }
  assert.match(outputs['zh-CN'], /将在其下创建 Aquelity 文件夹/);
  // 共享 CLI 接入计划：--yes 文案改为通用“项目内容”，保留不覆盖语义。
  assert.match(outputs['zh-CN'], /保留已有项目内容/);
  assert.match(outputs['en-US'], /an Aquelity folder is created inside it/);
  assert.match(outputs['en-US'], /keep existing project contents/);
  await assert.rejects(access(config), { code: 'ENOENT' });
});

test('七种分发状态按界面语言显示，但结果状态与成功判定不变', t => {
  const states = ['ready', 'unchanged', 'confirmation-required', 'synced', 'blocked', 'failed', 'cancelled'];
  const results = states.map(state => ({ state, project: `/project/${state}`, reason: 'details' }));
  const original = structuredClone(results);
  const output = [];
  t.mock.method(console, 'log', value => output.push(String(value)));
  const zh = ['可分发', '无需更新', '待确认本地改动', '已分发', '已阻止', '失败', '已取消'];
  const en = ['Ready', 'Unchanged', 'Local changes need confirmation', 'Synced', 'Blocked', 'Failed', 'Cancelled'];
  for (const language of ['zh-CN', 'en-US', 'bilingual']) {
    output.length = 0;
    assert.equal(withUi(language, () => printSyncResults(results)), false);
    const text = output.join('\n');
    for (let i = 0; i < states.length; i++) {
      const label = language === 'zh-CN' ? zh[i] : language === 'en-US' ? en[i] : `${zh[i]} / ${en[i]}`;
      assert.ok(text.includes(`[${label}] /project/${states[i]}`), text);
      assert.ok(text.includes(`${label} 1`), text);
    }
  }
  assert.deepEqual(results, original);
  assert.equal(printSyncResults(results.filter(r => ['synced', 'unchanged'].includes(r.state))), true);
  assert.equal(printSyncResults(results.filter(r => ['ready', 'unchanged'].includes(r.state)), true), true);
  assert.equal(printSyncResults([results[2]], true), false);
});

test('未配置安装位置时的 status 提示给出下一步，并按界面语言显示', async t => {
  const output = [];
  t.mock.method(console, 'log', value => output.push(String(value)));
  const config = { schemaVersion: 1, methods: {} };
  for (const [language, expected] of [['zh-CN', '尚未设置方法论保存位置，请先执行 init。'], ['en-US', 'No methodology storage location is configured; run init first.']]) {
    output.length = 0;
    assert.equal(await withUi(language, () => printStatus(config, 'test')), true);
    assert.ok(output.join('\n').includes(expected));
  }
});
