// Her lipstick is put on the page the way it was made (Mark.astro; the pieces are public/img/ink/*.webp): a stroke runs from the press to
// its dry end, a kiss is stamped. The picture sits in a window with a ragged front; the window slides along the stroke and the picture
// slides back inside it by as much, so it stands still and only transforms move: nothing is laid out or painted again while it runs.
// At the end the wrappers go and the plain <img> is left. With less motion the picture is simply there.

type Point = [x: number, y: number];
/** A mouth, in the picture's own pixels: its middle, half its width, its turn in degrees. */
type Mouth = [x: number, y: number, half: number, turn: number];
/** One stroke of a piece. `from`, `to`: when, as a share of the whole time. */
type Pass = {
  from?: number;
  to?: number;
  /** where it runs, in degrees (0: right, 90: down), and where its colour starts and ends that way, as a share of the picture */
  way?: number;
  ink?: [number, number];
  /** strokes that share a picture: the seam above and below this one, or its own outline, in per cent */
  under?: Point[];
  over?: Point[];
  area?: Point[];
  /** a kiss; pressed on with a finger; a mouth this stroke must leave out */
  stamp?: Mouth;
  press?: boolean;
  bar?: Mouth;
};
type Piece = { time: number; passes: Pass[] };

const LEAN = Math.tan(Math.PI / 9); // 20 degrees, as a hand leans
const STROKE = 'cubic-bezier(.25,.55,.4,1)'; // a strong start, a drying end
const still = matchMedia('(prefers-reduced-motion: reduce)');

// prettier-ignore

const DRAG: Point[] = [[0, 70], [13, 56.5], [22, 44], [36, 43], [50, 42], [70, 38], [82, 33], [87, 29.5], [90.5, 29.5], [94.6, 35.5], [97.5, 46.5], [100, 60]];
// prettier-ignore
const SWIPE: Point[] = [[0, 62], [11, 57.5], [18, 48.5], [30, 47], [50, 44.5], [68, 41], [76, 36.5], [80, 35.5], [84.5, 40.5], [88, 47.5], [100, 60]];
// prettier-ignore
const RUB: Point[] = [[0, 66], [12, 57.5], [40, 38.5], [64, 27], [100, 26.5]];
// prettier-ignore
const RUB_2: Point[] = [[0, 92], [20, 75.5], [44, 54.5], [70, 46.5], [100, 48.5]];
const SLIP: Mouth = [366, 316, 335, 12];
const SECOND: Mouth = [560, 392, 310, 12];
/** How each piece was drawn, stroke by stroke. */
const PIECES: Record<string, Piece> = {
  'drag-1': { time: 560, passes: [{ way: -2, ink: [0.019, 0.87] }] },
  'drag-2': { time: 560, passes: [{ way: -10, ink: [-0.014, 0.731] }] },
  'drag-3': {
    time: 740,
    passes: [
      { way: 0, ink: [0.013, 0.894], to: 0.54, over: DRAG },
      { way: 178, ink: [-0.024, 0.864], from: 0.4, under: DRAG },
    ],
  },
  'swipe-1': { time: 420, passes: [{ way: -4, ink: [0.017, 0.796] }] },
  'swipe-2': { time: 420, passes: [{ way: 176, ink: [-0.025, 0.875] }] },
  'swipe-3': {
    time: 620,
    passes: [
      { way: 0, ink: [0.001, 0.821], to: 0.54, over: SWIPE },
      { way: 178, ink: [-0.027, 0.825], from: 0.4, under: SWIPE },
    ],
  },
  'under-1': { time: 260, passes: [{ way: 0, ink: [0.004, 0.873] }] },
  'under-2': { time: 260, passes: [{ way: 0, ink: [-0.004, 0.877] }] },
  'under-3': { time: 260, passes: [{ way: 0, ink: [0.009, 0.854] }] },
  'under-4': { time: 260, passes: [{ way: 0, ink: [-0.002, 0.851] }] },
  'smudge-1': { time: 620, passes: [{ way: -8, ink: [-0.048, 0.757] }] },
  'smudge-2': {
    time: 860,
    passes: [
      { way: -14, ink: [-0.042, 0.708], to: 0.46, over: RUB },
      { way: 160, ink: [-0.02, 0.683], from: 0.28, to: 0.74, under: RUB, over: RUB_2 },
      { way: -12, ink: [0.098, 0.733], from: 0.56, under: RUB_2 },
    ],
  },
  // the stick, then the finger beside it
  'smudge-3': {
    time: 640,
    passes: [
      // prettier-ignore
      { way: -7, ink: [-0.028, 0.604], to: 0.76, area: [[0, 0], [100, 0], [100, 46], [73, 46], [70, 100], [0, 100]] },
      // prettier-ignore
      { press: true, from: 0.78, area: [[100, 45], [72.5, 45], [69.5, 100], [100, 100]] },
    ],
  },
  'kiss-1': { time: 180, passes: [{ stamp: [450, 312, 390, 8] }] },
  'kiss-2': { time: 180, passes: [{ stamp: [450, 312, 380, -11] }] },
  // it lands, then slips
  'kiss-3': {
    time: 420,
    passes: [
      { stamp: SLIP, to: 0.42 },
      { way: -6, ink: [0.196, 0.777], from: 0.4, bar: SLIP },
    ],
  },
  // twice
  'kiss-4': {
    time: 460,
    passes: [
      { stamp: [330, 236, 295, -12], to: 0.5, bar: SECOND },
      { stamp: SECOND, from: 0.5 },
    ],
  },
  'kiss-5': { time: 180, passes: [{ stamp: [450, 312, 395, 17] }] },
  'drop-1': { time: 260, passes: [{ way: -9, ink: [0.069, 0.611] }] },
  'drop-2': {
    time: 440,
    passes: [
      // prettier-ignore
      { way: 109, ink: [0.251, 0.824], to: 0.58, area: [[0, 0], [57, 0], [52, 40], [43, 100], [0, 100]] },
      // prettier-ignore
      { way: 109, ink: [0.174, 0.729], from: 0.42, area: [[56.5, 0], [100, 0], [100, 100], [42.5, 100], [51.5, 40]] },
    ],
  },
};

