import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import fs from 'fs-extra';
import { validateCatalog, validatePackage } from '../lib/catalog-schema.mjs';

const root = await fs.mkdtemp(path.join(tmpdir(), 'aquelity-memory 中文 '));
process.env.AQUELITY_CONFIG_DIR = path.join(root, 'config');
const { descriptorFor, readCatalog, methodsAssets } = await import('../dist/catalog.js');
const { projectBinding } = await import('../dist/binding.js');
const { ensureLocalCenter, attachProject, commitProject } = await import('../dist/core.js');
const { loadConfig, configFile } = await import('../dist/config.js');
const { fingerprint, readMethodRoot, validateProjectManifest } = await import('../dist/safety.js');
const { printStatus, countPending } = await import('../dist/status.js');
const { planSync, applySync, runSync } = await import('../dist/sync.js');
const cli = fileURLToPath(new URL('../dist/index.js', import.meta.url));
const empty = () => ({ schemaVersion: 1, methods: {} });
const memoryId = 'project-memory-system';
const memory = language => descriptorFor(language, true, undefined, memoryId);
const run = (args, config) => spawnSync(process.execPath, [cli, ...args], {
  encoding: 'utf8', timeout: 20000, env: { ...process.env, AQUELITY_CONFIG_DIR: config }
});

async function fixture(language = 'zh-CN') {
  await fs.remove(configFile);
  const base = await fs.mkdtemp(path.join(root, 'sample '));
  const descriptor = await memory(language);
  const center = await ensureLocalCenter(empty(), { rootParent: base, yes: true, descriptor });
  const project = path.join(base, 'project'); await fs.ensureDir(project);
  await fs.writeFile(path.join(project, 'business.txt'), 'do not modify');
  await fs.writeFile(path.join(project, 'AGENTS.md'), 'My project rules\r\n');
  return { base, descriptor, center, project };
}
const attach = f => attachProject(f.center.config, f.center.methodRoot, f.center.manifest, { projectPath: f.project, yes: true, descriptor: f.descriptor });

for (const language of ['zh-CN', 'en-US']) {
  test(`memory ${language}: complete package, no baseline fiction, real installation and repeat preserve content`, async () => {
    const f = await fixture(language);
    const manifest = await validatePackage(path.join(methodsAssets, f.descriptor.packageDirectory), f.descriptor);
    assert.equal(manifest.workflow, 'project-local');
    assert.equal(manifest.baselineVersion, undefined);
    assert.match(await fs.readFile(path.join(f.center.methodRoot, 'NOTICE.md'), 'utf8'), /Project Memory System/);
    await attach(f);
    const payload = path.join(f.project, f.descriptor.projectPayloadDirectory);
    const recordPath = path.join(payload, '.aquelity-method.json');
    const record = await fs.readJson(recordPath);
    assert.equal(record.methodId, memoryId);
    assert.equal(record.baselineVersion, undefined);
    assert.equal(record.baselineFingerprint, undefined);
    assert.equal(record.workflow, 'project-local');
    assert.deepEqual((await fs.readdir(payload)).sort(), ['.aquelity-method.json', f.descriptor.files.index, f.descriptor.files.context, f.descriptor.files.conversationMemory].sort());
    await fs.appendFile(path.join(payload, f.descriptor.files.context), '\nReal private project decision: keep this.\n');
    const before = await fingerprint(payload);
    const again = await attachProject(await loadConfig(), f.center.methodRoot, f.center.manifest, { projectPath: f.project, yes: true, descriptor: f.descriptor });
    assert.equal(await fingerprint(payload), before);
    assert.equal(again.result.manifest.methodologyVersion, record.methodologyVersion);
    assert.equal((await loadConfig()).methods[memoryId].projects.length, 1);
    const rules = await fs.readFile(path.join(f.project, 'AGENTS.md'), 'utf8');
    assert.ok(rules.startsWith('My project rules\r\n'));
    for (const marker of ['AQUELITY:PROJECT-MEMORY-SYSTEM:START', 'AQUELITY:CHECK:project-memory-system:START', 'AQUELITY:COMPLETION-CHECKS:START']) assert.equal(rules.split(marker).length, 2);
    assert.equal(await fs.readFile(path.join(f.project, 'business.txt'), 'utf8'), 'do not modify');
    const binding = await projectBinding(f.project, undefined, memoryId);
    assert.equal(binding.record.language, language);
    await assert.rejects(countPending(f.project, f.descriptor.projectPayloadDirectory, f.descriptor), /METHOD_INCREMENTS_UNSUPPORTED/);
  });
}

