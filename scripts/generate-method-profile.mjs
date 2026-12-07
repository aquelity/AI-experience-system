import { readFile, writeFile, rename, unlink, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderProfileCard } from './lib/render-method-profile.mjs';
import { ENGLISH, localizeProfile } from './lib/method-profile.en-US.mjs';
import { replaceScoringChapter } from './lib/profile-scoring.mjs';

// 默认只生成中文；显式 --lang en-US 才更新英文。量表属于图形协议常量。
export const AXES = [
  ['automationLevel', '自动化程度'],
  ['projectGenerality', '项目通用性'],
  ['activationEase', '启用轻量度'],
  ['maintenanceEase', '运维轻量度'],
  ['outputLongevity', '成果作用域']
];
const CONSUMERS = { 'ai-first': 'AI 主用', 'human-first': '人主用', 'human-and-ai': '人机共同' };
const AUTHORITIES = { 'human-led': '人主导', hybrid: '人机协同', 'ai-led-bounded': 'AI 主导' };
export const START = '<!-- AQUELITY:METHOD-PROFILE:ZH-CN:START -->';
export const END = '<!-- AQUELITY:METHOD-PROFILE:ZH-CN:END -->';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const ALLOWED_KEYWORDS = new Set(['$schema', 'title', 'description', 'type', 'const', 'enum', 'required', 'properties', 'additionalProperties', 'items', 'uniqueItems', 'minItems', 'maxItems', 'minLength', 'maxLength', 'minimum', 'maximum']);

// 实际执行公开 Schema 使用的关键字子集；新增不支持的关键字时失败，不能静默忽略。
export function validateSchema(value, schema, location = 'profile') {
  for (const key of Object.keys(schema)) {
    if (!ALLOWED_KEYWORDS.has(key)) throw new Error(`不支持的 Schema 关键字：${key}`);
  }
  const fail = message => { throw new Error(`${location}：${message}`); };
  if ('const' in schema && value !== schema.const) fail('常量值不匹配');
  if (schema.enum && !schema.enum.includes(value)) fail('不在允许的枚举中');
  const types = {
    object: v => v !== null && typeof v === 'object' && !Array.isArray(v),
    array: Array.isArray,
    string: v => typeof v === 'string',
    integer: Number.isInteger
  };
  if (schema.type && (!types[schema.type] || !types[schema.type](value))) fail(`类型必须为 ${schema.type}`);
  if (typeof value === 'string') {
    if (!value.trim() || /[\u0000-\u001f\u007f-\u009f]/u.test(value)) fail('不允许空白字符串或控制字符');
    const size = [...value].length;
    if (size < (schema.minLength ?? 0) || size > (schema.maxLength ?? Infinity)) fail('文本长度超出约束');
  }
  if (typeof value === 'number' && (value < (schema.minimum ?? -Infinity) || value > (schema.maximum ?? Infinity))) fail('数值超出范围');
  if (Array.isArray(value)) {
    if (value.length < (schema.minItems ?? 0) || value.length > (schema.maxItems ?? Infinity)) fail('数组长度超出约束');
    if (schema.uniqueItems && new Set(value.map(v => JSON.stringify(v))).size !== value.length) fail('数组项必须唯一');
    value.forEach((item, index) => validateSchema(item, schema.items, `${location}[${index}]`));
  }
  if (schema.type === 'object') {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) fail(`缺少字段 ${key}`);
    }
    for (const [key, item] of Object.entries(value)) {
      if (Object.hasOwn(schema.properties ?? {}, key)) validateSchema(item, schema.properties[key], `${location}.${key}`);
      else if (schema.additionalProperties === false) fail(`未知字段 ${key}`);
    }
  }
}

export function validateProfile(profile, schema) {
  validateSchema(profile, schema);
  if (profile.maintenanceEffortSplit.human + profile.maintenanceEffortSplit.ai !== 100) {
    throw new Error('人和 AI 的维护投入比合计必须为 100');
  }
}

export function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]);
}
const escapeHtml = escapeXml;

