// The glass on the membership page (public/media/ink-whisky.webp), drawn from nothing: a cut-crystal tumbler with one large piece of ice,
// smoke rising out of it, the club's red line of light behind.
//   node tools/ink/whisky.mjs [out.webp]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const INK = '#050505';
const PAPER = '#f2efea';
const RED = '#e3160b';
const LIT = '#ff2b18';
const DEEP = '#8f0b07';
const W = 1280;
const H = 1600;
const PI = Math.PI;

/* ---------- The hand ---------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const bell = (v, c, w) => Math.exp(-((v - c) ** 2) / (2 * w * w));
const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const random = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Smooth noise along a line, -1 to 1. */
const noise = (seed) => {
  const r = random(seed);
  const p = Array.from({ length: 512 }, () => r() * 2 - 1);
  return (x) => {
    const i = Math.floor(x);
    const u = x - i;
    return mix(p[i & 511], p[(i + 1) & 511], u * u * (3 - 2 * u));
  };
};
/** A smooth line through the points, a step about every d. */
const curve = (pts, d = 4) => {
  const out = [];
  const at = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / d));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push(
        [0, 1].map(
          (z) =>
            0.5 *
            (2 * b[z] +
              (c[z] - a[z]) * t +
              (2 * a[z] - 5 * b[z] + 4 * c[z] - e[z]) * t * t +
              (-a[z] + 3 * b[z] - 3 * c[z] + e[z]) * t ** 3),
        ),
      );
    }
  }
  return [...out, pts.at(-1)];
};
const arc = (x, y, rx, ry, a0, a1) => {
  const n = Math.max(6, Math.ceil((Math.abs(a1 - a0) * rx) / 5));
  return Array.from({ length: n + 1 }, (_, i) => [
    x + rx * Math.cos(mix(a0, a1, i / n)),
    y + ry * Math.sin(mix(a0, a1, i / n)),
  ]);
};

const sheet = [];
let clips = 0;
const path = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
const fill = (pts, c) => sheet.push(`<path fill="${c}" d="${path(pts)}"/>`);
/** What `draw` draws shows only inside the outline. */
const inside = (pts, draw) => {
  const id = `c${clips++}`;
  sheet.push(`<clipPath id="${id}"><path d="${path(pts)}"/></clipPath><g clip-path="url(#${id})">`);
  draw();
  sheet.push('</g>');
};
/** One stroke of the brush along a line: w wide, drawn out to a point over the shares a and b of its length, uneven by `un`, here and
 *  there dry. */
