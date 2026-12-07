import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdtemp, mkdir, readFile, writeFile, appendFile, readdir, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const [consumerArg, tarballArg] = process.argv.slice(2);
if (!consumerArg || !tarballArg) throw new Error('Usage: node scripts/verify-memory-package.mjs <isolated-consumer> <tarball>');
const consumer = path.resolve(consumerArg);
const installed = path.join(consumer, 'node_modules', '@aquelity', 'methods');
const entry = path.join(installed, 'dist', 'index.js');
const base = await mkdtemp(path.join(consumer, 'memory-acceptance-'));
const cfg = path.join(base, 'config');
const hash = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const results = [];
function run(args, expected = 0) {
  const result = spawnSync(process.execPath, [entry, '--ui-lang', 'en-US', ...args], {
    encoding: 'utf8', timeout: 20000, env: { ...process.env, AQUELITY_CONFIG_DIR: cfg }
  });
  assert.equal(result.status, expected, `${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
  results.push({ command: args[0], status: result.status });
  return result;
}

const listing = spawnSync('tar', ['-tf', path.resolve(tarballArg)], { encoding: 'utf8' });
assert.equal(listing.status, 0, listing.stderr);
assert.match(listing.stdout, /02_Project-Memory-System-Methodology\/project-memory-system\/00_PROJECT_CONTEXT.md/);
assert.doesNotMatch(listing.stdout, /method-sources\/|工作区|\/scripts\/|\/test\/|\.env(?:\n|$)/);
assert.match(run(['list']).stdout, /project-memory-system/);
const catalog = JSON.parse(await readFile(path.join(installed, 'assets', 'methods', 'catalog.json'), 'utf8'));
const memory = catalog.methods.filter(d => d.methodId === 'project-memory-system');
assert.deepEqual(memory.map(d => d.language).sort(), ['en-US', 'zh-CN']);
const projects = [];
for (const d of memory) {
  const project = path.join(base, `project-${d.language}`); await mkdir(project);
  await writeFile(path.join(project, 'AGENTS.md'), 'Existing project rules\r\n');
  await writeFile(path.join(project, 'business.txt'), 'preserve business');
  const result = run(['init', d.methodId, '--root', path.join(base, 'methods'), '--project', project, '--lang', d.language, '--yes']);
  assert.doesNotMatch(result.stdout, /Experience baseline version|undefined/);
  assert.match(result.stdout, /initialization prompt/);
  const payload = path.join(project, d.projectPayloadDirectory);
  const recordPath = path.join(payload, '.aquelity-method.json');
  const recordBefore = await readFile(recordPath, 'utf8');
  const record = JSON.parse(recordBefore);
  assert.equal(record.workflow, 'project-local');
  assert.equal(record.baselineVersion, undefined); assert.equal(record.baselineFingerprint, undefined);
  assert.deepEqual((await readdir(payload)).sort(), ['.aquelity-method.json', d.files.index, d.files.context, d.files.conversationMemory].sort());
  const context = path.join(payload, d.files.context);
  await appendFile(context, '\nPrivate project decision: keep my memory.\n');
  const memoryHash = await hash(context);
  run(['add-project', d.methodId, '--project', project, '--yes']);
  assert.equal(await hash(context), memoryHash);
  assert.equal(await readFile(recordPath, 'utf8'), recordBefore);
  const rules = await readFile(path.join(project, 'AGENTS.md'), 'utf8');
  assert.ok(rules.startsWith('Existing project rules\r\n'));
  assert.equal(rules.split('AQUELITY:CHECK:project-memory-system:START').length, 2);
  assert.equal(rules.split('AQUELITY:COMPLETION-CHECKS:START').length, 2);
  const config = JSON.parse(await readFile(path.join(cfg, 'config.json'), 'utf8'));
  const source = path.join(config.aquelityRoot, 'Methods', d.packageDirectory);
  const bundled = path.join(installed, 'assets', 'methods', d.packageDirectory);
  const method = JSON.parse(await readFile(path.join(source, 'method.json'), 'utf8'));
  assert.equal(method.methodologyVersion, '1.0');
  assert.equal(record.methodologyVersion, '1.0');
  assert.equal(method.seriesSeedFile, 'assets/series/seed.aqf');
  const seedBytes = await readFile(path.join(source, method.seriesSeedFile));
  assert.deepEqual(seedBytes, await readFile(path.join(bundled, method.seriesSeedFile)));
  const seed = JSON.parse(seedBytes.toString('utf8'));
  assert.equal(seed.methodId, d.methodId);
  assert.equal(seed.shareSha256, '04f98ceb775ad454d10fc0c5b09e1cf09a7118fceca7bf86f44e99d1ae832777');
  assert.doesNotMatch(rules, /seed\.aqf|keyShare/);
  for (const file of ['LICENSE', 'NOTICE.md']) assert.deepEqual(await readFile(path.join(source, file)), await readFile(path.join(bundled, file)));
  assert.match(await readFile(path.join(source, 'NOTICE.md'), 'utf8'), /Project Memory System/);
  projects.push({ project, d, context, memoryHash });
}

// 同项目共存：01 的基线更新不得覆盖 02 的记忆或修改共享规则。
const { project, context, memoryHash } = projects[0];
run(['init', 'ai-experience-system', '--root', path.join(base, 'methods'), '--project', project, '--lang', 'zh-CN', '--yes']);
const rules = await readFile(path.join(project, 'AGENTS.md'), 'utf8');
assert.equal(rules.split('AQUELITY:COMPLETION-CHECKS:START').length, 2);
for (const id of ['ai-experience-system', 'project-memory-system']) assert.equal(rules.split(`AQUELITY:CHECK:${id}:START`).length, 2);
const configPath = path.join(cfg, 'config.json');
const config = JSON.parse(await readFile(configPath, 'utf8'));
const source = path.join(config.aquelityRoot, 'Methods', '01_AI经验体系方法论');
const methodFile = path.join(source, 'method.json');
const manifest = JSON.parse(await readFile(methodFile, 'utf8'));
const next = manifest.baselineVersion.replace(/\d+$/, n => String(BigInt(n) + 1n));
const index = path.join(source, 'AI经验体系', '00_AI经验总索引.md');
await writeFile(index, (await readFile(index, 'utf8')).replaceAll(manifest.baselineVersion, next));
await writeFile(methodFile, JSON.stringify({ ...manifest, baselineVersion: next }, null, 2));
const configHash = await hash(configPath);
run(['sync-project', 'ai-experience-system', '--project', project, '--dry-run']);
run(['sync-project', 'ai-experience-system', '--project', project, '--yes']);
assert.equal(await hash(context), memoryHash);
assert.equal(await readFile(path.join(project, 'AGENTS.md'), 'utf8'), rules);
assert.equal(await hash(configPath), configHash);

for (const command of ['status', 'doctor']) {
  const result = run([command, '--method', 'project-memory-system']);
  assert.match(result.stdout, /Registered memory projects.*2/);
  assert.doesNotMatch(result.stdout, /Pending increments|baseline version|undefined/);
}
assert.match(run(['sync-all', 'project-memory-system', '--dry-run'], 1).stderr, /METHOD_SYNC_UNSUPPORTED/);
assert.match(run(['sync-project', 'project-memory-system', '--project', project, '--yes'], 1).stderr, /METHOD_SYNC_UNSUPPORTED/);
for (const p of projects) {
  assert.equal(await hash(p.context), p.memoryHash);
  assert.equal(await readFile(path.join(p.project, 'business.txt'), 'utf8'), 'preserve business');
}
assert.equal(await hash(configPath), configHash);

const manual = path.join(base, 'manual-project'); await mkdir(manual);
const d = memory[0];
await cp(path.join(installed, 'assets', 'methods', d.packageDirectory, d.projectPayloadDirectory), path.join(manual, d.projectPayloadDirectory), { recursive: true });
const manualContext = path.join(manual, d.projectPayloadDirectory, d.files.context);
await appendFile(manualContext, '\nKeep existing manual memory.\n');
const manualHash = await hash(manualContext);
assert.match(run(['add-project', d.methodId, '--project', manual, '--lang', d.language, '--yes'], 1).stderr, /PROJECT_LANGUAGE_UNKNOWN/);
assert.equal(await hash(manualContext), manualHash);
assert.deepEqual(await readdir(manual), [d.projectPayloadDirectory]);
assert.equal(await hash(configPath), configHash);
console.log(JSON.stringify({ result: 'PASS', base, dualLanguageMemory: true, repeatPreservesMemory: true, independentMethodBindings: true,
  unifiedCompletionChecks: true, experienceSyncPreservesMemory: true, memorySyncRejected: true, manualMemoryPreserved: true,
  correspondingLicensesInstalled: true, businessFilesUnchanged: true, results }, null, 2));
