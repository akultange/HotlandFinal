// The street: the club's front with its door, the wall across, the windows, the cracks.
import { dice, swell, stroke, dash, crack, shape, nib, mix, hold, ease, drift, drift2 } from './ink.js';
import { figure } from './people.js';

export const INK = '#050505',
  PAPER = '#f2efea',
  RED = '#e3160b',
  LIT = '#ff2b18',
  DEEP = '#8f0b07';
export const fill = (ctx, color, draw) => {
  const p = new Path2D();
  draw(p);
  ctx.fillStyle = color;
  ctx.fill(p);
};
const poly = (path, P) => shape(path, P);
const bump = (v, m, s) => Math.exp(-(((v - m) / s) ** 2));

/** Neon: the red bleeds (the one thing in the picture that may glow), then a red skin, then the white-hot core. */
export function neon(ctx, pts, w, dpr, glow = 1) {
  const run = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.shadowColor = 'rgba(227,22,11,.95)';
  for (const [b, a] of [
    [w * 7, 0.55],
    [w * 3.2, 0.8],
    [w * 1.2, 1],
  ]) {
    ctx.globalAlpha = a * glow;
    ctx.shadowBlur = b * dpr;
    run(w * 1.7, '#e3160b');
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.shadowColor = 'transparent';
  run(w * 1.9, LIT);
  run(w * 1.05, PAPER);
  ctx.restore();
}

// ------------------------------------------------------------------ the door
export const DOOR = { half: 2.75, sill: 1.26, top: 8.6, strip: 3.95, tip: 26 };
/** how high the upper tubes go: out of the picture */
const tipOf = (at, u) => Math.min(DOOR.tip, at.hc + at.h / at.scale(u) + 0.9);

/** Everything of the door that is always there: black, faintly red. */
export function doorDark(ctx, at) {
  const px = at.s,
    r = dice(5),
    D = DOOR;
  // pilasters: black lacquer that mirrors the strips in thin upright lines
  for (const sd of [-1, 1]) {
    fill(ctx, DEEP, (p) => {
      for (const u of [2.95, 3.12, 3.34, 3.52, 3.68])
        swell(
          p,
          (t) => at(sd * u, mix(0.4, 16.5, t)),
          46,
          (t) => px * 0.05 * (0.6 + 0.8 * drift(t * 9 + u * 7, 3)) * (0.5 + 0.7 * bump(t, 0.3, 0.3)),
          0.35,
        );
    });
    fill(ctx, RED, (p) => {
      for (const u of [3.04, 3.44, 3.6])
        swell(
          p,
          (t) => at(sd * u, mix(1, 16, t)),
          60,
          (t) => px * 0.1 * Math.max(0, drift(t * 6 + u * 11 + sd, 8) - 0.18),
          0.35,
        );
    });
  }
  // the tubes themselves, for the moments when they are out
  fill(ctx, DEEP, (p) => {
    for (const sd of [-1, 1])
      for (const o of [-0.07, 0.07])
        for (const [a, b] of [
          [0.45, 3.28],
          [3.55, tipOf(at, sd * D.strip)],
        ])
          swell(
            p,
            (t) => at(sd * D.strip + o, mix(a, b, t), -0.12),
            20,
            () => Math.max(0.6, px * 0.018),
            0.2,
          );
  });
  void r;
}

/** The light inside, the people, the stairs: the picture's one warm place. */
export function doorInside(ctx, at) {
  const px = at.s,
    D = DOOR,
    r = dice(77);
  const mouth = [at(-D.half, D.sill), at(-D.half, D.top), at(D.half, D.top), at(D.half, D.sill)];
  ctx.save();
  ctx.beginPath();
  mouth.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  // curtains across the far wall: each fold is one line that swells towards the light
  const W = 6,
    gap = 0.165,
    lu = 0.1,
    lv = 2.5;
  const tone = (u, v, k) =>
    (1.25 * Math.exp(-(((u - lu) / 1.75) ** 2) - ((v - lv) / (v > lv ? 2.0 : 3)) ** 2) +
      0.5 * Math.exp(-(((u + 2.1) / 1.2) ** 2) - ((v - 1.9) / 1.7) ** 2) +
      0.17 * ease(7.8, 2.5, v)) *
      k +
    0.02;
  const folds = [];
  for (let u = -3.5; u < 4; u += gap) folds.push([u + r.in(-0.03, 0.03), r.in(0.55, 1.25), r() * 50]);
  const pass = (color, w, min) =>
    fill(ctx, color, (p) => {
      for (const [u, k, s] of folds)
        swell(
          p,
          (t) => at(u, mix(1.1, 8.8, t), W),
          40,
          (t) => {
            const v = mix(1.1, 8.8, t);
            return gap * px * 0.87 * hold(w(tone(u, v, k) * (0.85 + 0.3 * drift(v * 1.4 + s, 4)), u, v), 0, 1.04);
          },
          min,
        );
    });
  pass(DEEP, (q) => q * 1.9 + 0.05, 0.5);
  pass(RED, (q) => (q - 0.13) * 1.55, 0.4);
  pass(LIT, (q) => (q - 0.55) * 1.2, 0.4);
  pass(PAPER, (q) => (q - 0.74) * 1.9, 0.35);
  // black folds cut back into the light, leaning with the rain
  fill(ctx, INK, (p) => {
    for (let i = 0; i < 26; i++) {
      const u = r.in(-1.6, 2),
        v = r.in(2.7, 5.2),
        l = r.in(0.5, 1.3),
        a = at(u, v, W),
        b = at(u - l * 0.36, v - l, W);
      dash(p, a[0], a[1], b[0], b[1], px * r.in(0.02, 0.05), { a: 0.4, b: 0.5 });
    }
  });
  // the left wall of the hall, going in
  fill(ctx, INK, (p) =>
    poly(p, [at(-D.half, D.sill), at(-D.half, D.top), at(-D.half, D.top, W), at(-D.half, D.sill, W)]),
  );
  fill(ctx, RED, (p) => {
    for (let i = 1; i < 6; i++) {
      const w = (i / 6) * W;
      swell(
        p,
        (t) => at(-D.half, mix(D.sill, 7, t), w),
        24,
        (t) => px * 0.06 * ease(0.75, 0.05, t) * (0.5 + 0.5 * drift(i * 3 + t * 5, 2)),
        0.35,
      );
    }
  });
  ctx.restore();
}

/** A bent neon tube with a width at every point. */
function tube(ctx, pts, ws, dpr, glow) {
  const flat = pts.flat(),
    run = (k, color) =>
      fill(ctx, color, (p) =>
        stroke(
          p,
          flat,
          ws.map((w) => w * k),
        ),
      ),
    w = ws[ws.length >> 1];
  ctx.save();
  ctx.shadowColor = 'rgba(227,22,11,.95)';
  for (const [b, a] of [
    [w * 6, 0.5],
    [w * 2.6, 0.8],
  ]) {
    ctx.globalAlpha = a * glow;
    ctx.shadowBlur = b * dpr;
    run(1.7, RED);
  }
  ctx.restore();
  run(1.95, LIT);
  run(1.02, PAPER);
}
/** The spiral of neon that hangs in the hall: rings seen from below, each smaller than the last. */
export function spiral(ctx, at, dpr) {
  const px = at.s,
    u0 = -0.55,
    w = 2.4,
    turns = 2.35,
    N = 180,
    base = Math.max(1.05, px * 0.07),
    all = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      a = Math.PI * 1.02 + t * Math.PI * 2 * turns,
      R = mix(1.72, 0.8, Math.pow(t, 0.8)),
      v = mix(7.86, 6.42, t),
      [x, y] = at(u0 + R * Math.cos(a), v, w),
      n = -Math.sin(a);
    all.push([[x, y - n * R * px * 0.27], base * (1 + 0.2 * n) * hold(i / 3, 0.4, 1) * hold((N - i) / 3, 0.4, 1), n]);
  }
  ctx.strokeStyle = RED;
  ctx.lineWidth = Math.max(0.5, px * 0.018);
  ctx.beginPath();
  for (const [u, v] of [
    [-2.1, 7.75],
    [-0.5, 6.7],
    [1.0, 7.5],
  ]) {
    const a = at(u, 8.6, w),
      b = at(u, v, w);
    ctx.moveTo(...a);
    ctx.lineTo(...b);
  }
  ctx.stroke();
  tube(
    ctx,
    all.map((q) => q[0]),
    all.map((q) => q[1]),
    dpr,
    0.85,
  );
  // where a nearer ring passes in front of a farther one, a thin black line keeps them apart
  let run = [];
  const flush = () => {
    if (run.length > 8) {
      const p = run.map((q) => q[0]),
        W = run.map((q) => q[1]);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      fill(ctx, INK, (c) =>
        stroke(
          c,
          p.slice(3, -3).flat(),
          W.slice(3, -3).map((q) => q * 2.7),
        ),
      );
      ctx.restore();
      fill(ctx, LIT, (c) =>
        stroke(
          c,
          p.flat(),
          W.map((q) => q * 1.95),
        ),
      );
      fill(ctx, PAPER, (c) =>
        stroke(
          c,
          p.flat(),
          W.map((q) => q * 1.02),
        ),
      );
    }
    run = [];
  };
  for (const q of all) {
    if (q[2] > 0.25) run.push(q);
    else flush();
  }
  flush();
}

