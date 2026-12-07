import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { AXES, START, END, validateProfile, validateSchema, renderSvg, renderReadmeBlock, renderEnglishReadmeBlock, renderProfileDetails, replaceManagedBlock, generate } from '../scripts/generate-method-profile.mjs';
import { SCORING, renderDecisionGuidance, renderScoringChapter, replaceScoringChapter } from '../scripts/lib/profile-scoring.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(await readFile(path.join(root, 'AI经验体系方法论', 'method.json'), 'utf8'));
const schema = JSON.parse(await readFile(path.join(root, 'AI经验体系方法论', 'method-profile.schema.json'), 'utf8'));
const copy = value => structuredClone(value);

// Brooks 确认改展示名，五档和既有机器字段不迁移。
test('第五维度统一成果作用域与 Scope of Effect，保留五档、限定说明与数据字段', () => {
  assert.deepEqual(AXES[4], ['outputLongevity', '成果作用域']);
  assert.equal(SCORING['zh-CN'][4][0], '成果作用域');
  assert.equal(SCORING['en-US'][4][0], 'Scope of Effect');
  assert.ok(SCORING['zh-CN'][4][2].includes('不是方法论价值评分，也不衡量单个项目内的覆盖宽度。'));
  assert.ok(SCORING['en-US'][4][2].includes('not a value score for the method or a measure of coverage within one project'));
  assert.deepEqual(SCORING['zh-CN'][4][3], ['主要服务单次任务', '主要服务某个项目阶段', '主要服务一个完整项目生命周期', '可以跨多个项目长期使用', '可以持续积累，长期伴随个人或组织']);
  assert.match(renderSvg(manifest.profile), /成果作用域/);
  assert.match(renderSvg(manifest.profile, 'en-US'), /Scope of Effect/);
});
const sourceReadme = `用户原有标题\r\n\r\n${START}\r\n旧内容\r\n${END}\r\n\r\n## 目录\r\n\r\n<!-- AQUELITY:PROFILE-SCORING:ZH-CN:START -->\r\n<!-- AQUELITY:PROFILE-SCORING:ZH-CN:END -->\r\n用户原有正文：不要覆盖。\r\n`;

test('主要决策方区分三种日常判断分工，不等于工作量或最终授权', () => {
  const labels = { 'human-led': ['人主导', 'Human-led'], hybrid: ['人机协同', 'Human + AI'], 'ai-led-bounded': ['AI 主导', 'AI-led'] };
  for (const [role, [chinese, english]] of Object.entries(labels)) {
    const p = { ...manifest.profile, decisionAuthority: role };
    validateProfile(p, schema);
    assert.ok(renderSvg(p).includes(chinese));
    assert.ok(renderSvg(p, 'en-US').includes(english));
  }
  assert.match(renderDecisionGuidance('zh-CN'), /日常运行过程中/);
  assert.match(renderDecisionGuidance('zh-CN'), /不等于 AI 作出大部分决策/);
  assert.match(renderDecisionGuidance('zh-CN'), /最终授权与责任边界/);
  assert.match(renderDecisionGuidance('en-US'), /routine operation/);
  assert.match(renderDecisionGuidance('en-US'), /does not mean AI makes most decisions/);
  assert.match(renderDecisionGuidance('en-US'), /final human authorization or responsibility/);
  assert.throws(() => renderDecisionGuidance('fr-FR'), /不支持/);
  for (const lang of ['zh-CN', 'en-US']) assert.ok(renderScoringChapter(lang).includes(renderDecisionGuidance(lang)));
});

async function fixture() {
  const directory = await mkdtemp(path.join(tmpdir(), 'aquelity-profile-中文 '));
  await mkdir(path.join(directory, 'AI经验体系方法论'));
  await mkdir(path.join(directory, 'assets'));
  await writeFile(path.join(directory, 'AI经验体系方法论', 'method.json'), JSON.stringify(manifest), 'utf8');
  await writeFile(path.join(directory, 'AI经验体系方法论', 'method-profile.schema.json'), JSON.stringify(schema), 'utf8');
  await writeFile(path.join(directory, 'README.zh-CN.md'), sourceReadme, 'utf8');
  await writeFile(path.join(directory, 'README.md'), '英文文件不允许改动。\n', 'utf8');
  return directory;
}

