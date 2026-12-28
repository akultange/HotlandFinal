// The wet pavement: its joints, and the reflections, laid in level strokes that grow towards us.
import { dice, stroke, swell, dash, nib, mix, hold, ease, drift, drift2 } from './ink.js';
import { PAPER, RED, LIT, DEEP, fill, DOOR } from './street.js';

/** Paving: big slabs. Only the joints that catch some light are drawn, each with its own weight. */
export function paving(ctx, S) {
  const { W, H, h, u, tall } = S,
    r = dice(64),
    vx = S.man.x + 560 * S.man.s,
    at = S.right,
    L = S.left,
    foot = (x) => at(at.u(x), 0)[1],
    f0 = foot(at.x0) - h;
  const a = L(-1, 0),
    b = L(14, 0),
    ground = [[-60, H + 60], [-60, a[1]], a, b, [vx, h], at(-7, 0), [W + 60, foot(W + 60)], [W + 60, H + 60]];
  ctx.save();
  ctx.beginPath();
  ground.forEach((q) => ctx.lineTo(q[0], q[1] + 3 * u));
  ctx.closePath();
  ctx.clip();
  // in front of the club: rows parallel to its wall; k = how many times nearer than the wall
  const rows = [1.22, 1.5, 1.88, 2.4, 3.15, 4.3, 6.3],
    row = (k, x) => h + (foot(x) - h) * k,
    split = tall ? 0.3 * W : S.man.x + 470 * S.man.s;
  const lane = (tall ? 0.42 : 0.3) * H,
    ray = (i, y) => vx + ((i * lane) / (H - h)) * (y - h);
  fill(ctx, PAPER, (p) => {
    for (let j = 0; j < rows.length; j++) {
      const k0 = rows[j],
        k1 = rows[j + 1] ?? 9,
        y0 = h + f0 * k0,
        w = hold(0.42 + (k0 - 1) * 0.42, 0.5, 2.1) * u;
      for (let i = -14; i <= 14; i++) {
        const o = i + (j % 2 ? 0.5 : 0),
          xa = ray(o, y0),
          xb = ray(o + 1, y0),
          lit = 0.32 + 0.3 * drift2(i * 0.7, j * 0.9, 21),
          c = r(),
          m0 = r.in(0, 0.35),
          m1 = r.in(0.55, 1),
          g = r(),
          e = r.in(0.4, 1),
          m = r.in(0.6, 1.15);
        if (xa < split || xa > W + 30) continue;
        // the joint across, the joint that runs away
        if (c < lit) {
          const x0 = mix(xa, xb, m0),
            x1 = mix(xa, xb, m1);
          dash(p, x0, row(k0, x0), x1, row(k0, x1), w * m, { a: 0.12, b: 0.6, k: 0.6 });
        }
        if (g < lit * 0.95) {
          const y1 = mix(y0, h + f0 * k1, e),
            A = [ray(o, y0), row(k0, ray(o, y0))],
            B = [ray(o, y1), y1];
          dash(p, B[0], B[1], A[0], A[1], w * 1.15 * m, { a: 0.14, b: 0.7, k: 0.6 });
        }
      }
    }
    // along the house across: long joints that run with its kerb, and between them the ends of the slabs
    if (!tall) {
      const run = [-2.0, -4.3, -7.2, -10.4],
        g = (q, w) => L(q, 0, w),
        wide = (q, w) => hold((g(q, w)[1] - h) * 0.0066, 0.5, 1.5);
      for (const [j, from, to, k] of [
        [0, -0.9, 2.2, 1],
        [0, 2.32, 9, 1],
        [1, -1.7, 0.86, 1],
        [1, 1, 5.6, 1],
        [2, -1.6, 0.1, 0.9],
        [2, 0.2, 2.4, 1.1],
        [3, -1.7, 0.4, 0.8],
      ])
        swell(
          p,
          (t) => g(mix(from, to, t), run[j]),
          44,
          (t) =>
            k *
            wide(mix(from, to, t), run[j]) *
            nib(0.06, 0.2, 0.45)(t) *
            (0.8 + 0.6 * drift(t * 7 + j * 5 + from, 23)),
          0.2,
        );
      for (const [j, q, share] of [
        [0, 0.55, 1],
        [0, 2.32, 1],
        [0, 4.7, 0.8],
        [1, -0.72, 1],
        [1, 1, 1],
        [1, 3.1, 0.7],
        [2, -1.05, 0.9],
        [2, 0.2, 1],
      ]) {
        const m = g(q, run[j]),
          n = g(q, mix(run[j], run[j + 1], share));
        dash(p, m[0], m[1], n[0], n[1], 0.85 * wide(q, run[j]), { a: 0.08, b: 0.3, k: 0.5 });
      }
    }
  });
  ctx.restore();
}

