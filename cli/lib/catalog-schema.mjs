import path from 'node:path';
import { createHash } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';

const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = v => typeof v === 'string' && v.trim().length > 0 && !/[\u0000-\u001f]/u.test(v);
const component = v => text(v) && v !== '.' && v !== '..' && !/[\\/:]/u.test(v);
const languages = ['zh-CN', 'en-US'];
const keys = ['index', 'pitfalls', 'shortExperience', 'specialDirectory', 'agentRules', 'version', 'initializationPrompt', 'mergePrompt', 'mergeMethodology'];

export function validateSeriesSeed(value, methodId) {
  const fields = ['format', 'schemaVersion', 'seriesId', 'seedId', 'methodId', 'encoding', 'shareBytes', 'keyShare', 'shareSha256', 'combination'];
  if (!object(value) || Object.keys(value).length !== fields.length || !fields.every(key => Object.hasOwn(value, key))) throw new Error('SEED_FORMAT_INVALID');
  if (value.format !== 'aquelity-key-seed' || value.schemaVersion !== 1 || value.seriesId !== 'aquelity-human-ai-operating-methods' || value.methodId !== methodId || !text(value.seedId) || !value.seedId.startsWith(`${methodId}.seed.`) || !/^[1-9]\d*$/.test(value.seedId.slice(`${methodId}.seed.`.length))) throw new Error('SEED_IDENTITY_INVALID');
  if (value.encoding !== 'base64' || value.shareBytes !== 32 || value.combination !== 'xor-256-all-required-v1' || typeof value.keyShare !== 'string' || typeof value.shareSha256 !== 'string') throw new Error('SEED_FORMAT_INVALID');
  const share = Buffer.from(value.keyShare, 'base64');
  if (share.length !== 32 || !share.some(byte => byte !== 0) || share.toString('base64') !== value.keyShare || createHash('sha256').update(share).digest('hex') !== value.shareSha256) throw new Error('SEED_INTEGRITY_INVALID');
  return value;
}

export function validateCatalog(value) {
  if (!object(value) || value.schemaVersion !== 1 || !Array.isArray(value.methods) || !value.methods.length) throw new Error('CATALOG_INVALID');
  const identities = new Set();
  const packages = new Set();
  const sources = new Set();
  const payloads = new Set();
  for (const d of value.methods) {
    if (!object(d) || !component(d.methodId) || !languages.includes(d.language) || typeof d.enabled !== 'boolean') throw new Error('CATALOG_IDENTITY_INVALID');
    for (const field of ['sourcePackageDirectory', 'packageDirectory', 'projectPayloadDirectory']) if (!component(d[field])) throw new Error(`CATALOG_PATH_INVALID: ${field}`);
    if (!object(d.files) || !keys.every(k => component(d.files[k])) || new Set(keys.map(k => d.files[k])).size !== keys.length) throw new Error('CATALOG_FILES_INVALID');
    if (!object(d.versionLabels) || !text(d.versionLabels.methodology) || !text(d.versionLabels.baseline)) throw new Error('CATALOG_LABELS_INVALID');
    const id = `${d.methodId}:${d.language}`;
    const folded = v => v.toLowerCase();
    const payloadKey = `${d.methodId}:${folded(d.projectPayloadDirectory)}`;
    if (identities.has(id) || packages.has(folded(d.packageDirectory)) || sources.has(folded(d.sourcePackageDirectory)) || payloads.has(payloadKey)) throw new Error('CATALOG_DUPLICATE');
    identities.add(id); packages.add(folded(d.packageDirectory)); sources.add(folded(d.sourcePackageDirectory)); payloads.add(payloadKey);
  }
  return value;
}

export async function validatePackage(root, d) {
  // Build and runtime share the same identity, required-file and link checks.
  let ancestor = path.resolve(root);
  while (true) {
    const stat = await lstat(ancestor);
    if (stat.isSymbolicLink()) throw new Error(`PACKAGE_LINK_FORBIDDEN: ${ancestor}`);
    const parent = path.dirname(ancestor);
    if (parent === ancestor) break;
    ancestor = parent;
  }
  async function walk(file) {
    const stat = await lstat(file);
    if (stat.isSymbolicLink()) throw new Error(`PACKAGE_LINK_FORBIDDEN: ${file}`);
    if (stat.isDirectory()) for (const name of await readdir(file)) await walk(path.join(file, name));
    else if (!stat.isFile()) throw new Error(`PACKAGE_FILE_INVALID: ${file}`);
  }
  await walk(root);
  const manifest = JSON.parse(await readFile(path.join(root, 'method.json'), 'utf8'));
  if (!object(manifest) || manifest.schemaVersion !== 1 || manifest.methodId !== d.methodId || manifest.language !== d.language || manifest.packageDirectory !== d.packageDirectory || manifest.projectPayloadDirectory !== d.projectPayloadDirectory || manifest.agentRulesFile !== d.files.agentRules) throw new Error('PACKAGE_IDENTITY_MISMATCH');
  for (const key of ['displayName', 'methodologyNumber', 'methodologyVersion', 'baselineVersion']) if (!text(manifest[key])) throw new Error(`PACKAGE_MANIFEST_INVALID: ${key}`);
  const files = d.files;
  for (const file of [files.version, files.agentRules, files.initializationPrompt, files.mergePrompt, files.mergeMethodology]) {
    const stat = await lstat(path.join(root, file));
    if (!stat.isFile() || stat.size === 0) throw new Error(`PACKAGE_REQUIRED_FILE: ${file}`);
  }
  const payload = path.join(root, d.projectPayloadDirectory);
  for (const file of [files.index, files.pitfalls, files.shortExperience]) {
    const stat = await lstat(path.join(payload, file));
    if (!stat.isFile() || stat.size === 0) throw new Error(`PACKAGE_PAYLOAD_INCOMPLETE: ${file}`);
  }
  if (!(await lstat(path.join(payload, files.specialDirectory))).isDirectory()) throw new Error('PACKAGE_SPECIAL_DIRECTORY_MISSING');
  const version = await readFile(path.join(root, files.version), 'utf8');
  const baseline = await readFile(path.join(payload, files.index), 'utf8');
  if (!version.includes(`${d.versionLabels.methodology}\x60${manifest.methodologyVersion}\x60`) || !baseline.includes(`${d.versionLabels.baseline}\x60${manifest.baselineVersion}\x60`)) throw new Error('PACKAGE_VERSION_MISMATCH');
  if (manifest.seriesSeedFile !== undefined) {
    if (manifest.seriesSeedFile !== 'assets/series/seed.aqf') throw new Error('SEED_PATH_INVALID');
    validateSeriesSeed(JSON.parse(await readFile(path.join(root, manifest.seriesSeedFile), 'utf8')), manifest.methodId);
  }
  return manifest;
}