/** The beam over the door and the banner with the club's letter. */
export function banner(ctx, at) {
  const px = at.s,
    D = DOOR;
  const B = 2.5,
    b0 = 9.95,
    b1 = 17,
    cu = 0,
    cv = 11.72;
  ctx.save();
  ctx.beginPath();
  [at(-B, b0), at(-B, b1), at(B, b1), at(B, b0)].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  // engraved cloth: slanting lines that close up into solid red round the letter
  const gap = 0.125,
    k = 0.42;
  const tone = (u, v) => {
    const d = Math.hypot((u - cu) / 1.7, (v - cv) / (v > cv ? 2.2 : 1.75));
    return hold(1.42 - d * 0.92 + 0.1 * drift2(u * 2.2, v * 2.2, 6), 0.13, 1.1);
  };
  fill(ctx, RED, (p) => {
    for (let c = -B - (b1 - b0) * k; c < B + 0.2; c += gap)
      swell(
        p,
        (t) => at(c + t * (b1 - b0) * k, mix(b0, b1, t)),
        44,
        (t) => {
          const v = mix(b0, b1, t),
            u = c + (v - b0) * k;
          return Math.abs(u) > B ? 0 : gap * px * 0.93 * 1.06 * tone(u, v);
        },
        0.35,
      );
  });
  // the letter
  const H = (P) => P.map(([x, y]) => at(cu + x * 1.02, cv + y * 1.2));
  fill(ctx, INK, (p) => {
    for (const s of [-1, 1]) {
      shape(
        p,
        H([
          [s * 0.52, 1],
          [s * 1.02, 1],
          [s * 1.02, 0.94],
          [s * 0.86, 0.86],
          [s * 0.86, -0.86],
          [s * 1.02, -0.94],
          [s * 1.02, -1],
          [s * 0.36, -1],
          [s * 0.36, -0.94],
          [s * 0.52, -0.86],
          [s * 0.52, 0.86],
          [s * 0.36, 0.94],
          [s * 0.36, 1],
        ]),
      );
      shape(
        p,
        H(
          [
            [s * 0.92, 0.09],
            [s * 0.86, 0.0],
            [s * 0.92, -0.09],
            [s * 0.83, 0],
          ].map(([x, y]) => [x * 1.03, y]),
        ),
      );
    }
    shape(
      p,
      H([
        [-0.56, 0.07],
        [0.56, 0.07],
        [0.56, -0.07],
        [-0.56, -0.07],
      ]),
    );
    shape(
      p,
      H([
        [0, 0.19],
        [0.1, 0],
        [0, -0.19],
        [-0.1, 0],
      ]),
    );
  });
  ctx.restore();
  // the beam: black, its underside catches the light of the hall
  const q = 3.2,
    f = -0.9;
  fill(ctx, INK, (p) => poly(p, [at(-q, 8.55, f), at(-q, 9.8, f), at(q, 9.8, f), at(q, 8.55, f)]));
  fill(ctx, RED, (p) => {
    poly(p, [at(-q, 8.62, f), at(q, 8.62, f), at(D.half + 0.1, 8.5), at(-D.half - 0.1, 8.5)]);
    swell(
      p,
      (t) => at(mix(-q, q, t), 9.8, f),
      40,
      (t) => px * 0.05 * (0.7 + 0.5 * drift(t * 8, 5)),
      0.3,
    );
    swell(
      p,
      (t) => at(mix(-q, q, t), 9.02, f),
      50,
      (t) => px * 0.07 * Math.max(0, 0.3 + drift(t * 11, 15)),
      0.3,
    );
  });
  fill(ctx, LIT, (p) =>
    swell(
      p,
      (t) => at(mix(-q, q, t), 8.6, f),
      50,
      (t) => px * 0.05 * (0.8 + 0.6 * drift(t * 14, 7)),
      0.3,
    ),
  );
  // the coffers of the underside
  fill(ctx, INK, (p) => {
    for (let i = -5; i <= 5; i++) {
      const u = i * 0.56,
        c = i % 2 ? 0.022 : 0.05;
      poly(p, [at(u - c, 8.64, f), at(u - c, 8.49), at(u + c, 8.49), at(u + c, 8.64, f)]);
    }
  });
}

