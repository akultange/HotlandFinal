// A film becomes one in the site's ink, drawn picture by picture, eight a second: public/media/ink-NAME.mp4, and its first picture beside it,
// ink-NAME.webp, for where films don't play.
//   node tools/ink/film.mjs film.mp4 NAME [--from 0] [--dur 5] [key=value ...]    a new one
//   node tools/ink/film.mjs NAME [NAME ...] [key=value ...]                       one the site has, drawn again as films.json says
//   --out FOLDER                                                                  there and not into public/media, to try settings
// The press (film/press.js) draws in a browser out of sight, on the graphics card. Before that the film's faces and light are worked out,
// once (film/track.js): what was found is kept in film/tracks/, and looked for again if the film changes.
// What can be set is listed at the head of film/press.js. A film in films.json has, besides:
//   film        its file in public/media
//   from, dur   the part of it that is drawn, in seconds; all of it, if they are not there
//   back        true: from its end it plays backwards to the beginning, and so goes round without a jump
//   behind      "red": what is paper turns red, but for the people
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { basename, join, parse, resolve } from 'node:path';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { openBrowser } from '../pictures/browser.mjs';
import { LOOK } from './film/press.js';
import { RATE } from './film/track.js';
import { film as program, media, save, words, work } from './program.mjs';

/** One frame in so many is drawn. */
const EVERY = 3;
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const films = JSON.parse(readFileSync(here('films.json'), 'utf8'));
const { plain, settings, options } = words(process.argv.slice(2), {});
const { out = '', ...part } = options;
if (!plain.length || (!out && 'out' in options))
  throw new Error('node tools/ink/film.mjs film.mp4 NAME [--from 0] [--dur 5] [--out FOLDER] [key=value ...]');

/** What the command line sets, as films.json would have it. */
const said = [...Object.entries(part), ...settings.map((setting) => /^(\w+)=(.*)$/s.exec(setting).slice(1))];
const given = Object.fromEntries(
  said.map(([key, value]) => {
    try {
      return [key, JSON.parse(value)];
    } catch {
      return [key, value];
    }
  }),
);
const isNew = existsSync(plain[0]);
const list = isNew
  ? [{ name: plain[1], ...films[plain[1]], film: plain[0], ...given }]
  : plain.map((name) => {
      if (!films[name]) throw new Error(`films.json has no «${name}»`);
      return { name, ...films[name], film: media + films[name].film, ...given };
    });

/** Gives the browser the scripts of its page, and the film, which it asks for in parts. */
function serve(film) {
  const files = { '/film': film };
  for (const script of ['page.js', 'press.js', 'track.js']) files[`/${script}`] = here(`film/${script}`);
  const server = createServer(({ url, headers }, answer) => {
    const file = files[url];
    if (!file) return answer.writeHead(url === '/' ? 200 : 404, { 'content-type': 'text/html' }).end();
    const { size } = statSync(file);
    const [range, first, last] = /^bytes=(\d+)-(\d*)$/.exec(headers.range) ?? [];
    const [start, end] = [Number(first ?? 0), Number(last || size - 1)];
    answer.writeHead(range ? 206 : 200, {
      'content-type': url === '/film' ? 'video/mp4' : 'text/javascript',
      'content-length': end - start + 1,
      ...(range && { 'content-range': `bytes ${start}-${end}/${size}` }),
    });
    pipeline(createReadStream(file, { start, end }), answer, () => {}); // a part it no longer wants is let go
  });
  return new Promise((ready) => server.listen(0, '127.0.0.1', () => ready(server)));
}

/** In a drawing, what is paper outside the people turns red, the greys at its edges with it. */
async function redden(drawing, people) {
  const { data, info } = await sharp(drawing).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const mask = await sharp(people)
    .resize(width, height, { fit: 'fill' })
    .blur(1.4)
    .toColourspace('b-w')
    .raw()
    .toBuffer();
  for (let i = 0; i < mask.length; i++) {
    const person = Math.min(1, Math.max(0, (mask[i] / 255 - 0.47) / 0.06));
    const [r, g] = [data[i * 3], data[i * 3 + 1]];
    if (person === 1 || (r > 60 && g < 40)) continue; // red as it is
    const paper = Math.min(1, Math.max(0, (g - 22) / 217));
    const red = [5 + 222 * paper, 5 + 17 * paper, 5 + 6 * paper];
    red.forEach((value, k) => (data[i * 3 + k] = Math.round(value + (data[i * 3 + k] - value) * person)));
  }
  await sharp(data, { raw: { width, height, channels: 3 } })
    .png()
    .toFile(drawing);
}

