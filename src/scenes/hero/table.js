// The table by us: black gloss, a cut-crystal glass of something red, an ashtray with a lit cigarette.
import { dice, stroke, swell, dash, shape, nib, mix, hold, ease, drift } from './ink.js';
import { INK, PAPER, RED, LIT, DEEP, fill } from './street.js';

const TAU = Math.PI * 2;
/** A round thing standing on the table: pt(angle, z) with z 0 = foot, 1 = rim. Angle PI/2 is the side towards us. */
const round =
  (x, y, r0, r1, h, e0, e1) =>
  (a, z, k = 1) => {
    const r = mix(r0, r1, z) * k;
    return [x + r * Math.cos(a), y - z * h + r * mix(e0, e1, z) * Math.sin(a)];
  };
const mixP = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const arc = (p, f, a, b, w, n = 40) => swell(p, (t) => f(mix(a, b, t)), n, w, 0.2);

export const LIP = 13;
/** The black of the table: its top and its thick edge. */
export function slab(ctx, S) {
  const { x, y, rx, ry, s } = S.table;
  ctx.fillStyle = INK;
  for (const d of [LIP * s, 0]) {
    ctx.beginPath();
    ctx.ellipse(x, y + d, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
}
/** Its edge in the light, and the drops lying on it. */
export function top(ctx, S) {
  const { x, y, rx, ry, s } = S.table,
    r = dice(301),
    e = (a, k = 1) => [x + rx * k * Math.cos(a), y + ry * k * Math.sin(a)],
    lip = LIP * s;
  fill(ctx, PAPER, (p) => {
    // drops of rain lying on the gloss
    for (let i = 0; i < 78; i++) {
      const a = r() * TAU,
        k = Math.sqrt(r()) * 0.95,
        q = e(a, k),
        l = r.in(1.2, 4.6) * s * (0.7 + (0.5 * (q[1] - y + ry)) / (2 * ry));
      if (q[0] > x + rx * 0.62 && r() < 0.5) continue;
      dash(p, q[0] - l, q[1], q[0] + l, q[1] + r.in(-0.3, 0.3), l * r.in(0.32, 0.6), {
        a: 0.35,
        b: 0.45,
        k: 0.5,
        bow: -l * 0.12,
      });
    }
    // the edge: one line round the far side, heavy where it turns to us
    arc(
      p,
      (a) => e(a),
      Math.PI * 0.82,
      Math.PI * 1.96,
      (t) =>
        s *
        (1.7 + 1.5 * Math.exp(-(((t - 0.12) / 0.1) ** 2))) *
        (drift(t * 34, 7) > 0.62 ? 0 : 0.75 + 0.45 * drift(t * 13, 3)),
      150,
    );
    arc(
      p,
      (a) => e(a),
      Math.PI * 0.12,
      Math.PI * 0.94,
      (t) => s * 2.2 * (drift(t * 26, 9) > 0.55 ? 0 : 0.7 + 0.5 * drift(t * 11, 4)),
      130,
    );
    arc(
      p,
      (a) => {
        const q = e(a);
        return [q[0], q[1] + lip];
      },
      Math.PI * 0.4,
      Math.PI * 1.02,
      (t) => s * 1.2 * (drift(t * 20, 19) > 0.35 ? 0 : 0.8) * ease(0, 0.3, t),
      110,
    );
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * mix(0.74, 1.03, r()),
        q = e(a);
      dash(p, q[0], q[1] + 2 * s, q[0], q[1] + lip * r.in(0.5, 0.95), s * r.in(0.5, 1), { a: 0.1, b: 0.6 });
    }
  });
}

/** What the neon does to the edge of the table. */
export function glow(ctx, S) {
  const { x, y, rx, ry, s } = S.table,
    e = (a, k = 1) => [x + rx * k * Math.cos(a), y + ry * k * Math.sin(a)],
    a0 = (px) => TAU - Math.acos(hold((px - x) / rx, -1, 1));
  const l = S.right(-3.95, 0)[0],
    q = S.right(3.95, 0)[0];
  for (const [m, w] of [
    [a0(l), 0.2],
    [a0(q), 0.14],
  ]) {
    fill(ctx, RED, (p) =>
      arc(
        p,
        (a) => e(a, 0.982),
        m - w,
        m + w,
        (t) => s * 2.6 * nib(0.45, 0.45, 0.8)(t),
        30,
      ),
    );
    fill(ctx, PAPER, (p) =>
      arc(
        p,
        (a) => e(a, 0.984),
        m - w * 0.3,
        m + w * 0.3,
        (t) => s * 1.7 * nib(0.45, 0.45, 0.8)(t),
        20,
      ),
    );
  }
}

/** The glass. Its cuts run round it both ways; between them each face takes the light its own way. */
export function glass(ctx, S) {
  const { glass: g, s } = S.table,
    [x, y] = g,
    R1 = 57 * s,
    R0 = 51 * s,
    H = 128 * s,
    f = round(x, y, R0, R1, H, 0.155, 0.13),
    r = dice(333);
  const P = Math.PI,
    front = (a) => Math.sin(a) > -0.02;
  // black body, so nothing busy shows through
  fill(ctx, INK, (p) => {
    const o = [];
    for (let i = 0; i <= 24; i++) o.push(f((i / 24) * P, 0));
    for (let i = 0; i <= 24; i++) o.push(f(P + (i / 24) * P, 1));
    shape(p, o);
  });
  const n = 18,
    z0 = 0.155,
    z1 = 0.8,
    M = 7,
    dz = (z1 - z0) / M,
    level = 0.45,
    step = TAU / n;
  /** how the light falls round the glass: the street lamp from the left, a window from the right */
  const shine = (a) => {
    const c = Math.cos(a);
    return (
      0.95 * Math.exp(-(((c + 0.58) / 0.2) ** 2)) +
      0.8 * Math.exp(-(((c - 0.36) / 0.16) ** 2)) +
      0.6 * Math.exp(-(((c - 0.93) / 0.1) ** 2)) +
      0.4 * Math.exp(-(((c + 0.97) / 0.08) ** 2))
    );
  };
  const P3 = (color, list) => fill(ctx, color, (p) => list.forEach((q) => shape(p, q)));
  // the drink behind the cuts
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) ctx.lineTo(...f((i / 24) * P, z0));
  for (let i = 24; i >= 0; i--) ctx.lineTo(...f((i / 24) * P, level));
  ctx.closePath();
  ctx.fillStyle = DEEP;
  ctx.fill();
  ctx.restore();
  const paper = [],
    lit = [],
    red = [],
    ink = [],
    thin = [];
  for (let j = 0; j <= M; j++)
    for (let i = 0; i < n; i++) {
      const a = (i + (j % 2 ? 0.5 : 0)) * step + 0.05,
        zc = z0 + dz * j,
        k = r(),
        k2 = r();
      if (!front(a)) continue;
      const g = 0.9,
        up = j === M ? 0 : g,
        dn = j === 0 ? 0 : g,
        T = f(a, zc + dz * up),
        B = f(a, zc - dz * dn),
        L = f(a - step * 0.5 * g, zc),
        Q = f(a + step * 0.5 * g, zc),
        C = f(a - step * 0.06, zc + dz * 0.12),
        s1 = shine(a) * mix(0.7, 1.25, k),
        wet = zc < level - dz * 0.4;
      if (wet) {
        // under the surface: red glass, its left upper face hot, its lower ones nearly black
        const glow = Math.exp(-(((Math.cos(a) - 0.12) / 0.5) ** 2)) * mix(0.75, 1.25, k2);
        ink.push([B, L, C]);
        if (glow < 0.8) ink.push([B, Q, C]);
        (glow > 0.62 ? lit : glow > 0.3 ? red : ink).push([T, L, C]);
        if (glow > 0.45) red.push([T, Q, C]);
        if (s1 > 0.78) paper.push([T, mixP(T, L, 0.8), mixP(T, C, 0.72)]);
      } else {
        if (s1 > 0.5) paper.push([T, L, C]);
        else if (s1 > 0.2) thin.push([T, L, s1], [C, L, s1 * 0.8]);
        if (s1 > 0.92) paper.push([B, Q, mixP(C, Q, 0.55)]);
        else if (s1 > 0.28) thin.push([B, Q, s1]);
        if (s1 > 0.12) thin.push([T, Q, 0.35 + s1 * 0.5]);
        else if (k2 < 0.8) thin.push([T, Q, 0.12], [B, L, 0.1]);
      }
    }
  P3(INK, ink);
  P3(RED, red);
  P3(LIT, lit);
  P3(PAPER, paper);
  fill(ctx, PAPER, (p) =>
    thin.forEach(([a, b, v]) =>
      dash(p, a[0], a[1], b[0], b[1], s * hold(0.5 + v * 0.9, 0.5, 1.4), { a: 0.1, b: 0.5, k: 0.6 }),
    ),
  );
  // the surface of the drink
  fill(ctx, LIT, (p) =>
    arc(
      p,
      (a) => f(a, level, 0.96),
      0.08,
      P - 0.08,
      (t) => s * (0.6 + 1 * Math.sin(t * P)) * (0.8 + 0.5 * drift(t * 9, 3)),
      50,
    ),
  );
  fill(ctx, RED, (p) =>
    arc(
      p,
      (a) => f(a, level, 0.96),
      P + 0.15,
      TAU - 0.15,
      () => s * 0.7,
      40,
    ),
  );
  fill(ctx, PAPER, (p) => {
    // long upright cuts from the points of the diamonds towards the plain rim
    for (let i = 0; i < n; i++) {
      const a = (i + (M % 2 ? 0.5 : 0)) * step + 0.05,
        l = r.in(0.05, 0.13),
        v = shine(a);
      if (!front(a) || v < 0.1) continue;
      swell(
        p,
        (t) => f(a, mix(z1 + 0.01, z1 + 0.03 + l, t)),
        8,
        (t) => s * (0.7 + 1.1 * v) * nib(0.05, 0.85, 0.8)(t),
        0.2,
      );
    }
    // the wall of the glass left and right, a long glint, the rim
    for (const [a, w, k, z] of [
      [P, 1.7, 1, 0.02],
      [0, 1.5, 1, 0.02],
      [P * 0.985, 0.7, 0.95, 0.5],
      [0.05, 0.8, 0.95, 0.55],
    ])
      swell(
        p,
        (t) => f(a, mix(z, 0.985, t), k),
        40,
        (t) => s * w * (0.72 + 0.6 * drift(t * 6 + a * 3 + k * 9, 6)),
        0.25,
      );
    swell(
      p,
      (t) => f(P * 0.83, mix(0.87, 0.965, t)),
      14,
      (t) => s * 3.4 * nib(0.1, 0.2, 0.4)(t),
      0.3,
    );
    swell(
      p,
      (t) => f(P * 0.785, mix(0.88, 0.955, t)),
      14,
      (t) => s * 1.1 * nib(0.1, 0.2, 0.4)(t),
      0.3,
    );
    swell(
      p,
      (t) => f(P * 0.3, mix(0.89, 0.96, t)),
      14,
      (t) => s * 1.6 * nib(0.1, 0.2, 0.4)(t),
      0.3,
    );
    arc(
      p,
      (a) => f(a, 1),
      0.02,
      P - 0.02,
      (t) =>
        s *
        (0.9 + 1.7 * Math.exp(-(((t - 0.7) / 0.2) ** 2)) + 0.9 * Math.exp(-(((t - 0.28) / 0.1) ** 2))) *
        (0.8 + 0.35 * drift(t * 9, 8)),
      60,
    );
    arc(
      p,
      (a) => f(a, 1),
      P,
      TAU,
      (t) => s * 1.15 * (drift(t * 10, 5) > 0.35 ? 0 : 0.95),
      60,
    );
    arc(
      p,
      (a) => f(a, 0.985, 0.94),
      0.5,
      P - 0.9,
      (t) => s * 0.7 * (0.5 + 0.6 * drift(t * 7, 28)),
      40,
    );
  });
  // the heavy foot: blocks of white and black
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) ctx.lineTo(...f((i / 24) * P, 0));
  for (let i = 24; i >= 0; i--) ctx.lineTo(...f((i / 24) * P, z0 - 0.012));
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.clip();
  fill(ctx, PAPER, (p) => {
    for (const [a, b, u, v] of [
      [0.03, 0.09, 0, 1],
      [0.12, 0.2, 0.05, 0.9],
      [0.215, 0.24, 0, 1],
      [0.27, 0.36, 0.1, 1],
      [0.375, 0.39, 0, 0.8],
      [0.44, 0.56, 0, 1],
      [0.575, 0.59, 0.2, 1],
      [0.7, 0.725, 0, 0.75],
      [0.8, 0.88, 0.3, 1],
      [0.92, 0.975, 0, 1],
    ]) {
      const A = a * P,
        B = b * P,
        o = [];
      for (let i = 0; i <= 5; i++) o.push(f(mix(A, B, i / 5), u * z0));
      for (let i = 5; i >= 0; i--) o.push(f(mix(A, B, i / 5) + 0.02, v * z0));
      shape(p, o);
    }
  });
  fill(ctx, RED, (p) => {
    for (const [a, b] of [
      [0.245, 0.265],
      [0.6, 0.64],
      [0.73, 0.77],
    ])
      shape(p, [f(a * P, 0.03), f(b * P, 0.03), f(b * P, 0.12), f(a * P, 0.12)]);
  });
  fill(ctx, INK, (p) => {
    for (let i = 0; i < 15; i++) {
      const a = r.in(0.05, 0.95) * P;
      dash(p, ...f(a, z0), ...f(a + r.in(-0.05, 0.05), r.in(0, 0.07)), s * r.in(0.6, 2), { a: 0.1, b: 0.7 });
    }
  });
  ctx.restore();
  fill(ctx, PAPER, (p) => {
    arc(
      p,
      (a) => f(a, 0),
      0.02,
      P - 0.02,
      (t) => s * (1.2 + 1.2 * Math.sin(t * P)) * (0.7 + 0.5 * drift(t * 8, 11)),
      60,
    );
    arc(
      p,
      (a) => f(a, z0),
      0.1,
      P - 0.1,
      (t) => s * 0.9 * (drift(t * 12, 13) > 0.3 ? 0 : 1),
      60,
    );
  });
}

