// Копирует модульную сборку three.js из node_modules в vendor/.
// Сборка состоит из двух файлов: three.module.js импортирует ./three.core.js.
// Минифицированных версий в пакете 0.188.0 нет, поэтому копируется обычная.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = path.join(root, 'node_modules/three');
const out = path.join(root, 'vendor');
const files = [
  ['build/three.module.js', 'three.module.js'],
  ['build/three.core.js', 'three.core.js'],
  ['LICENSE', 'three.LICENSE.txt'],
];

mkdirSync(out, { recursive: true });
for (const [from, to] of files) copyFileSync(path.join(pkg, from), path.join(out, to));

// Каждый относительный импорт скопированных модулей обязан лежать рядом.
const names = new Set(files.map(([, to]) => to));
for (const name of names) {
  if (!name.endsWith('.js')) continue;
  const src = readFileSync(path.join(out, name), 'utf8');
  for (const m of src.matchAll(/^(?:import|export)[^;]*?from\s*['"]([^'"]+)['"]/gm)) {
    if (!names.has(m[1].replace('./', ''))) throw new Error(`${name} импортирует ${m[1]}, которого нет в vendor/`);
  }
}
const { version } = JSON.parse(readFileSync(path.join(pkg, 'package.json'), 'utf8'));
writeFileSync(path.join(out, 'VERSION'), `three ${version}\n`);
console.log(`vendor: three ${version} → ${[...names].join(', ')}`);
