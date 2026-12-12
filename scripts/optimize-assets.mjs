import sharp from 'sharp';
import { readdir, readFile, writeFile, rename } from 'node:fs/promises';
const root = new URL('../apps/web/public/', import.meta.url);
async function save(name, bytes) {
  const target = new URL(name, root),
    temp = new URL(name + '.tmp', root);
  await writeFile(temp, bytes);
  await rename(temp, target);
}
for (const file of await readdir(new URL('sprites/', root))) {
  if (!file.endsWith('.webp')) continue;
  const name = 'sprites/' + file;
  const bytes = await readFile(new URL(name, root));
  const { width } = await sharp(bytes).metadata();
  if (width <= 96 && bytes.length <= 8192) continue;
  const result = await sharp(bytes)
    .resize(96, 96, { fit: 'contain', background: '#00000000' })
    .webp({ quality: 80, effort: 6 })
    .toBuffer();
  if (result.length > 8192) throw Error(name);
  await save(name, result);
}
const svg = await readFile(new URL('favicon.svg', root));
for (const size of [192, 512]) {
  const icon = sharp(svg, { density: 1200 }).resize(size);
  await save('icon-' + size + '.png', await icon.png().toBuffer());
  if (size === 512) await save('maskable.png', await icon.flatten({ background: '#2563eb' }).png().toBuffer());
}
