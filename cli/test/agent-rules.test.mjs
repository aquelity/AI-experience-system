import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs-extra';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { composeAgentRules, inspectAgentRules } from '../dist/agent-rules.js';
import { mergeAgents } from '../dist/core.js';

const id = 'ai-experience-system', other = 'project-memory';
const rules = value => `<!-- AQUELITY:${value.toUpperCase()}:START -->\n\n# ${value} rules\n\n<!-- AQUELITY:${value.toUpperCase()}:END -->`;
const check = (value, text = `${value} check`) => `<!-- AQUELITY:CHECK:${value}:START -->\n- [ ] ${text}\n<!-- AQUELITY:CHECK:${value}:END -->`;
const shared = body => `<!-- AQUELITY:COMPLETION-CHECKS:START -->\n## 每个任务完成后自检\n每轮重新执行，不永久勾选。\n\n${body}\n<!-- AQUELITY:COMPLETION-CHECKS:END -->`;
const source = (value, text) => `${rules(value)}\n\n${shared(check(value, text))}\n`;

test('首次合成只有一个公共自检区，原项目正文和CRLF保持，重复接入不变', () => {
  const original = '# 原项目规则\r\n\r\n## 项目原有自检\r\n- [ ] 执行项目测试\r\n';
  const result = composeAgentRules(original, source(id), id);
  assert.ok(result.startsWith(original)); assert.equal(result.replace(/\r\n/g, '').includes('\n'), false);
  assert.equal(result.split('AQUELITY:COMPLETION-CHECKS:START').length, 2);
  assert.equal(result.split(`AQUELITY:CHECK:${id}:START`).length, 2);
  assert.equal(composeAgentRules(result, source(id), id), result);
  assert.equal(inspectAgentRules(result, id, true), true);
});

test('两方法论共享自检区，更新或移除一项只影响自己的规则和条目', () => {
  const first = composeAgentRules('# 用户规则\n', source(id), id);
  const both = composeAgentRules(first, source(other), other);
  assert.equal(both.split('AQUELITY:COMPLETION-CHECKS:START').length, 2);
  assert.ok(both.indexOf('AQUELITY:PROJECT-MEMORY:START') < both.indexOf('AQUELITY:COMPLETION-CHECKS:START'));
  assert.ok(both.includes(check(id))); assert.ok(both.includes(check(other)));
  const updated = composeAgentRules(both, source(id, '修订后的经验判断'), id);
  assert.ok(updated.includes(check(other))); assert.ok(updated.includes(rules(other))); assert.ok(updated.startsWith('# 用户规则\n'));
  assert.equal(updated.includes(`${id} check`), false); assert.ok(updated.includes('修订后的经验判断'));
  const removed = composeAgentRules(updated, null, id);
  assert.ok(!removed.includes('AI-EXPERIENCE-SYSTEM:START')); assert.ok(!removed.includes(`CHECK:${id}:START`));
  assert.ok(removed.includes(check(other))); assert.ok(removed.includes(rules(other))); assert.equal(composeAgentRules(removed, null, id), removed);
});

test('已有公共区中的手写自检、标题和其他方法论条目逐字保留', () => {
  const manual = '# 原文\n\n' + shared(`- [ ] 手写校验不要删除\n\n${check(other)}\n\n额外说明`) + '\n\n# 后记\n';
  const result = composeAgentRules(manual, source(id), id);
  assert.ok(result.includes('- [ ] 手写校验不要删除\n\n' + check(other) + '\n\n额外说明'));
  assert.ok(result.includes('# 后记\n')); assert.equal(result.split('## 每个任务完成后自检').length, 2);
});

test('直接复制完整规则模板后再CLI接入仍然幂等，无第二份规则和检查', () => {
  const template = source(id); const result = composeAgentRules(template, template, id);
  assert.equal(result.split(`# ${id} rules`).length, 2); assert.equal(result.split(`${id} check`).length, 2);
  assert.equal(composeAgentRules(result, template, id), result);
});

for (const [name, current] of [
  ['公共区重复', shared(check(other)) + '\n' + shared(check(id))],
  ['子块缺结束', shared(`<!-- AQUELITY:CHECK:${id}:START -->\n- [ ] 不完整`)],
  ['子块重复', shared(check(id) + '\n' + check(id))],
  ['子块在区外', check(id)],
  ['子块交叉', shared(`<!-- AQUELITY:CHECK:${id}:START -->\n${check(other)}\n<!-- AQUELITY:CHECK:${id}:END -->`)],
  ['规则嵌入自检区', shared(rules(id) + '\n' + check(id))],
  ['畸形子块ID', shared('<!-- AQUELITY:CHECK:Bad ID:START -->\n错误\n<!-- AQUELITY:CHECK:Bad ID:END -->')],
  ['规则重复', rules(id) + '\n' + rules(id)],
  ['规则互相嵌套', `<!-- AQUELITY:AI-EXPERIENCE-SYSTEM:START -->\n${rules(other)}\n<!-- AQUELITY:AI-EXPERIENCE-SYSTEM:END -->`],
  ['规则标记拼错', '<!-- AQUELITY:AI-EXPERIENCE-SYSTEM:STAR -->\n旧规则\n<!-- AQUELITY:AI-EXPERIENCE-SYSTEM:EN -->'],
  ['公共区倒序', '<!-- AQUELITY:COMPLETION-CHECKS:END -->\n<!-- AQUELITY:COMPLETION-CHECKS:START -->']
]) test(`标记异常失败关闭：${name}`, () => {
  assert.throws(() => composeAgentRules(current, source(id), id), /标记|托管|自检/);
  assert.equal(inspectAgentRules(current, id, true), false);
});

test('源不能混入其他方法论或空自检，方法论ID非法时拒绝', () => {
  for (const invalid of [source(other), rules(id) + '\n' + shared(check(other)), rules(id) + '\n' + shared(`<!-- AQUELITY:CHECK:${id}:START -->\n<!-- AQUELITY:CHECK:${id}:END -->`)]) {
    assert.throws(() => composeAgentRules('', invalid, id), /规则源|自检|标记/);
  }
  assert.throws(() => composeAgentRules('', source(id), '../bad'), /ID/);
});

test('status要求的自检缺失时不标为完整，不因规则块尚在就放行', () => {
  assert.equal(inspectAgentRules(rules(id), id, false), true);
  assert.equal(inspectAgentRules(rules(id), id, true), false);
  assert.equal(inspectAgentRules(source(id), id, true), true);
  assert.equal(inspectAgentRules(rules(id) + '\n' + shared(`<!-- AQUELITY:CHECK:${id}:START -->\n<!-- AQUELITY:CHECK:${id}:END -->`), id, true), false);
});

test('文件注入原子合成规则与自检；损坏标记拒绝且原文件字节不变', async t => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'aquelity-checks-')); t.after(() => fs.remove(root));
  const template = path.join(root, 'template.md'), target = path.join(root, 'AGENTS.md');
  await fs.writeFile(template, source(id), 'utf8');
  assert.equal((await mergeAgents(root, template, id)).action, 'created');
  assert.equal((await mergeAgents(root, template, id)).action, 'unchanged');
  const invalid = Buffer.from(shared(check(id) + '\n' + check(id))); await fs.writeFile(target, invalid);
  await assert.rejects(mergeAgents(root, template, id), /标记|自检/); assert.deepEqual(await fs.readFile(target), invalid);
});