const brush = (pts, { w = 5, a = 0.25, b = 0.35, un = 0.22, dry = 0, long = 60, s = 1, c = PAPER, swell }) => {
  const n = noise(700 + s);
  const far = [0];
  for (let i = 1; i < pts.length; i++)
    far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = far.at(-1) || 1;
  const half = pts.map((_, i) => {
    const t = far[i] / L;
    let e = Math.min(1, a ? (t / a) ** 0.75 : 1, b ? ((1 - t) / b) ** 0.8 : 1);
    if (swell) e *= swell(t);
    let v = (w / 2) * e * (1 + un * n(far[i] / 46 + s * 3.1));
    if (dry) v *= clamp(1 - (n(far[i] / long + 90 + s) - (1 - dry * 1.7)) * 8);
    return Math.max(0, v);
  });
  const l = [];
  const flush = (from, to) => {
    if (to - from < 2) return;
    const [A, B] = [[], []];
    for (let i = from; i < to; i++) {
      const p = pts[Math.max(0, i - 1)];
      const q = pts[Math.min(pts.length - 1, i + 1)];
      const m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [nx, ny] = [(-(q[1] - p[1]) / m) * half[i], ((q[0] - p[0]) / m) * half[i]];
      A.push([pts[i][0] + nx, pts[i][1] + ny]);
      B.push([pts[i][0] - nx, pts[i][1] - ny]);
    }
    l.push([...A, ...B.reverse()]);
  };
  let from = 0;
  half.forEach((v, i) => {
    if (v > 0.12) return;
    flush(from, i + 1);
    from = i;
  });
  flush(from, half.length);
  for (const p of l) fill(p, c);
};
/** Parallel strokes inside an outline, d apart, leaning by `lean` degrees off the upright; wide(x, y) is each one's width at a place. */
const hatch = (outline, { d = 11, lean = 20, wide = () => 5, c = PAPER, s = 1, ragged = 0.1 }) => {
  const r = random(s * 977 + 5);
  const a = ((90 + lean) * PI) / 180;
  const [k, q] = [Math.cos(a), Math.sin(a)];
  const u = (p) => p[0] * k + p[1] * q;
  const v = (p) => -p[0] * q + p[1] * k;
  const vs = outline.map(v);
  for (let z = Math.min(...vs) + d * r(); z < Math.max(...vs); z += d * mix(0.92, 1.08, r())) {
    const hit = [];
    outline.forEach((p, i) => {
      const o = outline[(i + 1) % outline.length];
      if (v(p) <= z !== v(o) <= z) hit.push(mix(u(p), u(o), (z - v(p)) / (v(o) - v(p))));
    });
    hit.sort((x, y) => x - y);
    for (let i = 0; i + 1 < hit.length; i += 2) {
      const L = hit[i + 1] - hit[i];
      const [u0, u1] = [hit[i] + L * ragged * r(), hit[i + 1] - L * ragged * 1.5 * r()];
      if (u1 - u0 < 5) continue;
      const n = Math.max(4, Math.ceil((u1 - u0) / 5));
      const line = Array.from({ length: n + 1 }, (_, j) => [
        mix(u0, u1, j / n) * k - z * q,
        mix(u0, u1, j / n) * q + z * k,
      ]);
      const half = line.map(
        ([x, y], j) => (Math.max(0, wide(x, y)) / 2) * Math.min(1, (j / n / 0.12) ** 0.8, ((1 - j / n) / 0.2) ** 0.8),
      );
      const [A, B] = [[], []];
      line.forEach(([x, y], j) => {
        A.push([x - q * half[j], y + k * half[j]]);
        B.push([x + q * half[j], y - k * half[j]]);
      });
      if (Math.max(...half) > 0.4) fill([...A, ...B.reverse()], c);
    }
  }
};

/* ---------- The glass ----------
   a: round it, from -90 degrees at its left edge to 90 at its right; t: up it, 0 at the foot, 1 at the rim. */
const CX = 650;
const BASE = 1166;
const TALL = 664;
const ROUND = 0.17;
const FOOT = 0.15;
const CUT = 0.5;
const DRINK = 0.6;
const SLIT = 806;
const wide = (t) => mix(280, 322, t);
const Y = (t) => BASE - TALL * t;
const S = (a, t) => [CX + wide(t) * Math.sin(a), Y(t) + wide(t) * ROUND * Math.cos(a)];
const ring = (t, a0, a1, by = 0) => arc(CX, Y(t), wide(t) - by, (wide(t) - by) * ROUND, a0, a1);
const side = (sg, t0, t1, by = 0) =>
  Array.from({ length: 41 }, (_, i) => [CX + sg * (wide(mix(t0, t1, i / 40)) - by), Y(mix(t0, t1, i / 40))]);
const band = (t0, t1, a0 = -PI / 2, a1 = PI / 2) => [
  ...Array.from({ length: 49 }, (_, i) => S(mix(a0, a1, i / 48), t0)),
  ...Array.from({ length: 49 }, (_, i) => S(mix(a1, a0, i / 48), t1)),
];

/* ---------- Behind it: the line of light, and the bar's edge ---------- */
const glow = (x, y0, y1, reach) =>
  hatch(
    [
      [x - reach, y0],
      [x + reach, y0],
      [x + reach, y1],
      [x - reach, y1],
    ],
    {
      d: 11.5,
      lean: 20,
      wide: (u, y) => 9.4 * Math.exp(-Math.abs(u - x) / 46) * mix(0.62, 1, bell(y, 430, 330)) - 0.9,
      c: RED,
      s: 6,
      ragged: 0.03,
    },
  );
