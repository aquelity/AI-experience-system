import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import fs from 'fs-extra';

const root = await mkdtemp(path.join(tmpdir(), 'aquelity-安全测试 '));
process.env.AQUELITY_CONFIG_DIR = path.join(root, '用户配置');
const { attachProject, commitProject, ensureLocalCenter, planAgents } = await import('../dist/core.js');
const { configFile, loadConfig, registerProject, saveConfig } = await import('../dist/config.js');
const { fingerprint, readMethodRoot, validateManifest, validateConfig } = await import('../dist/safety.js');
const { printStatus, countPending } = await import('../dist/status.js');
const cliRoot = fileURLToPath(new URL('../', import.meta.url));
const bundled = path.join(cliRoot, 'assets', 'methods', '01_AI经验体系方法论');
const emptyConfig = () => ({ schemaVersion: 1, methods: {} });
const START = '<!-- AQUELITY:AI-EXPERIENCE-SYSTEM:START -->';
const END = '<!-- AQUELITY:AI-EXPERIENCE-SYSTEM:END -->';

async function fixture() {
  const base = await fs.mkdtemp(path.join(root, '项目 中文 '));
  const method = path.join(base, '母本');
  const project = path.join(base, '目标项目');
  await fs.copy(bundled, method);
  await fs.ensureDir(project);
  await fs.remove(configFile);
  return { base, method, project, manifest: await readMethodRoot(method) };
}

test('首次安装、后续项目与重复接入：保留增量和实际项目版本', async () => {
  const { project, method, manifest, base } = await fixture();
  await fs.writeFile(path.join(project, 'business.txt'), '不可修改的业务内容');
  await fs.writeFile(path.join(project, 'AGENTS.md'), '用户规则\r\n');
  const beforeBusiness = await fingerprint(path.join(project, 'business.txt'));
  const first = await attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true });
  assert.equal((await fs.readJson(path.join(project, 'AI经验体系', '.aquelity-method.json'))).methodologyVersion, manifest.methodologyVersion);
  const secondProject = path.join(base, '第二项目');
  await fs.ensureDir(secondProject);
  const second = await attachProject(first.config, method, manifest, { projectPath: secondProject, yes: true });
  await fs.appendFile(path.join(project, 'AI经验体系', '02_问题处理短经验.md'), '\n### INC-SE-001 新增经验\n');
  const ownManifest = path.join(project, 'AI经验体系', '.aquelity-method.json');
  await fs.writeJson(ownManifest, { ...(await fs.readJson(ownManifest)), baselineVersion: 'PERSONAL-99' });
  const payload = await fingerprint(path.join(project, 'AI经验体系'));
  const again = await attachProject(second.config, method, manifest, { projectPath: project, yes: true });
  assert.equal(again.result.manifest.baselineVersion, 'PERSONAL-99');
  assert.equal(await fingerprint(path.join(project, 'AI经验体系')), payload);
  assert.equal(await fingerprint(path.join(project, 'business.txt')), beforeBusiness);
  const rules = await fs.readFile(path.join(project, 'AGENTS.md'), 'utf8');
  assert.ok(rules.startsWith('用户规则\r\n'));
  assert.doesNotMatch(rules.replace(/\r\n/g, ''), /\n/);
  assert.equal((await loadConfig()).methods[manifest.methodId].projects.length, 2);
});

for (const version of ['AES-ZH-0.1', 'AES-ZH-9.9']) {
test(`CLI-F01 复用本地包 ${version}：版本和自有内容不被内置新包替代`, async () => {
  const { base } = await fixture();
  const center = await ensureLocalCenter(emptyConfig(), { rootParent: base, yes: true });
  assert.ok(await fs.pathExists(path.join(center.methodRoot, 'LICENSE')));
  assert.ok(await fs.pathExists(path.join(center.methodRoot, 'NOTICE.md')));
  const local = { ...center.manifest, methodologyVersion: version, baselineVersion: version };
  await fs.writeJson(path.join(center.methodRoot, 'method.json'), local);
  await fs.writeFile(path.join(center.methodRoot, 'VERSION.md'), `**当前方法论版本：\x60${version}\x60**`);
  await fs.writeFile(path.join(center.methodRoot, 'AI经验体系', '00_AI经验总索引.md'), `**当前 AI 经验体系基线版本：\x60${version}\x60**`);
  await fs.writeFile(path.join(center.methodRoot, 'AI经验体系', '自有经验.md'), '不能丢');
  const before = await fingerprint(center.methodRoot);
  const reused = await ensureLocalCenter(center.config, { yes: true });
  assert.equal(reused.manifest.baselineVersion, version);
  assert.equal(await fingerprint(center.methodRoot), before);
  const reusedExplicit = await ensureLocalCenter(center.config, { rootParent: base, yes: true });
  assert.equal(reusedExplicit.manifest.methodologyVersion, version);
});
}

