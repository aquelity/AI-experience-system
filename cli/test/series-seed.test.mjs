import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';
import fs from 'fs-extra';
import { validateSeriesSeed, validatePackage } from '../lib/catalog-schema.mjs';

const assets = fileURLToPath(new URL('../assets/methods/', import.meta.url));
const catalog = await fs.readJson(path.join(assets, 'catalog.json'));
const first = await fs.readJson(path.join(assets, catalog.methods[0].packageDirectory, 'assets/series/seed.aqf'));
const pin = '4c60298c429b04fefe6784e3cfad4198c637d73b3a19b0b8b3b5b6239d0b6ac3';
const root = await fs.mkdtemp(path.join(tmpdir(), 'aquelity-seed-'));
process.env.AQUELITY_CONFIG_DIR = path.join(root, 'config');
const { ensureLocalCenter, attachProject } = await import('../dist/core.js');
const { configFile } = await import('../dist/config.js');
const { fingerprint } = await import('../dist/safety.js');
after(async () => { await fs.remove(root); });

test('首枚份额的字节摘要和身份固定，语言与方法论升级不重新生成', () => {
  validateSeriesSeed(first, 'ai-experience-system');
  assert.equal(first.seedId, 'ai-experience-system.seed.1');
  assert.equal(first.shareSha256, pin);
  assert.equal(createHash('sha256').update(Buffer.from(first.keyShare, 'base64')).digest('hex'), pin);
  for (const key of ['edition', 'total', 'ciphertext', 'fullKey', 'finalKey', 'payload']) assert.equal(Object.hasOwn(first, key), false);
});

const changed = Buffer.from(first.keyShare, 'base64'); changed[0] ^= 1;
const zero = Buffer.alloc(32);
for (const [name, change] of [
  ['份额被篡改', { keyShare: changed.toString('base64') }],
  ['摘要被篡改', { shareSha256: '0'.repeat(64) }],
  ['非规范 base64', { keyShare: `${first.keyShare}\n` }],
  ['长度不是 32 字节', { keyShare: Buffer.alloc(31, 1).toString('base64') }],
  ['零份额不能成为必需材料', { keyShare: zero.toString('base64'), shareSha256: createHash('sha256').update(zero).digest('hex') }],
  ['系列不符', { seriesId: 'other-series' }],
  ['方法论不符', { methodId: 'other-method' }],
  ['种子身份不符', { seedId: 'other-method.seed.1' }],
  ['未知组合方式', { combination: 'optional-share' }],
  ['未知 schema', { schemaVersion: 2 }],
  ['禁止夹带完整密钥字段', { fullKey: 'not-allowed' }]
]) test(`种子校验拒绝：${name}`, () => assert.throws(() => validateSeriesSeed({ ...first, ...change }, 'ai-experience-system'), /SEED_/));

// 正式首枚份额属于 01，其他方法论使用独立份额，不能复制 01 身份。
for (const d of catalog.methods.filter(d => d.methodId === 'ai-experience-system')) {
  test(`${d.language}: 构建资源与源相同，安装只放外层，经验镜像不携带种子`, async () => {
    await fs.remove(configFile);
    const base = await fs.mkdtemp(path.join(root, `${d.language}-`));
    const center = await ensureLocalCenter({ schemaVersion: 1, methods: {} }, { rootParent: base, language: d.language, yes: true });
    const project = path.join(base, 'project'); await fs.ensureDir(project);
    await attachProject(center.config, center.methodRoot, center.manifest, { projectPath: project, yes: true });
    assert.equal(center.manifest.seriesSeedFile, 'assets/series/seed.aqf');
    const bytes = await fs.readFile(path.join(center.methodRoot, center.manifest.seriesSeedFile));
    assert.deepEqual(bytes, await fs.readFile(path.join(assets, d.packageDirectory, center.manifest.seriesSeedFile)));
    assert.deepEqual(JSON.parse(bytes.toString('utf8')), first);
    assert.equal(await fs.pathExists(path.join(project, d.projectPayloadDirectory, 'assets/series/seed.aqf')), false);
    const rules = await fs.readFile(path.join(project, 'AGENTS.md'), 'utf8');
    assert.doesNotMatch(rules, /seed\.aqf|keyShare|ai-experience-system\.seed\.1/);
  });

  test(`${d.language}: 声明种子损坏时完整包校验失败，不修改包`, async () => {
    const copy = path.join(root, `bad-${d.language}`);
    await fs.copy(path.join(assets, d.packageDirectory), copy);
    const seed = path.join(copy, 'assets/series/seed.aqf');
    await fs.writeJson(seed, { ...first, keyShare: changed.toString('base64') });
    const before = await fingerprint(copy);
    await assert.rejects(validatePackage(copy, d), /SEED_INTEGRITY_INVALID/);
    assert.equal(await fingerprint(copy), before);
  });
}