const slit = (y0, y1, w) => {
  const line = curve(
    [
      [SLIT, y0],
      [SLIT + 1, mix(y0, y1, 0.3)],
      [SLIT - 1, mix(y0, y1, 0.7)],
      [SLIT, y1],
    ],
    8,
  );
  brush(line, { w: w * 3.1, a: 0.0, b: 0.0, un: 0.16, s: 3, c: RED });
  brush(line, { w: w * 1.15, a: 0.02, b: 0.02, un: 0.3, s: 9, c: PAPER });
};
glow(SLIT, -40, 1066, 150);
slit(-20, 1072, 8.4);
for (const [x0, x1, w, s] of [
  [985, 1268, 4, 5],
  [16, 336, 3.6, 8],
])
  brush(
    curve(
      [
        [x0, 1078],
        [mix(x0, x1, 0.5), 1077],
        [x1, 1078],
      ],
      8,
    ),
    { w, a: x0 < 100 ? 0.75 : 0.02, b: x0 < 100 ? 0.02 : 0.75, dry: 0.3, long: 40, s },
  );

/* ---------- On the bar's polish: the light lies in broken strokes, the glass stands on its head ---------- */
{
  const r = random(12);
  // the line of light
  let y = 1084;
  while (y < 1590) {
    const t = (y - 1084) / 506;
    const h = mix(3, 17, r() ** 1.5) * mix(0.7, 1.15, t);
    const w = mix(17, 44, t) * mix(0.7, 1.35, r());
    const x = SLIT + mix(4, 26, t) * (r() - 0.5);
    if (r() < 1.12 - t * 0.55) {
      const bar = (k, c) =>
        brush(
          curve([
            [x - (w * k) / 2 - 16 * r() * k, y + h / 2],
            [x, y + h / 2 + 1],
            [x + (w * k) / 2 + 16 * r() * k, y + h / 2],
          ]),
          { w: h * mix(0.7, 1, k), a: 0.22, b: 0.22, un: 0.3, s: y | 0, c },
        );
      bar(1.7, RED);
      if (r() < 0.86 - t * 0.7) bar(0.55, PAPER);
    }
    y += h + mix(2.5, 9, r()) * (1 + t);
  }
  // red light spread over the polish, and a little of the room's white
  for (let i = 0; i < 150; i++) {
    const y0 = mix(1090, 1400, r() ** 2);
    const x = r() < 0.72 ? mix(960, 1230, r()) : mix(70, 336, r());
    const l =
      mix(24, 190, r() ** 1.6) * bell(y0, 1086, 150) * mix(0.4, 1, x > CX ? bell(x, 930, 190) : bell(x, 360, 150));
    if (l < 13) continue;
    brush(
      curve([
        [x - l / 2, y0],
        [x, y0 + 0.8],
        [x + l / 2, y0],
      ]),
      { w: mix(2.4, 5.4, r()), a: 0.5, b: 0.5, s: i, c: r() < (x > CX ? 0.84 : 0.5) ? RED : PAPER },
    );
  }
}