/** One strip of neon and what its light does to the wall beside it. sd = side, low = its lower piece. */
export function strip(ctx, at, sd, low, dpr) {
  const px = at.s,
    U = DOOR.strip * sd,
    v0 = low ? 0.45 : 3.55,
    v1 = low ? 3.28 : tipOf(at, U),
    r = dice(sd * 7 + (low ? 3 : 0) + 40);
  // hatching that leans with the rain, strong at the tube, gone two metres off
  const k = 0.42,
    gap = 0.135;
  for (const out of [1, -1]) {
    const far = out > 0 ? 1.85 : 0.62;
    fill(ctx, RED, (p) => {
      for (let v = v0 - 0.4; v < v1; v += gap) {
        const l = far * r.in(0.6, 1.05) * (0.8 + 0.45 * drift(v * 0.55 + sd * 9 + out, 12)),
          s = r() * 60,
          dir = out * sd;
        swell(
          p,
          (t) => at(U + dir * (0.1 + t * l), v + ((dir * t * l) / k) * 0.42),
          12,
          (t) =>
            v + ((dir * t * l) / k) * 0.42 < 0.2
              ? 0
              : gap *
                px *
                (out > 0 ? 0.62 : 0.5) *
                Math.pow(1 - t, 1.25) *
                (0.75 + 0.35 * drift(s + t * 4, 6)) *
                hold((v - v0 + 0.9) / 1.2, 0.2, 1) *
                hold((v1 - v + 0.6) / 1.4, 0.2, 1),
          0.35,
        );
      }
    });
  }
  const pts = [];
  for (let i = 0; i <= 24; i++) pts.push(at(U, mix(v0, v1, i / 24), -0.12));
  neon(ctx, pts, Math.max(2, px * (low ? 0.12 : 0.145)), dpr);
}

