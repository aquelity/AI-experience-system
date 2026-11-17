import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCatalog, validatePackage } from '../lib/catalog-schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cliRoot = path.resolve(here, '..');
const repoRoot = path.resolve(cliRoot, '..');
const targetMethodsRoot = path.resolve(cliRoot, 'assets', 'methods');

const catalog = validateCatalog(JSON.parse(await readFile(path.join(cliRoot, 'catalog', 'methods.json'), 'utf8')));
// Validate every enabled source before writing any bundled content.
for (const d of catalog.methods.filter(d => d.enabled)) await validatePackage(path.join(repoRoot, d.sourcePackageDirectory), d);
await mkdir(targetMethodsRoot, { recursive: true });
for (const d of catalog.methods.filter(d => d.enabled)) {
  await cp(path.join(repoRoot, d.sourcePackageDirectory), path.join(targetMethodsRoot, d.packageDirectory), { recursive: true });
}
await cp(path.join(repoRoot, 'LICENSE'), path.join(targetMethodsRoot, 'LICENSE'));
await cp(path.join(repoRoot, 'NOTICE.md'), path.join(targetMethodsRoot, 'NOTICE.md'));
await writeFile(path.join(targetMethodsRoot, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
console.log('Generated methodology assets from the shared language catalog.');
