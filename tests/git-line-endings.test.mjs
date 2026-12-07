import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { appendFile, cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { verifyMemorySources } from '../cli/scripts/stage-memory-sources.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const runtimeFiles = [
  'cli/scripts/build-assets.mjs', 'cli/scripts/stage-memory-sources.mjs',
  'cli/scripts/generate-readme.mjs', 'cli/lib/catalog-schema.mjs',
  'cli/catalog/methods.json', 'cli/method-sources',
  'cli/README.md', 'cli/docs/README.zh-CN.md', 'cli/docs/README.en-US.md',
  'AI经验体系方法论', 'AI-Experience-System-Methodology', 'LICENSE', 'NOTICE.md',
];

function run(command, args, cwd) {
  return spawnSync(command, args, {
    cwd, encoding: 'utf8', timeout: 20000, maxBuffer: 2 * 1024 * 1024,
    env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null', GIT_TERMINAL_PROMPT: '0' },
  });
}

function git(args, cwd) {
  const result = run('git', args, cwd);
  assert.equal(result.status, 0, `Git is required for checkout regression tests: ${result.error ?? result.stderr}`);
  return result.stdout;
}

async function checkout(t, autocrlf, attributes = true) {
  const directory = await mkdtemp(path.join(tmpdir(), 'aquelity-git-eol-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const source = path.join(directory, 'source');
  const target = path.join(directory, 'checkout');
  const hooks = path.join(directory, 'empty-hooks');
  await mkdir(source);
  await mkdir(hooks);
  for (const relative of [...runtimeFiles, ...(attributes ? ['.gitattributes'] : [])]) {
    await mkdir(path.dirname(path.join(source, relative)), { recursive: true });
    await cp(path.join(repository, relative), path.join(source, relative), { recursive: true });
  }
  git(['init', '--initial-branch=main'], source);
  git(['config', 'core.autocrlf', 'false'], source);
  git(['config', 'core.hooksPath', hooks], source);
  git(['add', '--all'], source);
  git(['-c', 'user.name=Checkout Test', '-c', 'user.email=checkout@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-m', 'test fixture'], source);
  git(['clone', '--no-hardlinks', '-c', `core.autocrlf=${autocrlf}`, '-c', `core.hooksPath=${hooks}`, source, target], directory);
  return target;
}

function nodeScript(root, script, ...args) {
  return run(process.execPath, [path.join(root, script), ...args], root);
}

for (const autocrlf of ['true', 'false']) {
  test(`Git autocrlf=${autocrlf}: clean checkout builds and keeps strict snapshot checks`, async t => {
    const root = await checkout(t, autocrlf);
    const snapshot = path.join(root, 'cli/method-sources');
    const index = await verifyMemorySources(snapshot);
    assert.equal(Object.keys(index.files).length, 20);
    for (const relative of Object.keys(index.files)) {
      assert.deepEqual(await readFile(path.join(snapshot, relative)), await readFile(path.join(repository, 'cli/method-sources', relative)));
    }
    assert.doesNotMatch(await readFile(path.join(root, 'cli/README.md'), 'utf8'), /\r/);
    const build = nodeScript(root, 'cli/scripts/build-assets.mjs');
    assert.equal(build.status, 0, build.error?.message ?? build.stderr);
    const readme = nodeScript(root, 'cli/scripts/generate-readme.mjs', '--check');
    assert.equal(readme.status, 0, readme.error?.message ?? readme.stderr);

    await appendFile(path.join(snapshot, '02_Project-Memory-System-Methodology/AGENTS.md'), '\nreal content change\n', 'utf8');
    await assert.rejects(verifyMemorySources(snapshot), /SNAPSHOT_HASH_MISMATCH/);
    const tampered = nodeScript(root, 'cli/scripts/build-assets.mjs');
    assert.notEqual(tampered.status, 0);
    assert.match(tampered.stderr, /SNAPSHOT_HASH_MISMATCH/);
  });
}

test('negative control: without attributes a CRLF checkout reproduces both failures', async t => {
  const root = await checkout(t, 'true', false);
  await assert.rejects(verifyMemorySources(path.join(root, 'cli/method-sources')), /SNAPSHOT_HASH_MISMATCH/);
  const build = nodeScript(root, 'cli/scripts/build-assets.mjs');
  assert.notEqual(build.status, 0);
  assert.match(build.stderr, /SNAPSHOT_HASH_MISMATCH/);
  const readme = nodeScript(root, 'cli/scripts/generate-readme.mjs', '--check');
  assert.notEqual(readme.status, 0);
  assert.match(readme.stderr, /Bilingual README is stale/);
});
