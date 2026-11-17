import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'fs-extra';

const root = await fs.mkdtemp(path.join(tmpdir(), 'aquelity-分发验收 '));
process.env.AQUELITY_CONFIG_DIR = path.join(root, '隔离配置');
const { ensureLocalCenter, attachProject } = await import('../dist/core.js');
const { configFile, saveConfig } = await import('../dist/config.js');
const { fingerprint, payloadFingerprint, validateProjectManifest } = await import('../dist/safety.js');
const { prepareSync, planSync, applySync, runSync, printSyncResults } = await import('../dist/sync.js');
const cli = fileURLToPath(new URL('../dist/index.js', import.meta.url));
const payload = project => path.join(project, 'AI经验体系');

async function fixture(count = 1) {
  await fs.remove(configFile);
  const base = await fs.mkdtemp(path.join(root, '中文 空格 '));
  const center = await ensureLocalCenter({ schemaVersion: 1, methods: {} }, { rootParent: base, yes: true });
  let config = center.config;
  const projects = [];
  for (let i = 0; i < count; i++) {
    const project = path.join(base, `项目 ${i}`);
    await fs.ensureDir(project);
    await fs.writeFile(path.join(project, 'business.txt'), '不可改变的业务文件');
    ({ config } = await attachProject(config, center.methodRoot, center.manifest, { projectPath: project, yes: true }));
    projects.push(project);
  }
  return { base, method: center.methodRoot, projects, config };
}

async function advance(method, version) {
  const file = path.join(method, 'method.json');
  const manifest = await fs.readJson(file);
  version ??= manifest.baselineVersion.replace(/\d+$/, value => String(BigInt(value) + 1n));
  const index = path.join(method, 'AI经验体系', '00_AI经验总索引.md');
  await fs.writeFile(index, (await fs.readFile(index, 'utf8')).replaceAll(manifest.baselineVersion, version));
  await fs.writeJson(file, { ...manifest, baselineVersion: version });
  await fs.writeFile(path.join(method, 'AI经验体系', '已验证经验.md'), '来自本地基线库，不是包内模板');
}

async function increment(project) {
  await fs.appendFile(path.join(payload(project), '02_问题处理短经验.md'), '\n### INC-SE-001 已验证处理\n| 编号 | INC-SE-001 |\n');
  await fs.appendFile(path.join(payload(project), '00_AI经验总索引.md'), '\n| INC-SE-001 | 测试经验 |\n');
}

test('新安装指纹准确；单项目升级取实际母本，业务／规则／配置不变，旧目录完整备份', async () => {
  const { method, projects: [project], config } = await fixture();
  const recordFile = path.join(payload(project), '.aquelity-method.json');
  assert.equal((await fs.readJson(recordFile)).baselineFingerprint, await payloadFingerprint(payload(project)));
  const before = await fingerprint(payload(project));
  const outside = await Promise.all(['business.txt', 'AGENTS.md'].map(f => fingerprint(path.join(project, f))));
  const configHash = await fingerprint(configFile);
  await advance(method);
  const source = await prepareSync(config);
  const plan = await planSync(config, source, project);
  assert.equal(plan.state, 'ready');
  const result = await applySync(source, plan);
  assert.equal(result.state, 'synced');
  assert.equal(await fingerprint(result.backup), before);
  assert.equal((await fs.readJson(recordFile)).baselineVersion, source.manifest.baselineVersion);
  assert.equal((await fs.readJson(recordFile)).baselineFingerprint, await payloadFingerprint(payload(project)));
  assert.equal(await fs.readFile(path.join(payload(project), '已验证经验.md'), 'utf8'), '来自本地基线库，不是包内模板');
  assert.deepEqual(await Promise.all(['business.txt', 'AGENTS.md'].map(f => fingerprint(path.join(project, f)))), outside);
  assert.equal(await fingerprint(configFile), configHash);
  assert.equal((await planSync(config, source, project)).state, 'unchanged');
});