/** A small repeatable random, so a piece always tears the same way. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const polygon = (points: Point[], rule = '') =>
  `polygon(${rule}${points.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(',')})`;
const box = (css: string) => {
  const e = document.createElement('span');
  e.style.cssText = `position:absolute;inset:0;display:block;${css}`;
  return e;
};

/** The part of the picture that belongs to one stroke; its lower seam is torn into thin streaks, which the next stroke covers. */
function areaOf(pass: Pass, seed: number): Point[] {
  if (pass.area) return pass.area;
  const r = dice(seed);
  // prettier-ignore
  const top: Point[] = pass.under ? pass.under.map(([x, y]) => [x, y - 0.6]) : [[0, -5], [100, -5]];
  const low: Point[] = [];
  const seam = pass.over;
  if (!seam) low.push([0, 105], [100, 105]);
  else
    seam.slice(0, -1).forEach(([x, y], i) => {
      const [x1, y1] = seam[i + 1];
      const n = Math.max(1, Math.round((x1 - x) / 5));
      for (let k = 0; k < n; k++) {
        const a = k / n;
        const b = (k + 0.9) / n;
        const d = 0.6 + 4 * r();
        low.push([x + (x1 - x) * a, y + (y1 - y) * a + d], [x + (x1 - x) * b, y + (y1 - y) * b + d * 0.3]);
      }
      if (i + 2 === seam.length) low.push([x1, y1]);
    });
  return [...top, ...low.reverse()];
}

/** The window for one stroke, in per cent of the picture: a band as long as the way it travels, both ends torn into filaments of
 *  different reach, leaning as a hand does. Its shape, and how far it travels across and down. */
