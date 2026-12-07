import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, readFile, writeFile, mkdir, readdir, rename, rm } from 'node:fs/promises';
import { projectPayloadFiles, validateCatalog, validatePackage } from '../lib/catalog-schema.mjs';

const cliRoot = fileURLToPath(new URL('../', import.meta.url));
const defaultOutput = path.join(cliRoot, 'method-sources');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const descriptors = async (methodId = 'project-memory-system') => {
  const methods = validateCatalog(JSON.parse(await readFile(path.join(cliRoot, 'catalog/methods.json'), 'utf8'))).methods.filter(d => d.methodId === methodId && d.enabled);
  if (!methods.length || methods.some(d => d.workflow !== 'project-local' || d.sourceLocation !== 'cli')) throw new Error('SNAPSHOT_METHOD_INVALID');
  if (new Set(methods.map(d => d.sourceSnapshot ?? 'method-sources')).size !== 1) throw new Error('SNAPSHOT_SOURCE_INVALID');
  return methods;
};
const inside = (root, target) => {
  const relative = path.relative(path.resolve(root), path.resolve(target));
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
};
async function safeFile(file) {
  let current = path.resolve(file);
  while (true) {
    if ((await lstat(current)).isSymbolicLink()) throw new Error('SNAPSHOT_LINK_FORBIDDEN');
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  if (!(await lstat(file)).isFile()) throw new Error('SNAPSHOT_FILE_INVALID');
  return readFile(file);
}

function expectedFiles(d, legacy = false) {
  return ['method.json', d.files.agentRules, d.files.version, d.files.initializationPrompt,
    ...projectPayloadFiles(d).map(file => `${d.projectPayloadDirectory}/${file}`), 'LICENSE', 'NOTICE.md',
    ...(d.methodId === 'project-memory-system' && !legacy ? ['assets/series/seed.aqf'] : [])];
}

export async function verifyMemorySources(root = defaultOutput, { allowLegacy = false, methodId = 'project-memory-system' } = {}) {
  const index = JSON.parse(await safeFile(path.join(root, 'snapshot.json')));
  if (index.schemaVersion !== 1 || index.methodId !== methodId || !index.files || Array.isArray(index.files)) throw new Error('SNAPSHOT_INDEX_INVALID');
  const methods = await descriptors(methodId);
  const legacyFiles = methods.flatMap(d => expectedFiles(d, true).map(file => `${d.sourcePackageDirectory}/${file}`)).sort();
  const legacy = methodId === 'project-memory-system' && allowLegacy && JSON.stringify(Object.keys(index.files).sort()) === JSON.stringify(legacyFiles);
  const expected = methods.flatMap(d => expectedFiles(d, legacy).map(file => `${d.sourcePackageDirectory}/${file}`)).sort();
  if (JSON.stringify(Object.keys(index.files).sort()) !== JSON.stringify(expected)) throw new Error('SNAPSHOT_FILE_SET_INVALID');
  const actual = [];
  async function walk(directory, prefix = '') {
    for (const name of await readdir(directory)) {
      const relative = `${prefix}${name}`;
      const file = path.join(directory, name);
      const stat = await lstat(file);
      if (stat.isSymbolicLink()) throw new Error('SNAPSHOT_LINK_FORBIDDEN');
      if (stat.isDirectory()) await walk(file, `${relative}/`);
      else if (relative !== 'snapshot.json') actual.push(relative);
    }
  }
  await walk(root);
  if (JSON.stringify(actual.sort()) !== JSON.stringify(expected)) throw new Error('SNAPSHOT_UNEXPECTED_FILES');
  for (const file of expected) if (digest(await safeFile(path.join(root, file))) !== index.files[file]) throw new Error(`SNAPSHOT_HASH_MISMATCH: ${file}`);
  for (const d of methods) {
    const manifest = await validatePackage(path.join(root, d.sourcePackageDirectory), d);
    if (methodId === 'project-memory-system' && (legacy ? Object.hasOwn(manifest, 'seriesSeedFile') : manifest.seriesSeedFile !== 'assets/series/seed.aqf')) throw new Error('SNAPSHOT_SEED_DECLARATION_INVALID');
  }
  return index;
}

export async function stageMemorySources(sourceRoot, outputRoot, { methodId = 'project-memory-system' } = {}) {
  const methods = await descriptors(methodId);
  const source = path.resolve(sourceRoot);
  const target = path.resolve(outputRoot ?? path.join(cliRoot, methods[0].sourceSnapshot ?? 'method-sources'));
  if (inside(source, target) || inside(target, source)) throw new Error('SNAPSHOT_SOURCE_OVERLAP');
  let parent = target;
  while (true) {
    const stat = await lstat(parent).catch(error => { if (error.code === 'ENOENT') return undefined; throw error; });
    if (stat?.isSymbolicLink()) throw new Error('SNAPSHOT_LINK_FORBIDDEN');
    const next = path.dirname(parent);
    if (next === parent) break;
    parent = next;
  }
  // 先读取并验证全部白名单文件，验证失败时不触碰现有快照。
  const contents = new Map();
  for (const d of methods) {
    const directory = d.sourcePackageDirectory.replace(/^\d+_/, '');
    const root = path.join(source, directory);
    await validatePackage(root, d);
    for (const file of expectedFiles(d)) contents.set(`${d.sourcePackageDirectory}/${file}`,
      await safeFile(path.join(['LICENSE', 'NOTICE.md'].includes(file) ? source : root, file)));
  }
  await mkdir(path.dirname(target), { recursive: true });
  const staging = `${target}.staging-${randomUUID()}`;
  const backup = `${target}.backup-${randomUUID()}`;
  let moved = false;
  try {
    for (const [file, content] of contents) {
      await mkdir(path.dirname(path.join(staging, file)), { recursive: true });
      await writeFile(path.join(staging, file), content, { flag: 'wx' });
    }
    await writeFile(path.join(staging, 'snapshot.json'), `${JSON.stringify({ schemaVersion: 1, methodId, files: Object.fromEntries([...contents].map(([file, bytes]) => [file, digest(bytes)])) }, null, 2)}\n`);
    await verifyMemorySources(staging, { methodId });
    const existing = await lstat(target).catch(error => { if (error.code === 'ENOENT') return undefined; throw error; });
    if (existing) {
      // 仅替换可识别且完整的生成快照，不接管同名未知目录。
      await verifyMemorySources(target, { allowLegacy: true, methodId });
      await rename(target, backup); moved = true;
    }
    try { await rename(staging, target); }
    catch (error) { if (moved) await rename(backup, target); throw error; }
    if (moved) await rm(backup, { recursive: true });
  } finally { await rm(staging, { recursive: true, force: true }); }
  return verifyMemorySources(target, { methodId });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [flag, source, methodFlag, methodId, extra] = process.argv.slice(2);
  if (flag !== '--source' || !source || extra || (methodFlag !== undefined && (methodFlag !== '--method' || !methodId))) throw new Error('Usage: node scripts/stage-memory-sources.mjs --source <public root> [--method <methodId>]');
  const result = await stageMemorySources(source, undefined, { methodId: methodId ?? 'project-memory-system' });
  console.log(`Exported ${Object.keys(result.files).length} methodology files; no private source path was recorded.`);
}
