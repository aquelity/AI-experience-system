import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = relative => readFile(new URL(relative, import.meta.url), 'utf8');
const hook = await read('../AI经验体系方法论/AGENTS.md');
const index = await read('../AI经验体系方法论/AI经验体系/00_AI经验总索引.md');
const version = await read('../AI经验体系方法论/VERSION.md');
const manifest = JSON.parse(await read('../AI经验体系方法论/method.json'));

test('中文常驻入口覆盖五类规则与独立自检，不回填完整维护教程', () => {
  assert.deepEqual([...hook.matchAll(/^- \*\*([^*]+)\*\*/gm)].map(match => match[1]), ['按需读取', '执行中触发', '沉淀信号', '分类速记', '维护边界']);
  assert.doesNotMatch(hook, /YYYY-MM-DD|INC-TW-xxx|## 使用目标|## 版本记录/);
  assert.match(hook, /相对于当前项目根目录，而非本规则文件所在目录/);
  assert.equal(hook.match(/AI经验体系\/00_AI经验总索引\.md/g)?.length, 2);
  assert.doesNotMatch(hook, /[A-Za-z]:[\\/]|Workspace|使用与维护规则\.md/);
});

test('统一自检区以稳定方法论ID独立托管，模板可直接复制且不要求永久勾选', () => {
  for (const token of ['AQUELITY:AI-EXPERIENCE-SYSTEM:START', 'AQUELITY:AI-EXPERIENCE-SYSTEM:END', 'AQUELITY:COMPLETION-CHECKS:START', 'AQUELITY:COMPLETION-CHECKS:END', 'AQUELITY:CHECK:ai-experience-system:START', 'AQUELITY:CHECK:ai-experience-system:END']) assert.equal(hook.split(token).length, 2, token);
  assert.equal((hook.match(/^- \[ \]/gm) || []).length, 1);
  for (const boundary of ['每个任务重新执行', '不需要修改本文件或永久勾选', '不要求在最终回复逐项展示', '无新增或修正价值则不重复录入', '命中过往避坑或经验']) assert.ok(hook.includes(boundary), boundary);
  assert.doesNotMatch(hook, /\*\*收尾检查\*\*/);
});

test('具体沉淀信号覆盖首次成功、试错路径、误判、稳定流程及经验修正', () => {
  for (const signal of ['首次解决了未来可复用的问题', '多次失败后找到有效路径', '容易误判的工具或环境问题', '带风险边界的稳定流程', '已有经验遗漏或失效', '出现任一信号时必须', '不必等第二次复发', '未验证的猜测、普通流水和项目私有细节不录入']) assert.ok(hook.includes(signal), signal);
});

test('收尾检查与分类能直接执行，不把所有任务变成强制写入或全文重读', () => {
  for (const boundary of ['任务完成前必须检查', '符合标准则写入或补充增量并同步索引', '未命中则不写，不强制重读索引或额外汇报', '符合标准才写入', '动手前应看到的提醒放避坑', '问题出现后的简短处理放短经验', '连续步骤、风险边界或失败分支的完整流程放专项经验']) assert.ok(hook.includes(boundary), boundary);
});

test('常驻钩子保留任务前、执行中、主动沉淀与第二次异常判断', () => {
  for (const signal of ['高风险操作', '复杂工具或环境', '用户要求查经验', '普通任务不必每次读取', '禁止默认全库加载', '执行中触发', '先查入口再继续判断', '形成已验证、可复用经验', '第 2 次出现时必须判断', '不沉淀理由', '不得只反复绕过']) assert.ok(hook.includes(signal), signal);
  for (const boundary of ['写入前读取入口的录入与维护规则及对应模板', '只写增量待合并区并同步索引', '不擅自修改正式编号或基线版本', '不录入敏感信息']) assert.ok(hook.includes(boundary), boundary);
});

test('详细使用规则集中在索引，覆盖读取、两区检索、行动前读取和结果验证', () => {
  for (const rule of ['读取时机与路径', '本次任务已读取且内容未变化时', 'Git 历史查找', 'PPT 生成', 'Shell 转义', '存量与增量索引', '不得默认扫描或加载全库正文', '再形成方案、命令或配置', '不得把“命令已运行”等同于“问题已解决”', '以可验证事实为准']) assert.ok(index.includes(rule), rule);
});

test('下沉规则保留异常举例、触发表述、沉淀流程和原禁止边界', () => {
  for (const rule of ['emoji', '变量展开', '环境变量', '远端服务', '“又出现”', '“反复出现”', '“再次遇到”', '“不是偶发”', '“同类问题第二次出现”', '“每次都需要绕过”', '已沉淀到 AI 经验体系', '不沉淀理由', '未经查证', '反复执行同类失败命令', '临时绕过']) assert.ok(index.includes(rule), rule);
});

test('索引承载可直接执行的维护流程、模板、字段和版本权限边界', () => {
  for (const rule of ['## 十、维护流程与写入边界', '专项经验/SP-000_专项经验模板.md', 'INC-SP-xxx_标题.md', '北京时间', 'YYYY-MM-DD HH:mm', '24 小时制', '大模型名称', '精确版本', '不编造模型版本', '正文与第七章增量索引同时更新', '暂无增量', '不擅自改正式存量或基线版本', '不要求项目镜像额外安装该文件']) assert.ok(index.includes(rule), rule);
  assert.ok(version.includes(`当前方法论版本：\x60${manifest.methodologyVersion}\x60`));
  assert.ok(index.includes(`当前 AI 经验体系基线版本：\x60${manifest.baselineVersion}\x60`));
});

test('CLI 构建资源完整携带短钩子与详细索引，不依赖外部规则文件', async () => {
  const bundled = '../cli/assets/methods/01_AI经验体系方法论/';
  assert.equal(await read(`${bundled}AGENTS.md`), hook);
  assert.equal(await read(`${bundled}AI经验体系/00_AI经验总索引.md`), index);
  assert.deepEqual(JSON.parse(await read(`${bundled}method.json`)), manifest);
});