test('获确认的中文实例通过公开 Schema 和合计校验，保留现有安装字段', () => {
  validateProfile(manifest.profile, schema);
  assert.deepEqual(AXES.map(([key]) => manifest.profile.radar[key]), [4, 4, 4, 3, 5]);
  assert.deepEqual(manifest.profile.maintenanceEffortSplit, { human: 10, ai: 90 });
  assert.equal(manifest.profile.decisionAuthority, 'ai-led-bounded');
  assert.equal(manifest.projectPayloadDirectory, 'AI经验体系');
  assert.equal(manifest.agentRulesFile, 'AGENTS.md');
});

for (const [name, mutate] of [
  ['缺少维度', p => delete p.radar.automationLevel],
  ['小数评分', p => { p.radar.automationLevel = 4.5; }],
  ['超界评分', p => { p.radar.automationLevel = 6; }],
  ['零评分', p => { p.radar.maintenanceEase = 0; }],
  ['字符串评分', p => { p.radar.automationLevel = '4'; }],
  ['空依据', p => { p.rationale.automationLevel = ' '; }],
  ['额外雷达轴', p => { p.radar.privateAxis = 5; }],
  ['非法角色', p => { p.primaryConsumer = 'team-and-ai'; }],
  ['比例合计错误', p => { p.maintenanceEffortSplit.human = 30; }],
  ['负数比例', p => { p.maintenanceEffortSplit.human = -10; p.maintenanceEffortSplit.ai = 110; }],
  ['比例小数', p => { p.maintenanceEffortSplit.human = 10.5; p.maintenanceEffortSplit.ai = 89.5; }],
  ['重复标签', p => { p.applicableScenarios = ['个人', '个人']; }],
  ['过长标签', p => { p.applicableScenarios = ['这是超过十二个字符的无效超长标签']; }],
  ['控制字符', p => { p.title = '标题\u0001'; }],
  ['将未来共享能力算入当前', p => { p.operatingMode = 'shared-baseline'; }]
]) {
  test(`拒绝${name}`, () => {
    const profile = copy(manifest.profile);
    mutate(profile);
    assert.throws(() => validateProfile(profile, schema));
  });
}

test('Schema 实际驱动范围校验；未实现的校验关键字不能静默跳过', () => {
  const changed = copy(schema);
  changed.properties.radar.properties.automationLevel.maximum = 3;
  assert.throws(() => validateProfile(manifest.profile, changed), /范围/);
  assert.throws(() => validateSchema('x', { type: 'string', pattern: '^x$' }), /不支持/);
});