/** The glass and the tray again, upside down in the gloss: only what a wet black table would keep. */
export function below(ctx, S, k = 0, part = 0) {
  const { glass: g, tray: q, s } = S.table,
    t = (k / 6) * TAU;
  // whole near the foot, then torn into level strokes
  const col = (color, x, w, y0, y1, seed, gap = 1) =>
    fill(ctx, color, (p) => {
      const r = dice(seed);
      let y = y0;
      while (y < y1) {
        const q = (y - y0) / (y1 - y0),
          d = r.in(1.5, 3.4) * s,
          a = r() * 6,
          l = w * mix(0.55, 1.7, r() ** 2) + d * q * r.in(0, 1.6),
          o = (Math.sin(t + a) * 0.6 + Math.sin(t + y * 0.35) * 0.7) * s;
        if (r() < gap * mix(1.15, 0.6, q))
          dash(p, x - l / 2 + o, y, x + l / 2 + o, y, d * mix(1.35, 0.5, q), { a: 0.3, b: 0.4, k: 0.55 });
        y += d;
      }
    });
  const [x, y] = g;
  if (part === 0) {
    col(PAPER, x - 45 * s, 4 * s, y + 8 * s, y + 62 * s, 401, 0.85);
    col(PAPER, x + 45 * s, 4 * s, y + 8 * s, y + 62 * s, 402, 0.8);
    col(PAPER, x + 3 * s, 11 * s, y + 10 * s, y + 24 * s, 403);
    col(RED, x + 8 * s, 34 * s, y + 24 * s, y + 46 * s, 404, 0.9);
    col(DEEP, x - 22 * s, 22 * s, y + 25 * s, y + 44 * s, 405, 0.8);
    col(LIT, x + 10 * s, 13 * s, y + 27 * s, y + 41 * s, 406, 0.75);
    col(PAPER, x + 24 * s, 7 * s, y + 9 * s, y + 20 * s, 407);
    for (const [dx, w, a, b, n] of [
      [-30, 3, 48, 66, 408],
      [-13, 3, 46, 68, 409],
      [2, 5, 45, 64, 410],
      [18, 3, 48, 68, 411],
      [33, 3, 46, 60, 412],
    ])
      col(PAPER, x + dx * s, w * s, y + a * s, y + b * s, n, 0.6);
  }
  if (q && part === 1) {
    const [a, b] = q;
    col(PAPER, a - 54 * s, 3 * s, b + 6 * s, b + 30 * s, 420, 0.8);
    col(PAPER, a + 54 * s, 3 * s, b + 6 * s, b + 28 * s, 421, 0.75);
    col(PAPER, a - 12 * s, 9 * s, b + 10 * s, b + 38 * s, 422, 0.75);
    col(PAPER, a + 24 * s, 7 * s, b + 9 * s, b + 34 * s, 423, 0.65);
  }
}