/** The cut wall: three families of flat-sided stones, the light of the line gathered in them on the side away from it. */
const stones = (at, mirrored) => {
  const N = 10;
  const rows = 4;
  const r = random(33);
  const w = PI / N;
  const h = (CUT - FOOT - 0.012) / rows;
  for (let j = 0; j <= rows; j++)
    for (let i = -1; i <= N; i++) {
      const c = -PI / 2 + (i + (j % 2 ? 0.5 : 0)) * w;
      if (Math.abs(c) > PI / 2 + w * 0.6) continue;
      const t = FOOT + 0.012 + h * j;
      const P = (x, y) => at(clamp(c + (x * w) / 2, -PI / 2, PI / 2), clamp(t + y * h, FOOT, CUT + 0.01));
      const g = 0.07; // the groove between two stones stays black
      const face = (x0, y0, x1, y1) => [
        P(x0 * g, y0 * g),
        P(x0 * (1 - g), y0 * (1 - g)),
        P(x1 * (1 - g), y1 * (1 - g)),
        P(x1 * g, y1 * g),
      ];
      // how much light is in the stone: most where the drink gathers the line, some at the edges
      const light =
        (bell(c, -0.36, 0.2) * 1.1 + bell(c, 1.18, 0.16) * 0.75 + bell(c, 0.32, 0.3) * 0.45 + 0.24 * r()) *
        (mirrored ? 0.8 : 1);
      const tone = (k) => (k > 0.98 ? PAPER : k > 0.66 ? LIT : k > 0.36 ? RED : k > 0.2 ? DEEP : INK);
      const [tl, tr, br, bl] = [face(-1, 0, 0, 1), face(0, 1, 1, 0), face(1, 0, 0, -1), face(0, -1, -1, 0)];
      const v = () => mix(-0.13, 0.13, r());
      fill(tl, tone(light + 0.2 + v()));
      fill(tr, tone(light * 0.72 + 0.08 + v()));
      fill(br, tone(light * 0.5 + v()));
      fill(bl, tone(light * 0.82 + v()));
    }
  if (mirrored) return;
  // the edges between them catch the white light
  const cut = (c0, dir) => {
    const p = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      const a = c0 + (dir * t * (rows + 0.4) * w) / 2;
      if (Math.abs(a) < 1.54) p.push(at(a, mix(FOOT + 0.004, CUT + 0.012, t)));
    }
    return p;
  };
  for (const c of [INK, PAPER])
    for (let i = -3; i <= N + 3; i++)
      for (const dir of [-1, 1]) {
        const p = cut(-PI / 2 + i * w, dir);
        if (p.length < 5) continue;
        const m = p[p.length >> 1][0];
        const lit = mix(0.45, 1, bell(m, CX - 190, 150) + 0.75 * bell(m, CX + 230, 90) + 0.3 * bell(m, CX, 90));
        brush(
          p,
          c === INK
            ? { w: 11, a: 0, b: 0, un: 0.1, s: i, c }
            : { w: (dir < 0 ? 6 : 4.4) * lit, a: 0.05, b: 0.2, un: 0.5, dry: 0.3, long: 44, s: i * 3 + dir + 40, c },
        );
      }
};

/** The thick foot: flutes that end in points, each with one side in the light. */
const foot = (at, seed) => {
  const r = random(seed);
  const N = 12;
  for (let i = 0; i < N; i++) {
    const [a0, a1] = [-PI / 2 + (PI * (i + 0.07)) / N, -PI / 2 + (PI * (i + 0.93)) / N];
    const m = (a0 + a1) / 2;
    const light = bell(m, -0.62, 0.42) + 0.85 * bell(m, 1.05, 0.24) + 0.3 * r();
    const [t0, low, high] = [0.02, FOOT - 0.052, FOOT - 0.02];
    const near = [at(a0, t0), at(m, t0 + 0.002), at(m, high), at(a0, low)];
    const far = [at(m, t0 + 0.002), at(a1, t0), at(a1, low), at(m, high)];
    fill(near, light > 0.5 ? PAPER : light > 0.3 ? RED : INK);
    fill(far, light > 1 ? RED : INK);
    hatch(far, { d: 8, lean: 20, wide: () => 3.6, c: light > 1 ? INK : m > 0.2 ? RED : PAPER, s: i + 9, ragged: 0.04 });
    // the drink's red comes through the glass
    if (light > 0.5)
      fill([at(mix(a0, m, 0.2), high - 0.034), at(m, high - 0.02), at(m, high), at(mix(a0, m, 0.2), low + 0.006)], RED);
  }
};

