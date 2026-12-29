// A photograph becomes a drawing in the site's ink: public/media/ink-NAME.webp.
//   node tools/ink/ink.mjs photo.jpg NAME [key=value ...]    a new one
//   node tools/ink/ink.mjs NAME [NAME ...] [key=value ...]   one the site has, drawn again as settings.json says
// What can be set is listed at the head of src/look.swift. Three more words of settings.json are read here: a drawing made without a photograph
// gives its "size" [width, height] instead of "from"; one made of a film's picture says "at" which second it stands; and "over" names a layer
// of this folder (a picture with clear parts) laid on top of it.
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ink, media, real, save, words, work } from './program.mjs';

const book = fileURLToPath(new URL('settings.json', import.meta.url));
const drawings = JSON.parse(readFileSync(book, 'utf8'));
const { plain, settings } = words(process.argv.slice(2), {});
if (!plain.length) throw new Error('node tools/ink/ink.mjs photo.jpg NAME [key=value ...]');

mkdirSync(`${work}photos`, { recursive: true });
const black = '#050505';
/** The part of the photograph that is drawn, as the program is given it; without a photograph, plain black. */
async function photograph({ name, from, at, box, size }) {
  const png = `${work}photos/${name}.png`;
  if (at !== undefined) real('frame', from, `${work}photos/${name}-at.png`, at);
  const picture = size
    ? sharp({ create: { width: size[0], height: size[1], channels: 3, background: black } })
    : sharp(at === undefined ? from : `${work}photos/${name}-at.png`).rotate();
  await (box ? picture.extract(box) : picture).flatten({ background: black }).png().toFile(png);
  return png;
}

const list = existsSync(plain[0])
  ? [{ name: plain[1], from: plain[0] }]
  : plain.map((name) => {
      const known = drawings[name];
      if (!known) throw new Error(`settings.json has no «${name}»`);
      return { name, from: media + known.from, at: known.at, box: known.box, size: known.size, over: known.over };
    });
for (const drawing of list) {
  const { name, over } = drawing;
  if (!name) throw new Error('The drawing needs a name: node tools/ink/ink.mjs photo.jpg NAME');
  const photo = await photograph(drawing);
  const png = `${work}${name}.png`;
  // what was seen in an earlier photograph of this name is forgotten
  for (const seen of [`${name}.json`, `${name}-person.png`]) rmSync(`${work}seen/${seen}`, { force: true });
  console.log(ink(photo, png, '--name', name, '--settings', book, '--vis', `${work}seen`, 'ss=4', ...settings));
  const whole = over
    ? await sharp(png)
        .composite([{ input: fileURLToPath(new URL(over, import.meta.url)) }])
        .png()
        .toBuffer()
    : png;
  console.log(`public/media/ink-${name}.webp`, await save(whole, `${media}ink-${name}.webp`));
}