test('dry-run 全树只读，不产生锁、暂存、备份或配置变动', async () => {
  const { base, method, config, projects } = await fixture(2);
  await advance(method);
  const before = await fingerprint(base);
  const conf = await fingerprint(configFile);
  const results = await runSync(config, projects, { dryRun: true });
  assert.deepEqual(results.map(r => r.state), ['ready', 'ready']);
  assert.equal(await fingerprint(base), before);
  assert.equal(await fingerprint(configFile), conf);
});

test('预览未变后又发生编辑，实际执行不得继续报告未变', async () => {
  const { config, projects: [project] } = await fixture();
  const source = await prepareSync(config);
  const plan = await planSync(config, source, project);
  assert.equal(plan.state, 'unchanged');
  await fs.writeFile(path.join(payload(project), '新经验.md'), '最新成果');
  const before = await fingerprint(project);
  await assert.rejects(applySync(source, plan), /重新预览/);
  assert.equal(await fingerprint(project), before);
});

test('增量不能被 --yes 绕过；快照确认后可替换，备份保留完整增量', async () => {
  const { method, config, projects: [project] } = await fixture();
  await increment(project);
  await advance(method);
  const source = await prepareSync(config);
  const plan = await planSync(config, source, project);
  const before = await fingerprint(payload(project));
  assert.equal(plan.state, 'confirmation-required');
  const blocked = await runSync(config, [project], { yes: true });
  assert.equal(blocked[0].state, 'confirmation-required');
  assert.equal(await fingerprint(payload(project)), before);
  const result = await applySync(source, plan, [plan.token]);
  assert.equal(result.state, 'synced');
  assert.equal(await fingerprint(result.backup), before);
  assert.doesNotMatch(await fs.readFile(path.join(payload(project), '02_问题处理短经验.md'), 'utf8'), /^### INC-SE-001/m);
});

test('确认后目标新增内容使旧快照失效；重新预览得到不同确认码', async () => {
  const { method, config, projects: [project] } = await fixture();
  await increment(project);
  await advance(method);
  const source = await prepareSync(config);
  const plan = await planSync(config, source, project);
  await fs.writeFile(path.join(payload(project), '合并后新经验.md'), '不能丢失');
  const before = await fingerprint(payload(project));
  await assert.rejects(applySync(source, plan, [plan.token]), /项目内容发生变化/);
  const newer = await planSync(config, source, project);
  assert.notEqual(newer.token, plan.token);
  assert.equal((await applySync(source, newer, [plan.token])).state, 'confirmation-required');
  assert.equal(await fingerprint(payload(project)), before);
});

test('确认后源内容变化使旧确认失效，即使版本未变', async () => {
  const { method, config, projects: [project] } = await fixture();
  await increment(project);
  await advance(method);
  const source = await prepareSync(config);
  const plan = await planSync(config, source, project);
  await fs.appendFile(path.join(method, 'AGENTS.md'), '\n源规则发生变化');
  const before = await fingerprint(project);
  await assert.rejects(applySync(source, plan, [plan.token]), /源基线发生变化/);
  assert.notEqual((await planSync(config, await prepareSync(config), project)).token, plan.token);
  assert.equal(await fingerprint(project), before);
});

test('正式区改动同样受保护；缺指纹旧安装需要确认，完全一致旧安装不重写', async () => {
  const { method, config, projects: [project] } = await fixture();
  const recordFile = path.join(payload(project), '.aquelity-method.json');
  const record = await fs.readJson(recordFile);
  delete record.baselineFingerprint;
  await fs.writeJson(recordFile, record);
  const before = await fingerprint(project);
  assert.equal((await planSync(config, await prepareSync(config), project)).state, 'unchanged');
  assert.equal(await fingerprint(project), before);
  await advance(method);
  // 易读化仅替换解释，不改变缺少指纹时必须单独确认的保护。
  assert.match((await planSync(config, await prepareSync(config), project)).reason, /缺少内容校验记录/);
  record.baselineFingerprint = await payloadFingerprint(payload(project));
  await fs.writeJson(recordFile, record);
  await fs.appendFile(path.join(payload(project), '01_避坑指南.md'), '\n用户在正式区写入的重要经验');
  const plan = await planSync(config, await prepareSync(config), project);
  assert.equal(plan.state, 'confirmation-required');
  assert.match(plan.reason, /不限于增量区/);
});

for (const failure of ['copy', 'swap', 'verify']) {
  test(`同步故障恢复：${failure}，原经验／业务／规则不丢失`, async t => {
    const { method, config, projects: [project] } = await fixture();
    await advance(method);
    const source = await prepareSync(config);
    const plan = await planSync(config, source, project);
    const before = await fingerprint(project);
    if (failure === 'copy') {
      const copy = fs.copy;
      t.mock.method(fs, 'copy', async (from, to, options) => {
        if (String(to).includes('.aquelity-install-')) throw new Error('模拟 copy 失败');
        return copy(from, to, options);
      });
    } else {
      const rename = fs.rename;
      t.mock.method(fs, 'rename', async (from, to) => {
        if (to === plan.target && String(from).includes('.aquelity-install-')) {
          if (failure === 'swap') throw new Error('模拟 swap 失败');
          await rename(from, to);
          // 瞬时读取失败，目录内容未变化，恢复应成功。
          const lstat = fs.lstat;
          let once = true;
          t.mock.method(fs, 'lstat', async file => {
            if (file === plan.target && once) { once = false; throw new Error('模拟 verify 失败'); }
            return lstat(file);
          });
          return;
        }
        return rename(from, to);
      });
    }
    await assert.rejects(applySync(source, plan), /项目修改已恢复/);
    assert.equal(await fingerprint(project), before);
  });
}

test('替换后并发写入则不删除新内容，保留旧备份并报告恢复失败', async t => {
  const { method, config, projects: [project] } = await fixture();
  await advance(method);
  const source = await prepareSync(config);
  const plan = await planSync(config, source, project);
  const before = await fingerprint(plan.target);
  const rename = fs.rename;
  t.mock.method(fs, 'rename', async (from, to) => {
    await rename(from, to);
    if (to === plan.target && String(from).includes('.aquelity-install-')) await fs.writeFile(path.join(to, '并发新成果.txt'), '保留');
  });
  await assert.rejects(applySync(source, plan), /经验恢复失败/);
  assert.equal(await fs.readFile(path.join(plan.target, '并发新成果.txt'), 'utf8'), '保留');
  assert.equal(await fingerprint(plan.backup), before);
});

test('源带增量或安装记录均阻止整批写入', async () => {
  const { base, method, config, projects } = await fixture();
  await increment(method);
  const before = await fingerprint(base);
  await assert.rejects(runSync(config, projects, { yes: true }), /基线库仍有待处理增量/);
  assert.equal(await fingerprint(base), before);
  await fs.writeJson(path.join(method, 'AI经验体系', '.aquelity-method.json'), {});
  await assert.rejects(prepareSync(config), /包含项目安装记录/);
});

for (const defect of ['metadata', 'index', 'version', 'language', 'downgrade', 'incomparable', 'unregistered']) {
  test(`异常载荷失败关闭：${defect}`, async () => {
    const { method, config, projects: [project] } = await fixture();
    const file = path.join(payload(project), '.aquelity-method.json');
    const record = await fs.readJson(file);
    if (defect === 'metadata') await fs.writeFile(file, '{bad');
    if (defect === 'index') await fs.appendFile(path.join(payload(project), '00_AI经验总索引.md'), '\n| INC-SE-999 | 不存在 |\n');
    if (defect === 'version') await fs.appendFile(file, 'bad');
    if (defect === 'language') await fs.writeJson(file, { ...record, language: 'en-US' });
    if (defect === 'downgrade') await advance(method, 'AES-ZH-0.1');
    if (defect === 'incomparable') await advance(method, 'PERSONAL-1.0');
    if (defect === 'unregistered') config.methods['ai-experience-system'].projects = [];
    const source = await prepareSync(config);
    const before = await fingerprint(project);
    await assert.rejects(planSync(config, source, project));
    assert.equal(await fingerprint(project), before);
  });
}

test('缺文件、链接和载荷嵌套均阻止；无效指纹被拒绝', async () => {
  assert.throws(() => validateProjectManifest({ schemaVersion: 1, methodId: 'ai-experience-system', methodologyVersion: '1', baselineVersion: '1', language: 'zh', baselineFingerprint: 'bad' }));
  const { method, config, projects: [project] } = await fixture();
  const source = await prepareSync(config);
  const nested = path.join(payload(project), '嵌套项目');
  config.methods['ai-experience-system'].projects.push(nested);
  await assert.rejects(planSync(config, source, project), /另一项目冲突/);
  config.methods['ai-experience-system'].projects.pop();
  await fs.remove(path.join(payload(project), '01_避坑指南.md'));
  await assert.rejects(planSync(config, source, project), /扫描异常/);
  await fs.symlink(method, path.join(payload(project), '不允许的链接'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(planSync(config, source, project));
});

test('批量混合结果去重、继续正常项目，部分失败汇总不冒充成功', async () => {
  const { method, config, projects } = await fixture(3);
  await increment(projects[1]);
  await advance(method);
  const missing = path.join(root, '不存在的项目');
  config.methods['ai-experience-system'].projects.push(missing);
  const duplicate = process.platform === 'win32' ? projects[0].toUpperCase() : projects[0];
  const results = await runSync(config, [projects[0], duplicate, missing, projects[1], projects[2]], { yes: true });
  assert.deepEqual(results.map(r => r.state), ['synced', 'blocked', 'confirmation-required', 'synced']);
  assert.equal(printSyncResults(results), false);
});

test('批量单点复制失败继续后续项目；批次源改变停止剩余写入', async t => {
  const { method, config, projects } = await fixture(2);
  await advance(method);
  const original = fs.copy;
  t.mock.method(fs, 'copy', async (from, to, options) => {
    if (String(to).startsWith(projects[0])) throw new Error('首项目失败');
    return original(from, to, options);
  });
  const results = await runSync(config, projects, { yes: true });
  assert.deepEqual(results.map(r => r.state), ['failed', 'synced']);
  t.mock.restoreAll();
  await advance(method);
  t.mock.method(fs, 'copy', async (from, to, options) => {
    const result = await original(from, to, options);
    if (String(to).startsWith(projects[0])) await fs.appendFile(path.join(method, 'AGENTS.md'), '\n批次中改变');
    return result;
  });
  const before = await fingerprint(payload(projects[1]));
  const changed = await runSync(config, projects, { yes: true });
  assert.deepEqual(changed.map(r => r.state), ['failed', 'blocked']);
  assert.equal(await fingerprint(payload(projects[1])), before);
});

test('确认码不可跨项目复用；批量支持多个确认码', async () => {
  const { method, config, projects } = await fixture(2);
  for (const project of projects) await increment(project);
  await advance(method);
  const source = await prepareSync(config);
  const plans = await Promise.all(projects.map(project => planSync(config, source, project)));
  assert.notEqual(plans[0].token, plans[1].token);
  assert.equal((await applySync(source, plans[1], [plans[0].token])).state, 'confirmation-required');
  const results = await runSync(config, projects, { yes: true, confirmMerged: plans.map(p => p.token) });
  assert.deepEqual(results.map(r => r.state), ['synced', 'synced']);
});

test('真实 CLI 入口：预览退出码、未确认阻止、确认分发、空批次', async () => {
  const { method, config, projects: [project] } = await fixture();
  await increment(project);
  await advance(method);
  const run = args => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: process.env, timeout: 15000 });
  const preview = run(['sync-project', '--project', project, '--dry-run']);
  assert.equal(preview.status, 1);
  const token = preview.stdout.match(/--confirm-merged ([a-f0-9]{64})/)[1];
  assert.match(run(['sync-all']).stderr, /非交互分发必须提供 --yes/);
  assert.equal(run(['sync-all', '--yes']).status, 1);
  const apply = run(['sync-all', '--yes', '--confirm-merged', token]);
  assert.equal(apply.status, 0, apply.stderr);
  assert.match(apply.stdout, /已分发 1/);
  assert.equal(run(['sync-project', '--project', project, '--dry-run']).status, 0);
  await saveConfig({ ...config, methods: {} });
  assert.match(run(['sync-all', '--dry-run']).stdout, /暂无已登记项目/);
});