function band(W: number, H: number, { way = 0, ink = [0, 1] }: Pass, seed: number): [string, number, number] {
  const a = (way * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const long = W * Math.abs(c) + H * Math.abs(s);
  const high = W * Math.abs(s) + H * Math.abs(c);
  const lean = Math.abs(c) > 0.7 ? LEAN : 0;
  const r = dice(seed);
  const torn = Math.max(0.4 * high, 0.1 * long);
  const end = (ink[1] - 0.5) * long;
  const far = (ink[1] - ink[0]) * long + torn;
  const n = Math.max(4, Math.min(26, Math.round(high / 24)));
  const front: Point[] = [];
  const put = (depth: number, v: number) => front.push([end + torn * (1 - depth) + lean * (high / 2 - v), v]);
  for (let i = 0, v = -high / 2; i < 60 && v < high / 2; i++) {
    const h = (high / n) * (0.5 + r());
    const tip = 0.6 * r() ** 1.5;
    put(0.65 + 0.35 * r(), v);
    put(tip, Math.min(high / 2, v + h * 0.28));
    put(tip + 0.06 * r(), Math.min(high / 2, v + h * 0.62));
    v += h;
  }
  put(0.8, high / 2);
  const back = front.map(([u, v]): Point => [u - far, v]).reverse();
  const shape = [...front, ...back].map(([u, v]): Point => [
    50 + ((u * c - v * s) / W) * 100,
    50 + ((u * s + v * c) / H) * 100,
  ]);
  return [polygon(shape), ((far * c) / W) * 100, ((far * s) / H) * 100];
}

/** A mouth's outline in half widths, y up. */
// prettier-ignore
const MOUTH: Point[] = [
  [-1, -0.04], [-0.85, 0.12], [-0.7, 0.32], [-0.5, 0.5], [-0.3, 0.64], [-0.15, 0.655], [-0.06, 0.54], [0, 0.51], [0.06, 0.54], [0.15, 0.655],
  [0.3, 0.64], [0.5, 0.5], [0.7, 0.32], [0.85, 0.12], [1, -0.04], [0.92, -0.2], [0.78, -0.42], [0.5, -0.62], [0.25, -0.74], [0, -0.74],
  [-0.25, -0.74], [-0.5, -0.62], [-0.78, -0.42], [-0.92, -0.2],
];
/** Points of a mouth on the picture, in per cent. */
const lips = (points: Point[], W: number, H: number, [cx, cy, half, turn]: Mouth, grow = 1) => {
  const t = (turn * Math.PI) / 180;
  const c = Math.cos(t) * half * grow;
  const s = Math.sin(t) * half * grow;
  return points.map(([x, y]): Point => [((cx + x * c + y * s) / W) * 100, ((cy + x * s - y * c) / H) * 100]);
};
/** Everything but that mouth. */
const without = (W: number, H: number, mouth: Mouth) => {
  const o = lips(MOUTH, W, H, mouth, 1.01);
  // prettier-ignore
  const all: Point[] = [[-20, -20], [120, -20], [120, 120], [-20, 120], [-20, -20]];
  return polygon([...all, ...o, o[0], all[0]], 'evenodd,');
};
/** How much of the lips has touched: strips between the furrows, fanning out, from both sides of the mouth. */
function touch(cover: number, reach: number, seed: number): Point[] {
  const r = dice(seed);
  const n = 17;
  const up: Point[] = [];
  const down: Point[] = [];
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1 + 0.03 * (r() - 0.5);
    const round = Math.sqrt(1 - u * u);
    const w = (cover * (0.7 + 0.6 * r())) / n;
    const f = 1.12 + 0.05 * r();
    const hu = 0.72 * round * (0.62 + 0.38 * r()) * (0.75 + 0.25 * reach);
    const hd = 0.8 * round * (0.62 + 0.38 * r()) * (0.75 + 0.25 * reach);
    if (Math.abs(u) > reach) continue;
    up.push([u - w, 0], [(u - w * 0.8) * f, hu], [(u + w * 0.7) * f, hu * 0.93], [u + w, 0]);
    down.unshift([u + w, 0], [(u + w * 0.8) * f, -hd * 0.94], [(u - w * 0.7) * f, -hd], [u - w, 0]);
  }
  return [...up, ...down];
}