/** Stairs with the red carpet that comes down towards us. */
export function stairs(ctx, at) {
  const px = at.s,
    r = dice(15),
    n = 7,
    rise = DOOR.sill / n;
  for (let i = 0; i < n; i++) {
    const v1 = DOOR.sill - i * rise,
      v0 = v1 - rise,
      w = -0.36 * (i + 1),
      hw = 2.95 + i * 0.17;
    fill(ctx, INK, (p) =>
      poly(p, [at(-hw, v0, w), at(-hw, v1 + 0.02, w + 0.36), at(hw, v1 + 0.02, w + 0.36), at(hw, v0, w)]),
    );
    // riser of the carpet, solid; its tread, thin and brighter
    fill(ctx, RED, (p) =>
      poly(p, [
        at(-1.05 - i * 0.05, v0 + rise * 0.16, w),
        at(-1.05 - i * 0.05, v1 - rise * 0.12, w),
        at(1.05 + i * 0.05, v1 - rise * 0.12, w),
        at(1.05 + i * 0.05, v0 + rise * 0.16, w),
      ]),
    );
    fill(ctx, LIT, (p) =>
      swell(
        p,
        (t) => at(mix(-1.08 - i * 0.05, 1.08 + i * 0.05, t), v1, w),
        14,
        (t) => px * 0.045 * (0.9 + 0.4 * drift(t * 6 + i * 3, 3)),
        0.3,
      ),
    );
    // lit edges to both sides, broken like in reference 3
    fill(ctx, i % 2 ? RED : PAPER, (p) => {
      for (const sd of [-1, 1]) {
        let u = 1.2 + i * 0.05;
        while (u < hw) {
          const l = r.in(0.5, 1.7),
            e = Math.min(hw, u + l),
            s0 = r() * 40;
          swell(
            p,
            (t) => at(sd * mix(u, e, t), v1, w),
            14,
            (t) =>
              px * 0.034 * nib(0.08, 0.3, 0.5)(t) * (0.75 + 0.5 * drift(s0 + t * l * 3, 5)) * (1.25 - (0.7 * u) / hw),
            0.22,
          );
          u = e + r.in(0.05, 0.3);
        }
      }
    });
  }
}

/** Who stands in the light: a man with his hands in his pockets, a hat and a lady, and one on his way up. */
export function people(ctx, at) {
  const D = DOOR.sill;
  const cast = [
    ['hat', -1.86, D, 2.4, 1.04, 1],
    ['lady', -1.08, D, 2.2, 1.04, 1],
    ['man', 1.24, D, 1.5, 1.08, 1],
  ];
  for (const [k, u, v, w, s, f] of cast) {
    fill(ctx, RED, (p) => figure(p, at, k, u + 0.04, v + 0.015, w, { size: s, flip: f }));
    fill(ctx, INK, (p) => figure(p, at, k, u, v, w, { size: s, flip: f }));
  }
}
/** The two leaves, thrown open: black, edged with light. */
export function leaves(ctx, at) {
  const px = at.s,
    D = DOOR;
  for (const [sd, w, col] of [
    [-1, -2.5, PAPER],
    [1, -2.5, RED],
  ]) {
    const u = sd * (D.half + 0.02),
      P = [at(u, D.sill, 0), at(u, D.top - 0.1, 0), at(u + sd * 0.12, D.top - 0.1, w), at(u + sd * 0.12, D.sill, w)];
    fill(ctx, INK, (p) => poly(p, P));
    fill(ctx, col, (p) =>
      swell(
        p,
        (t) => at(u + sd * 0.12, mix(D.sill, D.top - 0.1, t), w),
        50,
        (t) => px * 0.055 * (0.75 + 0.6 * drift(t * 9, sd + 5)),
        0.3,
      ),
    );
    fill(ctx, RED, (p) => {
      swell(
        p,
        (t) => at(u, mix(D.sill, D.top, t), 0),
        40,
        () => px * 0.035,
        0.3,
      );
      for (const [a, b] of [
        [1.7, 4.4],
        [4.8, 7.9],
      ])
        for (const w2 of [-0.55, -2.05])
          swell(
            p,
            (t) => at(u + sd * 0.05, mix(a, b, t), w2),
            20,
            (t) => px * 0.03 * (0.7 + 0.6 * drift(t * 6 + a, 4)),
            0.3,
          );
    });
  }
}

