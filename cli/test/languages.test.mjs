import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'fs-extra';
import { validateCatalog, validatePackage } from '../lib/catalog-schema.mjs';

const root = await fs.mkdtemp(path.join(tmpdir(), 'aquelity-languages '));
process.env.AQUELITY_CONFIG_DIR = path.join(root, 'isolated-config');
const { readCatalog, descriptorFor, methodsAssets } = await import('../dist/catalog.js');
const { projectBinding, assertLanguage } = await import('../dist/binding.js');
const { ensureLocalCenter, attachProject } = await import('../dist/core.js');
const { configFile, loadConfig, saveConfig } = await import('../dist/config.js');
const { fingerprint, payloadFingerprint, readMethodRoot, validateConfig } = await import('../dist/safety.js');
const { countPending, printStatus } = await import('../dist/status.js');
const { prepareSync, planSync, applySync, runSync, printSyncResults } = await import('../dist/sync.js');
const { withUi, msg, parseLanguage } = await import('../dist/i18n.js');
const cli = fileURLToPath(new URL('../dist/index.js', import.meta.url));
const catalog = await readCatalog();
const zh = await descriptorFor('zh-CN');
const en = { ...await descriptorFor('en-US'), enabled: true };
const fixtureCatalog = { schemaVersion: 1, methods: [zh, en] };
const empty = () => ({ schemaVersion: 1, methods: {} });
function run(args, config = process.env.AQUELITY_CONFIG_DIR) {
  return spawnSync(process.execPath, [cli, ...args], { env: { ...process.env, AQUELITY_CONFIG_DIR: config }, encoding: 'utf8', timeout: 20000 });
}
async function fixture(languages = ['zh-CN', 'en-US']) {
  await fs.remove(configFile);
  const base = await fs.mkdtemp(path.join(root, 'sample '));
  const center = await ensureLocalCenter(empty(), { rootParent: base, yes: true });
  let config = center.config;
  const englishRoot = path.join(config.aquelityRoot, 'Methods', en.packageDirectory);
  const manifest = {
    schemaVersion: 1, methodId: en.methodId, methodologyNumber: '01', displayName: 'English fixture only',
    packageDirectory: en.packageDirectory, methodologyVersion: 'AES-EN-0.1', baselineVersion: 'AES-EN-0.1',
    language: en.language, projectPayloadDirectory: en.projectPayloadDirectory, agentRulesFile: en.files.agentRules
  };
  await fs.ensureDir(path.join(englishRoot, en.projectPayloadDirectory, en.files.specialDirectory));
  await fs.writeJson(path.join(englishRoot, 'method.json'), manifest);
  for (const key of ['agentRules', 'initializationPrompt', 'mergePrompt', 'mergeMethodology']) await fs.writeFile(path.join(englishRoot, en.files[key]), '# English isolated test fixture\n');
  await fs.writeFile(path.join(englishRoot, en.files.version), `${en.versionLabels.methodology}\x60${manifest.methodologyVersion}\x60`);
  await fs.writeFile(path.join(englishRoot, en.projectPayloadDirectory, en.files.index), `${en.versionLabels.baseline}\x60${manifest.baselineVersion}\x60`);
  for (const key of ['pitfalls', 'shortExperience']) await fs.writeFile(path.join(englishRoot, en.projectPayloadDirectory, en.files[key]), '# No increments\n');
  const projects = [];
  for (const [i, language] of languages.entries()) {
    const descriptor = language === 'zh-CN' ? zh : en;
    const methodRoot = language === 'zh-CN' ? center.methodRoot : englishRoot;
    const project = path.join(base, `project-${i}`);
    await fs.ensureDir(project);
    await fs.writeFile(path.join(project, 'business.txt'), 'must remain unchanged');
    const method = await readMethodRoot(methodRoot, descriptor);
    ({ config } = await attachProject(config, methodRoot, method, { projectPath: project, yes: true, descriptor }));
    projects.push({ project, descriptor, methodRoot });
  }
  return { base, config, projects, englishRoot, chineseRoot: center.methodRoot };
}
async function advance(methodRoot, descriptor) {
  const manifest = await fs.readJson(path.join(methodRoot, 'method.json'));
  const next = manifest.baselineVersion.replace(/\d+$/, v => String(BigInt(v) + 1n));
  const index = path.join(methodRoot, descriptor.projectPayloadDirectory, descriptor.files.index);
  await fs.writeFile(index, (await fs.readFile(index, 'utf8')).replaceAll(manifest.baselineVersion, next));
  await fs.writeJson(path.join(methodRoot, 'method.json'), { ...manifest, baselineVersion: next });
  await fs.writeFile(path.join(methodRoot, descriptor.projectPayloadDirectory, 'verified.md'), 'new baseline');
}