// its mirror image, broken by the polish the further it lies
{
  const M = 0.76;
  const at = (a, t) => {
    const [x, y] = S(a, t);
    return [x, 2 * (BASE + 5) + wide(0) * ROUND * 0.4 - y + (1 - M) * (y - BASE)];
  };
  const box = [
    [CX - 306, BASE],
    [CX + 306, BASE],
    [CX + 306, 1600],
    [CX - 306, 1600],
  ];
  inside(box, () => {
    fill(
      [
        ...Array.from({ length: 41 }, (_, i) => at(mix(-PI / 2, PI / 2, i / 40), 0)),
        ...Array.from({ length: 41 }, (_, i) => at(mix(PI / 2, -PI / 2, i / 40), 0.62)),
      ],
      INK,
    );
    foot(at, 5);
    stones(at, true);
    const r = random(77);
    let y = BASE + 30;
    while (y < 1600) {
      const t = (y - BASE) / 400;
      const h = mix(4, 34, t ** 1.2) * mix(0.7, 1.25, r());
      let x = CX - 330 - 60 * r();
      while (x < CX + 330) {
        const l = mix(90, 330, r());
        if (r() < 0.7 + 0.6 * t)
          brush(
            curve(
              [
                [x, y],
                [x + l / 2, y + 2 * (r() - 0.5)],
                [x + l, y],
              ],
              9,
            ),
            { w: h, a: 0.16, b: 0.16, un: 0.3, s: (x + y) | 0, c: INK },
          );
        x += l * mix(0.7, 1.02, r());
      }
      y += h * 0.62 + mix(10, 4.4, clamp(t)) * mix(0.7, 1.2, r());
    }
  });
}

// the glass itself: black, then what is seen through it
const whole = [...ring(0, 0, PI), ...side(-1, 0, 1), ...ring(1, PI, 2 * PI), ...side(1, 1, 0)];
fill(whole, INK);
// the line of light behind, through two walls: thinner, moved aside, broken at the rim
inside(whole, () => {
  const x = SLIT + 17;
  const y1 = Y(DRINK) - 20;
  glow(SLIT, Y(1) - 70, Y(1) + 40, 90);
  brush(
    curve(
      [
        [SLIT, Y(1) - 70],
        [SLIT, Y(1)],
        [SLIT, Y(1) + 46],
      ],
      8,
    ),
    { w: 24, a: 0, b: 0.02, un: 0.16, s: 3, c: RED },
  );
  brush(
    curve(
      [
        [SLIT, Y(1) - 70],
        [SLIT, Y(1)],
        [SLIT, Y(1) + 46],
      ],
      8,
    ),
    { w: 9, a: 0, b: 0.02, un: 0.3, s: 9 },
  );
  brush(
    curve(
      [
        [x, Y(1) + 34],
        [x, mix(Y(1), y1, 0.5)],
        [x, y1],
      ],
      8,
    ),
    { w: 17, a: 0.04, b: 0.02, un: 0.2, s: 4, c: RED },
  );
  brush(
    curve(
      [
        [x, Y(1) + 40],
        [x, mix(Y(1), y1, 0.5)],
        [x, y1],
      ],
      8,
    ),
    { w: 6, a: 0.04, b: 0.02, un: 0.3, s: 14 },
  );
  brush(
    curve(
      [
        [x + 30, Y(1) + 60],
        [x + 30, y1 - 30],
      ],
      8,
    ),
    { w: 5, a: 0.1, b: 0.5, un: 0.3, s: 24, c: RED },
  );
});
// the far rim
brush(ring(1, PI * 0.995, PI * 2.005), { w: 5.4, a: 0.02, b: 0.02, un: 0.35, dry: 0.12, long: 90, s: 11 });
brush(ring(1, PI * 1.08, PI * 1.62, 12), { w: 3, a: 0.3, b: 0.4, un: 0.35, dry: 0.3, long: 60, s: 12 });