export function renderSvg(profile, language = 'zh-CN') {
  if (language === 'en-US') return renderProfileCard(localizeProfile(profile), { ...ENGLISH, escapeXml });
  return renderProfileCard(profile, { axes: AXES, consumers: CONSUMERS, authorities: AUTHORITIES, escapeXml });
}

function renderChineseDetails(profile) {
  const rows = AXES.map(([key, label]) => `<tr><td>${label}</td><td>${profile.radar[key]}</td><td>${escapeHtml(profile.rationale[key])}</td></tr>`).join('\n');
  return `<p>主要使用对象：${escapeHtml(CONSUMERS[profile.primaryConsumer])}；主要决策方：${escapeHtml(AUTHORITIES[profile.decisionAuthority])}；维护投入比（估计）：人 ${profile.maintenanceEffortSplit.human}% / AI ${profile.maintenanceEffortSplit.ai}%。</p>
<p>适用范围：${profile.applicableScenarios.map(escapeHtml).join('、')}；体系特征：${profile.systemCharacteristics.map(escapeHtml).join('、')}。</p>
<table>
<thead><tr><th>维度</th><th>等级</th><th>评估依据</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
<p>${escapeHtml(profile.maintenanceScope)}</p>
<p>${escapeHtml(profile.disclaimer)}</p>`;
}

function renderEnglishDetails(profile) {
  const p = localizeProfile(profile);
  const rows = ENGLISH.axes.map(([key, label]) => `<tr><td>${label}</td><td>${p.radar[key]}</td><td>${escapeHtml(p.rationale[key])}</td></tr>`).join('\n');
  return `<p>Primary user: ${escapeHtml(ENGLISH.consumers[p.primaryConsumer])}; primary decision-maker: ${escapeHtml(ENGLISH.authorities[p.decisionAuthority])}; estimated maintenance effort: human ${p.maintenanceEffortSplit.human}% / AI ${p.maintenanceEffortSplit.ai}%.</p>
<p>Scope: ${p.applicableScenarios.map(escapeHtml).join(', ')}. Characteristics: ${p.systemCharacteristics.map(escapeHtml).join(', ')}.</p>
<table>
<thead><tr><th>Dimension</th><th>Level</th><th>Rationale</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
<p>${escapeHtml(p.maintenanceScope)}</p>
<p>${escapeHtml(p.disclaimer)}</p>`;
}

export function renderReadmeBlock(profile) {
  return `${START}\n<p align="center"><img src="assets/method-profile-v2.zh-CN.svg" width="840" alt="${escapeHtml(profile.title)}方法论画像：${escapeHtml(CONSUMERS[profile.primaryConsumer])}，主要决策方为${escapeHtml(AUTHORITIES[profile.decisionAuthority])}，维护分工为估计。"></p>\n\n画像描述当前镜像模式的运行特征；[查看画像说明与评分标准](#方法论画像与评分标准)。\n${END}`;
}

export function renderProfileDetails(profile, language = 'zh-CN') {
  return language === 'en-US' ? renderEnglishDetails(profile) : renderChineseDetails(profile);
}

export function renderEnglishReadmeBlock(profile) {
  return `${START.replace('ZH-CN', 'EN-US')}\n<p align="center"><img src="assets/method-profile.en-US.svg" width="840" alt="${escapeHtml(ENGLISH.title)} method profile: ${escapeHtml(ENGLISH.consumers[profile.primaryConsumer])}; primary decision-maker: ${escapeHtml(ENGLISH.authorities[profile.decisionAuthority])}; maintenance effort split is an estimate."></p>\n\nThis profile describes the current project mirror mode; [view profile details and scoring standards](#method-profile-and-scoring-standards).\n${END.replace('ZH-CN', 'EN-US')}`;
}