test('catalog is shared by build and runtime; complete English package is bundled', async () => {
  const source = await fs.readJson(fileURLToPath(new URL('../catalog/methods.json', import.meta.url)));
  assert.deepEqual(catalog, source);
  assert.equal((await descriptorFor('en-US')).enabled, true);
  assert.equal(await fs.pathExists(path.join(methodsAssets, en.packageDirectory)), true);
  await validatePackage(path.join(methodsAssets, en.packageDirectory), await descriptorFor('en-US', true));
});
for (const mutate of [
  c => c.methods.push(structuredClone(c.methods[0])),
  c => c.methods[0].packageDirectory = '../escape',
  c => c.methods[0].files.index = 'C:\\escape.md',
  c => c.methods[1].language = 'EN',
  c => c.methods[1].projectPayloadDirectory = c.methods[0].projectPayloadDirectory,
  c => c.methods[0].files.index = c.methods[0].files.pitfalls
]) test('catalog rejects invalid identity, traversal and collisions', () => {
  const bad = structuredClone(catalog); mutate(bad);
  assert.throws(() => validateCatalog(bad), /CATALOG_/);
});
test('exact language enum and user preference validation', () => {
  for (const value of ['EN', 'cn', '', 'en', null]) assert.throws(() => parseLanguage(value), /LANGUAGE_INVALID/);
  assert.throws(() => validateConfig({ ...empty(), uiLanguage: 'cn' }), /LANGUAGE_INVALID/);
  assert.equal(withUi('en-US', () => msg('中文', 'English')), 'English');
  assert.equal(withUi('bilingual', () => msg('中文', 'English')), '中文 / English');
});
for (const lang of ['fr-FR', 'cn', '']) test(`explicit invalid language ${lang} never writes or falls back`, async () => {
  const base = await fs.mkdtemp(path.join(root, 'refusal '));
  const project = path.join(base, 'project'); await fs.ensureDir(project);
  const before = await fingerprint(base);
  const result = run(['init', '--root', path.join(base, 'center'), '--project', project, '--lang', lang, '--yes'], path.join(base, 'config'));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /LANGUAGE_(UNAVAILABLE|INVALID)/);
  assert.equal(await fingerprint(base), before);
});
test('new non-interactive installation requires language and bilingual bootstrap message', async () => {
  const base = await fs.mkdtemp(path.join(root, 'required '));
  const before = await fingerprint(base);
  const result = run(['init', '--root', path.join(base, 'center'), '--project', base, '--yes'], path.join(base, 'config'));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /LANGUAGE_REQUIRED/);
  assert.match(result.stderr, /新项目/);
  assert.match(result.stderr, /non-interactive/);
  assert.equal(await fingerprint(base), before);
});
test('bilingual help works even with malformed config; English override stays English', async () => {
  const config = path.join(root, 'bad-config'); await fs.ensureDir(config); await fs.writeFile(path.join(config, 'config.json'), 'broken');
  assert.match(run(['--help'], config).stdout, /首次安装.*Install/);
  const english = run(['--ui-lang', 'en-US', 'init', '--help'], config);
  assert.equal(english.status, 0);
  assert.match(english.stdout, /Content language/);
  assert.doesNotMatch(english.stdout, /内容语言|首次安装/);
});
test('Chinese install in English UI persists content default, repeat inherits actual language, status is read-only', async () => {
  const base = await fs.mkdtemp(path.join(root, 'cli install '));
  const project = path.join(base, 'project'); const second = path.join(base, 'second');
  const cfg = path.join(base, 'config'); await fs.ensureDir(project); await fs.ensureDir(second);
  let result = run(['--ui-lang', 'en-US', 'init', '--root', base, '--project', project, '--lang', 'zh-CN', '--yes'], cfg);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Installation complete/);
  assert.doesNotMatch(result.stdout, /安装完成|处理结果/);
  assert.equal((await fs.readJson(path.join(cfg, 'config.json'))).uiLanguage, 'zh-CN');
  assert.equal(run(['add-project', '--project', second, '--yes'], cfg).status, 1);
  result = run(['add-project', '--project', project, '--yes'], cfg);
  assert.equal(result.status, 0, result.stderr);
  const before = await fingerprint(base);
  result = run(['--ui-lang', 'en-US', 'status', '--lang', 'zh-CN'], cfg);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Pending increments/);
  assert.equal(await fingerprint(base), before);
});
test('English isolated fixture validates all files, scans increments and attaches without Chinese paths', async () => {
  const { englishRoot, projects: [, { project }] } = await fixture();
  assert.equal((await validatePackage(englishRoot, en)).language, 'en-US');
  const binding = await projectBinding(project);
  assert.equal(binding.descriptor.language, 'en-US');
  assert.equal(await fs.pathExists(path.join(project, zh.projectPayloadDirectory)), false);
  assert.equal((await countPending(project, en.projectPayloadDirectory, en)).total, 0);
  await fs.appendFile(path.join(project, en.projectPayloadDirectory, en.files.shortExperience), '\n### INC-SE-001 Test\n');
  await fs.appendFile(path.join(project, en.projectPayloadDirectory, en.files.pitfalls), '\n| INC-TW-001 | Test |\n<!-- INC-TW-002 placeholder -->\n');
  await fs.writeFile(path.join(project, en.projectPayloadDirectory, en.files.specialDirectory, 'INC-SP-001_test.md'), '# Test workflow\n');
  const index = path.join(project, en.projectPayloadDirectory, en.files.index);
  await fs.appendFile(index, '\n| INC-SE-001 | Test |\n| INC-TW-001 | Test |\n| INC-SP-001 | Test |\n');
  const pending = await withUi('en-US', () => countPending(project, en.projectPayloadDirectory, en));
  assert.deepEqual([pending.tw, pending.se, pending.sp, pending.total], [1, 1, 1, 3]);
  assert.deepEqual(pending.warnings, []);
  await fs.appendFile(index, '\n| INC-SE-001 | Duplicate |\n| INC-SP-002 | Missing |\n');
  const warnings = (await withUi('en-US', () => countPending(project, en.projectPayloadDirectory, en))).warnings.join('\n');
  assert.match(warnings, /Duplicate increment ID/); assert.match(warnings, /not found in content/);
  await fs.remove(path.join(englishRoot, en.files.initializationPrompt));
  await assert.rejects(readMethodRoot(englishRoot, en));
});
test('manifest identity mismatch is rejected by the shared package validator', async () => {
  const { englishRoot } = await fixture([]);
  const file = path.join(englishRoot, 'method.json'); const manifest = await fs.readJson(file);
  await fs.writeJson(file, { ...manifest, language: 'zh-CN' });
  await assert.rejects(validatePackage(englishRoot, en), /PACKAGE_IDENTITY_MISMATCH/);
});
test('existing language mismatch and dual payloads fail before AGENTS or config updates', async () => {
  const { config, projects: [{ project }], englishRoot } = await fixture(['zh-CN']);
  const before = await fingerprint(project); const cfg = await fingerprint(configFile);
  assert.throws(() => assertLanguage({ record: { language: 'zh-CN' } }, 'en-US'), /PROJECT_LANGUAGE_MISMATCH/);
  await assert.rejects(attachProject(config, englishRoot, await readMethodRoot(englishRoot, en), { projectPath: project, yes: true, descriptor: en }), /PROJECT_LANGUAGE_MISMATCH/);
  assert.equal(await fingerprint(project), before); assert.equal(await fingerprint(configFile), cfg);
  await fs.ensureDir(path.join(project, en.projectPayloadDirectory));
  const conflict = await fingerprint(project);
  await assert.rejects(projectBinding(project), /PROJECT_LANGUAGE_CONFLICT/);
  const result = run(['add-project', '--project', project, '--lang', 'zh-CN', '--yes']);
  assert.equal(result.status, 1); assert.match(result.stderr, /PROJECT_LANGUAGE_CONFLICT/);
  assert.equal(await fingerprint(project), conflict); assert.equal(await fingerprint(configFile), cfg);
});
test('record language conflicting with its payload path is rejected', async () => {
  const { projects: [{ project }] } = await fixture(['zh-CN']);
  const record = path.join(project, zh.projectPayloadDirectory, '.aquelity-method.json');
  await fs.writeJson(record, { ...await fs.readJson(record), language: 'en-US' });
  await assert.rejects(projectBinding(project), /PROJECT_LANGUAGE_CONFLICT/);
});
test('English risk token is bound to method and language; legacy token cannot authorize replacement', async () => {
  const { config, englishRoot, projects: [{ project }] } = await fixture(['en-US']);
  const target = path.join(project, en.projectPayloadDirectory);
  await fs.writeFile(path.join(target, 'local.md'), 'keep this');
  await advance(englishRoot, en);
  const source = await prepareSync(config, 'en-US', fixtureCatalog);
  const plan = await withUi('en-US', () => planSync(config, source, project));
  const canonical = p => process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
  const legacy = createHash('sha256').update(JSON.stringify(['sync-v1', canonical(project), canonical(source.root), source.snapshot, plan.snapshot])).digest('hex');
  const before = await fingerprint(target);
  assert.notEqual(plan.token, legacy);
  assert.equal((await applySync(source, plan, [legacy])).state, 'confirmation-required');
  assert.equal(await fingerprint(target), before);
  const result = await withUi('en-US', () => applySync(source, plan, [plan.token]));
  assert.equal(result.state, 'synced'); assert.match(result.reason, /business files/);
  assert.equal(await fingerprint(result.backup), before);
});
test('mixed-language batch uses independent sources and keeps config/rules/business unchanged', async () => {
  const { config, base, chineseRoot, englishRoot, projects } = await fixture();
  await advance(chineseRoot, zh); await advance(englishRoot, en);
  const outside = await Promise.all(projects.map(({ project }) => fingerprint(path.join(project, 'AGENTS.md'))));
  const cfg = await fingerprint(configFile); const before = await fingerprint(base);
  const preview = await runSync(config, projects.map(p => p.project), { dryRun: true, catalog: fixtureCatalog });
  assert.deepEqual(preview.map(p => p.state), ['ready', 'ready']); assert.equal(await fingerprint(base), before);
  const results = await runSync(config, projects.map(p => p.project), { yes: true, catalog: fixtureCatalog });
  assert.deepEqual(results.map(p => p.state), ['synced', 'synced']);
  assert.deepEqual(await Promise.all(projects.map(({ project }) => fingerprint(path.join(project, 'AGENTS.md')))), outside);
  assert.equal(await fingerprint(configFile), cfg);
  for (const { project, descriptor } of projects) assert.equal(await fs.readFile(path.join(project, descriptor.projectPayloadDirectory, 'verified.md'), 'utf8'), 'new baseline');
});
test('one invalid language source blocks its group only; a valid group still syncs', async () => {
  const { config, projects, englishRoot, chineseRoot } = await fixture();
  await advance(chineseRoot, zh); await fs.remove(path.join(englishRoot, en.files.initializationPrompt));
  const englishHash = await fingerprint(projects[1].project);
  const results = await runSync(config, projects.map(p => p.project), { yes: true, catalog: fixtureCatalog });
  assert.equal(results.find(r => r.project === projects[0].project).state, 'synced');
  assert.equal(results.find(r => r.project === projects[1].project).state, 'blocked');
  assert.equal(printSyncResults(results), false);
  assert.equal(await fingerprint(projects[1].project), englishHash);
});
test('disabled English group does not prevent a valid Chinese group', async () => {
  const { config, projects, chineseRoot } = await fixture(); await advance(chineseRoot, zh);
  const disabled = { ...catalog, methods: catalog.methods.map(d => d.language === 'en-US' ? { ...d, enabled: false } : d) };
  const results = await runSync(config, projects.map(p => p.project), { yes: true, catalog: disabled });
  assert.equal(results.find(r => r.project === projects[0].project).state, 'synced');
  assert.match(results.find(r => r.project === projects[1].project).reason, /LANGUAGE_UNAVAILABLE/);
});
test('unknown language cannot disappear behind a filter; status and dry-run are read-only', async () => {
  const { config, base, projects } = await fixture(['zh-CN', 'en-US']);
  await fs.remove(path.join(projects[1].project, en.projectPayloadDirectory, '.aquelity-method.json'));
  const before = await fingerprint(base);
  const results = await runSync(config, projects.map(p => p.project), { dryRun: true, language: 'zh-CN', catalog: fixtureCatalog });
  assert.ok(results.some(r => r.state === 'blocked'));
  assert.equal(await printStatus(config, 'test', 'zh-CN', fixtureCatalog), false);
  assert.equal(await fingerprint(base), before);
});
test('batch filter excludes known other languages; single-project assertion refuses conversion', async () => {
  const { config, projects } = await fixture(['en-US']);
  assert.deepEqual(await runSync(config, projects.map(p => p.project), { dryRun: true, language: 'zh-CN', catalog: fixtureCatalog }), []);
  const result = await runSync(config, projects.map(p => p.project), { dryRun: true, language: 'zh-CN', assertProjectLanguage: true, catalog: fixtureCatalog });
  assert.equal(result[0].state, 'blocked'); assert.match(result[0].reason, /PROJECT_LANGUAGE_MISMATCH/);
});

