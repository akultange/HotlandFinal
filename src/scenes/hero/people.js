// The small people in the light of the door, and the ones behind the windows. Black silhouettes put together from outlines, in metres.
import { curve, stroke, shape, dot, mix } from './ink.js';

/** An arm or a leg: through joints, with a width at each of them and a round end. `q` turns metres into the screen, `m` = pixels in a metre. */
function limb(path, q, joints, widths, m, round = true) {
  const c = curve(
      joints.map(([x, y]) => q(x, y)),
      6,
    ),
    n = c.xs.length,
    p = [],
    w = [],
    k = (joints.length - 1) / (n - 1),
    e = widths.length - 1;
  for (let i = 0; i < n; i++) {
    const a = i * k,
      j = Math.min(e - 1, Math.floor(a));
    p.push(c.xs[i], c.ys[i]);
    w.push(mix(widths[j], widths[j + 1], a - j) * m);
  }
  stroke(path, p, w);
  if (round) {
    dot(path, c.xs[0], c.ys[0], (widths[0] * m) / 2);
    dot(path, c.xs[n - 1], c.ys[n - 1], (widths[e] * m) / 2);
  }
}
const oval = (path, q, x, y, rx, ry, tilt = 0) => {
  const o = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.2832,
      c = Math.cos(a) * rx,
      s = Math.sin(a) * ry;
    o.push(q(x + c * Math.cos(tilt) - s * Math.sin(tilt), y + c * Math.sin(tilt) + s * Math.cos(tilt)));
  }
  shape(path, o);
};
const part = (path, q, P, smooth = false) =>
  shape(
    path,
    P.map(([x, y]) => q(x, y)),
    smooth,
  );
/** An outline in one line of the brush: smooth through its points, sharp only at those with a third value. */
function cut(path, q, P) {
  const at = Math.max(
      0,
      P.findIndex((c) => c[2]),
    ),
    R = [...P.slice(at), ...P.slice(0, at + 1)],
    out = [];
  let run = [R[0]];
  for (let i = 1; i < R.length; i++) {
    run.push(R[i]);
    if (!R[i][2] && i < R.length - 1) continue;
    const c = curve(
      run.map(([x, y]) => q(x, y)),
      5,
    );
    if (run.length > 2) for (let j = 0; j < c.xs.length - 1; j++) out.push([c.xs[j], c.ys[j]]);
    else out.push(q(run[0][0], run[0][1]));
    run = [R[i]];
  }
  shape(path, out);
}
/** the other half of a figure seen from behind: the same points mirrored, in the other order */
const twin = (P) => [
  ...P,
  ...P.slice()
    .reverse()
    .map(([x, y, c]) => [-x, y, c]),
];

/** a head from behind: short hair with a parting, ears close to it, the neck going down into the collar */
const head = (p, q, m, x, y, tilt = 0) => {
  const c = Math.cos(tilt),
    s = Math.sin(tilt),
    P = [
      [-0.05, -0.1],
      [-0.07, -0.05],
      [-0.077, -0.028],
      [-0.088, -0.022],
      [-0.092, 0.012],
      [-0.082, 0.02],
      [-0.085, 0.06],
      [-0.06, 0.104],
      [-0.012, 0.118],
      [0.04, 0.128],
      [0.08, 0.09],
      [0.088, 0.04],
      [0.082, 0.018],
      [0.092, 0.012],
      [0.088, -0.022],
      [0.077, -0.028],
      [0.07, -0.05],
      [0.05, -0.1],
    ];
  cut(
    p,
    q,
    P.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]),
  );
  limb(
    p,
    q,
    [
      [x * 0.4, y - 0.24],
      [x, y - 0.05],
    ],
    [0.16, 0.108],
    m,
    false,
  );
};
/** a head in profile, looking towards +x; (x, y) = its middle */
const profile = (p, q, x, y, hair = true) =>
  cut(
    p,
    q,
    [
      [-0.062, -0.13],
      [-0.082, -0.07],
      [-0.102, -0.01],
      [-0.1, 0.05],
      [-0.066, 0.1],
      [0, 0.122],
      [0.056, hair ? 0.12 : 0.108],
      [0.094, 0.082],
      [0.09, 0.046],
      [0.094, 0.02],
      [0.126, -0.012, 1],
      [0.1, -0.026],
      [0.108, -0.044],
      [0.1, -0.058],
      [0.104, -0.08],
      [0.082, -0.1],
      [0.045, -0.094],
      [0.03, -0.14],
    ].map(([a, b, e]) => [x + a, y + b, e]),
  );