export function replaceManagedBlock(readme, block, language = 'zh-CN') {
  const english = language === 'en-US';
  const startToken = english ? START.replace('ZH-CN', 'EN-US') : START;
  const endToken = english ? END.replace('ZH-CN', 'EN-US') : END;
  const count = token => readme.split(token).length - 1;
  if (count(startToken) !== 1 || count(endToken) !== 1) throw new Error('README 托管标记缺失、重复或不完整，停止写入');
  const start = readme.indexOf(startToken);
  const end = readme.indexOf(endToken);
  const toc = readme.indexOf(english ? '## Table of Contents' : '## 目录');
  if (end < start || toc < 0 || end > toc) throw new Error('画像必须在目录之前，且托管标记顺序正确');
  const hook = readme.indexOf(english ? '> Does your AI keep getting stuck on the same kind of problem?' : '> 你的 AI 是否也在同一个问题上反复卡壳？');
  if (hook >= 0 && end > hook) throw new Error('画像必须放在痛点提问之前');
  const newline = readme.includes('\r\n') ? '\r\n' : '\n';
  return readme.slice(0, start) + block.replace(/\r?\n/g, newline) + readme.slice(end + endToken.length);
}

// 单文件同目录替换；不承诺跨文件事务，部分失败后可重跑并用 --check 检出。
async function atomicWrite(file, content) {
  const temporary = `${file}.tmp-${process.pid}`;
  let created = false;
  try {
    await writeFile(temporary, content, { encoding: 'utf8', flag: 'wx' });
    created = true;
    await rename(temporary, file);
  } finally {
    if (created) await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
}

export async function generate({ root = ROOT, check = false, language = 'zh-CN' } = {}) {
  if (!['zh-CN', 'en-US'].includes(language)) throw new Error('不支持的画像语言');
  const english = language === 'en-US';
  const methodDir = path.join(root, 'AI经验体系方法论');
  const manifest = JSON.parse(await readFile(path.join(methodDir, 'method.json'), 'utf8'));
  const schema = JSON.parse(await readFile(path.join(methodDir, 'method-profile.schema.json'), 'utf8'));
  validateProfile(manifest.profile, schema);
  const readmeName = english ? 'README.md' : 'README.zh-CN.md';
  const imageName = english ? 'method-profile.en-US.svg' : 'method-profile-v2.zh-CN.svg';
  const readmeFile = path.join(root, readmeName);
  const imageFile = path.join(root, 'assets', imageName);
  const current = await readFile(readmeFile, 'utf8');
  const readme = replaceScoringChapter(replaceManagedBlock(current, english ? renderEnglishReadmeBlock(manifest.profile) : renderReadmeBlock(manifest.profile), language), language, renderProfileDetails(manifest.profile, language));
  const svg = renderSvg(manifest.profile, language);
  // 只允许普通文件作为目标，避免符号链接把写入重定向到发布范围之外。
  for (const file of [readmeFile, imageFile]) {
    const stat = await lstat(file).catch(error => { if (error.code === 'ENOENT') return undefined; throw error; });
    if (stat && !stat.isFile()) throw new Error(`输出目标不是普通文件：${file}`);
  }
  if (!(await lstat(path.join(root, 'assets'))).isDirectory()) throw new Error('assets 必须为实际目录');
  const existingSvg = await readFile(imageFile, 'utf8').catch(error => { if (error.code === 'ENOENT') return undefined; throw error; });
  const stale = [];
  if (svg !== existingSvg) stale.push(`assets/${imageName}`);
  if (readme !== current) stale.push(readmeName);
  if (check && stale.length) throw new Error(`画像产物缺失或过期：${stale.join('、')}`);
  if (!check) {
    if (svg !== existingSvg) await atomicWrite(imageFile, svg);
    if (readme !== current) await atomicWrite(readmeFile, readme);
  }
  return { checked: check, changed: stale };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const check = args[0] === '--check';
    const rest = check ? args.slice(1) : args;
    const language = rest.length === 0 ? 'zh-CN' : rest.length === 2 && rest[0] === '--lang' ? rest[1] : undefined;
    if (!['zh-CN', 'en-US'].includes(language)) throw new Error('仅支持 [--check] [--lang zh-CN|en-US]');
    const result = await generate({ check, language });
    console.log(result.checked ? `${language} 画像数据与产物一致。` : `${language} 画像已生成；更新 ${result.changed.length} 个文件。`);
  } catch (error) {
    console.error(`画像处理失败：${error.message}`);
    process.exitCode = 1;
  }
}