test('SVG 可重复生成，包含语义标题、估计说明、明确角色和固定轴顺序', () => {
  const svg = renderSvg(manifest.profile);
  assert.equal(svg, renderSvg(copy(manifest.profile)));
  assert.match(svg, /aria-labelledby="title description"/);
  assert.match(svg, /维护投入比（估计）/);
  assert.match(svg, /主要决策方/);
  assert.match(svg, /AI 主导/);
  assert.match(svg, /非实测/);
  // B 稿新增本地渐变定义，允许 url(#id)，仍禁止外部资源与脚本。
  assert.doesNotMatch(svg, /<script|(?:href|src)="https?:|url\((?!#[a-zA-Z])/);
});

test('SVG 和 README 转义特殊字符，不把数据解释为 XML 或 HTML', () => {
  const profile = copy(manifest.profile);
  profile.title = '<审查 & "标题">';
  profile.applicableScenarios = ['<script>'];
  profile.rationale.automationLevel = '<script>alert(1)</script>';
  validateProfile(profile, schema);
  const svg = renderSvg(profile);
  const block = renderProfileDetails(profile);
  assert.match(svg, /&lt;审查 &amp; &quot;标题&quot;&gt;/);
  assert.match(block, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(svg, /<script>/);
  assert.doesNotMatch(block, /<script>/);
});

test('按新视觉要求保持适用范围单行，合法长标签仍完整保留并适配宽度', () => {
  const profile = copy(manifest.profile);
  profile.applicableScenarios = ['十二字符长度的适用场景标签', '另一个适用场景', '另一个更长的适用标签'];
  // Brooks 于 2026-11-08 要求适用范围一行，替代原首稿的自动换行。
  profile.applicableScenarios[0] = '长场景标签用于测试换行';
  validateProfile(profile, schema);
  const svg = renderSvg(profile);
  assert.equal(Number(svg.match(/height="(\d+)"/)[1]), 420);
  assert.match(svg, /适用范围：长场景标签用于测试换行 · 另一个适用场景 · 另一个更长的适用标签<\/text>/);
  assert.match(svg, /lengthAdjust="spacingAndGlyphs"/);
});

test('五维得分统一蓝色且只显示数字，投入条方向与角色数字对齐', () => {
  const svg = renderSvg(manifest.profile);
  assert.equal((svg.match(/class="score" text-anchor="middle">[1-5]<\/text>/g) ?? []).length, 5);
  assert.doesNotMatch(svg, /[1-5]\/5/);
  assert.match(svg, /\.score\{[^}]*fill:#2757d9/);
  assert.match(svg, /x="749\.6" y="278" width="38\.4"/);
});

test('AI 与人物使用内联装饰图标，保留角色和投入说明文字', () => {
  const svg = renderSvg(manifest.profile);
  assert.equal((svg.match(/data-icon="ai" aria-hidden="true"/g) ?? []).length, 3);
  assert.equal((svg.match(/data-icon="human" aria-hidden="true"/g) ?? []).length, 1);
  for (const label of ['AI 主用', 'AI 主导', 'AI 的维护投入', '人的维护投入']) {
    assert.ok(svg.includes(label));
  }
  const shared = copy(manifest.profile);
  shared.primaryConsumer = 'human-and-ai';
  shared.decisionAuthority = 'hybrid';
  const sharedSvg = renderSvg(shared);
  assert.equal((sharedSvg.match(/data-icon="ai"/g) ?? []).length, 3);
  assert.equal((sharedSvg.match(/data-icon="human"/g) ?? []).length, 3);
});

test('只更新顶部托管块，保留 CRLF 和其余正文；重复更新幂等', () => {
  const block = renderReadmeBlock(manifest.profile);
  const next = replaceManagedBlock(sourceReadme, block);
  assert.ok(next.startsWith('用户原有标题\r\n\r\n'));
  assert.ok(next.endsWith(sourceReadme.slice(sourceReadme.indexOf('## 目录'))));
  assert.doesNotMatch(next.replace(/\r\n/g, ''), /\n/);
  assert.equal(next, replaceManagedBlock(next, block));
  assert.equal((next.match(/<details>/g) ?? []).length, 0);
  assert.match(block, /\(#方法论画像与评分标准\)/);
});

test('缺失、重复、倒序或正文区托管标记均失败关闭', () => {
  const block = renderReadmeBlock(manifest.profile);
  for (const text of ['## 目录', `${START}${START}${END}\n## 目录`, `${END}${START}\n## 目录`, `## 目录\n${START}${END}`, `${START}\n## 目录`]) {
    assert.throws(() => replaceManagedBlock(text, block));
  }
});

test('画像必须在痛点导语之前，不能仅满足位于目录之前', () => {
  const block = renderReadmeBlock(manifest.profile);
  const hook = '> 你的 AI 是否也在同一个问题上反复卡壳？';
  assert.throws(() => replaceManagedBlock(`${hook}\n${START}\n旧内容\n${END}\n## 目录`, block));
  const next = replaceManagedBlock(`${START}\n旧内容\n${END}\n${hook}\n## 目录`, block);
  assert.ok(next.indexOf(END) < next.indexOf(hook));
});

test('文件集成：生成、只读检查、漂移检出，英文文件保持原样', async () => {
  const directory = await fixture();
  await assert.rejects(generate({ root: directory, check: true }), /过期/);
  const first = await generate({ root: directory });
  assert.equal(first.changed.length, 2);
  assert.deepEqual((await generate({ root: directory })).changed, []);
  await generate({ root: directory, check: true });
  assert.equal(await readFile(path.join(directory, 'README.md'), 'utf8'), '英文文件不允许改动。\n');
  const image = path.join(directory, 'assets', 'method-profile-v2.zh-CN.svg');
  await writeFile(image, '模拟手工修改', 'utf8');
  await assert.rejects(generate({ root: directory, check: true }), /过期/);
  assert.equal(await readFile(image, 'utf8'), '模拟手工修改');
});

test('输入错误或 README 边界错误时，不破坏已有图片和正文', async () => {
  const directory = await fixture();
  const image = path.join(directory, 'assets', 'method-profile-v2.zh-CN.svg');
  await writeFile(image, '原有图片', 'utf8');
  await writeFile(path.join(directory, 'README.zh-CN.md'), '原有正文，尚无托管标记', 'utf8');
  await assert.rejects(generate({ root: directory }), /托管标记/);
  assert.equal(await readFile(image, 'utf8'), '原有图片');
  assert.equal(await readFile(path.join(directory, 'README.zh-CN.md'), 'utf8'), '原有正文，尚无托管标记');
});

test('目标为目录时拒绝替换，不把非文件当作可覆盖产物', async () => {
  const directory = await fixture();
  await mkdir(path.join(directory, 'assets', 'method-profile-v2.zh-CN.svg'));
  await assert.rejects(generate({ root: directory }), /不是普通文件/);
  assert.equal(await readFile(path.join(directory, 'README.zh-CN.md'), 'utf8'), sourceReadme);
});

test('未知参数失败，不意外写入其他语言产物', () => {
  const script = path.join(root, 'scripts', 'generate-method-profile.mjs');
  const result = spawnSync(process.execPath, [script, '--lang', 'fr-FR'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /仅支持/);
});

test('英文共用评分、比例和 Icon，仅本地化说明；未知标签翻译失败关闭', () => {
  const svg = renderSvg(manifest.profile, 'en-US');
  assert.match(svg, /lang="en-US"/);
  assert.match(svg, /Primary decision-maker/);
  assert.match(svg, /AI-led/);
  assert.match(svg, /Est\./);
  assert.match(svg, />90%<\/text>/);
  assert.match(svg, />10%<\/text>/);
  assert.equal((svg.match(/data-icon=/g) ?? []).length, 4);
  assert.doesNotMatch(svg, /[\u4e00-\u9fff]/u);
  assert.equal((svg.match(/class="score" text-anchor="middle">[1-5]<\/text>/g) ?? []).length, 5);
  const block = renderProfileDetails(manifest.profile, 'en-US');
  assert.match(block, /not measured working hours/);
  assert.match(block, /No overall score/);
  const changed = copy(manifest.profile);
  changed.applicableScenarios = ['未翻译标签'];
  assert.throws(() => renderSvg(changed, 'en-US'), /缺少英文/);
});

test('英文生成与检查独立执行，保留中文产物及英文托管块外内容', async () => {
  const directory = await fixture();
  await generate({ root: directory });
  const chineseReadme = await readFile(path.join(directory, 'README.zh-CN.md'), 'utf8');
  const chineseSvg = await readFile(path.join(directory, 'assets', 'method-profile-v2.zh-CN.svg'), 'utf8');
  const start = START.replace('ZH-CN', 'EN-US');
  const end = END.replace('ZH-CN', 'EN-US');
  const english = `Original heading\r\n${start}\r\n${end}\r\n> Does your AI keep getting stuck on the same kind of problem?\r\n## Table of Contents\r\n<!-- AQUELITY:PROFILE-SCORING:EN-US:START -->\r\n<!-- AQUELITY:PROFILE-SCORING:EN-US:END -->\r\nOriginal body\r\n`;
  await writeFile(path.join(directory, 'README.md'), english, 'utf8');
  assert.equal((await generate({ root: directory, language: 'en-US' })).changed.length, 2);
  await generate({ root: directory, language: 'en-US', check: true });
  const next = await readFile(path.join(directory, 'README.md'), 'utf8');
  assert.ok(next.startsWith('Original heading\r\n'));
  assert.ok(next.endsWith('Original body\r\n'));
  assert.equal(await readFile(path.join(directory, 'README.zh-CN.md'), 'utf8'), chineseReadme);
  assert.equal(await readFile(path.join(directory, 'assets', 'method-profile-v2.zh-CN.svg'), 'utf8'), chineseSvg);
  assert.throws(() => replaceManagedBlock(`## Table of Contents\n${start}${end}`, renderEnglishReadmeBlock(manifest.profile), 'en-US'));
  await assert.rejects(generate({ root: directory, language: 'fr-FR' }), /不支持/);
});

test('中英文正文均有五维定义与完整五档量表，顶部只保留图和跳转说明', () => {
  for (const language of ['zh-CN', 'en-US']) {
    const standard = renderScoringChapter(language, renderProfileDetails(manifest.profile, language));
    assert.equal(SCORING[language].length, 5);
    assert.ok(SCORING[language].every(item => item[3].length === 5));
    assert.equal((standard.match(/^\| [1-5] \|/gm) ?? []).length, 25);
    assert.doesNotMatch(standard, /<img/);
    const top = language === 'zh-CN' ? renderReadmeBlock(manifest.profile) : renderEnglishReadmeBlock(manifest.profile);
    assert.doesNotMatch(top, /<table|<details/);
    assert.match(top, /\]\(#/);
    assert.throws(() => replaceScoringChapter('没有标记', language));
  }
});