/** Puts one piece on, `delay` ms from now. */
async function paint(el: HTMLElement, delay: number) {
  const img = el.querySelector('img');
  const piece = PIECES[el.dataset.lip!];
  if (!img || !piece) return;
  img.loading = 'eager';
  await img.decode().catch(() => {}); // it shows as soon as it can
  const seed = [...el.dataset.lip!].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7);
  const [w, h] = [img.naturalWidth, img.naturalHeight];
  const copy = (css = '') => {
    const c = img.cloneNode() as HTMLImageElement;
    c.alt = '';
    c.decoding = 'sync';
    c.style.cssText = `position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;visibility:visible;${css}`;
    return c;
  };
  const hold = box('');
  const run: Animation[] = [];
  const moves: (() => void)[] = [];
  const move = (e: HTMLElement, { from = 0, to = 1 }: Pass, easing: string, keys: Keyframe[]) =>
    moves.push(() => {
      const duration = (to - from) * piece.time;
      run.push(e.animate(keys, { duration, delay: delay + from * piece.time, easing, fill: 'both' }));
    });
  piece.passes.forEach((pass, k) => {
    const part = box(
      pass.bar
        ? `clip-path:${without(w, h, pass.bar)}`
        : pass.area || pass.under || pass.over
          ? `clip-path:${polygon(areaOf(pass, seed + k))}`
          : '',
    );
    const mouth = pass.stamp;
    if (mouth || pass.press) {
      // pressed on: a little too large, printed in three steps; unseen until its turn
      const at = mouth ? `${(mouth[0] / w) * 100}% ${(mouth[1] / h) * 100}%` : '80% 67%';
      const pic = copy(`transform-origin:${at};`);
      const whole = mouth && piece.passes[1] ? polygon(lips(MOUTH, w, h, mouth, 1.02)) : 'inset(-10%)';
      const print = (cover: number, reach: number, n: number) =>
        mouth ? polygon(lips(touch(cover, reach, seed + n), w, h, mouth)) : whole;
      const step = (clipPath: string, offset: number, visibility = 'visible') => ({
        clipPath,
        visibility,
        offset,
        easing: 'step-end',
      });
      part.append(pic);
      move(pic, pass, 'cubic-bezier(.2,.9,.3,1)', [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }]);
      move(pic, pass, 'linear', [
        step(print(0.5, 0.8, 0), 0, 'hidden'),
        step(print(0.5, 0.8, 0), 0.01),
        step(print(0.86, 1, 1), 0.3),
        step(whole, pass.bar ? 1 : 0.62), // half printed until the second mouth covers its gap
        step(whole, 1),
      ]);
    } else {
      // painted on: the window runs along the stroke, the picture stands still
      const [shape, x, y] = band(w, h, pass, seed + k * 7);
      const go = (f: number) => ({ transform: `translate3d(${(x * f).toFixed(3)}%,${(y * f).toFixed(3)}%,0)` });
      const win = box(`clip-path:${shape};will-change:transform`);
      const back = box('will-change:transform');
      back.append(copy());
      win.append(back);
      part.append(win);
      move(win, pass, STROKE, [go(-1), go(0)]);
      move(back, pass, STROKE, [go(1), go(0)]);
    }
    hold.append(part);
  });
  el.append(hold);
  moves.forEach((begin) => begin());
  await Promise.allSettled(run.map((a) => a.finished));
  el.removeAttribute('data-wait');
  hold.remove();
}

/** Every piece under root waits unseen until it comes into view, then is put on once. */
export function onView(root: ParentNode) {
  if (still.matches) return;
  const eye = new IntersectionObserver(
    (seen) => {
      const now = seen.filter(
        ({ isIntersecting, intersectionRect: shown, boundingClientRect: all }) =>
          isIntersecting && shown.height >= 0.35 * Math.min(all.height, innerHeight),
      );
      // pieces that arrive together follow each other, as one hand would do it
      now.forEach(({ target }, i) => {
        eye.unobserve(target);
        void paint(target as HTMLElement, i * 130);
      });
    },
    { threshold: [0, 0.1, 0.2, 0.35, 0.5, 0.75, 1] },
  );
  root.querySelectorAll<HTMLElement>('[data-lip]').forEach((el) => {
    el.setAttribute('data-wait', '');
    eye.observe(el);
  });
}
