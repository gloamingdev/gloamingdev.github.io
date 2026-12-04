import { readFile, writeFile } from 'node:fs/promises';

const source = new URL('../../palette/palette.json', import.meta.url);
const destination = new URL('../src/data/palette.json', import.meta.url);
const palette = await readFile(source, 'utf8');

if (process.argv.includes('--check')) {
  if (palette !== await readFile(destination, 'utf8')) {
    console.error('Run npm run sync:palette to update the site palette.');
    process.exitCode = 1;
  }
} else {
  await writeFile(destination, palette);
}
