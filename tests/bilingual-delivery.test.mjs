import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCatalog, validatePackage } from '../cli/lib/catalog-schema.mjs';
import { validateProfile } from '../scripts/generate-method-profile.mjs';
import { localizeProfile } from '../scripts/lib/method-profile.en-US.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFile(path.join(root, file), 'utf8');
const catalog = validateCatalog(JSON.parse(await read('cli/catalog/methods.json')));
const enabledMethods = catalog.methods.filter(d => d.enabled);
// 共享 CLI 已接入两种工作流；公开包或 CLI 源快照由清单定位，不依赖私有 Workspace。
const sourceRoot = d => path.join(d.sourceLocation === 'cli' ? path.join(root, 'cli', d.sourceSnapshot ?? 'method-sources') : root, d.sourcePackageDirectory);
const readPackage = (d, file) => readFile(path.join(sourceRoot(d), file), 'utf8');
async function filesUnder(directory, prefix = '') {
  const files = [];
  for (const entry of await readdir(path.join(directory, prefix), { withFileTypes: true })) {
    assert.notEqual(entry.name, '.gitkeep');
    const relative = path.join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(directory, relative));
    else { assert.ok(entry.isFile(), `不允许链接或特殊文件：${relative}`); files.push(relative); }
  }
  return files.sort();
}
async function assertTreesMatch(source, bundle, licenseRoot) {
  const expected = new Map((await filesUnder(source)).map(file => [file, path.join(source, file)]));
  // 01 的授权位于公开仓库根；02/03 的快照已自带授权。
  if (licenseRoot) for (const file of ['LICENSE', 'NOTICE.md']) expected.set(file, path.join(licenseRoot, file));
  assert.deepEqual(await filesUnder(bundle), [...expected.keys()].sort(), '构建文件集合必须完整且没有额外文件');
  for (const [file, original] of expected) assert.deepEqual(await readFile(original), await readFile(path.join(bundle, file)), `构建文件内容不一致：${file}`);
}

test('正式清单只含获准的01/02，源快照不会误定位到01根目录', () => {
  assert.deepEqual([...new Set(enabledMethods.map(d => d.methodId))].sort(), ['ai-experience-system', 'project-memory-system']);
  for (const d of enabledMethods) {
    const expected = d.methodId === 'ai-experience-system' ? path.join(root, d.sourcePackageDirectory)
      : path.join(root, 'cli', 'method-sources', d.sourcePackageDirectory);
    assert.equal(sourceRoot(d), expected);
    const relative = path.relative(root, sourceRoot(d));
    assert.ok(!relative.startsWith('..') && !path.isAbsolute(relative), '来源必须在公开仓库内，不引用私有相邻目录');
  }
});

