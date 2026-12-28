// The shape of a break. A crack is one jagged line through the wall, and its two edges are that same line, drawn apart: so it
// stands open where it runs across the pull and closes to a hair where it runs along it, and its two sides always fit.
import { drift, rng } from './chance';

export type Point = [x: number, y: number];
/** A line on its way through the wall, and at each point of it: the scroll at which the wall goes there, how far it is drawn
 *  apart, and how much of the light behind the wall comes through. */
export interface Line {
  p: Point[];
  s: number[];
  w: number[];
  e: number[];
}
/** The numbers of one short piece: its two ends (x0 y0 x1 y1), how far and which way the wall is drawn apart at each, the
 *  scroll at which each goes, the light at each, the hair it is before it opens (half its width at each end), a chance. */
export const PIECE = 15;
/** Of a stretch of light on the wall: its ends, the scroll and the red at each, how strong that is, and how strong the light
 *  that falls on the wall there from outside. */
export const GLOW = 10;
/** Of a corner of a facet of bare plaster: x y, its shade, the scroll. */
export const CORNER = 4;
export interface Shape {
  pieces: Float32Array;
  glows: Float32Array;
  splinters: Float32Array;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where a line really turns: the points it can't do without, at least one every `far`. */
function corners(p: Point[], near: number, far: number): number[] {
  const keep = new Set([0, p.length - 1]);
  const look = (a: number, b: number) => {
    if (b - a < 2) return;
    const [x0, y0] = p[a],
      [x1, y1] = p[b],
      l = Math.hypot(x1 - x0, y1 - y0) || 1;
    let most = 0,
      at = (a + b) >> 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((p[i][0] - x0) * (y1 - y0) - (p[i][1] - y0) * (x1 - x0)) / l;
      if (d > most) {
        most = d;
        at = i;
      }
    }
    if (most < near && l < far) return;
    keep.add(at);
    look(a, at);
    look(at, b);
  };
  look(0, p.length - 1);
  return [...keep].sort((a, b) => a - b);
}