/** a hat from behind or in front: brim a little lower on one side, crown with a dent */
const fedora = (p, q, x, y, s = 1) =>
  cut(p, q, [
    [x - 0.2 * s, y - 0.028, 1],
    [x - 0.13 * s, y + 0.004],
    [x - 0.104 * s, y + 0.02],
    [x - 0.092 * s, y + 0.11],
    [x - 0.062 * s, y + 0.142],
    [x + 0.004, y + 0.122],
    [x + 0.06 * s, y + 0.146],
    [x + 0.095 * s, y + 0.108],
    [x + 0.108 * s, y + 0.016],
    [x + 0.14 * s, y - 0.004],
    [x + 0.215 * s, y - 0.044, 1],
    [x + 0.1 * s, y - 0.034],
    [x, y - 0.03],
    [x - 0.1 * s, y - 0.028],
  ]);
/** a shoe seen from the front or from behind, its toe turned out by `d` */
const shoe = (p, q, x, y, d) =>
  cut(p, q, [
    [x - 0.05 * Math.sign(d), y, 1],
    [x - 0.046 * Math.sign(d), y + 0.07],
    [x + 0.03 * Math.sign(d), y + 0.082],
    [x + 0.6 * d, y + 0.045],
    [x + d, y + 0.014],
    [x + d, y, 1],
  ]);