for (const first of ['ai-experience-system', memoryId]) test(`two methods coexist independently; first=${first}`, async () => {
  const f = await fixture();
  let config = f.center.config;
  for (const method of [first, first === memoryId ? 'ai-experience-system' : memoryId]) {
    const d = await descriptorFor(method === memoryId ? 'en-US' : 'zh-CN', true, undefined, method);
    const center = await ensureLocalCenter(config, { yes: true, descriptor: d });
    const result = await attachProject(center.config, center.methodRoot, center.manifest, { projectPath: f.project, yes: true, descriptor: d });
    config = result.config;
  }
  const rules = await fs.readFile(path.join(f.project, 'AGENTS.md'), 'utf8');
  for (const marker of ['AQUELITY:CHECK:project-memory-system:START', 'AQUELITY:CHECK:ai-experience-system:START', 'AQUELITY:COMPLETION-CHECKS:START']) assert.equal(rules.split(marker).length, 2);
  assert.equal((await projectBinding(f.project)).record.language, 'zh-CN');
  assert.equal((await projectBinding(f.project, undefined, memoryId)).record.language, 'en-US');
  assert.equal(config.methods[memoryId].projects.length, 1);
  assert.equal(config.methods['ai-experience-system'].projects.length, 1);
  const before = await fingerprint(f.base);
  assert.equal(await printStatus(config, 'test'), true);
  assert.equal(await fingerprint(f.base), before);
});

test('unregistered manual memory is never replaced or silently adopted', async () => {
  const f = await fixture();
  const payload = path.join(f.project, f.descriptor.projectPayloadDirectory);
  await fs.copy(path.join(f.center.methodRoot, f.descriptor.projectPayloadDirectory), payload);
  await fs.appendFile(path.join(payload, f.descriptor.files.context), '\nImportant existing memory.\n');
  const before = await fingerprint(f.project); const configBefore = await fingerprint(configFile);
  await assert.rejects(attach(f), /PROJECT_LANGUAGE_UNKNOWN/);
  assert.equal(await fingerprint(f.project), before);
  assert.equal(await fingerprint(configFile), configBefore);
});

test('damaged known memory cannot update rules or registration; status remains read-only and unhealthy', async () => {
  const f = await fixture(); const attached = await attach(f);
  await fs.remove(path.join(f.project, f.descriptor.projectPayloadDirectory, f.descriptor.files.context));
  const before = await fingerprint(f.base); const cfg = await fingerprint(configFile);
  await assert.rejects(attachProject(attached.config, f.center.methodRoot, f.center.manifest, { projectPath: f.project, yes: true, descriptor: f.descriptor }));
  assert.equal(await printStatus(attached.config, 'test', undefined, undefined, memoryId), false);
  assert.equal(await fingerprint(f.base), before); assert.equal(await fingerprint(configFile), cfg);
});

test('memory language mismatch, conflicting paths and wrong identities reject without writes', async () => {
  const f = await fixture(); const attached = await attach(f);
  const en = await memory('en-US');
  const center = await ensureLocalCenter(attached.config, { descriptor: en, yes: true });
  const before = await fingerprint(f.project); const cfg = await fingerprint(configFile);
  await assert.rejects(attachProject(center.config, center.methodRoot, center.manifest, { descriptor: en, projectPath: f.project, yes: true }), /PROJECT_LANGUAGE_MISMATCH/);
  assert.equal(await fingerprint(f.project), before); assert.equal(await fingerprint(configFile), cfg);
  const record = (await projectBinding(f.project, undefined, memoryId)).record;
  assert.throws(() => validateProjectManifest({ ...record, methodId: 'ai-experience-system' }, memoryId));
  assert.throws(() => validateProjectManifest({ ...record, baselineVersion: 'fake' }, memoryId));
  await fs.ensureDir(path.join(f.project, en.projectPayloadDirectory));
  await assert.rejects(projectBinding(f.project, undefined, memoryId), /PROJECT_LANGUAGE_CONFLICT/);
});

test('memory replacement and baseline-sync APIs reject before changing files', async () => {
  const f = await fixture(); await attach(f);
  const before = await fingerprint(f.project);
  await assert.rejects(commitProject({ projectRoot: f.project, sourcePayload: path.join(f.center.methodRoot, f.descriptor.projectPayloadDirectory), targetPayload: path.join(f.project, f.descriptor.projectPayloadDirectory), manifest: f.center.manifest, descriptor: f.descriptor, replace: true }), /MEMORY_REPLACEMENT_FORBIDDEN/);
  const source = { root: f.center.methodRoot, descriptor: f.descriptor, manifest: f.center.manifest };
  await assert.rejects(planSync(f.center.config, source, f.project), /METHOD_SYNC_UNSUPPORTED/);
  await assert.rejects(applySync(source, {}), /METHOD_SYNC_UNSUPPORTED/);
  assert.equal(await fingerprint(f.project), before);
});

