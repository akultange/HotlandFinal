// The residents' column (components/Residents.astro): a tall square pillar of black stone. Shut, it turns half way round; a red crack runs
// down it, it splits, and between its halves stands her portrait. It is reckoned in three dimensions and put down by a pen on one flat
// canvas that lies over the portrait: its edges are white lines of uneven width, a side towards the light is a comb of strokes, any other
// side is plain black, and the light within is red. It draws only when it is told to.

export type Inks = { ink: string; paper: string; red: string; lit: string };

/** Where her picture stands on the canvas, in CSS pixels: its middle, its top, its height (the column is as tall). `page`: from where to where,
 *  down the canvas, the section itself reaches: only there is all black round the opening. `gap`: how far apart the halves stand at rest, in
 *  thousandths of the height, and `rest`, how far they are turned, in radians. */
export type Place = {
  x: number;
  top: number;
  height: number;
  page: [number, number];
  gap: number;
  rest: number;
};

export type Moment = {
  /** Where the slider is: an artist's number, between two while the column turns from one to the next. */
  pos: number;
  /** How far the section has come up the screen, 0 to 1: the column comes nearer, cracks, and opens for the first time. */
  intro: number;
  /** The pointer's few degrees, in radians. */
  tilt: number;
  /** Seconds since it split, for the chips; -1: no chips. */
  age: number;
};

// ---------- its measures, in thousandths of its height
const TALL = 1000;
const SIDE = 320;
const HALF = SIDE / 2;
const EYE = TALL / 2; // the height of the eye that looks at it
const DIST = 2300; // how far that eye stands
const BACK = 0.28; // how much farther while the column is shut, so that the whole of it is seen
const LIGHT = [-0.9988, 0.0499]; // where the light comes from: the left

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** How the column stands at a moment. f runs from one artist to the next: it shuts, turns half way round, and opens. */
function pose({ pos, intro, tilt }: Moment, rest: number) {
  const turn = Math.floor(pos);
  const f = pos - turn;
  const open = (1 - ease(0.02, 0.32, f) + ease(0.68, 0.98, f)) * ease(0.45, 0.9, intro);
  const near = 1 - (1 - clamp(intro)) ** 3;
  return {
    f,
    open,
    even: turn % 2 === 0,
    angle: rest - Math.PI * (turn + ease(0.26, 0.74, f)) + tilt * open,
    far: 1 + (1 - open) * BACK + (1 - near) * 0.3,
  };
}

// ---------- what is drawn on it, made once ----------

type Dice = { (): number; in(a: number, b: number): number; is(chance: number): boolean };
/** The same throws every time, so that the column is one and the same stone. */
function dice(seed: number): Dice {
  let a = seed >>> 0;
  const roll = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(roll, {
    in: (p: number, q: number) => p + (q - p) * roll(),
    is: (chance: number) => roll() < chance,
  });
}

/** Where the stone breaks, from its top to its foot: heights, and how far the break strays from the middle at each. `turns`: the points
 *  between its larger planes. */
type Seam = { y: number[]; x: number[]; turns: number[] };
/** One stroke of a comb: its height, how much of the face it crosses (0 to 1), its width, its lean; `seam`, where the break is there. */
type Tooth = { y: number; reach: number; wide: number; lean: number; seam: number };
/** A line of its own: points on a face (across, down) and its half width at each. */
type Line = { at: number[]; w: number[] };
type Face = { teeth: Tooth[]; cracks: Line[] };
/** A stroke of red on the broken stone within: where the break is at its height, in front and behind. */
type Ember = { y: number; reach: number; wide: number; lean: number; front: number; back: number };
type Chip = {
  y: number;
  size: number;
  turn: number;
  spin: number;
  tip: number;
  roll: number;
  vx: number;
  vy: number;
  shape: number[][];
  white: boolean;
};

/** Where the break is at a height. */
const breakAt = (s: Seam, y: number) => {
  let i = 1;
  while (i < s.y.length - 1 && s.y[i] < y) i++;
  return mix(s.x[i - 1], s.x[i], clamp((y - s.y[i - 1]) / (s.y[i] - s.y[i - 1] || 1)));
};