export const FIGURES = {
  // his weight on one leg, hands in his pockets, light between arm and body
  man(p, q, m) {
    head(p, q, m, 0.014, 1.692, -0.04);
    cut(p, q, [
      [-0.05, 1.575, 1],
      [-0.12, 1.545],
      [-0.2, 1.506],
      [-0.244, 1.44],
      [-0.238, 1.3],
      [-0.19, 1.1],
      [-0.196, 0.94],
      [-0.214, 0.8, 1],
      [-0.02, 0.785],
      [0.206, 0.808, 1],
      [0.196, 0.95],
      [0.186, 1.1],
      [0.236, 1.3],
      [0.25, 1.43],
      [0.206, 1.5],
      [0.124, 1.545],
      [0.054, 1.578, 1],
    ]);
    limb(
      p,
      q,
      [
        [-0.186, 1.42],
        [-0.288, 1.15],
        [-0.18, 0.92],
      ],
      [0.13, 0.1, 0.09],
      m,
    );
    limb(
      p,
      q,
      [
        [0.192, 1.42],
        [0.3, 1.16],
        [0.18, 0.92],
      ],
      [0.13, 0.1, 0.09],
      m,
    );
    limb(
      p,
      q,
      [
        [-0.098, 0.84],
        [-0.134, 0.46],
        [-0.186, 0.07],
      ],
      [0.2, 0.14, 0.104],
      m,
    );
    limb(
      p,
      q,
      [
        [0.096, 0.84],
        [0.098, 0.46],
        [0.09, 0.07],
      ],
      [0.206, 0.144, 0.106],
      m,
    );
    shoe(p, q, -0.18, 0, -0.13);
    shoe(p, q, 0.085, 0, 0.1);
  },
  // hat and long coat with a belt, one hand up with a cigarette
  hat(p, q, m) {
    head(p, q, m, 0.018, 1.682, -0.05);
    fedora(p, q, 0.016, 1.772);
    cut(p, q, [
      [-0.085, 1.618, 1],
      [-0.12, 1.545],
      [-0.21, 1.498],
      [-0.252, 1.42],
      [-0.235, 1.27],
      [-0.172, 1.075, 1],
      [-0.184, 1.03],
      [-0.226, 0.72],
      [-0.262, 0.42, 1],
      [-0.12, 0.436],
      [0.02, 0.41],
      [0.13, 0.43],
      [0.25, 0.412, 1],
      [0.214, 0.72],
      [0.176, 1.03],
      [0.166, 1.075, 1],
      [0.226, 1.27],
      [0.25, 1.42],
      [0.21, 1.498],
      [0.122, 1.545],
      [0.092, 1.612, 1],
      [0.01, 1.552],
    ]);
    limb(
      p,
      q,
      [
        [-0.192, 1.42],
        [-0.28, 1.13],
        [-0.19, 0.89],
      ],
      [0.13, 0.106, 0.09],
      m,
    );
    limb(
      p,
      q,
      [
        [0.196, 1.42],
        [0.322, 1.205],
        [0.226, 1.49],
      ],
      [0.126, 0.092, 0.05],
      m,
    );
    limb(
      p,
      q,
      [
        [0.226, 1.49],
        [0.212, 1.556],
      ],
      [0.05, 0.026],
      m,
    );
    limb(
      p,
      q,
      [
        [0.2, 1.566],
        [0.312, 1.588],
      ],
      [0.02, 0.014],
      m,
      false,
    );
    limb(
      p,
      q,
      [
        [-0.09, 0.5],
        [-0.098, 0.26],
        [-0.12, 0.07],
      ],
      [0.15, 0.116, 0.098],
      m,
    );
    limb(
      p,
      q,
      [
        [0.09, 0.5],
        [0.112, 0.26],
        [0.13, 0.07],
      ],
      [0.15, 0.116, 0.098],
      m,
    );
    shoe(p, q, -0.115, 0, -0.1);
    shoe(p, q, 0.125, 0, 0.12);
  },
  // evening gown to the floor, hair up, a glass in her hand
  lady(p, q, m) {
    oval(p, q, -0.012, 1.55, 0.064, 0.092, 0.12);
    oval(p, q, 0.046, 1.636, 0.048, 0.043, 0.5);
    limb(
      p,
      q,
      [
        [0.006, 1.36],
        [0, 1.49],
      ],
      [0.08, 0.052],
      m,
      false,
    );
    cut(p, q, [
      [-0.035, 1.412, 1],
      [-0.09, 1.388],
      [-0.146, 1.352],
      [-0.158, 1.28],
      [-0.12, 1.16],
      [-0.098, 1.06],
      [-0.128, 0.96],
      [-0.152, 0.84],
      [-0.142, 0.6],
      [-0.156, 0.32],
      [-0.236, 0, 1],
      [0.41, 0, 1],
      [0.27, 0.075],
      [0.178, 0.3],
      [0.148, 0.6],
      [0.158, 0.84],
      [0.134, 0.96],
      [0.1, 1.06],
      [0.12, 1.16],
      [0.158, 1.28],
      [0.146, 1.352],
      [0.09, 1.388],
      [0.045, 1.412, 1],
    ]);
    limb(
      p,
      q,
      [
        [-0.132, 1.32],
        [-0.232, 1.115],
        [-0.292, 1.29],
      ],
      [0.064, 0.05, 0.036],
      m,
    );
    cut(p, q, [
      [-0.352, 1.432, 1],
      [-0.262, 1.436, 1],
      [-0.272, 1.36],
      [-0.302, 1.33],
      [-0.334, 1.358],
    ]);
    limb(
      p,
      q,
      [
        [-0.304, 1.34],
        [-0.3, 1.24],
      ],
      [0.014, 0.014],
      m,
      false,
    );
    limb(
      p,
      q,
      [
        [0.132, 1.32],
        [0.206, 1.1],
        [0.146, 0.9],
      ],
      [0.064, 0.05, 0.04],
      m,
    );
  },
};

