import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { countPending } from '../dist/status.js';

test('countPending ignores INC placeholders inside markdown comments', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'aquelity-status-'));
  const exp = path.join(root, 'AI经验体系');
  await mkdir(path.join(exp, '专项经验'), { recursive: true });
  await writeFile(path.join(exp, '00_AI经验总索引.md'), '<!-- INC-TW-999 -->\n| INC-TW-001 | 标题 |\n| INC-SE-001 | 标题 |\n| INC-SP-001 | 标题 |\n', 'utf8');
  await writeFile(path.join(exp, '01_避坑指南.md'), '<!-- INC-TW-999 -->\n### INC-TW-001\n', 'utf8');
  await writeFile(path.join(exp, '02_问题处理短经验.md'), '<!-- INC-SE-999 -->\n### INC-SE-001\n', 'utf8');
  await writeFile(path.join(exp, '专项经验', 'INC-SP-001_专项.md'), '# 专项\n', 'utf8');

  const result = await countPending(root);

  assert.equal(result.tw, 1);
  assert.equal(result.se, 1);
  assert.equal(result.sp, 1);
  assert.equal(result.total, 3);
  assert.deepEqual(result.warnings, []);
});

test('countPending reports index and content mismatches', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'aquelity-status-'));
  const exp = path.join(root, 'AI经验体系');
  await mkdir(path.join(exp, '专项经验'), { recursive: true });
  await writeFile(path.join(exp, '00_AI经验总索引.md'), '| INC-TW-001 | 标题 |\n| INC-SE-404 | 丢失 |\n', 'utf8');
  await writeFile(path.join(exp, '01_避坑指南.md'), '### INC-TW-001\n### INC-TW-002\n', 'utf8');
  await writeFile(path.join(exp, '02_问题处理短经验.md'), '', 'utf8');

  const result = await countPending(root);

  assert.equal(result.total, 2);
  assert.ok(result.warnings.includes('总索引缺少增量编号：INC-TW-002'));
  assert.ok(result.warnings.includes('总索引存在但内容区未找到：INC-SE-404'));
});