/** The break, in front and behind: a few large planes, and along each of them small teeth. */
function broken(r: Dice): [Seam, Seam] {
  const y = [0];
  const front = [r.in(-0.5, 0.2)];
  const back = [r.in(-0.4, 0.3)];
  let side = 1;
  while (y[y.length - 1] < 0.9) {
    y.push(y[y.length - 1] + (r.is(0.62) ? r.in(0.11, 0.19) : r.in(0.035, 0.065)));
    front.push(side * r.in(0.25, 1));
    back.push(side * r.in(-0.1, 0.9) + r.in(-0.25, 0.25));
    if (r.is(0.78)) side = -side;
  }
  y[y.length - 1] = 1;
  const rough = 0.12 * SIDE;
  const fine = (x: number[], q: Dice): Seam => {
    const s: Seam = { y: [], x: [], turns: [] };
    for (let i = 0; i < y.length - 1; i++) {
      s.turns.push(s.y.length);
      s.y.push(y[i] * TALL);
      s.x.push(x[i] * rough);
      const n = Math.round(((y[i + 1] - y[i]) / 0.032) * q.in(0.7, 1.2));
      let last = 0;
      for (let k = 1; k < n; k++) {
        const t = clamp((k + q.in(-0.38, 0.38)) / n, last + 0.02, 0.98);
        last = t;
        s.y.push(mix(y[i], y[i + 1], t) * TALL);
        s.x.push(mix(x[i], x[i + 1], t) * rough + q.in(-1, 1) * SIDE * (q.is(0.2) ? 0.043 : 0.013));
      }
    }
    s.turns.push(s.y.length);
    s.y.push(TALL);
    s.x.push(x[x.length - 1] * rough);
    return s;
  };
  return [fine(front, dice(31)), fine(back, dice(32))];
}

/** The light on a face, as strokes from its lit edge, longer and shorter in slow waves. */
function comb(q: Dice, step: number, seam?: Seam): Tooth[] {
  const out: Tooth[] = [];
  const [a, b, c] = [q() * 9, q() * 9, q() * 9];
  for (let y = step * 0.7; y < TALL - step * 0.6; y += step) {
    const slow = 0.5 + 0.5 * Math.sin(y / 118 + a) * Math.sin(y / 47 + b);
    const quick = 0.5 * Math.sin(y / 17 + c);
    const reach = clamp(0.3 + 0.6 * slow + 0.16 * quick + q.in(-0.13, 0.13), 0.06, 1);
    const at = y + q.in(-0.1, 0.1) * step;
    out.push({ y: at, reach, wide: q.in(0.75, 1.15), lean: q.in(-9, 9), seam: seam ? breakAt(seam, at) : 0 });
  }
  return out;
}

/** A crack in a face, from a point, along a direction, with smaller ones that leave it. */
function crack(r: Dice, x: number, y: number, way: number, length: number, w: number, out: Line[], deep = 2) {
  const n = Math.max(3, Math.round(length / 20));
  const at = [x, y];
  const ws = [w];
  for (let i = 1; i <= n; i++) {
    const a = way + r.in(-0.75, 0.75);
    const d = (length / n) * r.in(0.5, 1.5);
    x += Math.cos(a) * d;
    y += Math.sin(a) * d;
    at.push(x, y);
    ws.push(i === n ? 0 : w * (1 - i / n) * r.in(0.55, 1.4) + 0.25);
    if (deep > 0 && r.is(0.3)) {
      const off = way + (r.is(0.5) ? 1 : -1) * r.in(0.5, 1.2);
      crack(r, x, y, off, length * r.in(0.2, 0.5) * (1 - i / n / 2), ws[i] * 0.7, out, deep - 1);
    }
  }
  out.push({ at, w: ws });
}