/** Draws one film: its pictures in the browser, one after another, then the film they make. */
async function draw(browser, { name, film, from = 0, dur = Infinity, back, behind, ...look }) {
  if (!name) throw new Error('The film needs a name: node tools/ink/film.mjs film.mp4 NAME');
  for (const [key, value] of Object.entries(look))
    if (typeof value !== typeof LOOK[key] && !(key === 'lips' && typeof value === 'boolean'))
      throw new Error(`${name}: ${key}=${value} cannot be set, see the head of tools/ink/film/press.js`);
  const folder = `${work}film-${name}/`;
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const server = await serve(film);
  const tab = await browser.newPage();
  await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  const page = await tab.evaluateHandle(() => import('/page.js'));
  const long = await page.evaluate((press) => press.open());

  const frames = [];
  for (let i = Math.round(from * RATE); i < Math.floor(Math.min(long, from + dur) * RATE); i += EVERY) frames.push(i);
  if (!frames.length) throw new Error(`${name}: the film is ${long.toFixed(1)} seconds long, there is nothing to draw`);
  /** Frames as files: as they are ('look', jpg) or drawn ('draw', png). */
  const take = async (how, which, kind) => {
    const files = [];
    for (const frame of which) {
      const picture = await page.evaluate((press, [how, frame]) => press[how](frame), [how, frame]);
      files.push(`${folder}${frame}.${kind}`);
      writeFileSync(files.at(-1), picture, 'base64');
    }
    return files;
  };

  /** The film's faces and light: as they are kept, if they are of this film and of all that is drawn, or worked out. */
  const trackOf = async () => {
    const file = `${here('film/tracks/')}${parse(film).name}.json`;
    const mark = createHash('sha256').update(readFileSync(film)).digest('hex').slice(0, 12);
    const [first, last] = [frames[0], frames.at(-1)];
    if (existsSync(file)) {
      const kept = JSON.parse(readFileSync(file, 'utf8'));
      if (kept.film === mark && kept.keys[0].t <= first / RATE && kept.keys.at(-1).t > last / RATE - 0.1) return kept;
    }
    console.log(`${name}: its faces and light, about half a minute`);
    // a second more on either side: the light of a moment is evened out over those round it
    const all = [];
    const end = Math.min(last + RATE, Math.floor(long * RATE - 0.2)); // the film's last frame may be cut short
    for (let i = Math.max(0, first - RATE); i < end; i++) all.push(i);
    const photographs = await take('look', all, 'jpg');
    program('faces', ...photographs);
    const found = photographs.map((photo) => JSON.parse(readFileSync(photo.replace(/jpg$/, 'json'), 'utf8')));
    const track = { film: mark, ...(await page.evaluate((press, of) => press.track(...of), [all, found])) };
    mkdirSync(here('film/tracks'), { recursive: true });
    writeFileSync(file, `${JSON.stringify(track)}\n`);
    return track;
  };
  await page.evaluate((press, by) => press.prepare(...by), [look, await trackOf()]);
  const drawings = await take('draw', frames, 'png');
  if (behind === 'red') {
    const photographs = await take('look', frames, 'jpg');
    program('people', ...photographs);
    for (const [i, photo] of photographs.entries()) await redden(drawings[i], photo.replace(/\.jpg$/, '-people.png'));
  }
  await tab.close();
  server.close();

  const played = back ? [...drawings, ...drawings.slice(1, -1).reverse()] : drawings;
  const joined = program('join', `${folder}${name}.mp4`, RATE / EVERY, 0.35, ...played);
  mkdirSync(out || media, { recursive: true });
  const to = resolve(out || media, `ink-${name}`);
  const told = join(out || 'public/media', `ink-${name}`);
  console.log(`${told}.webp`, await save(drawings[0], `${to}.webp`));
  copyFileSync(`${folder}${name}.mp4`, `${to}.mp4`);
  console.log(`${told}.mp4 ${joined}, ${Math.round(statSync(`${to}.mp4`).size / 1024)} KB`);
  rmSync(folder, { recursive: true });
}

const browser = await openBrowser();
try {
  for (const one of list) await draw(browser, one);
} finally {
  await browser.close();
}
if (isNew) {
  const { name, film, ...rest } = list[0];
  const line = JSON.stringify({ [name]: { film: basename(film), ...rest } }, null, 1).replace(/\n\s*/g, ' ');
  console.log(
    'To have it drawn again by its name, put the film into public/media, and this into tools/ink/films.json:',
  );
  console.log(` ${line.slice(1, -2)}`);
}
