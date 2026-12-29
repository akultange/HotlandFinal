// The photograph behind a drawing, made ready to take its place (src/scripts/alive.ts): public/media/real-NAME.webp, and real-NAME.mp4 where it
// was filmed too. What the page has to know of each goes into src/data/real.json.
// A party's scene is a film alone, the whole of it: real-pty-….mp4, its first picture beside it, and the beginning of the film drawn after it
// (tools/ink/film.mjs), ink-pty-…-in.mp4, for the page begins with that.
//   node tools/ink/real.mjs [NAME ...]        those named, or all of real.json
//   node tools/ink/real.mjs NAME --still      without its film
//   --out FOLDER                              there and not into public/media, to try settings
// The photographs are small, so the part that is shown is enlarged first, by the system itself (real/real.swift: this Mac only, nothing is sent
// anywhere). Then its colours are brought to the site's (real/grade.mjs), and a little grain is laid over it, as film has.
// real.json, all in the photograph's own pixels:
//   from, film   the photograph and its film, in public/media
//   at, sway     for one taken out of a film: the second it stands at; and what of the film goes round after it, slowed down: from which
//                second, up to which (`at` itself, as a rule), and in how many seconds there and back
//   ink          the drawing made of it, public/media/ink-….webp
//   drawn        the part of the photograph the drawing shows: x, y, width, height
//   part         the part that takes its place, a little more of her; for a resident, `back` says how much more, and her eyes stay where they are
//   lips         where her lips are: it is from there that she turns real. Found by the program if it can see her face
//   red          how much of the site's red goes on her lips, 0 to 1: they stay red as the drawing turns real
//   lift         how light that red is where her lips lie in shadow, 0 to 1
//   light        more light on her: 1 is the photograph's own
//   fade         how much of it passes into the page's black at the top, the right, the foot and the left, in shares
//   dusk         where the light leaves her forehead, as it does in the drawing: from where, how far across and up, and how much of it
//   gone         what must not be seen, as another house's name: [x, y, across, up] of each place, passed over in the dark that is round it
//   flake        where a flake of snow has grown to the outline of her hair: the photograph and the whole film are made without it
//   quality      of the film, 0 to 1: 0.5, or 0.62 for a party's; the darker a film is, the more it wants
//   scene        a party's film; of the others only `lips` goes with it: where it turns real from, in shares of the picture
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import sharp from 'sharp';
import { artists } from '../../src/data/artists.ts';
import { film as faces, media, real, words, work } from './program.mjs';
import { cube, grade } from './real/grade.mjs';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const settings = JSON.parse(readFileSync(here('real.json'), 'utf8'));
const book = here('../../src/data/real.json');
const argv = process.argv.slice(2);
const still = argv.includes('--still');
const { plain, options } = words(
  argv.filter((a) => a !== '--still'),
  { out: media },
);
const out = options.out.replace(/\/?$/, '/');
const names = plain.length ? plain : Object.keys(settings);
const temp = `${work}real-${process.pid}/`;
mkdirSync(temp, { recursive: true });
mkdirSync(out, { recursive: true });

/** The size of a resident's picture: her place between the halves of the column (styles/residents.css), 4 by 5, her eyes at 47% of its height. */
const HERS = { w: 1120, h: 1400, eyes: 0.47 };
/** At its foot it closes into black in strokes of the pen, as every picture of the site does (styles/panels.css, .shade): how much of it. */
const FOOT = 0.17;
const round = (v) => Math.round(v * 1e4) / 1e4;
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

/** Which part of the photograph is shown. */
function partOf(name, own) {
  if (own.part) return own.part;
  const { x, eyes, zoom } = artists.find((a) => a.portrait === `ink-${name}`).face;
  const [dx, dy, dw, dh] = own.drawn;
  const w = (own.back * dw) / zoom;
  const h = (w * HERS.h) / HERS.w;
  return [dx + x * dw - w / 2, dy + eyes * dh - HERS.eyes * h, w, h];
}