/** Everything the pen will need: `step` is the distance between two strokes of a comb. */
function stone(step: number) {
  const [front, back] = broken(dice(19));
  const face = (seed: number, seam: Seam | undefined, cracks: number[][]): Face => {
    const lines: Line[] = [];
    const q = dice(seed + 10);
    for (const [x, y, way, length, w] of cracks) crack(q, x * HALF, y * TALL, way, length, w, lines);
    return { teeth: comb(dice(seed), step, seam), cracks: lines };
  };
  const P = Math.PI;
  // front, back, left, right; a crack begins at an edge: which one, how far down, its way, its length, its width
  const faces = [
    face(11, front, [
      [-1, 0.2, 0.55, 150, 1.6],
      [1, 0.33, P - 0.75, 190, 1.8],
      [1, 0.8, P + 0.5, 130, 1.5],
    ]),
    face(12, back, [
      [1, 0.3, P - 0.6, 170, 1.7],
      [-1, 0.68, 0.4, 170, 1.7],
    ]),
    face(13, undefined, [[-1, 0.4, 0.3, 160, 1.7]]),
    face(14, undefined, [[1, 0.35, P + 0.5, 190, 1.8]]),
  ];

  // Red on the broken stone within, for the left half and the right: a comb from its deep edge, each plane of the break lit its own way.
  const embers = [700, 1200].map((seed) => {
    const out: Ember[] = [];
    for (let i = 0; i < front.turns.length - 1; i++) {
      const q = dice(seed + i * 13);
      const lit = q();
      const down = q() < 0.5;
      const lean = q.in(-45, 45);
      const from = front.y[front.turns[i]];
      const to = front.y[front.turns[i + 1]];
      const m = Math.max(2, Math.round((to - from) / step));
      for (let k = 0; k < m; k++) {
        const t = (k + 0.5) / m;
        const y = mix(from, to, t);
        const reach = mix(0.04, 0.5, lit) + mix(0.05, 0.62, lit) * (down ? t : 1 - t) + q.in(-0.11, 0.11);
        const end = clamp(y + lean * reach, from + 2, to - 2);
        out.push({
          y,
          reach: clamp(reach, 0.05, 0.96),
          wide: q.in(0.8, 1.15),
          lean: end - y,
          front: breakAt(front, y),
          back: breakAt(back, y),
        });
      }
    }
    return out;
  });

  // The crack that splits it: the strokes of red on either side of it, and the thin ones that leave it.
  const glow = [front, back].map((s, side) => {
    const q = dice(500 + side);
    const strokes: number[][] = []; // height, the break there, how far to the left, how far to the right
    for (let y = 4; y < TALL - 4; y += step * 0.92) {
      const wave = 0.55 + 0.45 * Math.sin(y / 38 + side * 2) * Math.sin(y / 21);
      strokes.push([y, breakAt(s, y), wave * q.in(0.35, 1), (1.1 - wave) * q.in(0.35, 1)]);
    }
    const twigs: Line[] = [];
    for (const [y, way] of [
      [0.12, 0.5],
      [0.24, 2.5],
      [0.43, 0.7],
      [0.58, 2.7],
      [0.72, 0.45],
    ])
      crack(q, breakAt(s, y * TALL), y * TALL, way, q.in(70, 130), 1.9, twigs, 1);
    return { strokes, twigs };
  });

  const q = dice(55);
  const chips: Chip[] = Array.from({ length: 24 }, () => {
    const n = q.is(0.55) ? 3 : 4;
    return {
      y: q.in(0.05, 0.95) * TALL,
      size: 5 + 26 * q() ** 2,
      turn: q.in(0, 6.28),
      spin: q.in(-9, 9),
      tip: q.in(0, 6.28),
      roll: q.in(-10, 10),
      vx: (q.is(0.5) ? 1 : -1) * q.in(120, 520),
      vy: q.in(-560, 40),
      shape: Array.from({ length: n }, (_, i) => [((i + q.in(-0.3, 0.3)) / n) * 6.283, q.in(0.45, 1)]),
      white: q.is(0.3),
    };
  });
  // a pen's line is never of one width, nor quite straight
  const hand = Array.from({ length: 26 }, (_, k) => {
    const d = dice(100 + k);
    return Array.from({ length: 80 }, () => [d.in(0.55, 1.25), d.in(-0.5, 0.5)]);
  });
  return { front, back, faces, embers, glow, chips, hand };
}

/** How far down the crack has run: in leaps, as a crack does. */
const LEAPS = [0, 0.16, 0.2, 0.41, 0.47, 0.74, 0.8, 1];
const leap = (t: number) => LEAPS[Math.min(LEAPS.length - 1, Math.floor(clamp(t) * LEAPS.length))];

/** A point on the canvas, and how large a unit of the column is there. */
type P = [x: number, y: number, size: number];

