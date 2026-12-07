import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCatalog, validatePackage } from '../lib/catalog-schema.mjs';
import { verifyMemorySources } from './stage-memory-sources.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cliRoot = path.resolve(here, '..');
const repoRoot = path.resolve(cliRoot, '..');
const targetMethodsRoot = path.resolve(cliRoot, 'assets', 'methods');

const catalog = validateCatalog(JSON.parse(await readFile(path.join(cliRoot, 'catalog', 'methods.json'), 'utf8')));
const sourceRoot = d => path.join(d.sourceLocation === 'cli' ? path.join(cliRoot, d.sourceSnapshot ?? 'method-sources') : repoRoot, d.sourcePackageDirectory);
for (const methodId of new Set(catalog.methods.filter(d => d.enabled && d.sourceLocation === 'cli').map(d => d.methodId))) {
  const d = catalog.methods.find(d => d.methodId === methodId && d.enabled);
  await verifyMemorySources(path.join(cliRoot, d.sourceSnapshot ?? 'method-sources'), { methodId });
}
// Validate every enabled source before writing any bundled content.
for (const d of catalog.methods.filter(d => d.enabled)) await validatePackage(sourceRoot(d), d);
await mkdir(targetMethodsRoot, { recursive: true });
for (const d of catalog.methods.filter(d => d.enabled)) {
  const target = path.join(targetMethodsRoot, d.packageDirectory);
  await cp(sourceRoot(d), target, { recursive: true });
  if (d.sourceLocation !== 'cli') for (const file of ['LICENSE', 'NOTICE.md']) await cp(path.join(repoRoot, file), path.join(target, file));
}
await cp(path.join(repoRoot, 'LICENSE'), path.join(targetMethodsRoot, 'LICENSE'));
await cp(path.join(repoRoot, 'NOTICE.md'), path.join(targetMethodsRoot, 'NOTICE.md'));
await writeFile(path.join(targetMethodsRoot, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
console.log('Generated methodology assets from the shared language catalog.');