// ------------------------------------------------------------------ walls
/** An upright or level edge that catches light: long strokes, a few lifts of the pen. */
function edge(path, at2, r, a, b, w, { gap = 0.16, long = [1.2, 4], keep = 1, dim = null } = {}) {
  let q = a;
  while (q < b) {
    const e = Math.min(b, q + r.in(long[0], long[1])),
      s = r() * 90;
    if (r() < keep)
      swell(
        path,
        (t) => at2(mix(q, e, t)),
        Math.max(8, Math.round((e - q) * 9)),
        (t) =>
          w * nib(0.12, 0.2, 0.6)(t) * (0.75 + 0.55 * drift(s + t * (e - q) * 2.2, 5)) * (dim ? dim(mix(q, e, t)) : 1),
        0.22,
      );
    q = e + r.in(gap * 0.4, gap * 1.6);
  }
}
/** Hatching on a wall: rows of slanting strokes, `tone(u, v)` 0..1 says how strong. */
function hatch(path, at, r, u0, u1, v0, v1, gap, tone, { k = 0.42, cut = 0.35, len = [0.5, 1.4] } = {}) {
  const px = at.s;
  for (let c = u0 - (v1 - v0) * k; c < u1; c += gap) {
    let v = v0 + r.in(-0.4, 0.2);
    while (v < v1) {
      const l = r.in(len[0], len[1]),
        a = v,
        s = r() * 90;
      swell(
        path,
        (t) => at(c + (a + t * l - v0) * k, a + t * l),
        7,
        (t) => {
          const vv = a + t * l,
            u = c + (vv - v0) * k;
          if (u < u0 || u > u1 || vv < v0 || vv > v1) return 0;
          return gap * px * 0.62 * tone(u, vv) * nib(0.25, 0.35, 0.6)(t) * (0.85 + 0.3 * drift(s + t * 3, 3));
        },
        cut,
      );
      v = a + l + r.in(0.02, 0.12);
    }
  }
}

/** The club's wall round the door: its corner towards the street, level courses, cracks. */
export function frontWall(ctx, at, S) {
  const px = at.s,
    r = dice(21),
    end = at.u(S.W + 80),
    C = S.corner,
    calm = (u, v) => S.calm(at(u, v)[1]);
  fill(ctx, PAPER, (p) => {
    // the corner, and the little light that gets round it
    edge(p, (v) => at(C, v), r, 0.05, 17, px * 0.062, { gap: 0.12, long: [0.7, 3.4], dim: (v) => calm(C, v) });
    hatch(
      p,
      at,
      r,
      C + 0.02,
      C + (S.tall ? 1.1 : 0.95),
      0.2,
      16,
      0.15,
      (u, v) => hold(0.64 - (u - C) * (S.tall ? 0.85 : 0.98) + 0.55 * drift(v * 0.8, 31), 0, 0.8) * calm(u, v),
      { len: [0.3, 0.9] },
    );
    // level courses give the wall its depth
    for (const v of [3.42, 9.35]) {
      edge(p, (u) => at(u, v), r, C, -4.9, px * 0.034, { long: [0.3, 0.9], keep: 0.7 });
      edge(p, (u) => at(u, v), r, 6.2, end, px * 0.036, { long: [0.4, 1.8], keep: 0.72 });
    }
    // the foot of the wall
    edge(p, (u) => at(u, 0), r, C, -3.6, px * 0.045, { long: [0.3, 1.1], keep: 0.8 });
    edge(p, (u) => at(u, 0), r, 3.7, end, px * 0.05, { long: [0.4, 1.6], keep: 0.85 });
    // a shallow pier to the right of the door
    if (end > 6.4) {
      edge(p, (v) => at(6.35, v), r, 0.1, 17, px * 0.05, { gap: 0.2, long: [0.5, 2.6], keep: 0.9 });
      hatch(
        p,
        at,
        r,
        6.4,
        8.2,
        0.2,
        14,
        0.15,
        (u, v) => hold(0.66 - (u - 6.4) * 0.62 + 0.5 * drift2(u * 0.8, v * 0.42, 44) - 0.12, 0, 0.75),
        { len: [0.4, 1.3] },
      );
    }
  });
  // cracks start at the corners of the windows and run down with the lean of the rain
  fill(ctx, PAPER, (p) => {
    const w = Math.max(0.8, px * 0.036),
      q = (u0, v0, u1, v1, o = 1) => {
        if (Math.min(u0, u1) > end) return;
        const a = at(u0, v0),
          b = at(u1, v1);
        crack(p, r, a[0], a[1], b[0], b[1], { w: w * o, u: S.u });
      };
    q(8.7, 4.0, 6.5, 0.5);
    q(6.42, 7.0, 8.6, 11.2, 0.9);
    q(7.7, 2.5, 8.1, 0.2, 0.7);
    q(11.15, 9.0, 13.6, 13.4, 1.1);
    q(9.6, 0.1, 11.9, 3.9, 0.9);
    q(C + 0.1, 9.6, -5.1, 12.9, 0.8);
    q(C + 0.1, 3.1, -5.5, 0.5, 0.7);
  });
}