const memoryDescriptors = catalog.methods.filter(d => d.methodId === 'project-memory-system');
test('02 双语份额同字节且独立于 01，身份与正式摘要固定', async () => {
  assert.equal(memoryDescriptors.length, 2);
  const copies = await Promise.all(memoryDescriptors.map(d => fs.readFile(path.join(assets, d.packageDirectory, 'assets/series/seed.aqf'))));
  assert.deepEqual(copies[0], copies[1]);
  const seed = JSON.parse(copies[0].toString('utf8'));
  validateSeriesSeed(seed, 'project-memory-system');
  assert.equal(seed.seedId, 'project-memory-system.seed.1');
  assert.equal(seed.shareSha256, '04f98ceb775ad454d10fc0c5b09e1cf09a7118fceca7bf86f44e99d1ae832777');
  assert.notEqual(seed.shareSha256, first.shareSha256);
});
for (const d of memoryDescriptors) test(`${d.language}: 02 份额只安装到外层，不进入项目记忆或规则`, async () => {
  await fs.remove(configFile);
  const base = await fs.mkdtemp(path.join(root, `memory-${d.language}-`));
  const center = await ensureLocalCenter({ schemaVersion: 1, methods: {} }, { rootParent: base, descriptor: d, yes: true });
  const project = path.join(base, 'project'); await fs.ensureDir(project);
  await attachProject(center.config, center.methodRoot, center.manifest, { projectPath: project, descriptor: d, yes: true });
  assert.equal(center.manifest.seriesSeedFile, 'assets/series/seed.aqf');
  assert.deepEqual(await fs.readFile(path.join(center.methodRoot, center.manifest.seriesSeedFile)), await fs.readFile(path.join(assets, d.packageDirectory, center.manifest.seriesSeedFile)));
  assert.equal(await fs.pathExists(path.join(project, d.projectPayloadDirectory, 'assets')), false);
  assert.doesNotMatch(await fs.readFile(path.join(project, 'AGENTS.md'), 'utf8'), /seed\.aqf|keyShare|project-memory-system\.seed\.1/);
  const copy = path.join(base, 'damaged'); await fs.copy(path.join(assets, d.packageDirectory), copy);
  const seedFile = path.join(copy, center.manifest.seriesSeedFile);
  const value = await fs.readJson(seedFile); value.shareSha256 = '0'.repeat(64); await fs.writeJson(seedFile, value);
  const before = await fingerprint(copy);
  await assert.rejects(validatePackage(copy, d), /SEED_INTEGRITY_INVALID/);
  assert.equal(await fingerprint(copy), before);
});

test('真实认证加密验证：全份额可解，省略或改动任一份额失败，内容可独立换版', () => {
  // 后两份只用于本测试，不是未来方法论的正式份额，不保存正式密钥／密文。
  const shares = [Buffer.from(first.keyShare, 'base64'), randomBytes(32), randomBytes(32)];
  const combine = list => {
    const key = Buffer.alloc(32);
    for (const share of list) for (let i = 0; i < 32; i++) key[i] ^= share[i];
    return key;
  };
  const encrypt = text => {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', combine(shares), iv, { authTagLength: 16 });
    const ciphertext = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return { iv, ciphertext, tag: cipher.getAuthTag() };
  };
  const decrypt = (list, data) => {
    const decipher = createDecipheriv('aes-256-gcm', combine(list), data.iv, { authTagLength: 16 });
    decipher.setAuthTag(data.tag);
    return Buffer.concat([decipher.update(data.ciphertext), decipher.final()]).toString('utf8');
  };
  for (const text of ['fixture content v1', 'independently revised fixture v2']) {
    const data = encrypt(text);
    assert.equal(decrypt(shares, data), text);
    for (let i = 0; i < shares.length; i++) {
      assert.throws(() => decrypt(shares.filter((_, index) => index !== i), data));
      const altered = shares.map(share => Buffer.from(share)); altered[i][0] ^= 1;
      assert.throws(() => decrypt(altered, data));
    }
  }
});