/** Black beyond the photograph's own sides, and twice its size where it has any; one that is large enough for `wide` is left as it is. */
async function enlarged(from, part, name, wide) {
  const [x, y, w, h] = part.map(Math.round);
  const { width, height } = await sharp(from).metadata();
  if (w * 1.15 >= wide)
    return { picture: await sharp(from).extract({ left: x, top: y, width: w, height: h }).png().toBuffer() };
  const l = Math.max(0, x);
  const t = Math.max(0, y);
  const cut = { left: l, top: t, width: (Math.min(width, x + w) - l) & ~1, height: (Math.min(height, y + h) - t) & ~1 };
  await sharp(from).extract(cut).png().toFile(`${temp}${name}.png`);
  real('double', `${temp}${name}.png`, `${temp}${name}-2.png`);
  const picture = await sharp({ create: { width: w * 2, height: h * 2, channels: 3, background: '#0d0d0d' } })
    .composite([{ input: `${temp}${name}-2.png`, left: (l - x) * 2, top: (t - y) * 2 }])
    .png()
    .toBuffer();
  // how much of its top and sides is the photograph's, in shares
  return { picture, edge: { top: (t - y) / h, left: (l - x) / w, right: (x + w - l - cut.width) / w } };
}

/** The picture without the flake of snow at that place. */
async function flown(picture, at, name) {
  const { width, height } = await sharp(picture).toFile(`${temp}${name}-snow.png`);
  real('flake', `${temp}${name}-snow.png`, `${temp}${name}-gone.png`, at[0] * width, at[1] * height);
  return `${temp}${name}-gone.png`;
}

/** The outline of her lips, in shares of the picture. */
function lipsOf(path) {
  faces('faces', path);
  const { faces: found } = JSON.parse(readFileSync(path.replace(/\.png$/, '.json'), 'utf8'));
  const big = found.sort((a, b) => b.box[3] - a.box[3])[0];
  return big?.outerLips?.length ? big.outerLips : null;
}
/** Her lips as a soft mask: where the drawing has them red, for the two lie exactly one on the other; and how dark and how light they are. */
async function painted(own, name, [x, y, w], at, data, W, H) {
  const k = W / w;
  const box = [own.drawn[0] - x, own.drawn[1] - y, own.drawn[2], own.drawn[3]].map((v) => Math.round(v * k));
  const drawing = await sharp(`${media}ink-${own.ink ?? name}.webp`)
    .resize(box[2], box[3], { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer();
  const red = Buffer.alloc(W * H);
  const reach = [W * 0.115, W * 0.085];
  for (let v = 0; v < box[3]; v++)
    for (let u = 0; u < box[2]; u++) {
      const px = u + box[0];
      const py = v + box[1];
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      if (((px - at[0]) / reach[0]) ** 2 + ((py - at[1]) / reach[1]) ** 2 > 1) continue;
      const i = (v * box[2] + u) * 3;
      if (drawing[i] > 120 && drawing[i + 1] < drawing[i] * 0.55) red[py * W + px] = 255;
    }
  // the light and the line between her lips are not red in the drawing: closed over, and its edge then made soft
  const grey = (buffer, by) =>
    sharp(buffer, { raw: { width: W, height: H, channels: 1 } })
      .blur(by)
      .extractChannel(0)
      .raw()
      .toBuffer();
  const whole = (await grey(red, W * 0.0058)).map((v) => (v > 108 ? 255 : 0));
  const soft = await grey(whole, W * 0.0024);
  const seen = [];
  whole.forEach((v, i) => v && seen.push(0.299 * data[i * 3] + 0.587 * data[i * 3 + 1] + 0.114 * data[i * 3 + 2]));
  seen.sort((a, b) => a - b);
  return { soft, dark: seen[Math.floor(seen.length * 0.04)], light: seen[Math.floor(seen.length * 0.97)] };
}
/** The red of the drawings, from its shade to the light on it. */
const REDS = [
  [0, [30, 5, 6]],
  [0.45, [122, 15, 13]],
  [0.82, [172, 30, 25]],
  [1, [236, 150, 138]],
];
const redAt = (v) => {
  let i = 1;
  while (i < REDS.length - 1 && REDS[i][0] < v) i++;
  const [a, b] = [REDS[i - 1], REDS[i]];
  const t = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0])));
  return a[1].map((c, k) => mix(c, b[1][k], t));
};

/** More light on her, and none on the black behind her. */
const lit = (v, by) => {
  const x = Math.max(0, v - 0.05) / 0.95;
  return Math.min(v, 0.05) + 0.95 * x ** (1 / by);
};

/** How much is left of the picture, 1 to 0: it ends in the page's black where the photograph ends, and at the top on the curve of her head. */
function left(u, v, edge) {
  const bow = (2 * u - 1) ** 2;
  if (!edge) return smooth(0.012 + bow * 0.1, 0.085 + bow * 0.34, v);
  return (
    smooth(edge.top + bow * 0.064, edge.top + 0.075 + bow * 0.16, v) *
    smooth(edge.left, edge.left + 0.1, u) *
    smooth(edge.right, edge.right + 0.1, 1 - u)
  );
}