/** Draws a figure standing at (u, v) in metres on a wall, `w` metres behind it. */
export function figure(path, at, kind, u, v, w = 0, { flip = 1, size = 1 } = {}) {
  const a = at(u, v, w),
    b = at(u, v + 1, w),
    c = at(u + 1, v, w),
    m = Math.abs(a[1] - b[1]) * size,
    k = Math.abs(a[1] - b[1]) / Math.abs(c[0] - a[0]);
  FIGURES[kind](path, (x, y) => at(u + flip * x * size * k, v + y * size, w), m);
}

/** Where the knee is, when hip and ankle are known. `to` = which way it bends (+1 forward). */
const knee = (hx, hy, ax, ay, l1, l2, to) => {
  const d = Math.min(l1 + l2 - 0.001, Math.hypot(ax - hx, ay - hy)),
    k = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - k * k)),
    ex = (ax - hx) / d,
    ey = (ay - hy) / d;
  return [hx + ex * k - ey * h * to, hy + ey * k + ex * h * to];
};
/** an umbrella over the point (x, y); open 1..0 */
const umbrella = (p, q, m, x, y, open) => {
  if (open < 0.06) return;
  const w = 0.62 * open + 0.03,
    h = 0.27 + 0.34 * (1 - open),
    o = [];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI * (1 - i / 18);
    o.push([x + Math.cos(a) * w, y + Math.pow(Math.sin(a), 0.8) * h]);
  }
  // the cloth hangs in arches between the ribs
  for (let i = 3; i >= 0; i--) {
    const e = (n) => x - w * Math.cos((Math.PI * n) / 4),
      a = e(i + 1),
      b = e(i);
    for (const t of [0.12, 0.3, 0.5, 0.7, 0.88])
      o.push([mix(a, b, t), y + 0.13 * (a - b) * Math.pow(Math.sin(t * Math.PI), 0.7) * open]);
    if (i) o.push([b, y - 0.02 * open]);
  }
  part(p, q, o);
  limb(
    p,
    q,
    [
      [x, y + h - 0.02],
      [x, y + h + 0.09],
    ],
    [0.028, 0.01],
    m,
    false,
  );
};
/**
 * Someone on his way in, drawn afresh for every step. `phase` runs by PI with each step; view 'side' walks towards +u (flip -1: the other way),
 * 'back' walks away from us and lifts his knees by `lift`. look: { hat, coat, umbrella }, open = how far the umbrella is open.
 */
