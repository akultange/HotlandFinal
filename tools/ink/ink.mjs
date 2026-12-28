// A photograph becomes a drawing in the site's ink: public/media/ink-NAME.webp.
//   node tools/ink/ink.mjs photo.jpg NAME [key=value ...]    a new one
//   node tools/ink/ink.mjs NAME [NAME ...] [key=value ...]   one the site has, drawn again as settings.json says
// What can be set is listed at the head of src/look.swift.
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ink, media, save, words, work } from './program.mjs';

const book = fileURLToPath(new URL('settings.json', import.meta.url));
const drawings = JSON.parse(readFileSync(book, 'utf8'));
const { plain, settings } = words(process.argv.slice(2), {});
if (!plain.length) throw new Error('node tools/ink/ink.mjs photo.jpg NAME [key=value ...]');

mkdirSync(`${work}photos`, { recursive: true });
/** The part of the photograph that is drawn, as the program is given it. */
async function photograph(file, name, box) {
  const png = `${work}photos/${name}.png`;
  const picture = sharp(file).rotate();
  await (box ? picture.extract(box) : picture).flatten({ background: '#050505' }).png().toFile(png);
  return png;
}

const list = existsSync(plain[0])
  ? [{ name: plain[1], from: plain[0] }]
  : plain.map((name) => {
      const known = drawings[name];
      if (!known) throw new Error(`settings.json has no «${name}»`);
      return { name, from: media + known.from, box: known.box };
    });
for (const { name, from, box } of list) {
  if (!name) throw new Error('The drawing needs a name: node tools/ink/ink.mjs photo.jpg NAME');
  const photo = await photograph(from, name, box);
  const png = `${work}${name}.png`;
  // what was seen in an earlier photograph of this name is forgotten
  for (const seen of [`${name}.json`, `${name}-person.png`]) rmSync(`${work}seen/${seen}`, { force: true });
  console.log(ink(photo, png, '--name', name, '--settings', book, '--vis', `${work}seen`, 'ss=4', ...settings));
  console.log(`public/media/ink-${name}.webp`, await save(png, `${media}ink-${name}.webp`));
}
