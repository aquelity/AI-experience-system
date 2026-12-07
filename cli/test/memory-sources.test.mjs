import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'fs-extra';
import { stageMemorySources, verifyMemorySources } from '../scripts/stage-memory-sources.mjs';

const bundledSource = fileURLToPath(new URL('../method-sources/', import.meta.url));
const descriptors = (await fs.readJson(fileURLToPath(new URL('../catalog/methods.json', import.meta.url)))).methods.filter(d => d.methodId === 'project-memory-system');
test('memory source profiles retain bilingual data parity and localized explanations', async () => {
  const methods = await Promise.all(descriptors.map(d => fs.readJson(path.join(bundledSource, d.sourcePackageDirectory, 'method.json'))));
  const zh = methods.find(m => m.language === 'zh-CN').profile;
  const en = methods.find(m => m.language === 'en-US').profile;
  for (const key of ['basis', 'operatingMode', 'radar', 'maintenanceEffortSplit', 'primaryConsumer', 'decisionAuthority']) assert.deepEqual(en[key], zh[key]);
  assert.deepEqual(Object.values(en.radar), [5, 5, 5, 4, 3]);
  assert.deepEqual(en.maintenanceEffortSplit, { human: 5, ai: 95 });
  assert.deepEqual(Object.keys(en.rationale), Object.keys(zh.rationale));
  assert.doesNotMatch(JSON.stringify(en), /[\u4e00-\u9fff]/u);
  assert.ok(en.systemCharacteristics.includes('Rejected-Approach Immunity'));
});
for (const d of descriptors) test(`${d.language}: memory snapshot bundles five scenario prompts with explicit entry paths`, async () => {
  const expected = d.language === 'zh-CN' ? '五大场景提示词_AI用.md' : 'five-scenario-prompts-for-ai.md';
  assert.equal(d.files.initializationPrompt, expected);
  const text = await fs.readFile(path.join(bundledSource, d.sourcePackageDirectory, expected), 'utf8');
  const blocks = [...text.matchAll(/```text\r?\n([\s\S]*?)\r?\n```/g)].map(match => match[1]);
  assert.equal(blocks.length, 5);
  assert.doesNotMatch(text, /日志|change[ -]?logs?|logging actual changes|their logs/i);
  for (const file of [d.files.agentRules, ...['index', 'context', 'conversationMemory'].map(key => `${d.projectPayloadDirectory}/${d.files[key]}`)]) {
    const content = await fs.readFile(path.join(bundledSource, d.sourcePackageDirectory, file), 'utf8');
    assert.doesNotMatch(content, /^#{1,6}\s+(?:📋\s*)?(?:更新日志|变更日志|change[ -]?log|revision history)\s*$/im);
  }
  for (const block of blocks) assert.ok(block.includes(`${d.projectPayloadDirectory}/${d.files.index}`));
  assert.ok(blocks[0].includes(d.language === 'zh-CN' ? '先停写并请负责人确认' : 'Stop before writing and ask the owner'));
  for (const signal of d.language === 'zh-CN'
    ? ['主入口', '缺失', '重复运行', '原编号', '报告自述', '验证', '待确认', '不自动回滚']
    : ['governing entry', 'missing', 'existing memory', 'original IDs', 'report claims', 'verification', 'pending', 'rollback']) assert.ok(blocks[1].includes(signal), `Initialization boundary missing: ${signal}`);
  assert.match(blocks[2], d.language === 'zh-CN' ? /只读/ : /read-only/);
  assert.match(blocks[4], d.language === 'zh-CN' ? /阶段(?:性)?收尾/ : /phase boundary/);
});
async function fixture(t) {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'aquelity-memory-snapshot-'));
  t.after(() => fs.remove(root));
  const source = path.join(root, 'public');
  for (const d of descriptors) {
    const directory = d.language === 'zh-CN' ? '项目记忆体系方法论' : 'Project-Memory-System-Methodology';
    await fs.copy(path.join(bundledSource, d.sourcePackageDirectory), path.join(source, directory));
  }
  for (const file of ['LICENSE', 'NOTICE.md']) await fs.copy(path.join(bundledSource, descriptors[0].sourcePackageDirectory, file), path.join(source, file));
  return { root, source, output: path.join(root, 'output') };
}

test('checked-in snapshot is closed and has no private source paths or README drafts', async () => {
  const index = await verifyMemorySources();
  assert.equal(Object.keys(index.files).length, 20);
  assert.ok(Object.keys(index.files).every(file => !/工作区|README|\.gitkeep|\.env/.test(file)));
  assert.equal(Object.keys(index.files).filter(file => file.endsWith('.aqf')).length, 2);
  assert.ok(Object.keys(index.files).filter(file => file.endsWith('.aqf')).every(file => file.endsWith('/assets/series/seed.aqf')));
  assert.doesNotMatch(JSON.stringify(index), /[A-Z]:\\|\/Users\/|Workspace/);
});

test('explicit source exports exactly the allowlist; refresh is deterministic and source untouched', async t => {
  const { source, output } = await fixture(t);
  await fs.outputFile(path.join(source, '工作区', 'private.md'), 'must not export');
  await fs.outputFile(path.join(source, 'README.md'), 'unapproved draft');
  const first = await stageMemorySources(source, output);
  const second = await stageMemorySources(source, output);
  assert.deepEqual(first, second);
  assert.equal(await fs.readFile(path.join(source, '工作区', 'private.md'), 'utf8'), 'must not export');
  for (const d of descriptors) {
    const dir = d.language === 'zh-CN' ? '项目记忆体系方法论' : 'Project-Memory-System-Methodology';
    for (const relative of Object.keys(first.files).filter(file => file.startsWith(`${d.sourcePackageDirectory}/`))) {
      const local = relative.slice(d.sourcePackageDirectory.length + 1);
      assert.deepEqual(await fs.readFile(path.join(output, relative)), await fs.readFile(path.join(['LICENSE', 'NOTICE.md'].includes(local) ? source : path.join(source, dir), local)));
    }
  }
});