test('source change stops its remaining language group without stopping another language', async t => {
  const { config, projects, chineseRoot, englishRoot } = await fixture(['zh-CN', 'zh-CN', 'en-US']);
  await advance(chineseRoot, zh); await advance(englishRoot, en);
  const original = fs.copy; let changed = false;
  t.mock.method(fs, 'copy', async (from, to, options) => {
    if (!changed && from === path.join(chineseRoot, zh.projectPayloadDirectory) && String(to).includes('.aquelity-install-')) {
      changed = true;
      await fs.writeFile(path.join(chineseRoot, zh.projectPayloadDirectory, 'concurrent.md'), 'changed');
    }
    return original(from, to, options);
  });
  const before = await fingerprint(projects[1].project);
  const results = await runSync(config, projects.map(p => p.project), { yes: true, catalog: fixtureCatalog });
  assert.deepEqual(results.map(r => r.state), ['failed', 'blocked', 'synced']);
  assert.equal(await fingerprint(projects[1].project), before);
});
test('concurrent second-language payload during attachment stops before project/config commit', async t => {
  const { config, chineseRoot, base } = await fixture([]);
  const project = path.join(base, 'new-project'); await fs.ensureDir(project);
  const beforeConfig = await fingerprint(configFile);
  const original = fs.copy;
  t.mock.method(fs, 'copy', async (from, to, options) => {
    const result = await original(from, to, options);
    if (String(to).includes('.aquelity-install-')) await fs.ensureDir(path.join(project, en.projectPayloadDirectory));
    return result;
  });
  await assert.rejects(attachProject(config, chineseRoot, await readMethodRoot(chineseRoot), { projectPath: project, yes: true }), /PROJECT_LANGUAGE_UNKNOWN|PROJECT_LANGUAGE_MISMATCH/);
  assert.equal(await fs.pathExists(path.join(project, 'AGENTS.md')), false);
  assert.equal(await fs.pathExists(path.join(project, zh.projectPayloadDirectory)), false);
  assert.equal(await fingerprint(configFile), beforeConfig);
  assert.deepEqual(await fs.readdir(project), [en.projectPayloadDirectory]);
});
test('failed attachment does not save a new UI preference; interface override never persists', async () => {
  const { config, englishRoot, base } = await fixture([]);
  await saveConfig({ ...config, uiLanguage: 'zh-CN' }, config);
  const before = await fingerprint(configFile);
  const project = path.join(base, 'failed-project'); await fs.ensureDir(path.join(project, 'AGENTS.md'));
  await assert.rejects(withUi('en-US', () => attachProject({ ...config, uiLanguage: 'zh-CN' }, englishRoot,
    { language: 'en-US' }, { projectPath: project, yes: true, descriptor: en })), /not a regular file/);
  assert.equal(await fingerprint(configFile), before);
});

