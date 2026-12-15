// The figures that step out of their prints (data/variants.ts 'pics': 'step'; scripts/pictures.ts lays them). For each
// photograph: the part of it above the print's new top edge (its CUT, and a sliver more, laid over the print's own top
// to hide the seam), keeping only the figure, from its mask (tools/pictures/mask.swift), and, where the picture's
// light should come out with her (KEY: the stage's beams), the light too: a lit point kept as much as it is bright, its
// colour raised so that over the black stone it is as bright as it was. FADE: where the photograph's own top edge cuts
// a figure (the flame), it goes out over that much of it rather than ending in a line; SIDES, the same for the light at
// the photograph's sides.
//   node tools/pictures/step.mjs <mask-dir>   (writes public/media/step/<name>-step.webp)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const STEPS = {
  'gallery-22-teal-singer': { cut: 0.36, key: [48, 175], sides: 0.07 },
  'gallery-09-singer': { cut: 0.31 },
  'gallery-21-flame-bar': { cut: 0.25, fade: 0.06 },
  'gallery-19-red-arches': { cut: 0.3, fade: 0.03 },
};
const SLIVER = 0.015; // (scripts/pictures.ts lays the cut-out from the print's old top: this much of it over the print)

const masks = process.argv[2];
if (!masks) { console.log('usage: node tools/pictures/step.mjs <mask-dir>'); process.exit(1); }
mkdirSync('public/media/step', { recursive: true });
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
for (const [name, o] of Object.entries(STEPS)) {
  const src = sharp(`public/media/${name}.webp`).removeAlpha();
  const { width: w, height: h } = await src.metadata();
  const top = Math.round(h * (o.cut + SLIVER));
  const { data: rgb } = await src.extract({ left: 0, top: 0, width: w, height: top }).raw().toBuffer({ resolveWithObject: true });
  const { data: m } = await sharp(`${masks}/${name}-mask.png`).resize(w, h, { fit: 'fill' }).greyscale()
    .extract({ left: 0, top: 0, width: w, height: top }).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(w * top * 4);
  for (let y = 0; y < top; y++) {
    const fade = o.fade ? ss(0, o.fade * h, y) : 1;
    for (let x = 0; x < w; x++) {
      const i = y * w + x, p = i * 3, q = i * 4;
      let r = rgb[p], g = rgb[p + 1], b = rgb[p + 2];
      const fig = m[i] / 255;
      let a = fig;
      // (the light only above the print's new edge: over the sliver laid on the print, which shows that light itself,
      // it would be drawn twice; there only the figure crosses the edge)
      if (o.key && y < h * o.cut) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        // (and going out towards the photograph's sides, which would otherwise cut a beam in a straight line)
        const k = Math.pow(ss(o.key[0], o.key[1], lum), 0.85) * (o.sides ? ss(0, o.sides * w, x) * ss(0, o.sides * w, w - 1 - x) : 1);
        if (k > a) { const s = Math.min(255 / Math.max(r, g, b, 1), 1 / Math.max(k, 0.02)); r *= s; g *= s; b *= s; a = k; }
      }
      a *= fade;
      out[q] = Math.round(Math.min(255, r)); out[q + 1] = Math.round(Math.min(255, g)); out[q + 2] = Math.round(Math.min(255, b)); out[q + 3] = Math.round(a * 255);
    }
  }
  const file = `public/media/step/${name}-step.webp`;
  await sharp(out, { raw: { width: w, height: top, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, effort: 5 }).toFile(file);
  console.log(file, w, 'x', top);
}