/** The ashtray and the cigarette. Returns where the smoke starts. */
export function tray(ctx, S) {
  const { tray: q, s } = S.table;
  if (!q) return null;
  const [x, y] = q,
    P = Math.PI,
    f = round(x, y, 56 * s, 59 * s, 30 * s, 0.165, 0.155),
    r = dice(355);
  fill(ctx, INK, (p) => {
    const o = [];
    for (let i = 0; i <= 24; i++) o.push(f((i / 24) * P, 0));
    for (let i = 0; i <= 24; i++) o.push(f(P + (i / 24) * P, 1));
    shape(p, o);
  });
  const inner = (a, k = 0.86, d = 2) => {
    const c = f(a, 1, k);
    return [c[0], c[1] + d * s];
  };
  fill(ctx, PAPER, (p) => {
    // far rim, the hollow
    arc(
      p,
      (a) => f(a, 1),
      P,
      2 * P,
      (t) => s * 1.7 * (drift(t * 11, 23) > 0.55 ? 0 : 0.95),
      60,
    );
    arc(
      p,
      (a) => inner(a),
      P + 0.2,
      2 * P - 0.2,
      (t) => s * 1 * (drift(t * 9, 25) > 0.2 ? 0 : 1),
      50,
    );
    for (const [a, w] of [
      [1.78, 6],
      [1.83, 2],
      [1.2, 2.2],
      [1.34, 1.2],
      [1.9, 1.6],
    ]) {
      const m = f(a * P, 1, 0.98),
        n = inner(a * P, 0.86, 7);
      dash(p, m[0], m[1] + 1 * s, n[0], n[1], w * s, { a: 0.1, b: 0.3, k: 0.4 });
    }
  });
  // the cigarette lies across, its lit end over the hollow
  const tip = [x - 17 * s, y - 32.5 * s],
    end = [x + 77 * s, y - 44 * s],
    dx = end[0] - tip[0],
    dy = end[1] - tip[1],
    L = Math.hypot(dx, dy),
    ux = dx / L,
    uy = dy / L,
    h = 3.5 * s;
  const at = (d, o) => [tip[0] + ux * d * s - uy * o * h, tip[1] + uy * d * s + ux * o * h];
  fill(ctx, INK, (p) => shape(p, [at(-3, -1.7), at(97, -1.7), at(97, 1.7), at(-3, 1.7)]));
  fill(ctx, PAPER, (p) => {
    shape(p, [at(9, -1), at(68, -1), at(68, 1), at(9, 1)]);
    shape(p, [at(70.4, -1), at(94.4, -1), at(94.4, 1), at(70.4, 1)]);
  });
  fill(ctx, INK, (p) => {
    for (let i = 0; i < 11; i++) {
      const d = 12 + i * 5.2;
      dash(p, ...at(d + 3, 0.25), ...at(d, 0.98), 0.9 * s, { a: 0.1, b: 0.3 });
    }
    for (let i = 0; i < 9; i++)
      dash(p, ...at(72 + i * 2.5, r.in(-0.7, 0)), ...at(71.4 + i * 2.5, 0.95), 0.9 * s, { a: 0.2, b: 0.2 });
  });
  fill(ctx, PAPER, (p) => {
    for (let i = 0; i < 7; i++)
      dash(p, ...at(1.2 + i * 1.15, -0.95), ...at(0.8 + i * 1.15, 0.95), 0.55 * s, { a: 0.2, b: 0.2 });
  });
  // near rim and the thick wall in front, over the cigarette's shade
  fill(ctx, PAPER, (p) => {
    arc(
      p,
      (a) => f(a, 1),
      0.02,
      P - 0.02,
      (t) => s * (1.5 + 1.2 * Math.sin(t * P)) * (0.75 + 0.45 * drift(t * 10, 31)),
      70,
    );
    for (const a of [P, 0])
      swell(
        p,
        (t) => f(a, mix(0.05, 0.98, t)),
        14,
        () => s * 2,
        0.3,
      );
    arc(
      p,
      (a) => f(a, 0),
      0.03,
      P - 0.03,
      (t) => s * 1.5 * (drift(t * 11, 33) > 0.45 ? 0.2 : 0.9),
      60,
    );
    // cut facets, wide and narrow, each with its own height
    for (const [a, b, u, v] of [
      [0.95, 0.972, 0.06, 0.93],
      [0.862, 0.9, 0, 0.9],
      [0.806, 0.818, 0.12, 0.8],
      [0.655, 0.742, 0.02, 0.9],
      [0.628, 0.64, 0.22, 0.9],
      [0.52, 0.53, 0, 0.55],
      [0.43, 0.442, 0.2, 0.92],
      [0.288, 0.35, 0, 0.9],
      [0.262, 0.272, 0.08, 0.72],
      [0.128, 0.162, 0.02, 0.9],
      [0.05, 0.062, 0.1, 0.9],
    ]) {
      const o = [];
      for (let i = 0; i <= 4; i++) o.push(f(mix(a, b, i / 4) * P, u));
      for (let i = 4; i >= 0; i--) o.push(f((mix(a, b, i / 4) + 0.005) * P, v));
      shape(p, o);
    }
  });
  fill(ctx, RED, (p) => {
    const m = f(0.975 * P, 0.9),
      n = f(0.97 * P, 0.25);
    dash(p, m[0] + 3 * s, m[1], n[0] + 3 * s, n[1], 2.4 * s, { a: 0.1, b: 0.4 });
  });
  // the same slanting cuts as in the foot of the glass
  fill(ctx, INK, (p) => {
    for (const [a, n] of [
      [0.655, 5],
      [0.288, 4],
      [0.862, 2],
      [0.128, 2],
    ])
      for (let i = 0; i < n; i++) {
        const q = a + 0.018 * i + r.in(0, 0.01),
          m = f(q * P, r.in(0.35, 0.62)),
          e = f((q + 0.022) * P, -0.05);
        dash(p, m[0], m[1], e[0], e[1], s * r.in(0.8, 1.7), { a: 0.7, b: 0.1, k: 0.7 });
      }
  });
  return { tip: at(3, 0), ash: at(8, 0) };
}