/** Level brush stroke: long, thin, one edge a little ragged, its ends drawn out. */
const level = (p, x, y, l, w, ph = 0) => {
  const n = l > 60 ? 8 : l > 24 ? 6 : 4,
    q = [],
    ws = [],
    f = nib(0.36, 0.5, 0.78);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    q.push(x + (t - 0.5) * l, y + Math.sin(t * 5.2 + ph) * w * 0.14);
    ws.push(w * f(t) * (0.88 + 0.16 * Math.sin(t * 9 + ph * 3)));
  }
  stroke(p, q, ws);
};

/**
 * Reflections on the pavement, one list of strokes for every light: ll, lu, rl, ru = the four pieces of the strips (left / right,
 * lower / upper), hall = the open door, w0.. = the windows, lamp. A stroke is [ink, x, y, length, width, phase, row height].
 */
export function mirror(S) {
  const { H, W, u, tall } = S,
    at = S.right,
    L = S.left,
    D = DOOR,
    groups = {};
  const foot = (x) => at(at.u(x), 0)[1];
  const rows = (x, reach, seed, make) => {
    const r = dice(seed),
      y0 = foot(x) + 3 * u;
    let y = y0;
    const o = [];
    while (y < H + 12) {
      const d = (1.9 * u + Math.min((y - y0) * 0.021, 5 * u)) * r.in(0.7, 1.32),
        far = (y - y0) / reach;
      make(o, y + d / 2, d, far, r);
      y += d;
    }
    return o;
  };
  const strip = (sd, seed) =>
    rows(at(sd * D.strip, 0)[0], 1, seed, (o, y, d, _, r) => {
      const x = at(sd * D.strip, 0)[0],
        y0 = foot(x),
        v = (y - y0) / at.s,
        q = (y - y0) / (H - y0),
        gone = ease(0, 0.5, v) * (v > 3.1 && v < 3.6 ? 0.2 : 1);
      if (r() > mix(0.97, 0.84, q) * gone) return;
      const w = at.s * 0.15 * (1 + v * 0.03),
        body = mix(1.3, 0.62, ease(0, 0.42, q)),
        long = r();
      const wide = w * mix(2, 5.4, long * long) + d * r.in(0.8, 3.4),
        core = w * r.in(0.7, 1.7) + d * r.in(0.1, 1.9) * q * 1.5,
        alone = r() < ease(0.08, 0.3, q) * 0.92,
        white = r() < (alone ? mix(0.46, 0.24, q) : mix(0.96, 0.7, q)),
        a = r(),
        b = r.in(-0.5, 0.5),
        c = r.in(-0.6, 0.6),
        e = r.in(0.75, 1.1),
        g = r() * 6;
      // near the wall a white heart in the red; further on every row of water holds the one or the other
      if (!alone || !white) o.push(['r', x + c * d, y, wide, d * body * e, g, d]);
      if (white)
        o.push([
          'w',
          x + b * (w * 0.5 + d * (alone ? 1.1 : 0.3)),
          y,
          core * (alone ? 1.5 : 1) + (alone ? d * a * 2 : 0),
          d * mix(1.15, 0.5, ease(0, 0.4, q)) * e,
          g + a,
          d,
        ]);
      if (r() < 0.4)
        o.push(['d', x + r.in(-1, 1) * (12 * u + d * 5), y, d * r.in(1.6, 5), d * r.in(0.2, 0.42), r() * 6, d]);
      if (r() < 0.22)
        o.push([
          'r',
          x + r.in(-1, 1) * (w * 1.6 + d * 2.4),
          y + d * 0.4,
          d * r.in(1.4, 3.6),
          d * r.in(0.2, 0.36),
          r() * 6,
          d,
        ]);
    });
  for (const [sd, k, seed] of [
    [-1, 'l', 101],
    [1, 'r', 102],
  ]) {
    const all = strip(sd, seed),
      x = at(sd * D.strip, 0)[0],
      cut = foot(x) + 3.35 * at.s;
    groups[k + 'l'] = all.filter((q) => q[2] < cut);
    groups[k + 'u'] = all.filter((q) => q[2] >= cut);
  }
  // the open door: carpet, bright hall, dark curtains, then the banner far down
  groups.hall = rows(at.x0, 1, 103, (o, y, d, _, r) => {
    const v = (y - foot(at.x0)) / at.s,
      n = 7;
    for (let i = 0; i < n; i++) {
      const a = mix(-2.7, 2.7, (i + r()) / n),
        light =
          1.0 * Math.exp(-(((a - 0.55) / 1.35) ** 2)) * ease(-0.2, 0.5, v) * ease(5.2, 1.6, v) +
          0.62 * Math.exp(-(((a + 1.1) / 1.2) ** 2)) * ease(4.4, 1.2, v) +
          0.34 * ease(8.7, 8.9, v) * ease(9.8, 9.4, v) +
          0.42 * Math.exp(-(((v - 11.7) / 1.5) ** 2)) * Math.exp(-((a / 1.7) ** 2)) +
          0.07;
      if (r() > light * 1.25) {
        r();
        r();
        r();
        r();
        continue;
      }
      const x = at(a, 0)[0],
        l = at.s * r.in(0.35, 1.15) * (0.5 + light) + d * r.in(0.5, 2),
        k = light > 0.72 && r() < 0.5 ? 'l' : light > 0.24 ? 'r' : 'd';
      o.push([k, x, y, l, d * r.in(0.4, 0.86) * hold(0.45 + light * 0.6, 0.35, 1), r() * 6, d]);
      if (light > 0.86 && r() < 0.34) o.push(['w', x + r.in(-4, 4), y, l * 0.4, d * 0.42, r() * 6, d]);
    }
  });
  // windows across the street
  const win = (A, w, seed, dim, drop) => {
    const r = dice(seed),
      a = A(w[0], 0),
      b = A(w[1], 0),
      x0 = a[0],
      x1 = b[0],
      f = (a[1] + b[1]) / 2,
      sc = A.scale((w[0] + w[1]) / 2),
      o = [],
      ya = f + w[2] * sc * drop,
      yb = f + w[3] * sc * drop,
      X = x1 - x0;
    for (let y = ya; y < Math.min(H + 12, yb);) {
      const d = (1.7 * u + Math.min((y - f) * 0.014, 3 * u)) * r.in(0.7, 1.35),
        q = (y - ya) / (yb - ya),
        light = dim * Math.exp(-(((q - 0.45) / 0.3) ** 2)),
        slip = X * 0.05 * drift2(q * 7, seed, 5) + r.in(-0.4, 0.4) * d;
      // its bars stand in the water too: two halves with a gap that wanders, sometimes closed
      const bar = x0 + X * 0.5 + slip,
        half = X * 0.035;
      for (const [p, e] of [
        [x0, bar - half],
        [bar + half, x1],
      ]) {
        if (r() > light * 1.35) {
          r();
          r();
          r();
          r();
          continue;
        }
        const l = (e - p) * r.in(0.45, 1.15),
          c = mix(p, e, r.in(0.35, 0.65)) + slip * 0.6,
          k = light > 0.5 && r() < 0.85 ? 'r' : 'd';
        o.push([k, c, y, l + d * r.in(0, 2), d * r.in(0.42, 0.9) * hold(0.4 + light, 0.4, 1), r() * 6, d]);
      }
      if (r() < 0.16 * light) o.push(['d', mix(x0, x1, r.in(-0.35, 1.35)), y, d * r.in(3, 8), d * 0.34, r() * 6, d]);
      y += d;
    }
    return o;
  };
  S.windows.forEach((w, i) => {
    groups['w' + i] = win(w.side === 'left' ? L : at, w.box, 110 + i, 0.95, w.side === 'left' ? 0.62 : 0.8);
  });
  // the street lamp: a white column that starts whole and comes apart on its way to us; thin light along the horizon
  if (S.lamp) {
    const [lx, ly] = S.lamp,
      r = dice(131),
      o = [],
      far = Math.min(H + 8, ly + 330 * u);
    for (let y = ly + 3 * u; y < far;) {
      const q = (y - ly) / (330 * u),
        d = (1.7 * u + (y - ly) * 0.017) * r.in(0.75, 1.3),
        w = mix(5, 13, ease(0, 0.6, q)) * u,
        whole = mix(1.25, 0.55, ease(0.05, 0.4, q));
      if (r() < mix(1.05, 0.34, ease(0.15, 1, q)) * ease(1.02, 0.8, q)) {
        o.push([
          'w',
          lx + r.in(-0.3, 0.3) * w,
          y,
          w * r.in(0.8, 2) + d * r.in(0, 2),
          d * whole * r.in(0.7, 1.05),
          r() * 6,
          d,
        ]);
        if (r() < 0.3) o.push(['w', lx + r.in(-1, 1) * (w + 9 * u), y + d * 0.3, r.in(4, 12) * u, d * 0.3, r() * 6, d]);
      }
      y += d;
    }
    for (let i = 0; i < 26; i++) {
      const t = r(),
        y = ly + mix(-2, 34, t * t) * u,
        x = lx + (r() * 2 - 1) * mix(120, 60, t) * u,
        near = 1 - Math.abs(x - lx) / (130 * u);
      if (r() < 0.25 + near && x > 60 * u)
        o.push(['w', x, y, r.in(8, 40) * u * (0.4 + near), r.in(0.6, 1.3) * u * (0.6 + 0.6 * near), r() * 6, 2 * u]);
    }
    groups.lamp = o;
  }
  void W;
  void tall;
  return groups;
}

