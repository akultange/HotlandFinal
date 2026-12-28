// The pen. Everything in the picture is made with these few functions: chance that repeats, curves, tapered strokes.
// Outlines are never closed by hand: a fill closes them anyway, and closePath() measures the whole path each time (slow on long ones).

/** Repeatable chance (mulberry32). r() is 0..1; r.in(a, b), r.pick(list), r.is(p). */
export function dice(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (p, q) => p + (q - p) * r();
  r.is = (p) => r() < p;
  r.pick = (l) => l[Math.floor(r() * l.length)];
  return r;
}

const hash = (i, s) => {
  let h = Math.imul(i ^ (s * 374761393), 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth wandering value -1..1 along one axis. */
export function drift(x, s = 1) {
  const i = Math.floor(x),
    f = x - i,
    u = f * f * (3 - 2 * f);
  return (hash(i, s) * (1 - u) + hash(i + 1, s) * u) * 2 - 1;
}
/** Smooth wandering value -1..1 on a plane. */
export function drift2(x, y, s = 1) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  const h = (a, b) => hash(a + b * 57 + 1013 * s, s);
  return ((h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v) * 2 - 1;
}

export const mix = (a, b, t) => a + (b - a) * t;
export const hold = (v, a, b) => (v < a ? a : v > b ? b : v);
export const ease = (a, b, v) => {
  const t = hold((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** A smooth curve through points [[x, y], ...], measured along its length. at(s) gives [x, y, tx, ty]; it runs on straight past its ends. */
export function curve(pts, fine = 10) {
  const n = pts.length,
    xs = [],
    ys = [],
    ls = [0];
  const P = (i) => pts[hold(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (let k = 0; k < fine; k++) {
      const t = k / fine,
        t2 = t * t,
        t3 = t2 * t;
      const f = (q) =>
        0.5 *
        (2 * b[q] +
          (c[q] - a[q]) * t +
          (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 +
          (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      xs.push(f(0));
      ys.push(f(1));
    }
  }
  xs.push(P(n - 1)[0]);
  ys.push(P(n - 1)[1]);
  for (let i = 1; i < xs.length; i++) ls.push(ls[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
  const len = ls[ls.length - 1],
    m = xs.length;
  return {
    len,
    xs,
    ys,
    at(s) {
      let i,
        a = 0,
        b = m - 2;
      const q = hold(s, 0, len);
      while (a < b) {
        i = (a + b + 1) >> 1;
        if (ls[i] <= q) a = i;
        else b = i - 1;
      }
      i = a;
      const d = ls[i + 1] - ls[i] || 1e-6,
        t = (s - ls[i]) / d,
        dx = xs[i + 1] - xs[i],
        dy = ys[i + 1] - ys[i];
      // the direction eases between neighbours, so offset lines do not kink
      const j = Math.max(0, i - 1),
        k = Math.min(m - 1, i + 2),
        ex = xs[k] - xs[j],
        ey = ys[k] - ys[j],
        e = Math.hypot(ex, ey) || 1;
      return [xs[i] + dx * t, ys[i] + dy * t, ex / e, ey / e];
    },
  };
}

/** One pen stroke. `p` = [x, y, x, y, ...] along its course, `w` = full width at each point. The outline goes into `path`. */
export function stroke(path, p, w) {
  const n = p.length >> 1;
  if (n < 2) return;
  const L = new Array(n * 2),
    R = new Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = i ? i - 1 : 0,
      b = i < n - 1 ? i + 1 : n - 1;
    let dx = p[b * 2] - p[a * 2],
      dy = p[b * 2 + 1] - p[a * 2 + 1];
    const l = Math.hypot(dx, dy) || 1,
      h = (typeof w === 'function' ? w(i / (n - 1)) : w[i]) / 2;
    dx = (dx / l) * h;
    dy = (dy / l) * h;
    L[i * 2] = p[i * 2] - dy;
    L[i * 2 + 1] = p[i * 2 + 1] + dx;
    R[i * 2] = p[i * 2] + dy;
    R[i * 2 + 1] = p[i * 2 + 1] - dx;
  }
  path.moveTo(L[0], L[1]);
  // curves through the middles keep the outline round with few points
  const run = (Q, from, to, st) => {
    for (let i = from; i !== to; i += st) {
      const j = i + st;
      if (j === to) {
        path.lineTo(Q[i * 2], Q[i * 2 + 1]);
        break;
      }
      path.quadraticCurveTo(Q[i * 2], Q[i * 2 + 1], (Q[i * 2] + Q[j * 2]) / 2, (Q[i * 2 + 1] + Q[j * 2 + 1]) / 2);
    }
  };
  run(L, 1, n, 1);
  path.lineTo(R[(n - 1) * 2], R[(n - 1) * 2 + 1]);
  run(R, n - 2, -1, -1);
}

/** Width of a pen line along itself: a thin start of share a, a belly, a tail of share b. */
export const nib =
  (a = 0.2, b = 0.5, k = 0.85) =>
  (q) =>
    Math.pow(hold(q / a, 0, 1), k) * Math.pow(hold((1 - q) / b, 0, 1), k);

/** A straight or bent stroke between two points: bow = how far its middle leans out, in the same units. */
export function dash(path, x0, y0, x1, y1, w, { bow = 0, a = 0.2, b = 0.5, k = 0.85, n = 0 } = {}) {
  const l = Math.hypot(x1 - x0, y1 - y0),
    m = n || Math.max(3, Math.min(9, Math.round(l / 14) + 2)),
    nx = -(y1 - y0) / (l || 1),
    ny = (x1 - x0) / (l || 1),
    p = [];
  for (let i = 0; i <= m; i++) {
    const q = i / m,
      o = bow * 4 * q * (1 - q);
    p.push(mix(x0, x1, q) + nx * o, mix(y0, y1, q) + ny * o);
  }
  const f = nib(a, b, k);
  stroke(path, p, (q) => w * f(q));
}

/**
 * A bundle of strokes that flow along a guide curve and peel away from it: hair, folds, the light on a shoulder.
 *  n strokes; they start between `from` and `to` (shares of the guide); `len`, `off` (distance from the guide, + is to its
 *  left hand when walking), `peel` (how much further away the end is), `bend` (how late it peels), `w` width.
 */
export function bundle(path, guide, r, o) {
  const {
    n,
    from = 0,
    to = 1,
    len,
    off = [0, 0],
    peel = [0, 0],
    bend = 2,
    w,
    a = 0.18,
    b = 0.55,
    k = 0.85,
    flow = 1,
    even = 0.7,
    light,
    wave = 0,
    seg = 4.5,
  } = o;
  const f = nib(a, b, k);
  for (let i = 0; i < n; i++) {
    const t = mix((i + 0.5) / n, r(), 1 - even),
      s0 = mix(from, to, t) * guide.len;
    const lit = light ? light(t) : 1;
    if (lit <= 0) {
      r();
      r();
      r();
      r();
      r();
      continue;
    }
    const l = r.in(len[0], len[1]) * (0.55 + 0.45 * lit),
      o0 = r.in(off[0], off[1]) * (0.4 + 0.6 * lit),
      pl = r.in(peel[0], peel[1]),
      ww = r.in(w[0], w[1]) * lit,
      ph = r() * 9;
    const m = Math.max(4, Math.round(l / seg)),
      p = [];
    for (let q = 0; q <= m; q++) {
      const u = q / m,
        [x, y, tx, ty] = guide.at(s0 + flow * l * u),
        d = o0 + pl * Math.pow(u, bend) + (wave ? Math.sin(ph + u * 5) * wave * u : 0);
      p.push(x + ty * d, y - tx * d);
    }
    stroke(path, p, (u) => ww * f(u));
  }
}

/** A long line drawn by hand: follows the guide with a swelling width and small lifts of the pen. */
export function line(
  path,
  guide,
  w,
  { from = 0, to = 1, seg = 5, gaps = 0, r = null, off = 0, min = 0.25, period = 40, a = 0.06, b = 0.1, seed = 1 } = {},
) {
  const s0 = guide.len * from,
    s1 = guide.len * to;
  let s = s0;
  while (s < s1 - 1) {
    let e = s1;
    if (gaps && r) e = Math.min(s1, s + r.in(period * 0.4, period * 1.8));
    const m = Math.max(3, Math.round((e - s) / seg)),
      p = [],
      ws = [],
      f = nib(e === s1 && s === s0 ? a : 0.25, e === s1 && s === s0 ? b : 0.3, 0.7);
    for (let i = 0; i <= m; i++) {
      const u = i / m,
        q = s + (e - s) * u,
        [x, y, tx, ty] = guide.at(q),
        g = typeof w === 'function' ? w((q - s0) / (s1 - s0)) : w;
      const v = g * (0.78 + 0.32 * drift(q / 11, seed)) * mix(min, 1, f(u)) * (f(u) > 0 ? 1 : 0);
      p.push(x + ty * off, y - tx * off);
      ws.push(v);
    }
    stroke(path, p, ws);
    s = e + (gaps && r ? r.in(0.5, gaps) : 0.01);
  }
}

/**
 * A line that swells with the light: `at(t)` gives its points, `width(t)` its width there; where the width falls under
 * `min` the pen lifts. Rows of these are how every middle tone in the picture is made.
 */
export function swell(path, at, n, width, min = 0.4) {
  let p = [],
    w = [],
    last = null;
  const lift = () => {
    if (p.length > 5) stroke(path, p, w);
    p = [];
    w = [];
  };
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      v = width(t),
      q = at(t);
    if (v > min) {
      if (!p.length && last) {
        p.push(last[0], last[1]);
        w.push(0);
      }
      p.push(q[0], q[1]);
      w.push(v);
    } else if (p.length) {
      p.push(q[0], q[1]);
      w.push(0);
      lift();
    }
    last = q;
  }
  lift();
}

/**
 * A crack in a wall: straight runs that snap to a new course, doubled here and there, with short overshoots at the turns.
 * `u` = size of the picture (1 = a screen 900 high).
 */
export function crack(path, r, x0, y0, x1, y1, { w = 1.3, u = 1, twin = 0.55, side = 0.35, gaps = 0.1 } = {}) {
  const L = Math.hypot(x1 - x0, y1 - y0),
    th = Math.atan2(y1 - y0, x1 - x0),
    pts = [[x0, y0]];
  let x = x0,
    y = y0,
    sg = r.is(0.5) ? 1 : -1;
  for (let i = 0; i < 60; i++) {
    const left = Math.hypot(x1 - x, y1 - y);
    if (left < 14 * u) break;
    const home = Math.atan2(y1 - y, x1 - x),
      l = Math.min(left, r.in(8, 34) * u),
      a = home + sg * r.in(0.12, 0.72) * Math.min(1, left / (60 * u));
    x += Math.cos(a) * l;
    y += Math.sin(a) * l;
    pts.push([x, y]);
    sg = r.is(0.78) ? -sg : sg;
  }
  pts.push([x1, y1]);
  const n = pts.length,
    thin = (i) => w * (0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.16 + (i / n) * 0.84)));
  for (let i = 0; i < n - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      ux = (b[0] - a[0]) / l,
      uy = (b[1] - a[1]) / l;
    if (r() < gaps) {
      r();
      r();
      r();
      continue;
    }
    dash(path, a[0] - ux * 0.8, a[1] - uy * 0.8, b[0] + ux * 0.8, b[1] + uy * 0.8, thin(i) * r.in(0.7, 1.3), {
      a: 0.12,
      b: 0.2,
      k: 0.5,
      bow: r.in(-0.6, 0.6),
    });
    if (r() < twin) {
      const o = r.in(1.7, 3.4) * u * (r.is(0.7) ? 1 : -1),
        c = r.in(0, 0.3),
        d = r.in(0.7, 1.15);
      dash(
        path,
        a[0] + ux * l * c - uy * o,
        a[1] + uy * l * c + ux * o,
        a[0] + ux * l * d - uy * o * 0.4,
        a[1] + uy * l * d + ux * o * 0.4,
        thin(i) * r.in(0.4, 0.75),
        { a: 0.2, b: 0.4 },
      );
    }
    if (r() < side) {
      const q = r.in(5, 17) * u,
        t = r.in(-0.25, 0.25);
      dash(
        path,
        b[0],
        b[1],
        b[0] + (ux * Math.cos(t) - uy * Math.sin(t)) * q,
        b[1] + (uy * Math.cos(t) + ux * Math.sin(t)) * q,
        thin(i) * 0.7,
        { a: 0.05, b: 0.8 },
      );
    }
  }
  void L;
  void th;
  return pts;
}

/** Closed shape through points, straight or smooth; always wound like the strokes, so overlaps never leave holes. */
export function shape(path, pts, smooth = false) {
  let s2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length];
    s2 += a[0] * b[1] - b[0] * a[1];
  }
  if (s2 > 0) pts = pts.slice().reverse();
  if (!smooth) {
    pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    return;
  }
  const n = pts.length,
    M = (i) => {
      const a = pts[(i + n) % n],
        b = pts[(i + 1 + n) % n];
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    };
  const s = M(-1);
  path.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) {
    const m = M(i);
    path.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
}

/** A round dot. */
export const dot = (path, x, y, r) => {
  path.moveTo(x + r, y);
  path.arc(x, y, r, 0, 6.2832, true);
};
