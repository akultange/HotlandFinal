// A drawing of the site comes to life: public/media/ink-NAME.mp4, over ink-NAME.webp, which is its first picture.
//   node tools/ink/move.mjs NAME [NAME ...] [--out FOLDER]
// How each of them moves is in moves.mjs. Its parts (the smoke, the lamp, the figure) are cut out of the drawing along their own strokes,
// what is behind them is drawn anew without them, and twelve times a second the parts are laid back a little further on. The end of the round
// meets its beginning. Drawn again (ink.mjs), a drawing that moves has to be moved again.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { MOVES } from './moves.mjs';
import { film, ink, media, words, work } from './program.mjs';

const RATE = 12;
const QUALITY = 0.5;
/** What the white of the paper is given besides its own faint warmth, which a film pressed this small would lose. */
const WARMTH = [2, 0, -4];
/** Between the places a movement is worked out for, in points; from one to the next it runs straight. */
const STEP = 8;

const drawings = JSON.parse(readFileSync(new URL('settings.json', import.meta.url), 'utf8'));
const { plain, options } = words(process.argv.slice(2), {});
if (!plain.length) throw new Error('node tools/ink/move.mjs NAME [NAME ...] [--out FOLDER]');

const within = (index, ranges) => ranges.some(([first, last]) => index >= first && index <= last);
const pixels = (picture) => picture.ensureAlpha().raw().toBuffer();

/** The drawing with other strokes than it has, in the colours the program leaves it in. Drawn once: kept until its settings change. */
async function drawn(name, called, strokes) {
  const from = drawings[name];
  const book = `${work}${name}-${called}.json`;
  const png = `${work}${name}-${called}.png`;
  const settings = JSON.stringify({ [name]: { ...from, draw: strokes } });
  if (!existsSync(png) || !existsSync(book) || readFileSync(book, 'utf8') !== settings) {
    mkdirSync(`${work}photos`, { recursive: true });
    const photo = `${work}photos/${name}.png`;
    if (!existsSync(photo))
      await sharp(media + from.from)
        .rotate()
        .flatten({ background: '#050505' })
        .png()
        .toFile(photo);
    rmSync(png, { force: true });
    writeFileSync(book, settings);
    ink(photo, png, '--name', name, '--settings', book, '--vis', `${work}seen`, 'ss=3');
  }
  return pixels(sharp(png));
}

/** The line through a stroke's points, straight or bent as the program bends it (openCurve in src/look.swift). */
function through(points, bent, closed) {
  const say = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const { length } = points;
  const point = (i) => points[closed ? (i + length) % length : Math.min(length - 1, Math.max(0, i))];
  const next = (_, i) => {
    const [a, b, c, d] = [point(i - 1), point(i), point(i + 1), point(i + 2)];
    if (!bent) return `L${say(c)}`;
    const [out, back] = [b.map((v, k) => v + (c[k] - a[k]) / 6), c.map((v, k) => v - (d[k] - b[k]) / 6)];
    return `C${say(out)} ${say(back)} ${say(c)}`;
  };
  return `M${say(points[0])}${points
    .slice(closed ? 0 : 1)
    .map(next)
    .join('')}${closed ? 'Z' : ''}`;
}