/** What a wet black table holds of the same lights: closer strokes, stiller water. */
export function gloss(S) {
  const { u } = S,
    { x, y, rx, ry } = S.table,
    at = S.right,
    out = {};
  const col = (cx, w, seed, share, inks) => {
    const r = dice(seed),
      o = [],
      half = ry * Math.sqrt(Math.max(0, 1 - ((cx - x) / rx) ** 2));
    let q = y - half + 5 * u;
    while (q < y + half - 2 * u) {
      const d = r.in(2.4, 4.6) * u;
      if (r() < share) {
        o.push(['r', cx + r.in(-0.4, 0.4) * d, q, w * r.in(1.6, 3.1) + d, d * r.in(0.5, 0.8), r() * 6, d * 0.6]);
        if (inks && r() < 0.8)
          o.push(['w', cx, q, w * r.in(0.8, 1.4) + d * 0.6, d * r.in(0.34, 0.5), r() * 6, d * 0.6]);
      }
      q += d;
    }
    return o;
  };
  const w = at.s * 0.16;
  out.lu = col(at(-DOOR.strip, 0)[0], w, 141, 0.86, true);
  out.ru = col(at(DOOR.strip, 0)[0], w, 142, 0.8, true);
  return out;
}

const INKS = { d: DEEP, r: RED, l: LIT, w: PAPER };
/** Draws one of `loop` drawings of a list of strokes. They keep their places and only slide and stretch, the way water is animated by hand. */
export function wave(ctx, strokes, k, loop) {
  const out = {},
    t = (k / loop) * Math.PI * 2;
  for (const [c, x, y, l, w, ph, d] of strokes) {
    const s = Math.sin(t + ph),
      s2 = Math.sin(2 * t + ph * 2.3 + y * 0.05);
    level((out[c] ??= new Path2D()), x + s * d * 0.5, y, l * (1 + 0.2 * s2), w * (1 - 0.14 * s), ph + t);
  }
  for (const c of 'drlw')
    if (out[c]) {
      ctx.fillStyle = INKS[c];
      ctx.fill(out[c]);
    }
}
/** The box round a list of strokes: [x, y, w, h]. */
export function extent(strokes) {
  let a = 1e9,
    b = 1e9,
    c = -1e9,
    e = -1e9;
  for (const [, x, y, l, w, , d] of strokes) {
    const q = l * 0.62 + d;
    a = Math.min(a, x - q);
    c = Math.max(c, x + q);
    b = Math.min(b, y - w - 1);
    e = Math.max(e, y + w + 1);
  }
  return [a, b, c - a, e - b];
}