/* ---------- The drink's face, and the ice in it ---------- */
const top = ring(DRINK, 0, 2 * PI, 9);
fill(top, RED);
hatch(top, {
  d: 10.5,
  lean: -88,
  wide: (x, y) =>
    9.2 * step(SLIT - 40, CX - 250, x) + 4 * step(Y(DRINK) - 10, Y(DRINK) - 44, y) + 5 * step(SLIT + 60, SLIT + 130, x),
  c: INK,
  s: 4,
  ragged: 0.02,
});
brush(ring(DRINK, PI * 1.02, PI * 1.98, 10), {
  w: 4.4,
  a: 0.08,
  b: 0.08,
  un: 0.35,
  dry: 0.14,
  long: 70,
  s: 15,
  c: LIT,
});
{
  const r = random(8);
  for (let y = Y(DRINK) - 38; y < Y(DRINK) + 42; y += mix(8, 13, r())) {
    const l = mix(13, 40, r()) * bell(y, Y(DRINK), 44);
    const x = SLIT + 12 + 9 * (r() - 0.5);
    brush(
      curve([
        [x - l, y],
        [x, y + 0.7],
        [x + l, y],
      ]),
      { w: mix(4, 6.4, r()), a: 0.3, b: 0.3, s: y | 0 },
    );
  }
}
const ICE = [CX - 62, Y(DRINK)];
const I = (x, y) => [ICE[0] + x, ICE[1] + y];
{
  const [A, B, C, D] = [I(-146, -92), I(-6, -140), I(146, -100), I(16, -44)];
  const [a, c, d] = [I(-136, 4), I(136, -4), I(20, 40)];
  const soft = (pts, k = 0.1) =>
    pts.flatMap((p, i) => {
      const [o, n] = [pts.at(i - 1), pts[(i + 1) % pts.length]];
      return [
        [mix(p[0], o[0], k), mix(p[1], o[1], k)],
        [mix(p[0], (o[0] + n[0]) / 2, k * 0.5), mix(p[1], (o[1] + n[1]) / 2, k * 0.5)],
        [mix(p[0], n[0], k), mix(p[1], n[1], k)],
      ];
    });
  fill(soft([A, B, C, c, d, a], 0.07), INK);
  const left = [A, D, d, a];
  const right = [D, C, c, d];
  fill(left, PAPER);
  hatch([I(-140, -88), I(16, -40), I(20, 40), I(-132, 6)], {
    d: 10,
    lean: 20,
    wide: (x, y) => 1.6 + 6.6 * step(ICE[0] - 150, ICE[0] + 6, x) + 2 * step(ICE[1] - 60, ICE[1] + 30, y),
    c: INK,
    s: 21,
    ragged: 0,
  });
  hatch(right, {
    d: 9.4,
    lean: 20,
    wide: (x) => 1.2 + 4.6 * step(ICE[0] + 40, ICE[0] + 150, x),
    s: 22,
    ragged: 0.1,
    c: RED,
  });
  fill(soft([A, B, C, D], 0.09), PAPER);
  // its face: a melted hollow, and lines that follow it
  hatch([I(-20, -122), I(120, -99), I(20, -56), I(-14, -76)], {
    d: 9.5,
    lean: 66,
    wide: (x) => 5.2 * step(ICE[0] - 30, ICE[0] + 100, x),
    c: INK,
    s: 23,
    ragged: 0.12,
  });
  brush(curve([I(-104, -92), I(-40, -106), I(12, -98), I(40, -84)]), { w: 5, a: 0.4, b: 0.6, c: INK, s: 26 });
  // edges
  brush(curve([I(16, -46), I(18, 0), I(20, 38)]), { w: 7, a: 0.05, b: 0.3, s: 27 });
  brush(curve([I(146, -98), I(141, -50), I(136, -6)]), { w: 5, a: 0.05, b: 0.2, s: 28 });
  brush(curve([I(-146, -90), I(-141, -40), I(-136, 2)]), { w: 5, a: 0.05, b: 0.2, s: 29 });
  // where it stands in the drink
  brush(curve([I(-150, 2), I(-60, 24), I(20, 44), I(80, 20), I(150, -6)]), {
    w: 6.4,
    a: 0.2,
    b: 0.2,
    un: 0.4,
    s: 30,
    c: LIT,
  });
}

/* ---------- The smoke ----------
   A ribbon of many lines that turns over as it rises: where it shows its edge they run together. */