/** The house across the street, running away from us to the right. */
/** Courses of stone, each block hatched on its own; `tone(u, v)` 0..1, `skip(u0, u1, v0, v1)` leaves a block out. */
export function masonry(path, at, r, u0, u1, v0, v1, tone, skip, rise = 0.62, gap = 0.125) {
  const k = 0.42;
  for (let j = 0, v = v0; v < v1; v += rise, j++) {
    let u = u0 - (j % 2 ? 0.65 : 0) - r.in(0, 0.2);
    while (u < u1) {
      const l = r.in(1.05, 1.6),
        a = Math.max(u0, u + 0.035),
        b = Math.min(u1, u + l - 0.035),
        own = r.in(0.35, 1.05);
      u += l;
      if (b - a < 0.12 || (skip && skip(a, b, v, v + rise))) continue;
      const px = at.scale((a + b) / 2),
        q = tone((a + b) / 2, v + rise / 2) * own;
      if (q < 0.08) continue;
      const g = Math.max(gap, 3.1 / px);
      for (let c = a - rise * k; c < b; c += g) {
        const t0 = Math.max(0.05, (a - c) / (rise * k)),
          t1 = Math.min(0.95, (b - c) / (rise * k));
        if (t1 - t0 < 0.12) continue;
        const p = at(c + t0 * rise * k, v + t0 * rise),
          e = at(c + t1 * rise * k, v + t1 * rise);
        dash(path, p[0], p[1], e[0], e[1], g * px * hold(q * r.in(0.55, 0.85), 0, 0.8), {
          a: 0.16,
          b: 0.3,
          k: 0.6,
          n: 3,
        });
      }
    }
  }
}

export function sideWall(ctx, at, S) {
  const px = at.s,
    r = dice(33),
    far = 14;
  // the street lamp on the last stones before the corner, and the corner itself: whole stones, each with its own hatching
  if (S.lamp)
    fill(ctx, PAPER, (p) => {
      const u = S.u,
        q0 = dice(64),
        m = (at(far, 0)[1] - S.lamp[1] + 112 * u) / at.scale(far),
        top = 10.9,
        rise = 0.68,
        gap = 3.7 * u;
      const lit = (v) => (v < m ? 1 - 0.35 * ease(m, 0, v) : 0.13 + 0.87 * Math.exp(-(((v - m) / 1.9) ** 2)));
      for (let v = 0.1, j = 0; v < top; v += rise, j++)
        for (let b = far, l; b > 7.4; b -= l + 0.12) {
          l = q0.in(1.5, 2.3) * (b === far && j % 2 ? 0.55 : 1);
          const c = b - l,
            tone =
              1.15 *
              Math.exp((c + l * 0.6 - far) / 2.5) *
              lit(v + rise / 2) *
              S.calm(at(b, v + rise / 2)[1]) *
              q0.in(0.62, 1.1);
          if (tone < 0.17) continue;
          const A = at(c, v + 0.03),
            B = at(b, v + 0.03),
            D = at(c, v + rise - 0.03),
            h = A[1] - D[1],
            w = B[0] - A[0],
            foot = (x) => mix(A[1], B[1], (x - A[0]) / w),
            head = (x) => mix(D[1], at(b, v + rise - 0.03)[1], (x - A[0]) / w);
          for (let x = A[0] - h * 0.364; x < B[0]; x += gap) {
            const t0 = Math.max(0, (A[0] - x) / (h * 0.364)),
              t1 = Math.min(1, (B[0] - x) / (h * 0.364));
            if (t1 - t0 < 0.15) continue;
            const x0 = x + t0 * h * 0.364,
              x1 = x + t1 * h * 0.364;
            dash(
              p,
              x0,
              mix(foot(x0), head(x0), t0),
              x1,
              mix(foot(x1), head(x1), t1),
              gap * hold(tone * q0.in(0.75, 1.05), 0.16, 0.95),
              { a: 0.12, b: 0.22, k: 0.55, n: 3 },
            );
          }
        }
      swell(
        p,
        (t) => at(far, mix(0, top, t)),
        90,
        (t) =>
          2.3 *
          u *
          (0.75 + 0.6 * drift(t * 17, 8)) *
          lit(t * top) *
          S.calm(at(far, t * top)[1]) *
          nib(0.02, 0.2, 0.5)(t),
        0.3,
      );
    });
  fill(ctx, PAPER, (p) => {
    // its foot: a few long brush lines of uneven length that lift where the wall is dry; under them the edge of the kerb
    const foot = (a, b, w, down, sd) => {
      const A = at(a, 0),
        B = at(b, 0),
        sa = at.scale(a),
        sb = at.scale(b);
      swell(
        p,
        (t) => [mix(A[0], B[0], t), mix(A[1] + sa * down, B[1] + sb * down, t)],
        70,
        (t) => w * mix(sa, sb, t) * nib(0.05, 0.12, 0.45)(t) * (0.8 + 0.5 * drift(sd + t * 7, 5)),
        0.22,
      );
    };
    foot(-0.5, 1.02, 0.036, 0, 3);
    foot(1.12, 3.3, 0.042, 0, 9);
    foot(3.42, 3.95, 0.034, 0, 14);
    foot(4.3, far, 0.05, 0, 21);
    foot(-0.4, 0.62, 0.018, 0.17, 33);
    foot(1.5, 2.9, 0.018, 0.17, 41);
    if (!S.tall) {
      const w = Math.max(0.8, px * 0.014);
      for (const [a, b, c, d, o] of [
        [1.05, 3.4, 0.1, 0.7, 1],
        [2.95, 7.4, 4.25, 10.4, 0.9],
        [6.25, 3.35, 5.3, 0.3, 0.75],
        [8.05, 7.4, 9.3, 9.8, 0.6],
      ]) {
        const m = at(a, b),
          n = at(c, d);
        crack(p, r, m[0], m[1], n[0], n[1], { w: w * o, u: S.u * (a > 5 ? 0.6 : 1) });
      }
    }
  });
}

