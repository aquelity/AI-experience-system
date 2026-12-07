import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import fs from 'fs-extra';

const root = await fs.mkdtemp(path.join(tmpdir(), 'aquelity-merge-handoff-'));
process.env.AQUELITY_CONFIG_DIR = path.join(root, 'config');
const { ensureLocalCenter, attachProject } = await import('../dist/core.js');
const { configFile } = await import('../dist/config.js');
const { prepareSync, planSync, applySync } = await import('../dist/sync.js');
const { fingerprint } = await import('../dist/safety.js');
const catalog = await fs.readJson(fileURLToPath(new URL('../catalog/methods.json', import.meta.url)));

after(async () => { await fs.remove(root); });

async function fixture(d) {
  await fs.remove(configFile);
  const base = await fs.mkdtemp(path.join(root, `${d.language}-`));
  const center = await ensureLocalCenter({ schemaVersion: 1, methods: {} }, { rootParent: base, yes: true, language: d.language });
  const project = path.join(base, 'project');
  await fs.ensureDir(project);
  const { config } = await attachProject(center.config, center.methodRoot, center.manifest, { projectPath: project, yes: true });
  return { ...center, config, project, base, index: path.join(center.methodRoot, d.projectPayloadDirectory, d.files.index), manifestFile: path.join(center.methodRoot, 'method.json') };
}

// 模拟外部 AI 按协议完成落盘，验证真实 CLI 行为；不声称测试能够强制 AI 遵循自然语言。
// 共享 CLI 接入计划：这些断言属于经验基线循环，不套用到项目独立记忆。
for (const d of catalog.methods.filter(d => d.methodId === 'ai-experience-system')) {
  test(`${d.language}: 索引单改仍被拒绝，同步现有 manifest 后可备份并分发`, async () => {
    const f = await fixture(d);
    const before = await fs.readJson(f.manifestFile);
    const next = before.baselineVersion.replace(/\d+$/, n => String(BigInt(n) + 1n));
    const label = `${d.versionLabels.baseline}\x60${before.baselineVersion}\x60`;
    const shortFile = path.join(f.methodRoot, d.projectPayloadDirectory, d.files.shortExperience);
    const mergedEntry = '\n### SE-999 Merge handoff regression fixture\nVerified fixture content retained across mirror distribution.\n';
    await fs.appendFile(shortFile, mergedEntry, 'utf8');
    await fs.writeFile(f.index, (await fs.readFile(f.index, 'utf8')).replace(label, `${d.versionLabels.baseline}\x60${next}\x60`));
    const projectBefore = await fingerprint(f.project);
    await assert.rejects(prepareSync(f.config, d.language), /版本正文不一致|disagrees/);
    assert.equal(await fingerprint(f.project), projectBefore);
    await fs.writeJson(f.manifestFile, { ...before, baselineVersion: next }, { spaces: 2 });
    const source = await prepareSync(f.config, d.language);
    const plan = await planSync(f.config, source, f.project);
    assert.equal(plan.state, 'ready');
    const payloadBefore = await fingerprint(plan.target);
    const result = await applySync(source, plan);
    assert.equal(result.state, 'synced');
    assert.equal(await fingerprint(result.backup), payloadBefore);
    const record = await fs.readJson(path.join(plan.target, '.aquelity-method.json'));
    assert.equal(record.baselineVersion, next);
    assert.equal(record.methodologyVersion, before.methodologyVersion);
    assert.ok((await fs.readFile(path.join(plan.target, d.files.shortExperience), 'utf8')).endsWith(mergedEntry));
    const saved = await fs.readJson(f.manifestFile);
    assert.deepEqual({ ...saved, baselineVersion: before.baselineVersion }, before);
    assert.equal((await planSync(f.config, source, f.project)).state, 'unchanged');
  });

  test(`${d.language}: 无正式变更不升级、不写 manifest 或项目`, async () => {
    const f = await fixture(d);
    const before = await fingerprint(f.base);
    const source = await prepareSync(f.config, d.language);
    const plan = await planSync(f.config, source, f.project);
    assert.equal(plan.state, 'unchanged');
    assert.equal((await applySync(source, plan)).state, 'unchanged');
    assert.equal(await fingerprint(f.base), before);
  });

  test(`${d.language}: 1.0 保留语言族标记，可比较已有 0.x 项目记录`, async () => {
    const f = await fixture(d);
    const recordFile = path.join(f.project, d.projectPayloadDirectory, '.aquelity-method.json');
    const record = await fs.readJson(recordFile);
    await fs.writeJson(recordFile, { ...record, methodologyVersion: d.language === 'zh-CN' ? 'AES-ZH-0.11' : 'AES-EN-0.4' });
    const source = await prepareSync(f.config, d.language);
    assert.equal(source.manifest.methodologyVersion, d.language === 'zh-CN' ? 'AES-ZH-1.0' : 'AES-EN-1.0');
    const plan = await planSync(f.config, source, f.project);
    assert.equal(plan.state, 'ready');
    assert.equal((await applySync(source, plan)).state, 'synced');
    assert.equal((await fs.readJson(recordFile)).methodologyVersion, source.manifest.methodologyVersion);
  });

  for (const [field, value] of [['methodId', 'unrelated-method'], ['language', d.language === 'zh-CN' ? 'en-US' : 'zh-CN'], ['projectPayloadDirectory', 'other-payload'], ['schemaVersion', 2]]) {
    test(`${d.language}: ${field} 身份冲突阻止分发且不改经验`, async () => {
      const f = await fixture(d);
      await fs.writeJson(f.manifestFile, { ...await fs.readJson(f.manifestFile), [field]: value });
      const before = await fingerprint(f.base);
      await assert.rejects(prepareSync(f.config, d.language));
      assert.equal(await fingerprint(f.base), before);
    });
  }

  test(`${d.language}: 缺失 manifest 的手动布局不被 CLI 补造或隐式接管`, async () => {
    const f = await fixture(d);
    await fs.remove(f.manifestFile);
    const before = await fingerprint(f.base);
    await assert.rejects(prepareSync(f.config, d.language), /ENOENT/);
    assert.equal(await fs.pathExists(f.manifestFile), false);
    assert.equal(await fingerprint(f.base), before);
  });
}