test('登记项目按平台路径语义去重', () => {
  const project = path.join(root, 'Project');
  const first = registerProject(emptyConfig(), 'ai-experience-system', project);
  const second = registerProject(first, 'ai-experience-system', process.platform === 'win32' ? project.toUpperCase() : project);
  assert.equal(second.methods['ai-experience-system'].projects.length, 1);
});

test('本地 manifest 损坏不触发覆盖修复', async () => {
  const { base } = await fixture();
  const center = await ensureLocalCenter(emptyConfig(), { rootParent: base, yes: true });
  await fs.writeFile(path.join(center.methodRoot, 'method.json'), '{broken');
  const before = await fingerprint(center.methodRoot);
  await assert.rejects(ensureLocalCenter(center.config, { yes: true }));
  assert.equal(await fingerprint(center.methodRoot), before);
});

for (const bad of [`${START}\n孤立`, `${END}\n${START}`, `${START}${END}${START}${END}`]) {
  test('CLI-F03 损坏托管标记拒绝，载荷和配置不落盘', async () => {
    const { project, method, manifest } = await fixture();
    const rules = path.join(project, 'AGENTS.md');
    await fs.writeFile(rules, bad);
    await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /托管标记/);
    assert.equal(await fs.readFile(rules, 'utf8'), bad);
    assert.equal(await fs.pathExists(path.join(project, 'AI经验体系')), false);
    assert.equal(await fs.pathExists(configFile), false);
  });
}

test('CLI-F02 AGENTS 是目录时在复制前拒绝', async () => {
  const { project, method, manifest } = await fixture();
  await fs.ensureDir(path.join(project, 'AGENTS.md'));
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /不是普通文件/);
  assert.equal(await fs.pathExists(path.join(project, 'AI经验体系')), false);
});

test('CLI-F02 配置保存失败时恢复原规则并撤回新载荷', async t => {
  const { project, method, manifest } = await fixture();
  const rules = path.join(project, 'AGENTS.md');
  await fs.writeFile(rules, '原有规则\r\n');
  const before = await fingerprint(rules);
  const original = fs.rename;
  t.mock.method(fs, 'rename', async (from, to) => {
    if (to === configFile) throw new Error('模拟配置 rename 拒绝');
    return original(from, to);
  });
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /项目修改已恢复/);
  assert.equal(await fingerprint(rules), before);
  assert.equal(await fs.pathExists(path.join(project, 'AI经验体系')), false);
  assert.equal(await fs.pathExists(configFile), false);
  assert.deepEqual((await fs.readdir(project)).sort(), ['AGENTS.md']);
});

test('CLI-F02 复制失败不影响项目或规则', async t => {
  const { project, method, manifest } = await fixture();
  const original = fs.copy;
  t.mock.method(fs, 'copy', async (from, to, options) => {
    if (String(to).includes('.aquelity-install-')) throw new Error('模拟 copy 失败');
    return original(from, to, options);
  });
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /copy 失败/);
  assert.deepEqual(await fs.readdir(project), []);
});

test('CLI-F02 规则写入失败后撤回新载荷', async t => {
  const { project, method, manifest } = await fixture();
  const original = fs.rename;
  t.mock.method(fs, 'rename', async (from, to) => {
    if (to === path.join(project, 'AGENTS.md')) throw new Error('模拟规则写入拒绝');
    return original(from, to);
  });
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /项目修改已恢复/);
  assert.deepEqual(await fs.readdir(project), []);
});

test('未知经验目录在 --yes 下拒绝，不修改任何内容', async () => {
  const { project, method, manifest } = await fixture();
  await fs.ensureDir(path.join(project, 'AI经验体系'));
  await fs.writeFile(path.join(project, 'AI经验体系', '未合并.md'), '自有成果');
  const before = await fingerprint(project);
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /无法确认来源/);
  assert.equal(await fingerprint(project), before);
});

