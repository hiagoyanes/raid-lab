import { readdirSync, statSync, readFileSync } from 'node:fs';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const dir = 'apps/web/public/sprites/',
  map = read('packages/data/src/sprites.json');
const files = new Set(readdirSync(dir));
const errors = [];
for (const p of read('packages/data/src/pokemon.json')) {
  if ((p.released || map[p.id]) && !files.has(map[p.id])) errors.push('Missing sprite: ' + p.id);
}
for (const file of files) if (statSync(dir + file).size > 8192) errors.push('Oversize: ' + file);
if (errors.length) throw Error(errors.join('\n'));
console.log('Checked ' + files.size + ' sprites');