/** The same for one that stands open on every side. */
const open = (u, v, [top, right, foot, side], dusk) => {
  const by = (width, far) => (width ? smooth(0, 1, far / width) : 1);
  const there = by(top, v) * by(right, 1 - u) * by(foot, 1 - v) * by(side, u);
  if (!dusk) return there;
  const up = Math.max(0, (dusk.at[1] - v) / dusk.far[1]);
  const across = (u - dusk.at[0]) / dusk.far[0];
  return there * (1 - dusk.by * Math.min(1, Math.sqrt(up * up + 0.5 * up * across * across)) ** 2.2);
};

// the same grain every time
let seed = 7;
const chance = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

/** A film is written beside the others first: the system leaves scraps where it writes one. */
function filmed(name, ...how) {
  const said = real(...how.map((word) => (word === 'OUT' ? `${temp}${name}.mp4` : word)));
  copyFileSync(`${temp}${name}.mp4`, `${out}${name}.mp4`);
  return `${said} ${Math.round(statSync(`${out}${name}.mp4`).size / 1024)} KB`.trim();
}
/** A party's scene, the size of the film drawn after it. How long that one runs alone, and then beside the real one: scripts/real.ts. */
const SCENE = [1600, 900];
const BEGINS = 2.5;
async function scene(name, own) {
  const said = filmed(
    `real-${name}`,
    'film',
    media + own.scene,
    'OUT',
    0,
    0,
    1280,
    720,
    ...SCENE,
    `${temp}cube`,
    '-',
    own.quality ?? 0.62,
  );
  real('frame', `${out}real-${name}.mp4`, `${temp}${name}.png`);
  await sharp(`${temp}${name}.png`)
    .webp({ quality: 82, smartSubsample: true, effort: 6 })
    .toFile(`${out}real-${name}.webp`);
  const ink = filmed(`ink-${name}-in`, 'cut', `${media}ink-${name}.mp4`, 'OUT', BEGINS);
  console.log(name, said, 'drawn:', ink);
  const [src, film] = ['webp', 'mp4'].map((type) => `/media/real-${name}.${type}`);
  return { src, film, begins: `/media/ink-${name}-in.mp4`, drawn: [0, 0, 1, 1], lips: own.lips };
}