// ------------------------------------------------------------------ windows
const bars = (u0, u1, v0, v1) => {
  const w = u1 - u0,
    h = v1 - v0,
    m = [[u0 + w / 2 - w * 0.045, u0 + w / 2 + w * 0.045]];
  for (const q of [0.25, 0.75]) m.push([u0 + w * q - w * 0.016, u0 + w * q + w * 0.016]);
  return {
    m,
    t: [1, 2, 3, 4].map((i) => {
      const y = v0 + (h * i) / 5,
        k = h * (i === 3 ? 0.019 : 0.0085);
      return [y - k, y + k];
    }),
  };
};
/** Lit glass: slanting strokes that close into solid red in the middle and thin out to black above and below. */
export function glass(ctx, at, [u0, u1, v0, v1], seed = 1) {
  const r = dice(seed),
    px = at.scale((u0 + u1) / 2),
    um = (u0 + u1) / 2,
    vm = mix(v0, v1, r.in(0.5, 0.6)),
    h = v1 - v0,
    w = u1 - u0;
  const sx = Math.abs(at(um + 0.5, vm)[0] - at(um - 0.5, vm)[0]),
    k = (0.364 * px) / sx,
    gap = Math.max(2.6, px * 0.062) / sx;
  ctx.save();
  ctx.beginPath();
  [at(u0, v0), at(u0, v1), at(u1, v1), at(u1, v0)].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  const pane = Array.from({ length: 20 }, () => r.in(0.62, 1.12));
  const tone = (u, v) => {
    const c = hold(Math.floor(((u - u0) / w) * 4), 0, 3),
      l = hold(Math.floor(((v - v0) / h) * 5), 0, 4),
      d = (v - vm) / h;
    return (
      (1.45 * Math.exp(-((d / 0.33) ** 2)) + 0.06) *
      pane[l * 4 + c] *
      (0.85 + 0.4 * drift2(u * 5, v * 1.6, seed)) *
      (1 - 0.25 * Math.abs((u - um) / (w / 2)) ** 2)
    );
  };
  const rows = (color, f, min) =>
    fill(ctx, color, (p) => {
      for (let c = u0 - h * k; c < u1; c += gap)
        swell(
          p,
          (t) => at(c + t * h * k, v0 + t * h),
          46,
          (t) => gap * sx * hold(f(tone(c + t * h * k, v0 + t * h)), 0, 1.12),
          min,
        );
    });
  rows(DEEP, (q) => q * 1.3 + 0.1, 0.4);
  rows(RED, (q) => (q - 0.18) * 1.15, 0.35);
  rows(LIT, (q) => (q - 1.0) * 1.6, 0.4);
  // water on the panes, and what hangs behind them
  fill(ctx, INK, (p) => {
    for (let i = 0; i < 30; i++) {
      const a = r.in(u0 - 0.1, u1 + 0.3),
        b = r.in(v0 + h * 0.1, v1),
        l = h * r.in(0.05, 0.26),
        m = at(a, b),
        n = at(a - l * k * 0.92, b - l);
      dash(p, m[0], m[1], n[0], n[1], px * r.in(0.012, 0.055), { a: 0.35, b: 0.5 });
    }
  });
  ctx.restore();
}
/** The black bars, over whatever moves behind the glass. */
export function mullions(ctx, at, [u0, u1, v0, v1]) {
  const b = bars(u0, u1, v0, v1);
  fill(ctx, INK, (p) => {
    for (const [a, c] of b.m) poly(p, [at(a, v0), at(a, v1), at(c, v1), at(c, v0)]);
  });
  fill(ctx, INK, (p) => {
    for (const [a, c] of b.t) poly(p, [at(u0, a), at(u0, c), at(u1, c), at(u1, a)]);
  });
}
/** What the light does to the frame round it (goes out with the light). */
export function reveal(ctx, at, [u0, u1, v0, v1], seed = 3) {
  const px = at.scale((u0 + u1) / 2),
    r = dice(seed),
    w = u1 - u0;
  const side = (p, u, a, b, k, sd) =>
    swell(
      p,
      (t) => at(u, mix(a, b, t)),
      40,
      (t) => px * k * nib(0.06, 0.1, 0.4)(t) * (0.8 + 0.7 * drift(sd + t * 6, 4)),
      0.22,
    );
  fill(ctx, DEEP, (p) => {
    side(p, u0 - 0.13, v0 + 0.1, mix(v0, v1, 0.7), 0.036, seed);
    side(p, u0 - 0.13, mix(v0, v1, 0.74), v1 - 0.25, 0.026, seed + 9);
    side(p, u1 + 0.13, v0 + 0.2, mix(v0, v1, 0.44), 0.03, seed + 20);
    side(p, u1 + 0.13, mix(v0, v1, 0.5), v1 - 0.4, 0.034, seed + 31);
  });
  // the sill: a slab with a lit top, chipped near one end
  const chip = w * r.in(0.7, 0.86),
    slab = (p, a, b, up, lo) =>
      shape(p, [at(u0 + a, v0 - up), at(u0 + b, v0 - up), at(u0 + b - 0.02, v0 - lo), at(u0 + a + 0.015, v0 - lo)]);
  fill(ctx, RED, (p) => {
    slab(p, -0.2, chip, 0.1, 0.165);
    slab(p, chip + 0.05, w + 0.2, 0.1, 0.15);
  });
  fill(ctx, DEEP, (p) => {
    for (let i = 0; i < 9; i++) {
      const u = u0 - 0.12 + (w + 0.2) * ((i + r()) / 9),
        l = r.in(0.08, 0.34),
        m = at(u, v0 - 0.2),
        n = at(u - l * 0.36, v0 - 0.2 - l);
      dash(p, m[0], m[1], n[0], n[1], px * 0.03, { a: 0.1, b: 0.7 });
    }
  });
}