for (const failure of ['none', 'swap', 'config']) {
  test(`已确认备份替换的事务边界：${failure}`, async t => {
    const { project, method, manifest } = await fixture();
    const payload = path.join(project, 'AI经验体系');
    const rules = path.join(project, 'AGENTS.md');
    await fs.ensureDir(payload);
    await fs.writeFile(path.join(payload, '待合并.txt'), '原经验不得丢失');
    await fs.writeFile(rules, '原有规则\r\n');
    const before = await fingerprint(payload);
    const original = fs.rename;
    t.mock.method(fs, 'rename', async (from, to) => {
      if (failure === 'swap' && to === payload && String(from).includes('.aquelity-install-')) throw new Error('模拟提交目录失败');
      if (failure === 'config' && to === configFile) throw new Error('模拟配置提交失败');
      return original(from, to);
    });
    const nextConfig = { schemaVersion: 1, methods: { [manifest.methodId]: { projects: [project] } } };
    const run = () => commitProject({ config: emptyConfig(), nextConfig, projectRoot: project, sourcePayload: path.join(method, 'AI经验体系'), targetPayload: payload, manifest, replace: true, agents: awaitPlan });
    const awaitPlan = await planAgents(project, path.join(method, 'AGENTS.md'));
    if (failure === 'none') {
      await run();
      const backup = (await fs.readdir(project)).find(name => name.startsWith('AI经验体系.backup-'));
      assert.ok(backup);
      assert.equal(await fingerprint(path.join(project, backup)), before);
      assert.ok(await fs.pathExists(path.join(payload, '.aquelity-method.json')));
    } else {
      await assert.rejects(run(), /项目修改已恢复/);
      assert.equal(await fingerprint(payload), before);
      assert.equal(await fs.readFile(rules, 'utf8'), '原有规则\r\n');
      assert.equal(await fs.pathExists(configFile), false);
      assert.deepEqual((await fs.readdir(project)).sort(), ['AGENTS.md', 'AI经验体系'].sort());
    }
  });
}

test('新建中心遇配置保存失败时明确报告已保留的目录', async t => {
  const { base } = await fixture();
  const original = fs.rename;
  t.mock.method(fs, 'rename', async (from, to) => {
    if (to === configFile) throw new Error('模拟用户配置拒绝');
    return original(from, to);
  });
  // CLI交互提示易读化：仅更新名称，保留配置失败和已落盘包的双重核验。
  await assert.rejects(ensureLocalCenter(emptyConfig(), { rootParent: base, yes: true }), /本地方法论包已创建或保留/);
  assert.equal(await fs.pathExists(configFile), false);
  assert.ok(await fs.pathExists(path.join(base, 'Aquelity', 'Methods', '01_AI经验体系方法论', 'method.json')));
});

test('恢复时遇到并发新增内容不强制删除，保留旧备份并报告恢复失败', async t => {
  const { project, method, manifest } = await fixture();
  const payload = path.join(project, 'AI经验体系');
  await fs.ensureDir(payload);
  await fs.writeFile(path.join(payload, '原有经验.txt'), '旧成果');
  const before = await fingerprint(payload);
  const agents = await planAgents(project, path.join(method, 'AGENTS.md'));
  const original = fs.rename;
  t.mock.method(fs, 'rename', async (from, to) => {
    if (to === configFile) {
      await fs.writeFile(path.join(payload, '并发新增.txt'), '不得删除的新成果');
      throw new Error('模拟配置失败');
    }
    return original(from, to);
  });
  await assert.rejects(commitProject({ config: emptyConfig(), nextConfig: emptyConfig(), projectRoot: project,
    sourcePayload: path.join(method, 'AI经验体系'), targetPayload: payload, manifest, replace: true, agents }), /经验恢复失败/);
  assert.equal(await fs.readFile(path.join(payload, '并发新增.txt'), 'utf8'), '不得删除的新成果');
  const backup = (await fs.readdir(project)).find(name => name.startsWith('AI经验体系.backup-'));
  assert.ok(backup);
  assert.equal(await fingerprint(path.join(project, backup)), before);
});

test('CLI-F05 配置与 manifest 类型、路径逃逸和版本正文不一致均拒绝', async () => {
  for (const value of [null, {}, { schemaVersion: 2, methods: {} }, { schemaVersion: 1, methods: { x: { projects: [1] } } }]) assert.throws(() => validateConfig(value));
  const { manifest, method, project } = await fixture();
  assert.throws(() => validateManifest({ ...manifest, projectPayloadDirectory: '../escape' }));
  await fs.writeJson(path.join(method, 'method.json'), { ...manifest, baselineVersion: '假版本' });
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /版本正文不一致/);
  assert.deepEqual(await fs.readdir(project), []);
});

test('源目标重叠、必要文件缺失和已有操作锁均失败关闭', async () => {
  const { project, method, manifest } = await fixture();
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: method, yes: true }), /相互嵌套/);
  await fs.writeFile(path.join(project, '.aquelity-install.lock'), '其他操作');
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /操作锁/);
  assert.equal(await fs.readFile(path.join(project, '.aquelity-install.lock'), 'utf8'), '其他操作');
  await fs.remove(path.join(method, '初始化提示词_AI用.md'));
  await assert.rejects(readMethodRoot(method));
});