export function column(canvas: HTMLCanvasElement, inks: Inks) {
  const c = canvas.getContext('2d')!;
  let W = 1;
  let H = 1;
  let dots = 1;
  let step = 0;
  let place: Place = { x: 0, top: 0, height: 1, page: [0, 1], gap: 0, rest: 0 };
  let made: ReturnType<typeof stone> | null = null;

  /** The canvas's size, the screen's dots to a pixel, and her place on it. */
  function fit(w: number, h: number, density: number, at: Place) {
    W = w;
    H = h;
    dots = density;
    place = at;
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    // the strokes stand about six pixels apart, whatever the size
    const apart = Math.round(clamp((6.2 * TALL) / at.height, 6, 13) * 4) / 4;
    if (apart !== step) {
      step = apart;
      made = null;
    }
  }

  /** Draws the column as it stands at a moment. Returns how large her picture is then, against its size at rest: it stands where the
   *  column does. */
  function draw(m: Moment) {
    const { front, back, faces, embers, glow, chips, hand } = (made ??= stone(step));
    const { f, open, even, angle, far } = pose(m, place.rest);
    const unit = place.height / TALL;
    const pen = clamp(3.4 * unit, 1.7, 3.6); // an edge's width
    const F = unit * DIST;
    const D = DIST * far;
    const size = F / D; // a unit at the column's middle
    const X0 = place.x;
    const Y0 = place.top + place.height / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const facing = cos >= 0; // its front is turned to the eye

    // ---------- the pen
    let shift = 0; // how far the half being drawn has moved out
    const put = (x: number, y: number, z: number): P => {
      const out = x + shift;
      const k = F / (D + out * sin - z * cos);
      return [X0 + (out * cos + z * sin) * k, Y0 + (y - EYE) * k, k];
    };
    const path = (pts: P[]) => {
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.closePath();
    };
    const fill = (colour: string) => {
      c.fillStyle = colour;
      c.fill();
    };
    /** A shape of plain black. */
    const lay = (...shapes: P[][]) => {
      c.beginPath();
      shapes.forEach(path);
      fill(inks.ink);
    };
    /** A line whose width changes: w gives half of it at each point; `over`, how far it runs past its ends. */
    const line = (pts: P[], w: (i: number) => number, over = 0) => {
      const n = pts.length;
      if (n < 2) return;
      const left: P[] = [];
      const right: P[] = [];
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(n - 1, i + 1)];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const dx = (b[0] - a[0]) / long;
        const dy = (b[1] - a[1]) / long;
        const past = i === 0 ? -over : i === n - 1 ? over : 0;
        const x = pts[i][0] + dx * past;
        const y = pts[i][1] + dy * past;
        const q = w(i);
        left.push([x - dy * q, y + dx * q, 0]);
        right.push([x + dy * q, y - dx * q, 0]);
      }
      path(left.concat(right.reverse()));
    };
    /** An edge of the stone, ruled by hand. */
    const edge = (a: P, b: P, id: number, weight = 1) => {
      const own = hand[id % hand.length];
      const n = 14;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const half = ((a[2] + b[2]) / 2 / unit) * weight * pen * 0.5;
      const pts = Array.from({ length: n + 1 }, (_, i): P => {
        const off = own[i][1] / long;
        return [mix(a[0], b[0], i / n) - (b[1] - a[1]) * off, mix(a[1], b[1], i / n) + (b[0] - a[0]) * off, 0];
      });
      line(pts, (i) => half * own[i][0] * (i === 0 || i === n ? 0.35 : 1), 3);
    };
    /** One stroke of a comb: full at its foot, a point at its end. */
    const tooth = (ax: number, ay: number, bx: number, by: number, w: number) => {
      const dx = bx - ax;
      const dy = by - ay;
      const long = Math.hypot(dx, dy);
      if (long < 1.2) return;
      const nx = (-dy / long) * w * 0.5;
      const ny = (dx / long) * w * 0.5;
      const hx = ax + dx * 0.5;
      const hy = ay + dy * 0.5;
      c.moveTo(ax + nx, ay + ny);
      c.lineTo(hx + nx * 0.72, hy + ny * 0.72);
      c.lineTo(bx, by);
      c.lineTo(hx - nx * 0.72, hy - ny * 0.72);
      c.lineTo(ax - nx, ay - ny);
      c.closePath();
    };

    // ---------- the faces: front, back, left, right, by the way each looks (across, towards the eye)
    const looks = [
      [sin, cos],
      [-sin, -cos],
      [-cos, sin],
      [cos, -sin],
    ];
    /** Whether a face that passes through (x, z) is turned to the eye. */
    const seen = (x: number, z: number, [nx, nz]: number[]) => {
      const out = x + shift;
      return -(out * cos + z * sin) * nx + (D + out * sin - z * cos) * nz > 0;
    };
    const lit = looks.map(([nx, nz]) => ease(0.1, 0.95, nx * LIGHT[0] + nz * LIGHT[1]));
    /** The comb on a face, each stroke from (ax, az) on its lit edge towards (bx, bz); `whole`: how much of the way there is stone. */
    type Ends = [ax: number, az: number, bx: number, bz: number, whole: number];
    const shine = (teeth: Tooth[], light: number, ends: (t: Tooth) => Ends) => {
      if (light <= 0.015) return;
      const wide = step * size * mix(0.42, 1.06, ease(0, 0.75, light));
      for (const t of teeth) {
        const [ax, az, bx, bz, whole] = ends(t);
        const r = Math.min(whole * 0.985, t.reach * mix(0.25, 1.08, light));
        if (r < 0.02) continue;
        const a = put(ax, t.y, az);
        const b = put(mix(ax, bx, r), clamp(t.y + t.lean * r, 3, TALL - 3), mix(az, bz, r));
        tooth(a[0], a[1], b[0], b[1], wide * t.wide);
      }
    };
    /** A face's own points (across, down) in the round: front, back, left, right. */
    const on: ((u: number, y: number) => P)[] = [
      (u, y) => put(u, y, HALF),
      (u, y) => put(u, y, -HALF),
      (u, y) => put(-HALF, y, u),
      (u, y) => put(HALF, y, -u),
    ];
    /** Its fine cracks, as far as there is stone under them. */
    const marks = (k: number, solid?: (u: number, y: number) => boolean) => {
      for (const { at, w } of faces[k].cracks) {
        const pts: P[] = [];
        for (let i = 0; i < w.length; i++) {
          const u = at[i * 2];
          const y = at[i * 2 + 1];
          if (Math.abs(u) > HALF || (solid && !solid(u, y))) break;
          pts.push(on[k](u, y));
        }
        line(pts, (i) => w[i] * pen * 0.32);
      }
    };
    /** The break of one half (-1, the one on the left when its front is turned to the eye; 1, the other), in front or behind. */
    const breakOf = (way: number, s: Seam, z: number) => {
      shift = (way * open * place.gap) / 2;
      return s.y.map((y, i) => put(s.x[i], y, z));
    };

    /** One half of the parted column. */
    const half = (way: number) => {
      const A = breakOf(way, front, HALF);
      const B = breakOf(way, back, -HALF);
      const x = way * HALF; // its whole side
      const s = way < 0 ? 2 : 3; // that side's face; the broken side looks the other way, s ^ 1
      const [a0, a1, b0, b1] = [put(x, 0, HALF), put(x, TALL, HALF), put(x, 0, -HALF), put(x, TALL, -HALF)];
      const fore = seen(x, HALF, looks[0]);
      const rear = seen(x, -HALF, looks[1]);
      const flank = seen(x, 0, looks[s]);
      const within = seen(0, 0, looks[s ^ 1]);
      const shapes = {
        within: [...A, ...[...B].reverse()],
        flank: [a0, a1, b1, b0],
        fore: [a0, a1, ...[...A].reverse()],
        rear: [b0, b1, ...[...B].reverse()],
      };
      // black round it, as a letterer leaves it, so that what stands behind never touches its lines (but at the split the light does)
      c.beginPath();
      if (within) path(shapes.within);
      if (flank) path(shapes.flank);
      if (fore) path(shapes.fore);
      if (rear) path(shapes.rear);
      c.strokeStyle = inks.ink;
      c.lineWidth = pen * mix(1, 4, ease(0.15, 0.5, open));
      c.lineJoin = 'round';
      c.stroke();

      if (within) {
        lay(shapes.within);
        const heat = mix(3, 0.85, ease(0, 0.6, open)); // all red at the split, then an ember
        c.beginPath();
        for (const e of embers[way < 0 ? 0 : 1]) {
          const near = facing ? put(e.front, e.y, HALF) : put(e.back, e.y, -HALF);
          const deep = facing ? put(e.back, e.y, -HALF) : put(e.front, e.y, HALF);
          const r = Math.min(0.97, e.reach * heat);
          const y = mix(deep[1], near[1], r) + e.lean * size;
          tooth(deep[0], deep[1], mix(deep[0], near[0], r), y, step * size * e.wide);
        }
        fill(inks.red);
        // the ridges between its planes, from the edge nearer to the eye
        c.beginPath();
        front.turns.slice(1, -1).forEach((i, k) => {
          const y = front.y[i];
          const ends = [put(front.x[i], y, HALF), put(breakAt(back, y), y, -HALF)];
          const [near, deep] = facing ? ends : ends.reverse();
          const reach = 0.35 + 1.3 * Math.abs(hand[k][3][1]);
          const to = (t: number): P => [mix(near[0], deep[0], t), mix(near[1], deep[1], t), 0];
          line([to(0), to(reach / 2), to(reach)], (j) => pen * 0.42 * (1 - j / 2.2));
        });
        fill(inks.paper);
      }
      if (flank) {
        lay(shapes.flank);
        const near = a0[0] < b0[0] ? HALF : -HALF;
        c.beginPath();
        shine(faces[s].teeth, lit[s], () => [x, near, x, -near, 1]);
        if (Math.abs(a0[0] - b0[0]) > SIDE * size * 0.45) marks(s);
        fill(inks.paper);
      }
      /** The front (0) or the back (1), whole up to the break. The light comes to it over its outer edge, or over the broken one once there
       *  is a way between the halves. */
      const plate = (k: number, shape: P[], z: number) => {
        lay(shape);
        const outer = put(x, 0, z)[0] < put(0, 0, z)[0];
        c.beginPath();
        shine(faces[k].teeth, outer ? lit[k] : lit[k] * ease(0.05, 0.6, open), (t) =>
          outer ? [x, z, -x, z, Math.abs(t.seam - x) / SIDE] : [t.seam, z, x, z, 1],
        );
        marks(k, (u, y) => (u - breakAt(k ? back : front, y)) * way > 1.5);
        fill(inks.paper);
      };
      if (fore) plate(0, shapes.fore, HALF);
      if (rear) plate(1, shapes.rear, -HALF);

      const id = way < 0 ? 0 : 12;
      const n = A.length - 1;
      const m = B.length - 1;
      c.beginPath();
      if (fore || flank) edge(a0, a1, id, 1.2);
      if (rear || flank) edge(b0, b1, id + 1, 1.2);
      if (flank) {
        edge(a0, b0, id + 2, 0.85);
        edge(a1, b1, id + 3, 0.85);
      }
      if (fore) {
        edge(a0, A[0], id + 4, 0.9);
        edge(a1, A[n], id + 5, 0.9);
      }
      if (rear) {
        edge(b0, B[0], id + 6, 0.9);
        edge(b1, B[m], id + 7, 0.9);
      }
      if (within) {
        edge(A[0], B[0], id + 8, 0.7);
        edge(A[n], B[m], id + 9, 0.7);
      }
      const own = hand[id + 10];
      if (fore || within) line(A, (i) => 0.58 * pen * (A[i][2] / unit) * own[i % 80][0]);
      if (rear || within) line(B, (i) => 0.42 * pen * (B[i][2] / unit) * own[i % 80][0]);
      fill(inks.paper);
    };

    /** The shut column: one block. */
    const block = () => {
      shift = 0;
      const corners = [
        [-HALF, HALF],
        [HALF, HALF],
        [HALF, -HALF],
        [-HALF, -HALF],
      ];
      const tops = corners.map(([x, z]) => put(x, 0, z));
      const feet = corners.map(([x, z]) => put(x, TALL, z));
      // each side: its two corners, its face
      const sides = [
        [0, 1, 0],
        [2, 3, 1],
        [3, 0, 2],
        [1, 2, 3],
      ].filter(([i, , k]) => seen(corners[i][0], corners[i][1], looks[k]));
      lay(...sides.map(([i, j]) => [tops[i], feet[i], feet[j], tops[j]]));
      c.beginPath();
      for (const [i, j, k] of sides) {
        const [l, r] = tops[i][0] < tops[j][0] ? [i, j] : [j, i];
        shine(faces[k].teeth, lit[k], () => [corners[l][0], corners[l][1], corners[r][0], corners[r][1], 1]);
        marks(k);
        edge(tops[i], tops[j], k * 2, 0.9);
        edge(feet[i], feet[j], k * 2 + 1, 0.9);
      }
      for (let i = 0; i < 4; i++) if (sides.some(([a, b]) => a === i || b === i)) edge(tops[i], feet[i], 9 + i, 1.2);
      fill(inks.paper);
    };

    /** The crack on the front (0) or on the back (1), run down to `to` of the height. */
    const split = (to: number, k: number) => {
      shift = 0;
      if (to <= 0 || !seen(0, k ? -HALF : HALF, looks[k])) return;
      const s = k ? back : front;
      const foot = to * TALL;
      const pts: P[] = [];
      for (let i = 0; i < s.y.length && s.y[i] < foot; i++) pts.push(on[k](s.x[i], s.y[i]));
      pts.push(on[k](breakAt(s, foot), foot));
      const own = hand[5];
      const thin = (i: number, over: number) => (to < 1 ? Math.min(1, (pts.length - 1 - i) / over) : 1);
      // black on either side of it, so that its light stands clear of the white strokes
      c.beginPath();
      line(pts, (i) => 30 * size * own[i % 80][0] * thin(i, 9));
      fill(inks.ink);
      c.beginPath();
      for (const [y, x, left, right] of glow[k].strokes) {
        if (y > foot) break;
        const long = 74 * Math.sqrt(clamp((foot - y) / 260));
        const a = on[k](x, y);
        const l = on[k](x - left * long, y + 3);
        const r = on[k](x + right * long, y + 3);
        tooth(a[0], a[1], l[0], l[1], step * size * 0.8);
        tooth(a[0], a[1], r[0], r[1], step * size * 0.8);
      }
      for (const { at, w } of glow[k].twigs) {
        const n = Math.ceil(w.length * clamp((foot - at[1]) / 200));
        const twig = w.slice(0, n).map((_, i) => on[k](clamp(at[i * 2], -HALF, HALF), at[i * 2 + 1]));
        line(twig, (i) => (i === n - 1 ? 0 : w[i] * pen * 0.4));
      }
      fill(inks.red);
      c.beginPath();
      line(pts, (i) => pen * 1.9 * own[i % 80][0] * thin(i, 5));
      fill(inks.lit);
      c.beginPath();
      line(pts, (i) => pen * 0.62 * own[(i + 9) % 80][0] * thin(i, 8));
      fill(inks.paper);
    };

    /** Its light as the halves part: it stays on their two broken edges and dies there, `left` of it still burning. */
    const embered = (k: number, left: number) => {
      if (!seen(0, k ? -HALF : HALF, looks[k])) return;
      const s = k ? back : front;
      if (open < 0.08) {
        const z = k ? -HALF : HALF;
        c.beginPath();
        path([...breakOf(-1, s, z), ...breakOf(1, s, z).reverse()]);
        fill(inks.lit);
      }
      for (const side of [-1, 1]) {
        shift = (side * open * place.gap) / 2;
        const strip = (wide: number, colour: string) => {
          const off = (by: number) => s.y.map((y, i) => on[k](s.x[i] + side * by, y));
          c.beginPath();
          path([...off(0), ...off(wide).reverse()]);
          fill(colour);
        };
        strip(30 * left, inks.ink);
        c.beginPath();
        for (const [y, x, l, r] of glow[k].strokes) {
          const long = 74 * Math.sqrt(clamp((TALL - y) / 260)) * (side < 0 ? l : r) * left;
          const a = on[k](x, y);
          const b = on[k](x + side * long, y + 3);
          tooth(a[0], a[1], b[0], b[1], step * size * 0.8);
        }
        fill(inks.red);
        strip((pen * 1.9 * left) / size, inks.lit);
      }
    };

    c.setTransform(dots, 0, 0, dots, 0, 0);
    c.clearRect(0, 0, W, H);

    // ---------- the section is black, but for the opening; over its top and under its foot her picture closes into black by itself
    const near = facing ? breakOf(-1, back, -HALF) : breakOf(1, front, HALF);
    const next = facing ? breakOf(1, back, -HALF) : breakOf(-1, front, HALF);
    const last = near.length - 1;
    const [head, foot] = place.page;
    c.beginPath();
    c.rect(0, head, W, foot - head);
    if (open > 0.002) {
      const side = (pts: P[]): P[] => [
        [pts[0][0], head, 0],
        ...pts.map(([x, y]): P => [x, clamp(y, head, foot), 0]),
        [pts[pts.length - 1][0], foot, 0],
      ];
      path([...side(near), ...side(next).reverse()]);
    }
    c.fillStyle = inks.ink;
    c.fill('evenodd');

    // ---------- the light within: solid red as it splits, then strokes that thin out over her
    const flare = 1 - ease(0.1, 0.62, open);
    if (open > 0.002 && flare > 0.01) {
      const left = Math.min(...near.map((p) => p[0]));
      const right = Math.max(...next.map((p) => p[0]));
      const apart = step * size * 2.4;
      const long = 300 * size;
      const q = dice(5);
      c.save();
      c.beginPath();
      path([...near, ...[...next].reverse()]);
      c.clip();
      c.beginPath();
      for (let y = near[0][1] - long; y < near[last][1] + long; y += long * 0.7)
        for (let x = left - long * 0.4; x < right + apart; x += apart) {
          const at = y + q.in(-0.3, 0.3) * long;
          const l = long * q.in(0.8, 1.2);
          const w = apart * 1.9 * flare ** 1.4 * q.in(0.7, 1.2);
          tooth(x + l * 0.18, at + l / 2, x, at + l, w);
          tooth(x + l * 0.18, at + l / 2, x + l * 0.36, at, w);
        }
      fill(inks.red);
      c.restore();
    }

    // ---------- the stone: shut, or its two halves, the farther one first
    if (open <= 0.002) block();
    else {
      const away = (way: number) => -(way * ((open * place.gap) / 2 + HALF / 2)) * sin;
      (away(-1) < away(1) ? [-1, 1] : [1, -1]).forEach(half);
    }

    // ---------- the crack, on the shut column: it heals on the face that turns away and runs down the one that comes
    const now = even ? 0 : 1;
    const dying = 1 - ease(0.03, 0.3, open);
    if (open > 0.002) {
      if (dying > 0) embered(f < 0.5 ? now : 1 - now, dying);
    } else {
      if (m.intro < 1 && f === 0) split(leap((m.intro - 0.25) / 0.2), now);
      else {
        split(leap(1 - (f - 0.3) / 0.16), now);
        split(leap((f - 0.5) / 0.17), 1 - now);
      }
    }

    // ---------- the chips that fly as it splits: twelve drawings to a second
    if (m.age >= 0 && m.age < 1.3) {
      const t = Math.floor(m.age * 12) / 12 + 0.04;
      shift = 0;
      c.lineWidth = Math.max(1.2, pen * 0.55);
      c.strokeStyle = inks.paper;
      c.lineJoin = 'miter';
      for (const chip of chips) {
        const [x, y] = on[facing ? 0 : 1](breakAt(facing ? front : back, chip.y), chip.y);
        const cx = x + chip.vx * t * unit;
        const cy = y + (chip.vy * t + 1000 * t * t) * unit;
        const a = chip.turn + chip.spin * t;
        const flat = Math.cos(chip.tip + chip.roll * t);
        c.beginPath();
        path(
          chip.shape.map(([w, r]): P => {
            const px = Math.cos(w) * r * chip.size * unit;
            const py = Math.sin(w) * r * chip.size * unit * flat;
            return [cx + px * Math.cos(a) - py * Math.sin(a), cy + px * Math.sin(a) + py * Math.cos(a), 0];
          }),
        );
        fill(chip.white ? inks.paper : inks.ink);
        c.stroke();
      }
    }
    return 1 / far;
  }

  return { fit, draw };
}