/** The coal at the end of the cigarette; heat 0..1. */
export function ember(ctx, S, tip, heat) {
  const s = S.table.s,
    [x, y] = tip;
  fill(ctx, INK, (p) =>
    shape(p, [
      [x - 5.4 * s, y - 4.6 * s],
      [x + 3.6 * s, y - 5 * s],
      [x + 3.6 * s, y + 4.4 * s],
      [x - 5.4 * s, y + 5 * s],
    ]),
  );
  fill(ctx, heat > 0.55 ? LIT : heat > 0.2 ? RED : DEEP, (p) =>
    shape(
      p,
      [
        [x + 3 * s, y - 3.6 * s],
        [x - 1 * s, y - 3.4 * s],
        [x - 4.4 * s, y - 1 * s],
        [x - 4.2 * s, y + 1.8 * s],
        [x - 0.6 * s, y + 3.5 * s],
        [x + 3 * s, y + 3.1 * s],
      ],
      true,
    ),
  );
  if (heat > 0.4)
    fill(ctx, PAPER, (p) =>
      dash(p, x - 2.6 * s, y - 1.1 * s, x + 1 * s, y + 0.6 * s, 2 * s * heat, { a: 0.3, b: 0.3 }),
    );
  fill(ctx, INK, (p) => {
    dash(p, x + 2.4 * s, y - 3.4 * s, x + 0.4 * s, y + 3.2 * s, 0.9 * s);
    dash(p, x - 0.6 * s, y - 3 * s, x - 1.8 * s, y + 0.6 * s, 0.7 * s);
  });
}
void stroke;