/** The lines, broken. `bare`: whether a place is clear of the words. */
export function shape(lines: Line[], size: number, seed: number, bare: (x: number, y: number) => boolean): Shape {
  const rand = rng(seed + 77);
  const pieces: number[] = [],
    glows: number[] = [],
    splinters: number[] = [];
  const step = 2.1 * Math.max(0.8, size);

  /** The same line as it breaks: straight from corner to corner nowhere, rough at every scale. */
  const broken = (line: Line, rough: number): Line => {
    const at = corners(line.p, 5 * size, 44 * size);
    const out: Line = { p: [line.p[0]], s: [line.s[0]], w: [line.w[0]], e: [line.e[0]] };
    for (let k = 1; k < at.length; k++) {
      const a = at[k - 1],
        b = at[k];
      const pts: Point[] = [];
      const split = (ax: number, ay: number, bx: number, by: number) => {
        const dx = bx - ax,
          dy = by - ay,
          l = Math.hypot(dx, dy);
        if (l <= step) {
          pts.push([bx, by]);
          return;
        }
        // now and then a sharp kick, mostly a small one
        const g = (rand() - 0.5) * 2;
        const kick = Math.sign(g) * Math.abs(g) ** 1.7 * rough * l ** 0.74;
        const t = 0.5 + (rand() - 0.5) * 0.4;
        const mx = ax + dx * t - (dy / l) * kick,
          my = ay + dy * t + (dx / l) * kick;
        split(ax, ay, mx, my);
        split(mx, my, bx, by);
      };
      split(...line.p[a], ...line.p[b]);
      const n = pts.length;
      pts.forEach((q, i) => {
        const f = lerp(a, b, (i + 1) / n),
          j = Math.min(line.p.length - 2, Math.floor(f)),
          t = f - j;
        out.p.push(q);
        out.s.push(lerp(line.s[j], line.s[j + 1], t));
        out.w.push(lerp(line.w[j], line.w[j + 1], t));
        out.e.push(lerp(line.e[j], line.e[j + 1], t));
      });
    }
    return out;
  };

  /** Which way the wall is drawn apart along a line: across its general run, and a little along it. */
  const pulls = (line: Line, reach: number): Point[] => {
    const { p, w } = line,
      n = p.length,
      half = Math.max(2, Math.round(reach / step));
    let along = 0;
    return p.map((q, i) => {
      if (i) along += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]);
      const a = p[Math.max(0, i - half)],
        b = p[Math.min(n - 1, i + half)];
      const run =
        Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2 + (drift(along / (150 * size), 2.5, seed + 21) - 0.5) * 1.9;
      return [Math.cos(run) * w[i], Math.sin(run) * w[i]];
    });
  };

  /** A line laid down: its pieces. */
  const lay = (line: Line, o: Point[], hair: number) => {
    const { p, s, w, e } = line;
    const thin = (i: number) => Math.min(hair * size, 0.12 * size + w[i] * 0.4);
    for (let i = 1; i < p.length; i++)
      pieces.push(
        ...p[i - 1],
        ...p[i],
        ...o[i - 1],
        ...o[i],
        s[i - 1],
        s[i],
        e[i - 1],
        e[i],
        thin(i - 1),
        thin(i),
        rand(),
      );
  };
  /** The light on the wall along it: the red it lets out, and what falls there from outside, in patches, more where it stands
   *  open. */
  const shine = (line: Line, red: number, lit: number) => {
    const { p, s, w, e } = line,
      hop = Math.max(1, Math.round((9 * size) / step));
    for (let i = 0; i < p.length - 1; i += hop) {
      const j = Math.min(p.length - 1, i + hop);
      const patch = drift(p[i][0] / (170 * size), p[i][1] / (170 * size), seed + 40),
        there = Math.min(1, 0.22 + w[i] / (4 * size)) * (0.25 + 1.1 * patch);
      glows.push(...p[i], ...p[j], s[i], s[j], e[i], e[j], red, lit * there);
    }
  };

  /** Where the wall's dark skin has come off along an edge of the break: the raw plaster under it, in facets, each falling
   *  towards the break its own way and lit as it lies. `much`: how much of the edge is bare, and how far from it. */
  const flake = (line: Line, o: Point[], side: number, much: (i: number) => number, last: number) => {
    const { p, s } = line,
      n = p.length;
    const edge = (i: number): Point => [p[i][0] + o[i][0] * 0.5 * side, p[i][1] + o[i][1] * 0.5 * side];
    const out = (i: number): Point => {
      const a = p[Math.max(0, i - 3)],
        b = p[Math.min(n - 1, i + 3)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(-(b[1] - a[1]) / l) * side, ((b[0] - a[0]) / l) * side];
    };
    /** A facet of three corners, `x, y` the way it falls, `low` how far down it each corner lies. */
    const facet = (c: Point[], low: number[], x: number, y: number, go: number) => {
      const turn = (rand() - 0.5) * 2.2,
        fx = x * Math.cos(turn) - y * Math.sin(turn),
        fy = x * Math.sin(turn) + y * Math.cos(turn),
        steep = 0.35 + 0.75 * rand();
      // the light comes from above, a little from the left
      const lit = Math.cos(steep) * 0.42 + Math.sin(steep) * (fx * -0.42 + fy * -0.907) * 1.05;
      const shade = Math.min(1, Math.max(0, lit)) * (0.7 + 0.5 * rand());
      c.forEach((q, j) => splinters.push(q[0], q[1], shade * (1.12 - 0.5 * low[j]) * (0.8 + 0.4 * rand()), go));
    };
    /** The skin's own edge there, a hair thick: it catches the light where it looks up at it, and throws a little shadow on
     *  the plaster where it doesn't. */
    const rim = (a: Point, b: Point, x: number, y: number, go: number) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.3) return;
      let nx = -(b[1] - a[1]) / l,
        ny = (b[0] - a[0]) / l;
      if (nx * x + ny * y < 0) [nx, ny] = [-nx, -ny];
      const lit = nx * -0.42 + ny * -0.907,
        t = (lit > 0 ? -(0.2 + 0.45 * rand()) : 0.4 + 0.7 * rand()) * size,
        shade = lit > 0 ? 0.3 + 0.75 * lit * rand() : 0;
      const c: Point = [b[0] + nx * t, b[1] + ny * t],
        d: Point = [a[0] + nx * t, a[1] + ny * t];
      for (const q of [a, b, c, a, c, d]) splinters.push(q[0], q[1], shade, go);
    };
    for (let i = Math.round(rand() * 14); i < last;) {
      const m = much(i);
      if (m <= 0.02 || rand() > 0.35 + 0.6 * m) {
        i += Math.round(((4 + 22 * rand()) * size) / step);
        continue;
      }
      // one bare stretch: knots along the edge, the skin's own broken line beyond them
      const knots = 2 + Math.floor((2 + 9 * m) * rand() + 1.5 * m);
      const at: number[] = [i];
      for (let k = 0; k < knots; k++)
        at.push(at[k] + Math.max(1, Math.round(((1.6 + 6.5 * rand() ** 1.4) * size) / step)));
      if (at[knots] >= last) break;
      const deep = (0.7 + 4.6 * m * (0.35 + 0.65 * rand())) * size;
      const far: Point[] = at.map((q, k) => {
        const u = k / knots,
          d = deep * Math.sin(Math.PI * u) ** 0.55 * (k === 0 || k === knots ? 0 : 0.35 + 0.85 * rand()),
          [x, y] = edge(q),
          [nx, ny] = out(q),
          slip = (rand() - 0.5) * 2.4 * size;
        return k === 0 || k === knots ? [x, y] : [x + nx * d - ny * slip, y + ny * d + nx * slip];
      });
      for (let k = 1; k <= knots; k++) {
        const A = edge(at[k - 1]),
          B = edge(at[k]),
          C = far[k],
          D = far[k - 1],
          [nx, ny] = out(at[k]),
          go = s[at[k]] + 40 + rand() * 90;
        const t = 0.35 + 0.3 * rand(),
          v = 0.35 + 0.35 * rand(),
          M: Point = [
            lerp(lerp(A[0], B[0], t), lerp(D[0], C[0], t), v),
            lerp(lerp(A[1], B[1], t), lerp(D[1], C[1], t), v),
          ];
        facet([A, B, M], [1, 1, 0.5], -nx, -ny, go);
        facet([B, C, M], [1, 0, 0.5], -nx, -ny, go);
        facet([C, D, M], [0, 0, 0.5], -nx, -ny, go);
        facet([D, A, M], [0, 1, 0.5], -nx, -ny, go);
        rim(D, C, -nx, -ny, go);
      }
      i = at[knots] + Math.round(((1 + 10 * rand()) * size * (1.3 - m)) / step);
    }
  };

  lines.forEach((rough, which) => {
    if (rough.p.length < 2) return;
    const main = which === 0;
    const line = broken(rough, main ? 0.4 : 0.36);
    const o = pulls(line, (main ? 60 : 30) * size);
    lay(line, o, main ? 0.42 : 0.34);
    shine(line, main ? 1 : 0.6, main ? 1 : 0.55);
    const n = line.p.length;
    const run = (px: number) => Math.round((px * size) / step);

    // ---------- where the way was not clear, it went two ways at once: a piece of the wall stands between them ----------
    for (let i = run(40 + 80 * rand()); i < n - run(120); i += run(90 + 190 * rand())) {
      if (line.w[i] < 0.9 * size || (!main && rand() < 0.7)) continue;
      const len = run(22 + 60 * rand() ** 1.6);
      if (i + len >= n - 4) break;
      const side = rand() < 0.5 ? -1 : 1,
        [ax, ay] = line.p[i],
        [bx, by] = line.p[i + len],
        l = Math.hypot(bx - ax, by - ay);
      if (l < 10 * size) continue;
      const out = l * (0.13 + 0.2 * rand()) * side,
        nx = -(by - ay) / l,
        ny = (bx - ax) / l,
        k = 0.3 + 0.5 * rand();
      const other: Line = { p: [], s: [], w: [], e: [] };
      const m = 5;
      for (let q = 0; q <= m; q++) {
        const t = q / m,
          j = Math.min(n - 1, i + Math.round(len * t)),
          far = Math.sin(Math.PI * t) ** 0.8 * out * (q % m ? 0.75 + 0.5 * rand() : 0);
        other.p.push([lerp(ax, bx, t) + nx * far, lerp(ay, by, t) + ny * far]);
        other.s.push(line.s[j] + 20 * Math.sin(Math.PI * t));
        other.w.push(line.w[j] * k + 0.25 * size);
        other.e.push(line.e[j] * 0.7);
      }
      if (!other.p.every(([x, y]) => bare(x, y))) continue;
      const b = broken(other, 0.4);
      lay(b, pulls(b, 20 * size), 0.34);
    }

    // ---------- hairs that leave it ----------
    for (let i = run(12 + 20 * rand()); i < n - run(60); i += run((main ? 16 : 26) + 60 * rand())) {
      const a = line.p[Math.max(0, i - 6)],
        b = line.p[Math.min(n - 1, i + 6)];
      const side = rand() < 0.5 ? -1 : 1;
      let turn = Math.atan2(b[1] - a[1], b[0] - a[0]) + side * (0.5 + 0.8 * rand());
      const long = (5 + 42 * rand() ** 2.6) * size,
        m = Math.max(2, Math.round(long / (7 * size)));
      let [x, y] = line.p[i];
      const h: Line = { p: [[x, y]], s: [line.s[i] + 10], w: [0.3 * size], e: [line.e[i] * 0.4] };
      for (let q = 1; q <= m; q++) {
        turn += (rand() - 0.5) * 0.7;
        x += (Math.cos(turn) * long) / m;
        y += (Math.sin(turn) * long) / m;
        if (!bare(x, y)) break;
        h.p.push([x, y]);
        h.s.push(line.s[i] + 10 + (long * q) / m);
        h.w.push(0.3 * size * (1 - q / m));
        h.e.push(line.e[i] * 0.4 * (1 - q / m));
      }
      if (h.p.length < 2) continue;
      const f = broken(h, 0.34);
      lay(f, pulls(f, 14 * size), 0.26);
    }

    // ---------- the wall's skin gone from its edges, most where it stands open ----------
    const last = main ? n - run(70) : n - 3;
    const much = (i: number) => Math.min(1, (main ? 0.1 : -0.12) + (line.w[i] / size) * (main ? 0.2 : 0.3));
    flake(line, o, 1, much, last);
    flake(line, o, -1, much, last);
  });
  return { pieces: new Float32Array(pieces), glows: new Float32Array(glows), splinters: new Float32Array(splinters) };
}