export function walker(
  path,
  at,
  u,
  v,
  w,
  phase,
  { view = 'back', flip = 1, size = 1.04, lift = 0.16, open = 0, look = {} } = {},
) {
  const a = at(u, v, w),
    b = at(u, v + 1, w),
    c = at(u + 1, v, w),
    m = Math.abs(a[1] - b[1]) * size,
    k = (flip * size * Math.abs(a[1] - b[1])) / Math.abs(c[0] - a[0]),
    p = path,
    q = (x, y) => at(u + x * k, v + y * size, w),
    S = Math.sin,
    C = Math.cos,
    up = look.umbrella && open > 0.06;
  if (view === 'side') {
    const hip = 0.9 - 0.035 * Math.abs(C(phase)),
      sw = S(phase + 0.6);
    for (const i of [0, 1]) {
      const f = (((phase + i * Math.PI) % 6.2832) + 6.2832) % 6.2832,
        fx = 0.36 * C(f),
        ay = 0.08 + (f > Math.PI ? 0.15 * S(f - Math.PI) : 0),
        tip =
          f > Math.PI
            ? -0.5 * S((f - Math.PI) * 1.4)
            : f < 0.7
              ? 0.35 * (1 - f / 0.7)
              : f > 2.4
                ? -0.5 * ((f - 2.4) / 0.74)
                : 0;
      const n = knee(0, hip, fx, ay, 0.44, 0.43, 1);
      limb(p, q, [[0, hip], n, [fx, ay]], [0.2, 0.142, 0.1], m);
      const r = (x, y, e) => [fx + x * C(tip) - y * S(tip), ay + x * S(tip) + y * C(tip), e];
      cut(p, q, [
        r(-0.066, 0.03),
        r(-0.078, -0.078, 1),
        r(0.2, -0.08, 1),
        r(0.186, -0.045),
        r(0.11, -0.012),
        r(0.055, 0.035),
      ]);
    }
    const hem = look.coat ? 0.45 : 0.79,
      f = look.coat ? 0.07 : 0.02,
      bk = -0.2 - f * (0.6 + 0.5 * sw),
      fr = 0.16 + f * (0.5 - 0.7 * sw);
    // back in one curve from the collar to the hem, chest forward
    cut(p, q, [
      [-0.052, 1.6, 1],
      [-0.108, 1.53],
      [-0.158, 1.42],
      [-0.162, 1.26],
      [-0.128, 1.06],
      [-0.15, 0.86],
      [mix(-0.17, bk, 0.6), mix(0.8, hem, 0.6)],
      [bk, hem, 1],
      [mix(bk, fr, 0.5), hem - 0.02],
      [fr, hem + 0.012, 1],
      [mix(0.13, fr, 0.5), mix(0.9, hem, 0.5)],
      [0.128, 1.04],
      [0.166, 1.26],
      [0.15, 1.42],
      [0.096, 1.54],
      [0.05, 1.605, 1],
    ]);
    // the arm swings against the legs; the elbow leads on the way back
    if (!up)
      limb(
        p,
        q,
        [
          [0.018, 1.43],
          [-0.015 - 0.17 * sw, 1.18],
          [0.09 - 0.31 * sw, 0.985 + 0.045 * Math.abs(sw)],
        ],
        [0.13, 0.1, 0.07],
        m,
      );
    limb(
      p,
      q,
      [
        [0.0, 1.46],
        [0.03, 1.63],
      ],
      [0.17, 0.112],
      m,
      false,
    );
    profile(p, q, 0.045, 1.71);
    if (look.coat)
      cut(p, q, [
        [-0.085, 1.5],
        [-0.07, 1.645, 1],
        [0.02, 1.6],
        [0.085, 1.62, 1],
        [0.09, 1.5],
      ]);
    if (look.hat)
      cut(p, q, [
        [-0.13, 1.742, 1],
        [-0.072, 1.774],
        [-0.062, 1.87],
        [-0.024, 1.906],
        [0.05, 1.886],
        [0.116, 1.9],
        [0.146, 1.862],
        [0.156, 1.782],
        [0.262, 1.722, 1],
        [0.15, 1.742],
        [0.04, 1.748],
      ]);
    if (up) {
      limb(
        p,
        q,
        [
          [0.04, 1.42],
          [0.17, 1.165],
          [0.235, 1.35],
        ],
        [0.124, 0.096, 0.07],
        m,
      );
      limb(
        p,
        q,
        [
          [0.24, 1.26],
          [0.14, 1.98],
        ],
        [0.024, 0.024],
        m,
        false,
      );
      umbrella(p, q, m, 0.125, 1.95, open);
    }
    return;
  }
  // from behind: the shoulders sway over the leg that stands
  const bob = 0.022 * Math.abs(S(phase)),
    sway = 0.014 * S(phase),
    y = (h) => h + bob,
    hem = look.coat ? 0.42 : 0.8,
    sw = S(phase);
  for (const sd of [-1, 1]) {
    const l = Math.max(0, S(phase + (sd > 0 ? Math.PI : 0))),
      n = l * lift;
    limb(
      p,
      q,
      [
        [sd * 0.092, 0.86 + bob],
        [sd * (0.108 + 0.02 * l), 0.47 + n * 0.75],
        [sd * 0.1, 0.06 + n],
      ],
      [0.2, 0.142, 0.104],
      m,
    );
    cut(p, q, [
      [sd * 0.052, n - 0.002, 1],
      [sd * 0.052, 0.06 + n],
      [sd * 0.1, 0.09 + n],
      [sd * 0.15, 0.06 + n],
      [sd * 0.158, n - 0.002, 1],
    ]);
  }
  const half = look.coat
    ? [
        [0.07, 1.6, 1],
        [0.082, 1.556],
        [0.18, 1.51],
        [0.226, 1.44],
        [0.214, 1.28],
        [0.176, 1.08],
        [0.186, 0.9],
        [0.218, 0.64],
        [0.238, hem, 1],
      ]
    : [
        [0.05, 1.59, 1],
        [0.076, 1.556],
        [0.18, 1.512],
        [0.226, 1.44],
        [0.214, 1.28],
        [0.178, 1.08],
        [0.192, 0.92],
        [0.204, hem, 1],
      ];
  cut(
    p,
    q,
    twin(half).map(([x, h, e]) => [x + sway * (h > 1 ? 1 : 0.4) + (h < 0.7 ? 0.02 * sw : 0), y(h), e]),
  );
  // arms close to the coat: the one that swings back hangs long, the other goes up in front of him
  const arm = (sd) => {
    const g = sd * sw;
    limb(
      p,
      q,
      [
        [sd * 0.178 + sway, y(1.43)],
        [sd * (0.258 + 0.006 * g) + sway, y(1.17)],
        [sd * (0.234 - 0.05 * Math.max(0, -g)), y(0.9 + 0.07 * Math.max(0, -g))],
      ],
      [0.126, 0.098, 0.074],
      m,
    );
  };
  arm(-1);
  if (up) {
    limb(
      p,
      q,
      [
        [0.178 + sway, y(1.43)],
        [0.272, y(1.2)],
        [0.15, y(1.3)],
      ],
      [0.126, 0.098, 0.074],
      m,
    );
    limb(
      p,
      q,
      [
        [0.1, y(1.3)],
        [0.045, y(2.0)],
      ],
      [0.024, 0.024],
      m,
      false,
    );
    umbrella(p, q, m, 0.03, y(1.9), open);
  } else arm(1);
  head(p, q, m, 0.006 + sway * 1.4, y(1.695));
  if (look.hat) fedora(p, q, 0.006 + sway * 1.4, y(1.78), 0.94);
}