for (const defect of ['missing', 'changed', 'extra']) test(`完整性检查拒绝构建产物 ${defect}，不只检查路径存在`, async t => {
  const base = await mkdtemp(path.join(tmpdir(), 'aquelity-delivery-parity-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const source = path.join(base, 'source'), bundle = path.join(base, 'bundle');
  await mkdir(source); await mkdir(bundle);
  await writeFile(path.join(source, 'rule.md'), 'Authoritative rule', 'utf8');
  if (defect !== 'missing') await writeFile(path.join(bundle, 'rule.md'), defect === 'changed' ? 'Tampered rule' : 'Authoritative rule', 'utf8');
  if (defect === 'extra') await writeFile(path.join(bundle, 'unexpected.md'), 'Not approved for publication', 'utf8');
  await assert.rejects(assertTreesMatch(source, bundle));
});

test('CLI publication manifest keeps a canonical executable and no local resolution fields', async () => {
  const manifest = JSON.parse(await read('cli/package.json'));
  assert.equal(manifest.bin.aquelity, 'dist/index.js');
  for (const field of ['_from', '_resolved', '_integrity']) assert.equal(Object.hasOwn(manifest, field), false);
  assert.ok((await stat(path.join(root, 'cli', manifest.bin.aquelity))).isFile());
});

for (const descriptor of enabledMethods) {
  const d = descriptor;
  const local = d.workflow === 'project-local';
  const folder = sourceRoot(d);
  const payload = path.join(folder, d.projectPayloadDirectory);
  test(`${d.methodId} ${d.language}: complete package, current versions and published resource parity`, async () => {
    assert.equal(d.enabled, true);
    const manifest = await validatePackage(folder, d);
    const schemaDirectory = d.language === 'en-US' ? 'AI-Experience-System-Methodology' : 'AI经验体系方法论';
    const schema = JSON.parse(await read(`${schemaDirectory}/method-profile.schema.json`));
    if (!local) validateProfile(manifest.profile, schema);
    else {
      // 01 的实例 Schema 含镜像模式及专属文案长度约束；不强加给 02/03。
      // 这里核对系列共同量表与角色合同，具体双语依据另由各体系交付检查验证。
      const p = manifest.profile;
      assert.equal(p.operatingMode, 'project-local');
      assert.equal(p.basis, 'author-estimate');
      for (const key of Object.keys(schema.properties.radar.properties)) {
        assert.ok(Number.isInteger(p.radar[key]) && p.radar[key] >= 1 && p.radar[key] <= 5, `${d.methodId}: ${key}`);
        assert.equal(typeof p.rationale[key], 'string');
        assert.ok(p.rationale[key].trim());
      }
      assert.ok(schema.properties.primaryConsumer.enum.includes(p.primaryConsumer));
      assert.ok(schema.properties.decisionAuthority.enum.includes(p.decisionAuthority));
      for (const value of Object.values(p.maintenanceEffortSplit)) assert.ok(Number.isInteger(value) && value >= 0 && value <= 100);
      assert.deepEqual(Object.keys(p.maintenanceEffortSplit).sort(), ['ai', 'human']);
      assert.equal(p.maintenanceEffortSplit.ai + p.maintenanceEffortSplit.human, 100);
    }
    await assertTreesMatch(folder, path.join(root, 'cli/assets/methods', d.packageDirectory), d.sourceLocation === 'cli' ? undefined : root);
    const index = await readFile(path.join(payload, d.files.index), 'utf8');
    if (local) {
      assert.equal(manifest.baselineVersion, undefined);
      assert.equal(d.files.mergePrompt, undefined);
      assert.equal(d.files.mergeMethodology, undefined);
      assert.deepEqual(await filesUnder(payload), d.payloadKeys.map(key => d.files[key]).sort());
      for (const key of d.payloadKeys) assert.ok(index.includes(d.files[key]), `${d.methodId}: 索引缺少 ${d.files[key]}`);
    } else {
      for (const file of [d.files.pitfalls, d.files.shortExperience]) {
        assert.ok(index.includes(file));
        assert.ok((await readFile(path.join(payload, file), 'utf8')).includes('INC-'));
      }
      const special = await readdir(path.join(payload, d.files.specialDirectory));
      assert.equal(special.filter(n => n.startsWith('SP-000_')).length, 1);
      assert.equal(special.filter(n => n.startsWith('SP-001_')).length, 1);
    }
    const sourceRules = await readPackage(d, d.files.agentRules);
    for (const marker of ['AQUELITY:COMPLETION-CHECKS:START', 'AQUELITY:COMPLETION-CHECKS:END', `AQUELITY:CHECK:${d.methodId}:START`, `AQUELITY:CHECK:${d.methodId}:END`]) assert.equal(sourceRules.split(marker).length, 2);
    assert.equal((sourceRules.match(/^- \[ \]/gm) || []).length, 1);
    if (local) assert.ok(sourceRules.includes(`${d.projectPayloadDirectory}/${d.files.index}`));
    else assert.equal(sourceRules.split(`${d.projectPayloadDirectory}/${d.files.index}`).length, 3);
  });
}

test('English intake and merge protocols retain current Chinese safety boundaries', async () => {
  const base = 'AI-Experience-System-Methodology';
  const index = await read(`${base}/ai-experience-system/00_ai-experience-index.md`);
  for (const rule of ['Beijing time (UTC+08:00)', 'YYYY-MM-DD HH:mm', '24-hour format', 'never invent a model version', 'second occurrence', 'do not burden ordinary tasks', 'project mirrors do not need an extra copy', 'Recurrence alone does not justify']) assert.ok(index.includes(rule), rule);
  const init = await read(`${base}/initialization-prompt-for-ai.md`);
  for (const rule of ['Do not read `.env`', 'Do not overwrite existing experience', 'keep the comments', 'pending incremental sections first']) assert.ok(init.includes(rule), rule);
  const merge = await read(`${base}/cross-project-merge-methodology.md`);
  const prompt = await read(`${base}/cross-project-merge-prompt-for-ai.md`);
  for (const text of [merge, prompt]) {
    for (const field of ['UTF-8 JSON', 'partially_incorporated', 'not_performed', 'taskId', 'inputId']) assert.ok(text.includes(field), field);
  }
  for (const field of ['reportMode', 'executionStatus', 'agentModel', 'baselineResult', 'updatedAtBefore', 'updatedAtAfter', 'sourceRefs', 'formalChanges', 'remainingReason']) assert.ok(merge.includes(field), field);
  assert.match(prompt, /\.\.\/cross-project-merge-methodology\.md/);
  assert.match(merge, /With no formal addition or revision, keep the baseline version and original update time/);
  assert.match(merge, /A report never authorizes increment cleanup or distribution/);
});

test('English profile is the translated snapshot of the shared authoritative assessment', async () => {
  const zh = JSON.parse(await read('AI经验体系方法论/method.json'));
  const en = JSON.parse(await read('AI-Experience-System-Methodology/method.json'));
  assert.deepEqual(en.profile, localizeProfile(zh.profile));
});

test('current public delivery documents no longer claim English is an unavailable draft', async () => {
  for (const name of ['README.md', 'README.zh-CN.md', 'VERSION.md', 'cli/README.md', 'AI-Experience-System-Methodology/VERSION.md']) {
    const text = await read(name);
    assert.doesNotMatch(text, /under construction|English content is currently unavailable|English content is shown as unavailable|英文内容显示“暂不可用”|英文包尚不包含|not ready yet/);
  }
  const english = await read('README.md');
  assert.match(english, /--lang en-US/);
  assert.doesNotMatch(english, /--lang zh-CN|Chinese package for the complete/);
});

test('local Markdown links in public readmes and language packages resolve', async () => {
  const files = ['README.md', 'README.zh-CN.md', 'cli/README.md', 'cli/docs/README.en-US.md', 'cli/docs/README.zh-CN.md'].map(file => path.join(root, file));
  for (const d of enabledMethods) {
    for (const file of await filesUnder(sourceRoot(d))) if (file.endsWith('.md')) files.push(path.join(sourceRoot(d), file));
  }
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    for (const match of [...text.matchAll(/\]\(([^)]+)\)/g), ...text.matchAll(/(?:href|src)="([^"]+)"/g)]) {
      const target = match[1];
      if (/^(?:https?:|mailto:|#)/.test(target)) continue;
      const resolved = path.resolve(path.dirname(file), decodeURIComponent(target.split('#')[0]));
      const relative = path.relative(root, resolved).split(path.sep).join('/');
      assert.doesNotMatch(relative, /^cli\/(?:assets|dist|node_modules)\//, '源码链接不能依赖被忽略的构建产物');
      await stat(resolved);
    }
  }
});

test('双语合并协议明确现有 manifest 的身份、授权、版本同步和无变更边界', async () => {
  for (const d of enabledMethods.filter(d => d.workflow !== 'project-local')) {
    for (const name of [d.files.mergePrompt, d.files.mergeMethodology]) {
      const text = await readPackage(d, name);
      for (const token of ['../method.json', 'schemaVersion=1', 'methodId=ai-experience-system', `language=${d.language}`, `projectPayloadDirectory=${d.projectPayloadDirectory}`, 'baselineVersion', 'methodologyVersion', 'VERSION.md']) assert.ok(text.includes(token), `${d.language}: ${name}: ${token}`);
      if (d.language === 'zh-CN') {
        for (const token of ['正式写入前', '授权', '没有 `method.json` 时不创建', '无正式变更', '画像', '其他字段']) assert.ok(text.includes(token), token);
      } else {
        for (const token of ['before', 'authoriz', 'no `method.json`', 'do not create', 'no formal changes', 'profile', 'other fields']) assert.ok(text.includes(token), token);
      }
    }
  }
});

test('首发说明的保存目录、分发命令及增量保护保持双语一致', async () => {
  const zh = await read('README.zh-CN.md');
  const en = await read('README.md');
  for (const text of [zh, en]) {
    assert.doesNotMatch(text, /本地方法论中心|方法论中心|上级目录|methods center|parent directory/);
    assert.match(text, /Aquelity\/Methods\/01_/);
    assert.doesNotMatch(text, /`aquelity sync-/);
    assert.match(text, /npx @aquelity\/methods@latest(?: --ui-lang en-US)? sync-all/);
  }
  const cliZh = await read('cli/README.md');
  const cliEn = await read('cli/docs/README.en-US.md');
  assert.doesNotMatch(cliZh, /版本更新并清空源增量区/);
  for (const token of ['不自动授权清空', '单独确认', '部分纳入', '待处理', '合并后新增', '基线库母本自身']) assert.ok(cliZh.includes(token), token);
  for (const token of ['does not authorize clearing', 'separate explicit decision', 'partially incorporated', 'deferred', 'newly added', 'baseline library itself']) assert.ok(cliEn.includes(token), token);
});

test('首发顶部保留方法论 1.0 且不展示用户基线，社媒有平台 Logo', async () => {
  for (const [file, folder] of [['README.zh-CN.md', 'AI经验体系方法论'], ['README.md', 'AI-Experience-System-Methodology']]) {
    const text = await read(file);
    const header = text.split('<!-- AQUELITY:METHOD-PROFILE:')[0];
    assert.match(header, /Methodology%20Version-1\.0-/);
    assert.ok(header.includes(`href="${folder}/VERSION.md"`));
    assert.doesNotMatch(header, /Baseline|AES--(?:ZH|EN)/);
    assert.match(header, /Methodology-01-/);
    const manifest = JSON.parse(await read(`${folder}/method.json`));
    assert.match(manifest.methodologyVersion, /^AES-(?:ZH|EN)-1\.0$/);
    assert.match(text, /logo=x&logoColor=white/);
    assert.doesNotMatch(text, /reddit/i);
    assert.match(text, /\]\(https:\/\/x\.com\/AquelityTech\)/);
  }
  assert.ok((await read('README.zh-CN.md')).includes('assets/social/wechat-service-danbohu.jpg'));
  assert.ok((await read('README.zh-CN.md')).includes('assets/social/weibo-danbohu.png'));
  assert.doesNotMatch(await read('README.md'), /assets\/social\//);
});

test('双语顶部在方法论版本之后展示可点击的 npm 动态 CLI 版本，不硬编码版本号', async () => {
  for (const [file, alt] of [['README.zh-CN.md', 'CLI npm 最新版本'], ['README.md', 'CLI version on npm']]) {
    const header = (await read(file)).split('<!-- AQUELITY:METHOD-PROFILE:')[0];
    const badge = `<a href="https://www.npmjs.com/package/@aquelity/methods"><img alt="${alt}" src="https://img.shields.io/npm/v/%40aquelity%2Fmethods?label=CLI&amp;logo=npm&amp;color=0F766E"></a>`;
    assert.equal(header.split(badge).length, 2, '每种语言只展示一个动态 CLI 版本');
    assert.ok(header.indexOf('Methodology%20Version-') < header.indexOf(badge));
    assert.ok(header.indexOf(badge) < header.indexOf('Methodology%20License-'));
    assert.doesNotMatch(header, /shields\.io\/badge\/CLI(?:%20|_)?(?:Version|version)?-v?\d/);
  }
});

test('双语反馈只接收 Issue、不接受 PR，并提供独立合作邮箱', async () => {
  for (const [file, heading] of [['README.zh-CN.md', '反馈与贡献'], ['README.md', 'Feedback and Contributions']]) {
    const text = await read(file);
    assert.ok(text.includes(`## ${heading}`));
    assert.ok(text.includes(`- [${heading}]`));
    assert.ok(text.includes('https://github.com/aquelity/AI-experience-system/issues'));
    assert.ok(text.includes('(CONTRIBUTING.md)'));
    assert.ok(text.includes('(mailto:brooks@aquelity.com)'));
    assert.match(text, /不接受 Pull Request|does not accept pull requests/);
    assert.ok(text.indexOf(`## ${heading}`) < text.indexOf('## License'));
  }
  const guidelines = await read('CONTRIBUTING.md');
  for (const token of ['## English', '## 简体中文', 'does not accept pull requests', '不接受 Pull Request', 'https://github.com/aquelity/AI-experience-system/issues', 'mailto:brooks@aquelity.com']) assert.ok(guidelines.includes(token), token);
});

test('工程代码使用完整 Apache 文本，内容与第三方声明保持双语边界', async () => {
  const normalize = text => text.replace(/\r\n/g, '\n').trim();
  const apache = normalize(await read('cli/LICENSE'));
  for (const directory of ['scripts', 'tests']) assert.equal(normalize(await read(`${directory}/LICENSE`)), apache);
  const notice = await read('NOTICE.md');
  for (const text of [notice, await read('README.md'), await read('README.zh-CN.md')]) {
    for (const directory of ['cli/', 'scripts/', 'tests/']) assert.ok(text.includes(directory), directory);
    assert.ok(text.includes('CC BY 4.0'));
    assert.ok(text.includes('Apache License 2.0'));
  }
  for (const phrase of ['Third-party dependencies, icons, and trademarks', '第三方依赖、图标和商标', 'not replace third-party terms', '不替代第三方条款']) assert.ok(notice.includes(phrase), phrase);
  for (const phrase of ['not included in the license grant', '不属于本项目开源协议授权范围', 'does not imply official approval', '不代表获得']) assert.ok(notice.includes(phrase), phrase);
});