/** What the page has to know. */
const made = {};
writeFileSync(`${temp}cube`, cube());
for (const name of names) {
  const own = settings[name];
  if (!own) throw new Error(`real.json has no «${name}»`);
  if (own.scene) {
    made[`ink-${name}`] = await scene(name, own);
    continue;
  }
  const part = partOf(name, own);
  const resident = !own.part;
  const from = own.at === undefined ? media + own.from : `${temp}${name}-at.png`;
  if (own.at !== undefined) real('frame', media + own.from, from, own.at);
  const W = own.wide ?? HERS.w;
  const H = Math.round((W * part[3]) / part[2]);
  const { picture, edge } = await enlarged(from, part, name, W);
  const flake = own.flake && [0, 1].map((i) => (own.flake[i] - part[i]) / part[i + 2]);
  const { data } = await sharp(flake ? await flown(picture, flake, name) : picture)
    .resize(W, H, { kernel: 'lanczos3', fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  await sharp(data, { raw: { width: W, height: H, channels: 3 } })
    .png()
    .toFile(`${temp}${name}-w.png`);

  const lips = own.lips ? null : lipsOf(`${temp}${name}-w.png`);
  if (!lips && !own.lips) throw new Error(`${name}: no face found; say where her lips are`);
  const [x, y, w, h] = part.map(Math.round);
  const across = (i) => lips.map((p) => p[i]);
  const middle = own.lips
    ? [(own.lips[0] - x) / w, (own.lips[1] - y) / h]
    : [0, 1].map((i) => (Math.min(...across(i)) + Math.max(...across(i))) / 2 / [W, H][i]);
  const paint = own.red ? await painted(own, name, [x, y, w, h], [middle[0] * W, middle[1] * H], data, W, H) : null;
  /** How much of it stands at a point, in shares; the rest is the page's black. */
  const stands = (u, v) => (own.fade ? open(u, v, own.fade, own.dusk) : left(u, v, resident ? edge : null));
  const done = Buffer.alloc(W * H * 3);
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const i = (py * W + px) * 3;
      let c = [data[i], data[i + 1], data[i + 2]];
      for (const [gx, gy, across, up] of own.gone ?? []) {
        const far = Math.hypot((x + (px / W) * w - gx) / across, (y + (py / H) * h - gy) / up);
        c = c.map((p) => mix(Math.min(p, 13), p, smooth(0.8, 1.15, far)));
      }
      if (paint) {
        const m = (paint.soft[py * W + px] / 255) * own.red;
        if (m > 0.004) {
          const seen = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
          const red = redAt(mix(own.lift ?? 0, 1, (seen - paint.dark) / Math.max(20, paint.light - paint.dark)));
          // her teeth, and the light on her lips, stay as they were
          const on = m * (1 - 0.85 * smooth(paint.light * 0.98, paint.light * 1.22, seen));
          c = c.map((p, k) => mix(p, red[k], on));
        }
      }
      c = grade(...c.map((p) => (own.light ? lit(p / 255, own.light) : p / 255)));
      const light = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
      // grain: none in the black, most in the middle
      const grain = (chance() + chance() + chance() - 1.5) * 0.062 * smooth(0.02, 0.2, light) * (1.15 - light * 0.7);
      const there = stands(px / W, py / H);
      for (let k = 0; k < 3; k++)
        done[i + k] = Math.round(255 * Math.min(1, Math.max(5 / 255, mix(5 / 255, c[k] + grain, there))));
    }
  const over = [];
  if (resident) {
    const h = Math.round(H * FOOT * 0.62);
    const strokes = await sharp(here('../../public/img/ink/shade.svg'), { density: 144 })
      .resize({ height: h })
      .png()
      .toBuffer();
    const { width } = await sharp(strokes).metadata();
    const solid = Math.round(H * FOOT * 0.38);
    for (let at = 0; at < W; at += width)
      over.push({
        input: await sharp(strokes)
          .extract({ left: 0, top: 0, width: Math.min(width, W - at), height: h })
          .toBuffer(),
        left: at,
        top: H - solid - h,
      });
    over.push({
      input: { create: { width: W, height: solid, channels: 3, background: '#050505' } },
      left: 0,
      top: H - solid,
    });
  }
  const saved = await sharp(done, { raw: { width: W, height: H, channels: 3 } })
    .composite(over)
    .webp({ quality: 82, smartSubsample: true, effort: 6 })
    .toFile(`${out}real-${name}.webp`);
  const page = {
    src: `/media/real-${name}.webp`,
    drawn: [(own.drawn[0] - x) / w, (own.drawn[1] - y) / h, own.drawn[2] / w, own.drawn[3] / h].map(round),
    lips: middle.map(round),
  };
  let film = '';
  if (own.film || own.sway) {
    page.film = `/media/real-${name}.mp4`;
    if (!still) {
      // the film's own picture is another size
      const { width } = await sharp(from).metadata();
      const k = own.sway ? 1 : (own.filmWide ?? 720) / width;
      const f = part.map((v) => Math.round((v * k) / 2) * 2);
      const fw = own.sway ? f[2] : 704;
      const fh = Math.round((fw * H) / W / 2) * 2;
      const mask = Buffer.from(
        Array.from({ length: fw * fh }, (_, i) => Math.round(255 * stands((i % fw) / fw, Math.floor(i / fw) / fh))),
      );
      await sharp(mask, { raw: { width: fw, height: fh, channels: 1 } })
        .png()
        .toFile(`${temp}${name}-mask.png`);
      const how = [...f, fw, fh, `${temp}cube`, `${temp}${name}-mask.png`, own.quality ?? 0.5];
      film = own.sway
        ? filmed(`real-${name}`, 'sway', media + own.from, 'OUT', ...how, ...own.sway)
        : filmed(`real-${name}`, 'film', media + own.film, 'OUT', ...how, ...(flake ?? []));
    }
  }
  made[own.ink ? `ink-${own.ink}` : `ink-${name}`] = page;
  console.log(name, `${saved.width}x${saved.height} ${Math.round(saved.size / 1024)} KB`, JSON.stringify(page), film);
}
// (read again just before: several of these may be at work side by side)
if (out === media) {
  const known = { ...JSON.parse(readFileSync(book, 'utf8')), ...made };
  const all = JSON.stringify(Object.fromEntries(Object.entries(known).sort()));
  writeFileSync(book, await format(all, { ...(await resolveConfig(book)), parser: 'json' }));
}
rmSync(temp, { recursive: true, force: true });