test('配置损坏或并发变更不被保存覆盖', async () => {
  await fs.ensureDir(path.dirname(configFile));
  await fs.writeFile(configFile, '{bad');
  await assert.rejects(loadConfig());
  await assert.rejects(saveConfig(emptyConfig(), emptyConfig()));
  assert.equal(await fs.readFile(configFile, 'utf8'), '{bad');
  await fs.remove(configFile);
  const config = await loadConfig();
  await saveConfig({ ...config, methods: { other: { projects: [] } } });
  await assert.rejects(saveConfig(config, config), /其他操作修改/);
});

test('status 不将普通 AGENTS 或缺失经验目录误报接入，并继续检查后续项目', async t => {
  const { base } = await fixture();
  const center = await ensureLocalCenter(emptyConfig(), { rootParent: base, yes: true });
  const projectA = path.join(base, '损坏项目');
  const projectB = path.join(base, '正常项目');
  await fs.ensureDir(projectA);
  await fs.ensureDir(projectB);
  await fs.writeFile(path.join(projectA, 'AGENTS.md'), '普通规则');
  const attached = await attachProject(center.config, center.methodRoot, center.manifest, { projectPath: projectB, yes: true });
  const config = { ...attached.config, methods: { [center.manifest.methodId]: { projects: [projectA, projectB] } } };
  const before = await fingerprint(base);
  const output = [];
  t.mock.method(console, 'log', (...args) => output.push(args.join(' ')));
  assert.equal(await printStatus(config, 'test'), false);
  assert.match(output.join('\n'), /未接入或托管块异常/);
  assert.match(output.join('\n'), /正常项目/);
  assert.match(output.join('\n'), /状态未知/);
  assert.equal(await fingerprint(base), before);
  assert.ok((await countPending(projectA)).warnings.some(w => w.includes('未知')));
});

test('合法短经验标题和编号字段重复不误报重复经验', async () => {
  const { project, method, manifest } = await fixture();
  await attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true });
  await fs.appendFile(path.join(project, 'AI经验体系', '02_问题处理短经验.md'), '\n### INC-SE-001 示例\n| 编号 | INC-SE-001 |\n处理时可参考 INC-SE-001。\n');
  const pending = await countPending(project);
  assert.equal(pending.se, 1);
  assert.ok(!pending.warnings.some(w => w.includes('重复增量编号')));
});

test('status发现统一自检项丢失时返回异常，检查本身不修改项目', async t => {
  const { base } = await fixture(), center = await ensureLocalCenter(emptyConfig(), { rootParent: base, yes: true });
  const project = path.join(base, '缺少自检的项目'); await fs.ensureDir(project);
  const attached = await attachProject(center.config, center.methodRoot, center.manifest, { projectPath: project, yes: true });
  const file = path.join(project, 'AGENTS.md'), content = await fs.readFile(file, 'utf8');
  await fs.writeFile(file, content.replace(/<!-- AQUELITY:CHECK:ai-experience-system:START -->[\s\S]*?<!-- AQUELITY:CHECK:ai-experience-system:END -->/, ''));
  const before = await fingerprint(base), output = []; t.mock.method(console, 'log', (...args) => output.push(args.join(' ')));
  assert.equal(await printStatus(attached.config, 'test'), false); assert.match(output.join('\n'), /托管块异常/); assert.equal(await fingerprint(base), before);
});

test('CLI 非交互缺参数立即失败，无配置／中心写入；命令版本来自 package.json', async () => {
  const configDir = path.join(root, '子进程配置');
  const env = { ...process.env, AQUELITY_CONFIG_DIR: configDir };
  for (const args of [['init', '--yes'], ['init', '--yes', '--project', root]]) {
    const result = spawnSync(process.execPath, [path.join(cliRoot, 'dist', 'index.js'), ...args], { env, encoding: 'utf8', timeout: 5000 });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /必须提供/);
  }
  assert.equal(await fs.pathExists(configDir), false);
  const version = spawnSync(process.execPath, [path.join(cliRoot, 'dist', 'index.js'), '--version'], { env, encoding: 'utf8' });
  assert.equal(version.stdout.trim(), (await fs.readJson(path.join(cliRoot, 'package.json'))).version);
});

test('符号链接或 junction 载荷不被写入', async () => {
  const { base, project, method, manifest } = await fixture();
  const outside = path.join(base, '不得修改');
  await fs.ensureDir(outside);
  await fs.writeFile(path.join(outside, 'data.txt'), '保留');
  await fs.symlink(outside, path.join(project, 'AI经验体系'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(attachProject(emptyConfig(), method, manifest, { projectPath: project, yes: true }), /链接或 junction/);
  assert.equal(await fs.readFile(path.join(outside, 'data.txt'), 'utf8'), '保留');
});