test('01 baseline distribution leaves colocated 02 memory, shared rules and configuration unchanged', async () => {
  const f = await fixture(); const remembered = await attach(f);
  const experience = await ensureLocalCenter(remembered.config, { yes: true });
  const connected = await attachProject(experience.config, experience.methodRoot, experience.manifest, { projectPath: f.project, yes: true });
  const payload = path.join(f.project, f.descriptor.projectPayloadDirectory);
  await fs.appendFile(path.join(payload, f.descriptor.files.context), '\nUnique project decision: do not overwrite.\n');
  const memoryHash = await fingerprint(payload);
  const rulesHash = await fingerprint(path.join(f.project, 'AGENTS.md'));
  const configHash = await fingerprint(configFile);
  const version = experience.manifest.baselineVersion.replace(/\d+$/, n => String(BigInt(n) + 1n));
  const index = path.join(experience.methodRoot, 'AI经验体系', '00_AI经验总索引.md');
  await fs.writeFile(index, (await fs.readFile(index, 'utf8')).replaceAll(experience.manifest.baselineVersion, version));
  await fs.writeJson(path.join(experience.methodRoot, 'method.json'), { ...experience.manifest, baselineVersion: version });
  const previewHash = await fingerprint(f.project);
  assert.equal((await runSync(connected.config, [f.project], { dryRun: true }))[0].state, 'ready');
  assert.equal(await fingerprint(f.project), previewHash);
  assert.equal((await runSync(connected.config, [f.project], { yes: true }))[0].state, 'synced');
  assert.equal(await fingerprint(payload), memoryHash);
  assert.equal(await fingerprint(path.join(f.project, 'AGENTS.md')), rulesHash);
  assert.equal(await fingerprint(configFile), configHash);
});

test('failed memory config commit rolls back project files and preserves business/rules', async t => {
  const f = await fixture(); const before = await fingerprint(f.project);
  const original = fs.rename;
  t.mock.method(fs, 'rename', async (from, to) => {
    if (to === configFile) throw new Error('test config write failed');
    return original(from, to);
  });
  await assert.rejects(attach(f), /test config write failed/);
  assert.equal(await fingerprint(f.project), before);
});

for (const language of ['zh-CN', 'en-US']) test(`real CLI ${language}: init/add/list/doctor/status, no baseline operations`, async () => {
  const base = await fs.mkdtemp(path.join(root, 'cli '));
  const config = path.join(base, 'cfg');
  const project = path.join(base, 'project'); const other = path.join(base, 'other');
  await fs.ensureDir(project); await fs.ensureDir(other);
  assert.match(run(['list'], config).stdout, /project-memory-system/);
  assert.equal(await fs.pathExists(config), false);
  let result = run(['--ui-lang', 'en-US', 'init', memoryId, '--root', path.join(base, 'methods'), '--project', project, '--lang', language, '--yes'], config);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Installation complete/);
  assert.doesNotMatch(result.stdout, /Experience baseline version|undefined|baseline library/);
  assert.match(result.stdout, /initialization/);
  result = run(['add-project', memoryId, '--project', other, '--lang', language, '--yes'], config);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(run(['add-project', memoryId, '--project', project, '--yes'], config).status, 0);
  const before = await fingerprint(base);
  for (const command of ['status', 'doctor']) {
    result = run(['--ui-lang', 'en-US', command, '--method', memoryId], config);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /Registered memory projects.*2/);
    assert.doesNotMatch(result.stdout, /Pending increments|baseline version|undefined/);
  }
  for (const command of ['sync-all', 'sync-project']) {
    result = run([command, memoryId, '--project', project, '--dry-run'], config);
    if (command === 'sync-all') result = run([command, memoryId, '--dry-run'], config);
    assert.equal(result.status, 1); assert.match(result.stderr, /METHOD_SYNC_UNSUPPORTED/);
  }
  assert.equal(await fingerprint(base), before);
});

test('catalog validates memory-specific fields, workflow and source locations', async () => {
  const catalog = await readCatalog();
  for (const mutate of [d => d.workflow = 'other', d => d.sourceLocation = '../private', d => delete d.files.context, d => d.files.context = d.files.index]) {
    const bad = structuredClone(catalog); mutate(bad.methods.find(d => d.methodId === memoryId));
    assert.throws(() => validateCatalog(bad), /CATALOG_/);
  }
});

test('invalid memory language or unknown method fails before location/config/project writes', async () => {
  const base = await fs.mkdtemp(path.join(root, 'refusal '));
  const project = path.join(base, 'project'); await fs.ensureDir(project);
  const before = await fingerprint(base);
  for (const [method, language] of [[memoryId, 'fr-FR'], ['unknown-method', 'zh-CN']]) {
    const result = run(['init', method, '--root', path.join(base, 'methods'), '--project', project, '--lang', language, '--yes'], path.join(base, 'cfg'));
    assert.equal(result.status, 1); assert.match(result.stderr, /LANGUAGE_INVALID|Unsupported methodology|不支持方法论/);
    assert.equal(await fingerprint(base), before);
  }
});

test.after(() => fs.remove(root));
