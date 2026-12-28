// The order a pen lays a drawing's strokes in, for a drawing that is drawn before the guest's eyes (scripts/inkdraw.ts): the moment the pen
// reaches each point, black to white, 400 points across.
//   node tools/ink/order.mjs rule-pouch rule-lounge …     public/media/ink-NAME.webp → public/media/ink-NAME-draw.webp
// Each white stroke grows along itself from its upper end, at one speed of the pen, the upper ones roughly first; red comes after the ink,
// poured from the top of each of its shapes. What is black all the time takes the moment of the stroke nearest to it.
import sharp from 'sharp';

const ACROSS = 400;
const file = (name) => new URL(`../../public/media/ink-${name}`, import.meta.url).pathname.replaceAll('%20', ' ');

/** Marks in `is`, a point at a time, each from its first point down: which mark a point is of, and how far along it the point lies. */
function strokes(is, w, h) {
  const of = new Int32Array(w * h).fill(-1);
  const far = new Float32Array(w * h);
  const marks = [];
  const round = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => [x, y])).filter(([x, y]) => x || y);
  for (let at = 0; at < is.length; at++) {
    if (!is[at] || of[at] >= 0) continue;
    const id = marks.length;
    let length = 0;
    // the nearest first: straight steps and slanting ones, by rings of a quarter of a point
    const rings = [[at]];
    far[at] = 0;
    of[at] = id;
    const done = new Set();
    for (let ring = 0; ring < rings.length; ring++)
      for (const p of rings[ring] ?? []) {
        if (done.has(p)) continue;
        done.add(p);
        length = Math.max(length, far[p]);
        const x = p % w;
        const y = (p - x) / w;
        for (const [dx, dy] of round) {
          const nx = x + dx;
          const ny = y + dy;
          const q = ny * w + nx;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || !is[q]) continue;
          const d = far[p] + (dx && dy ? Math.SQRT2 : 1);
          if (of[q] >= 0 && far[q] <= d) continue;
          of[q] = id;
          far[q] = d;
          (rings[Math.round(d * 4)] ??= []).push(q);
        }
      }
    marks.push({ top: Math.floor(at / w) / h, length });
  }
  return { of, far, marks, longest: Math.max(1, ...marks.map((m) => m.length)) };
}

let seed = 5;
const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

for (const name of process.argv.slice(2)) {
  const { data, info } = await sharp(file(`${name}.webp`))
    .removeAlpha()
    .resize(ACROSS)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels } = info;
  const white = new Uint8Array(w * h);
  const red = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = data.subarray(i * channels, i * channels + 3);
    if (r > 40) (Math.max(g, b) < r * 0.6 ? red : white)[i] = 1;
  }
  const when = new Float32Array(w * h).fill(-1);
  const ink = strokes(white, w, h);
  const starts = ink.marks.map((m) => 0.58 * (0.78 * m.top + 0.22 * chance()));
  let last = 0;
  for (let i = 0; i < w * h; i++)
    if (white[i]) last = Math.max(last, (when[i] = starts[ink.of[i]] + (ink.far[i] / ink.longest) * 0.32));
  for (let i = 0; i < w * h; i++) if (white[i]) when[i] *= 0.78 / last;
  const paint = strokes(red, w, h);
  const pours = paint.marks.map(() => 0.62 + 0.08 * chance());
  for (let i = 0; i < w * h; i++)
    if (red[i]) when[i] = Math.min(0.97, pours[paint.of[i]] + (paint.far[i] / paint.longest) * 0.3);
  // outwards from every mark, a ring at a time
  let edge = [...when.keys()].filter((i) => when[i] >= 0);
  while (edge.length) {
    const next = [];
    for (const p of edge) {
      const x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
        if (q >= 0 && q < w * h && when[q] < 0) {
          when[q] = when[p];
          next.push(q);
        }
    }
    edge = next;
  }
  const grey = Uint8Array.from(when, (t) => Math.round(t * 255));
  const saved = await sharp(grey, { raw: { width: w, height: h, channels: 1 } })
    .toColourspace('b-w')
    .webp({ lossless: true, effort: 6 })
    .toFile(file(`${name}-draw.webp`));
  console.log(
    `ink-${name}-draw.webp ${w}x${h}, ${ink.marks.length} strokes, ${paint.marks.length} red, ${(saved.size / 1024).toFixed(1)} KB`,
  );
}