const ribbon = (mid, { n = 11, w = 60, turns = 2.2, phase = 0.3, thick = 4.6, s = 1, fade = [0.06, 0.25] }) => {
  const line = curve(mid, 6);
  const L = line.length - 1;
  const nz = noise(s + 50);
  const spread = (t) => w * Math.sin(PI * (turns * t + phase)) * mix(0.35, 1, t) * (1 + 0.3 * nz(t * 5));
  // black behind it, so that it lies in front of the light
  const edge = (k) =>
    line.map((p, i) => {
      const [o, q] = [line[Math.max(0, i - 1)], line[Math.min(L, i + 1)]];
      const m = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
      const v = spread(i / L) * k;
      return [p[0] - ((q[1] - o[1]) / m) * v, p[1] + ((q[0] - o[0]) / m) * v];
    });
  for (let i = 0; i < L; i += 6) {
    const [a, b] = [edge(1.12).slice(i, i + 8), edge(-1.12).slice(i, i + 8)];
    fill([...a, ...b.reverse()], INK);
  }
  for (let k = 0; k < n; k++) {
    const u = mix(-1, 1, k / (n - 1));
    // the light lies on one half of the ribbon; the other half is thinner lines
    const heavy = mix(0.42, 1.25, step(-0.4, 1, u));
    brush(edge(u), {
      w: thick * heavy,
      a: fade[0],
      b: fade[1],
      un: 0.4,
      dry: 0.16,
      long: 70,
      s: s * 10 + k,
      swell: (t) => 0.55 + 0.65 * Math.abs(Math.sin(PI * (turns * t + phase))),
    });
  }
};
ribbon(
  [
    [588, 634],
    [556, 530],
    [452, 436],
    [430, 340],
    [520, 268],
    [596, 184],
    [548, 88],
    [478, 10],
    [500, -70],
  ],
  { n: 12, w: 50, turns: 2.7, phase: 0.12, s: 2, fade: [0.12, 0.02] },
);
ribbon(
  [
    [716, 660],
    [748, 520],
    [716, 424],
    [650, 372],
    [664, 306],
    [724, 266],
  ],
  { n: 7, w: 24, turns: 2.1, phase: 0.1, thick: 3.8, s: 5, fade: [0.16, 0.5] },
);