test('invalid or incomplete upstream never replaces a valid snapshot', async t => {
  const { source, output } = await fixture(t);
  const before = await stageMemorySources(source, output);
  await fs.remove(path.join(source, '项目记忆体系方法论', '项目记忆体系', '00_PROJECT_CONTEXT.md'));
  await assert.rejects(stageMemorySources(source, output));
  assert.deepEqual(await verifyMemorySources(output), before);
});

test('only a complete hash-verified legacy snapshot can migrate to the seeded allowlist', async t => {
  const { source, output } = await fixture(t);
  const current = await stageMemorySources(source, output);
  const legacy = structuredClone(current);
  for (const d of descriptors) {
    const seed = `${d.sourcePackageDirectory}/assets/series/seed.aqf`;
    await fs.remove(path.join(output, d.sourcePackageDirectory, 'assets'));
    delete legacy.files[seed];
    const file = `${d.sourcePackageDirectory}/method.json`;
    const manifest = await fs.readJson(path.join(output, file)); delete manifest.seriesSeedFile;
    await fs.writeJson(path.join(output, file), manifest, { spaces: 2 });
    legacy.files[file] = createHash('sha256').update(await fs.readFile(path.join(output, file))).digest('hex');
  }
  await fs.writeJson(path.join(output, 'snapshot.json'), legacy);
  await assert.rejects(verifyMemorySources(output), /SNAPSHOT_FILE_SET_INVALID/);
  await verifyMemorySources(output, { allowLegacy: true });
  const rules = path.join(output, descriptors[0].sourcePackageDirectory, 'AGENTS.md');
  const original = await fs.readFile(rules); await fs.appendFile(rules, '\ntampered');
  await assert.rejects(stageMemorySources(source, output), /SNAPSHOT_HASH_MISMATCH/);
  await fs.writeFile(rules, original);
  assert.deepEqual(await stageMemorySources(source, output), current);
});

test('asset build works in a standalone public checkout with no sibling memory repository', async t => {
  const { root } = await fixture(t);
  const cliRoot = fileURLToPath(new URL('../', import.meta.url));
  const publicRoot = path.join(root, 'standalone-public');
  const standalone = path.join(publicRoot, 'cli');
  // 正式清单只含获准的 01/02，独立构建不得依赖未发布体系的快照。
  for (const file of ['scripts/build-assets.mjs', 'scripts/stage-memory-sources.mjs', 'lib/catalog-schema.mjs', 'catalog/methods.json', 'method-sources']) {
    await fs.copy(path.join(cliRoot, file), path.join(standalone, file));
  }
  const catalog = await fs.readJson(path.join(cliRoot, 'catalog', 'methods.json'));
  for (const d of catalog.methods.filter(d => d.sourceLocation !== 'cli')) await fs.copy(path.join(cliRoot, '..', d.sourcePackageDirectory), path.join(publicRoot, d.sourcePackageDirectory));
  for (const file of ['LICENSE', 'NOTICE.md']) await fs.copy(path.join(cliRoot, '..', file), path.join(publicRoot, file));
  const result = spawnSync(process.execPath, [path.join(standalone, 'scripts', 'build-assets.mjs')], { encoding: 'utf8', timeout: 20000, cwd: publicRoot });
  assert.equal(result.status, 0, result.stderr);
  const built = path.join(standalone, 'assets', 'methods');
  for (const d of catalog.methods) {
    const manifest = await fs.readJson(path.join(built, d.packageDirectory, 'method.json'));
    assert.equal(manifest.methodId, d.methodId);
    assert.equal(await fs.pathExists(path.join(built, d.packageDirectory, 'NOTICE.md')), true);
  }
});

test('tampering, unexpected files, traversal metadata and unknown output directories fail closed', async t => {
  const { source, output } = await fixture(t);
  await fs.ensureDir(output); await fs.writeFile(path.join(output, 'unknown.txt'), 'keep');
  await assert.rejects(stageMemorySources(source, output));
  assert.equal(await fs.readFile(path.join(output, 'unknown.txt'), 'utf8'), 'keep');
  await fs.remove(output);
  await stageMemorySources(source, output);
  const file = path.join(output, descriptors[0].sourcePackageDirectory, 'AGENTS.md');
  const original = await fs.readFile(file);
  await fs.appendFile(file, '\ntampered');
  await assert.rejects(verifyMemorySources(output), /SNAPSHOT_HASH_MISMATCH/);
  await fs.writeFile(file, original);
  await fs.writeFile(path.join(output, 'extra.txt'), 'extra');
  await assert.rejects(verifyMemorySources(output), /SNAPSHOT_UNEXPECTED_FILES/);
  await fs.remove(path.join(output, 'extra.txt'));
  const index = await fs.readJson(path.join(output, 'snapshot.json'));
  index.files['../escape.txt'] = 'fake'; await fs.writeJson(path.join(output, 'snapshot.json'), index);
  await assert.rejects(verifyMemorySources(output), /SNAPSHOT_FILE_SET_INVALID/);
  await assert.rejects(stageMemorySources(source, source), /SNAPSHOT_SOURCE_OVERLAP/);
});
