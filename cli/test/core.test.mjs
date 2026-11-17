import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { mergeAgents } from '../dist/core.js';

test('mergeAgents creates a managed block and stays idempotent', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'aquelity-core-'));
  const source = path.join(root, 'source-AGENTS.md');
  await writeFile(source, '规则正文\n', 'utf8');

  const first = await mergeAgents(root, source);
  const second = await mergeAgents(root, source);
  const content = await readFile(path.join(root, 'AGENTS.md'), 'utf8');

  assert.equal(first.action, 'created');
  assert.equal(second.action, 'unchanged');
  assert.match(content, /AQUELITY:AI-EXPERIENCE-SYSTEM:START/);
  assert.match(content, /AQUELITY:AI-EXPERIENCE-SYSTEM:END/);
  assert.equal((content.match(/规则正文/g) ?? []).length, 1);
});

test('mergeAgents replaces an existing managed block without touching user content', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'aquelity-core-'));
  const source = path.join(root, 'source-AGENTS.md');
  await writeFile(source, '新规则\n', 'utf8');
  await writeFile(
    path.join(root, 'AGENTS.md'),
    [
      '用户原有规则',
      '<!-- AQUELITY:AI-EXPERIENCE-SYSTEM:START -->',
      '旧规则',
      '<!-- AQUELITY:AI-EXPERIENCE-SYSTEM:END -->',
      '用户后续规则'
    ].join('\n'),
    'utf8'
  );

  const result = await mergeAgents(root, source);
  const content = await readFile(path.join(root, 'AGENTS.md'), 'utf8');

  assert.equal(result.action, 'updated');
  assert.match(content, /用户原有规则/);
  assert.match(content, /用户后续规则/);
  assert.match(content, /新规则/);
  assert.doesNotMatch(content, /旧规则/);
});
