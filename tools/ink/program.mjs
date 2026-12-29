// The programs the drawings are made with (Swift): that for pictures (src/), that for films (film/), and that for the photographs behind the
// drawings (real/). Each is compiled when it is first
// needed and again when its source changes, and kept with the packages. Needs a Mac with Xcode or its command line tools. They find the faces
// in a picture themselves, on this machine; nothing is sent anywhere.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
export const work = here('../../node_modules/.cache/ink/');
export const media = here('../../public/media/');

function run(command, args) {
  const done = spawnSync(command, args.map(String), { encoding: 'utf8' });
  if (done.status !== 0) throw new Error(done.stderr || String(done.error));
  return done.stdout.trim();
}

/** A program made of a folder's sources, to be run by its words. */
function program(name, source) {
  let compiled = '';
  return (...args) => {
    if (!compiled) {
      const files = readdirSync(source).filter((f) => f.endsWith('.swift'));
      const hash = createHash('sha256');
      for (const f of files) hash.update(readFileSync(source + f));
      compiled = `${work}${name}-${hash.digest('hex').slice(0, 12)}`;
      if (!existsSync(compiled)) {
        mkdirSync(work, { recursive: true });
        console.log(`compiling the ${name} program, half a minute`);
        run('swiftc', ['-Ounchecked', '-swift-version', '5', '-o', compiled, ...files.map((f) => source + f)]);
      }
    }
    return run(compiled, args);
  };
}
/** Runs the ink program (its own words: the head of src/main.swift). */
export const ink = program('ink', here('src/'));
/** Runs the film program (its own words: the head of film/film.swift). */
export const film = program('film', here('film/'));
/** Runs the program for real pictures (its own words: the head of real/real.swift). */
export const real = program('real', here('real/'));

/** What the command line says: the plain words in their order, the --options, and the program's own settings (key=value). */
export function words(argv, options) {
  const plain = [];
  const settings = [];
  const left = [...argv];
  while (left.length) {
    const a = left.shift();
    if (a.startsWith('--')) options[a.slice(2)] = left.shift();
    else if (/^\w+=/.test(a)) settings.push(a);
    else plain.push(a);
  }
  return { plain, settings, options };
}

// The site's five inks, and between any two of them a fixed number of steps: flat colour stays exact, and the file small.
const INK = [5, 5, 5];
const PAPER = [242, 239, 234];
const RED = [227, 22, 11];
const LIT = [255, 43, 24];
const DEEP = [143, 11, 7];
const STEPS = 8;
const pairs = [
  [INK, PAPER],
  [INK, RED],
  [INK, DEEP],
  [INK, LIT],
  [RED, PAPER],
  [RED, DEEP],
  [RED, LIT],
  [LIT, PAPER],
  [DEEP, PAPER],
];
const near = new Map();
function settle(r, g, b) {
  const key = (r << 16) | (g << 8) | b;
  if (near.has(key)) return near.get(key);
  let best = Infinity;
  let hit = INK;
  for (const [p, q] of pairs) {
    const d = q.map((v, i) => v - p[i]);
    const along = ((r - p[0]) * d[0] + (g - p[1]) * d[1] + (b - p[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
    const step = Math.round(Math.max(0, Math.min(1, along)) * STEPS) / STEPS;
    const c = d.map((v, i) => Math.round(p[i] + v * step));
    const off = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
    if (off < best) {
      best = off;
      hit = c;
    }
  }
  near.set(key, hit);
  return hit;
}

/** A drawing as the program leaves it (PNG), saved for the site. */
export async function save(png, webp) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) data.set(settle(data[i], data[i + 1], data[i + 2]), i);
  const done = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(webp);
  return `${done.width}x${done.height} ${Math.round(done.size / 1024)} KB`;
}