/** Head and shoulders of someone passing behind a window: x, y = middle of the chest, h = height of the head. */
export function passer(path, x, y, h, turn = 1, step = 0) {
  const q = (a, b) => [x + turn * a * h, y - b * h],
    m = h,
    s = Math.sin(step) * 0.05,
    y0 = 1.62 + s;
  // a face in profile: brow, nose, lips, chin
  oval(path, q, -0.02, y0 + 0.06, 0.42, 0.44, -0.1);
  cut(path, q, [
    [0.3, y0 + 0.36],
    [0.385, y0 + 0.16],
    [0.36, y0 + 0.1],
    [0.5, y0 - 0.1, 1],
    [0.39, y0 - 0.14],
    [0.42, y0 - 0.2],
    [0.385, y0 - 0.25],
    [0.4, y0 - 0.33],
    [0.33, y0 - 0.45],
    [0.1, y0 - 0.44],
    [-0.1, y0],
  ]);
  limb(
    path,
    q,
    [
      [-0.06, 0.8],
      [-0.02, 1.36 + s],
    ],
    [0.62, 0.42],
    m,
    false,
  );
  cut(path, q, [
    [-0.2, 1.06 + s],
    [-0.5, 0.9 + s],
    [-0.86, 0.68 + s],
    [-1.02, 0.3],
    [-1.06, -0.8],
    [-1.08, -2.6, 1],
    [0.92, -2.6, 1],
    [0.86, -0.8],
    [0.8, 0.3],
    [0.6, 0.7 + s],
    [0.34, 0.88 + s],
    [0.2, 1.04 + s],
  ]);
}