test('isolated enabled-English CLI fixture exercises real init/add/status/single and mixed batch routes', async () => {
  const { base, englishRoot } = await fixture([]);
  // A private copy under test/ inherits checkout dependencies. Synthetic fixture
  // content replaces the real English bundle only inside this isolated runtime.
  const runtime = await fs.mkdtemp(fileURLToPath(new URL('./.language-runtime-', import.meta.url)));
  try {
    const cliRoot = fileURLToPath(new URL('../', import.meta.url));
    for (const file of ['dist', 'lib', 'package.json']) await fs.copy(path.join(cliRoot, file), path.join(runtime, file));
    await fs.copy(methodsAssets, path.join(runtime, 'assets', 'methods'));
    await fs.copy(englishRoot, path.join(runtime, 'assets', 'methods', en.packageDirectory));
    await fs.writeJson(path.join(runtime, 'assets', 'methods', 'catalog.json'), fixtureCatalog);
    const entry = path.join(runtime, 'dist', 'index.js');
    const cfg = path.join(base, 'child-config');
    const invoke = args => spawnSync(process.execPath, [entry, '--ui-lang', 'en-US', ...args], {
      encoding: 'utf8', timeout: 20000, env: { ...process.env, AQUELITY_CONFIG_DIR: cfg }
    });
    const project = path.join(base, 'english-cli-project'); await fs.ensureDir(project);
    const other = path.join(base, 'chinese-cli-project'); await fs.ensureDir(other);
    let result = invoke(['init', '--root', path.join(base, 'child-center'), '--project', project, '--lang', 'en-US', '--yes']);
    assert.equal(result.status, 0, result.stderr); assert.match(result.stdout, /Installation complete/);
    assert.match(result.stdout, /initialization-prompt-for-ai.md/);
    assert.equal(await fs.pathExists(path.join(project, zh.projectPayloadDirectory)), false);
    result = invoke(['add-project', '--project', other, '--lang', 'zh-CN', '--yes']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(invoke(['add-project', '--project', project, '--yes']).status, 0);
    const config = await fs.readJson(path.join(cfg, 'config.json'));
    const source = path.join(config.aquelityRoot, 'Methods', en.packageDirectory);
    await advance(source, en);
    result = invoke(['status']); assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\[en-US\]/); assert.match(result.stdout, /\[zh-CN\]/);
    result = invoke(['sync-project', '--project', project, '--lang', 'zh-CN', '--dry-run']);
    assert.equal(result.status, 1); assert.match(result.stdout, /PROJECT_LANGUAGE_MISMATCH/);
    result = invoke(['sync-project', '--project', project, '--dry-run']); assert.equal(result.status, 0, result.stderr);
    result = invoke(['sync-all', '--yes']); assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\[en-US\]/); assert.match(result.stdout, /\[zh-CN\]/);
    assert.equal(await fs.readFile(path.join(project, en.projectPayloadDirectory, 'verified.md'), 'utf8'), 'new baseline');
    assert.equal((await fs.readJson(path.join(project, en.projectPayloadDirectory, '.aquelity-method.json'))).language, 'en-US');
  } finally { await fs.remove(runtime); }
});