/* ---------- The near wall ---------- */
// the drink through the plain glass over the cuts, and the ice under its face
inside([...ring(0, 0, PI), ...side(-1, 0, 1), ...side(1, 1, 0)], () => {
  fill(band(FOOT, DRINK), RED);
  hatch(band(CUT - 0.01, DRINK), {
    d: 10,
    lean: 20,
    wide: (x) => 10.4 * (1 - 0.95 * bell(x, CX - 108, 74) - 0.72 * bell(x, SLIT + 40, 60)),
    c: INK,
    s: 31,
    ragged: 0.02,
  });
  fill([S(-0.42, CUT), S(-0.27, CUT), S(-0.29, DRINK - 0.016), S(-0.4, DRINK - 0.014)], PAPER);
  fill([S(-0.22, CUT), S(-0.17, CUT), S(-0.19, DRINK - 0.03), S(-0.215, DRINK - 0.026)], LIT);
  brush(ring(DRINK, PI * 0.03, PI * 0.97, 8), {
    w: 8.6,
    a: 0.06,
    b: 0.06,
    un: 0.35,
    dry: 0.08,
    long: 120,
    s: 33,
    c: LIT,
  });
  brush(ring(DRINK, PI * 0.56, PI * 0.82, 8), { w: 5.6, a: 0.4, b: 0.4, un: 0.35, s: 34 });
  stones(S);
  // the foot
  fill(band(-0.05, FOOT - 0.006), INK);
  foot(S, 17);
  brush(ring(FOOT, PI * 0.02, PI * 0.98, 5), { w: 8, a: 0.05, b: 0.05, un: 0.3, dry: 0.06, long: 120, s: 35, c: LIT });
  brush(ring(FOOT, PI * 0.52, PI * 0.86, 5), { w: 4, a: 0.4, b: 0.4, un: 0.3, s: 36 });
  // the cuts end in points under the plain glass
  for (let i = 0; i <= 10; i++) {
    const a = -PI / 2 + (i * PI) / 10;
    if (Math.abs(a) > 1.5) continue;
    brush([S(a, CUT + 0.004), S(a, CUT + 0.05), S(a, CUT + 0.088)], {
      w: 5.4 * mix(0.6, 1, Math.cos(a)),
      a: 0.02,
      b: 0.9,
      s: i + 70,
    });
  }
  // a window lies on the plain glass, at the left; the line of light on its right side
  const pane = (a0, a1, t0, t1, c = PAPER) =>
    fill(
      [
        ...Array.from({ length: 9 }, (_, i) => S(a0, mix(t0, t1, i / 8))),
        ...Array.from({ length: 9 }, (_, i) => S(a1, mix(t1 - 0.012, t0 + 0.008, i / 8))),
      ],
      c,
    );
  pane(-1.12, -0.9, 0.79, 0.945);
  pane(-1.12, -0.9, 0.655, 0.775);
  pane(-0.845, -0.8, 0.67, 0.935);
  pane(1.2, 1.27, 0.63, 0.94, RED);
});
// its outline
brush(side(-1, 1, 0, 1), { w: 9, a: 0.02, b: 0.03, un: 0.32, dry: 0.05, long: 160, s: 51 });
brush(side(-1, 0.985, 0.5, 15), { w: 3.6, a: 0.05, b: 0.6, un: 0.3, dry: 0.2, long: 60, s: 52 });
brush(side(1, 1, 0, 1), { w: 7, a: 0.02, b: 0.03, un: 0.36, dry: 0.08, long: 130, s: 53 });
brush(side(1, 0.98, 0.56, 14), { w: 3.2, a: 0.05, b: 0.6, un: 0.3, dry: 0.25, long: 60, s: 54 });
brush(ring(1, PI * 1.005, -PI * 0.005), { w: 11, a: 0.03, b: 0.03, un: 0.32, dry: 0.04, long: 160, s: 55 });
brush(
  ring(1, PI * 0.86, PI * 0.3, 14).map(([x, y]) => [x, y + 7]),
  { w: 3.6, a: 0.25, b: 0.4, un: 0.35, dry: 0.2, long: 70, s: 56 },
);
brush(ring(0, PI, 0), { w: 9, a: 0.05, b: 0.06, un: 0.34, dry: 0.1, long: 110, s: 57 });

/* ---------- To paper ---------- */
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}"><path fill="${INK}" d="M0 0H${W}V${H}H0Z"/>${sheet.join('')}</svg>`;
const out = process.argv[2] ?? fileURLToPath(new URL('../../public/media/ink-whisky.webp', import.meta.url));
const { data } = await sharp(Buffer.from(svg), { unlimited: true })
  .resize(W, H)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
// only the site's inks, and the steps between two of them along an edge
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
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
].map((p) => p.map(rgb));
const known = new Map();
for (let i = 0; i < data.length; i += 3) {
  const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
  let hit = known.get(key);
  if (!hit) {
    let best = Infinity;
    for (const [p, q] of pairs) {
      const d = q.map((v, k) => v - p[k]);
      const t =
        Math.round(
          clamp(d.reduce((s, v, k) => s + (data[i + k] - p[k]) * v, 0) / d.reduce((s, v) => s + v * v, 0)) * 8,
        ) / 8;
      const c = d.map((v, k) => Math.round(p[k] + v * t));
      const e = c.reduce((s, v, k) => s + (data[i + k] - v) ** 2, 0);
      if (e < best) [best, hit] = [e, c];
    }
    known.set(key, hit);
  }
  data.set(hit, i);
}
const webp = await sharp(data, { raw: { width: W, height: H, channels: 3 } })
  .webp({ lossless: true, effort: 5 })
  .toBuffer();
writeFileSync(out, webp);
console.log(`${out} ${Math.round(webp.length / 1024)} KB`);