/** A lamp far down the street: its light is only the rain it catches. */
export function lamp(ctx, S) {
  const { u, h } = S,
    [x, y] = S.lamp,
    r = dice(19),
    top = y - 118 * u;
  fill(ctx, PAPER, (p) => {
    // the lantern
    shape(p, [
      [x - 4.2 * u, top],
      [x + 4.2 * u, top],
      [x + 3 * u, top + 8.4 * u],
      [x - 3 * u, top + 8.4 * u],
    ]);
    dash(p, x - 6.4 * u, top - 2.4 * u, x + 6.4 * u, top - 2.4 * u, 1.5 * u, { a: 0.2, b: 0.2 });
    dash(p, x, top - 7 * u, x, top - 2.6 * u, 1.3 * u, { a: 0.4, b: 0.2 });
    // the post, lit on one side
    dash(p, x + 1.1 * u, top + 11 * u, x + 1.1 * u, y - 30 * u, 1.1 * u, { a: 0.05, b: 0.6 });
    dash(p, x - 3 * u, y, x + 4 * u, y, 1.6 * u, { a: 0.3, b: 0.3 });
    // rain in the cone of light
    for (let i = 0; i < 64; i++) {
      const q = Math.pow(r(), 0.8),
        yy = top + 14 * u + q * 98 * u,
        half = (5 + q * 30) * u,
        xx = x + (r() * 2 - 1) * half,
        l = r.in(4, 13) * u,
        near = 1 - q * 0.62;
      dash(p, xx + l * 0.36, yy - l, xx, yy, r.in(0.5, 1.1) * u * near, { a: 0.5, b: 0.3 });
    }
  });
  void h;
}