/** Where strokes lie, as a picture's fourth channel would have it. A stroke's "w" is to either side of its line. */
function outline(strokes, width, height) {
  const shapes = strokes.map(({ p, w = 0.003, fill, round = fill ? 0 : 1 }) => {
    const line = through(
      p.map(([x, y]) => [x * width, y * height]),
      round,
      fill,
    );
    return fill
      ? `<path d="${line}" stroke-width="1.5"/>`
      : `<path d="${line}" fill="none" stroke-width="${2 * w * width + 3}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <g fill="#fff" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${shapes.join('')}</g></svg>`;
  return sharp(Buffer.from(svg)).ensureAlpha().extractChannel(3).raw().toBuffer();
}

/** The part of the page a layer can come to, in points of the film: where its strokes lie, and a little round them. */
function reach(mask, [width, height], [wide, high]) {
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (mask[y * width + x]) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = y;
      }
  const [across, down] = [wide / width, high / height];
  const room = wide * 0.05;
  return [
    Math.max(0, Math.floor(left * across - room)),
    Math.max(0, Math.floor(top * down - room)),
    Math.min(wide, Math.ceil(right * across + room)),
    Math.min(high, Math.ceil(bottom * down + room)),
  ];
}

const between = (a, b, c, d, h, v) => (a * (1 - h) + b * h) * (1 - v) + (c * (1 - h) + d * h) * v;

/** Lays a layer over the page, each point of it taken from where the movement brings it. */
function lay(page, { layer, mask, room }, [width, height], [wide, high], move, u) {
  const across = Math.ceil(wide / STEP) + 1;
  const down = Math.ceil(high / STEP) + 1;
  const [ox, oy] = [new Float32Array(across * down), new Float32Array(across * down)];
  if (move)
    for (let i = 0; i < ox.length; i++) {
      const [x, y] = [((i % across) * STEP) / wide, (Math.floor(i / across) * STEP) / high];
      const [now, first] = [move(x, y, u), move(x, y, 0)];
      ox[i] = (now[0] - first[0]) * width;
      oy[i] = (now[1] - first[1]) * height;
    }
  const near = [0, 1, width, width + 1];
  const share = new Float32Array(4);
  const [left, top, right, bottom] = room ?? [0, 0, wide, high];
  for (let y = top; y < bottom; y++)
    for (let x = left; x < right; x++) {
      const [h, v] = [(x % STEP) / STEP, (y % STEP) / STEP];
      const n = Math.floor(y / STEP) * across + Math.floor(x / STEP);
      const below = n + across;
      const sx = ((x + 0.5) * width) / wide - 0.5 - between(ox[n], ox[n + 1], ox[below], ox[below + 1], h, v);
      const sy = ((y + 0.5) * height) / high - 0.5 - between(oy[n], oy[n + 1], oy[below], oy[below + 1], h, v);
      const [ax, ay] = [Math.min(width - 1.01, Math.max(0, sx)), Math.min(height - 1.01, Math.max(0, sy))];
      const [fx, fy] = [ax % 1, ay % 1];
      const at = Math.floor(ay) * width + Math.floor(ax);
      share[0] = (1 - fx) * (1 - fy);
      share[1] = fx * (1 - fy);
      share[2] = (1 - fx) * fy;
      share[3] = fx * fy;
      if (mask) for (let k = 0; k < 4; k++) share[k] *= mask[at + near[k]] / 255;
      const cover = share[0] + share[1] + share[2] + share[3];
      if (!cover) continue;
      const to = (y * wide + x) * 3;
      for (let c = 0; c < 3; c++) {
        let ink = page[to + c] * (1 - cover);
        for (let k = 0; k < 4; k++) ink += share[k] * layer[(at + near[k]) * 4 + c];
        page[to + c] = ink;
      }
    }
}

/** Lays what is drawn for one moment only (SVG, in points of the film) over the page. */
async function strew(page, inside, [wide, high]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}">${inside}</svg>`;
  const data = await pixels(sharp(Buffer.from(svg)));
  for (let i = 0; i < wide * high; i++) {
    const cover = data[i * 4 + 3] / 255;
    if (cover) for (let k = 0; k < 3; k++) page[i * 3 + k] = page[i * 3 + k] * (1 - cover) + data[i * 4 + k] * cover;
  }
}

async function animate(name) {
  const how = MOVES[name];
  if (!how) throw new Error(`moves.mjs has no «${name}»`);
  const { draw } = drawings[name];
  const { width, height } = await sharp(`${media}ink-${name}.webp`).metadata();
  const still = await pixels(sharp(`${media}ink-${name}.webp`));
  const size = [how.width, 2 * Math.round((how.width * height) / width / 2)];
  const apart = how.parts.flatMap(({ shapes }) => shapes);
  const behind = await drawn(
    name,
    'behind',
    draw.filter((_, i) => !within(i, apart)),
  );
  const parts = [];
  for (const part of how.parts) {
    const strokes = draw.filter((_, i) => within(i, part.shapes));
    const mask = await outline(strokes, width, height);
    parts.push({ ...part, strokes, mask, room: reach(mask, [width, height], size) });
  }
  const looks = [];
  for (const [k, { when, instead, strokes }] of (how.looks ?? []).entries()) {
    const isPart = within(instead[0], apart); // or the face is one of the things behind the parts
    const other = draw.flatMap((stroke, i) => {
      if (i === instead[0]) return strokes;
      return within(i, [instead]) || (!isPart && within(i, apart)) ? [] : [stroke];
    });
    looks.push({ when, [isPart ? 'still' : 'behind']: await drawn(name, `look-${k}`, other) });
  }

  const folder = `${work}move-${name}/`;
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const pictures = [];
  const count = Math.round(how.seconds * RATE);
  for (let i = 0; i < count; i++) {
    const u = i / count;
    const page = new Float32Array(size[0] * size[1] * 3);
    const look = looks.find(({ when }) => when.some(([from, to]) => u >= from && u < to));
    lay(page, { layer: look?.behind ?? behind }, [width, height], size, how.behind, u);
    if (how.strewn) await strew(page, how.strewn(u, size), size);
    for (const { strokes, mask, room, move, over } of parts) {
      lay(page, { layer: look?.still ?? still, mask, room }, [width, height], size, move, u);
      if (over) await strew(page, over(u, size, strokes), size);
    }
    pictures.push(`${folder}${String(i).padStart(3, '0')}.png`);
    const warm = Uint8ClampedArray.from(page, (v, k) => v + (WARMTH[k % 3] * page[k - (k % 3) + 1]) / 239);
    const raw = { raw: { width: size[0], height: size[1], channels: 3 } };
    await sharp(warm, raw).png({ compressionLevel: 2 }).toFile(pictures.at(-1));
  }
  const joined = film('join', `${folder}${name}.mp4`, RATE, QUALITY, ...pictures);
  const out = options.out;
  mkdirSync(out || media, { recursive: true });
  const to = resolve(out || media, `ink-${name}.mp4`);
  copyFileSync(`${folder}${name}.mp4`, to);
  console.log(
    `${join(out || 'public/media', `ink-${name}.mp4`)} ${joined}, ${Math.round(statSync(to).size / 1024)} KB`,
  );
  if (!out) rmSync(folder, { recursive: true });
}

for (const name of plain) await animate(name);
