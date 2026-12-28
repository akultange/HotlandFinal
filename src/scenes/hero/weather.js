// The weather: what a flash of lightning shows, the rain, its splashes, the smoke of the cigarette.
import { dice, stroke, swell, dash, shape, dot, nib, mix, hold, ease, drift, drift2 } from './ink.js';
import { INK, PAPER, RED, LIT, DEEP, fill, masonry } from './street.js';

const SIN = Math.sin((20 * Math.PI) / 180),
  COS = Math.cos((20 * Math.PI) / 180);

// ------------------------------------------------------------------ lightning
/** A bolt: one line that snaps from course to course with hard corners, thinner as it falls, with branches that die away. */
function bolt(path, r, x0, y0, x1, y1, w, u, kids = 3, grow = 0) {
  const p = [[x0, y0]];
  let x = x0,
    y = y0,
    sg = 1;
  while (y < y1 - 8 * u) {
    const l = r.in(9, 40) * u,
      a = Math.atan2(y1 - y, x1 - x) + sg * r.in(0.2, 0.95);
    x += Math.cos(a) * l;
    y += Math.max(3 * u, Math.sin(a) * l);
    p.push([x, y]);
    sg = r.is(0.85) ? -sg : sg;
  }
  p.push([x1, y1]);
  const n = p.length,
    L = [],
    R = [];
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[Math.min(n - 1, i + 1)],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      h = (w * mix(1, 0.12, i / (n - 1)) * r.in(0.6, 1.4) + grow) / 2,
      nx = -(b[1] - a[1]) / d,
      ny = (b[0] - a[0]) / d;
    L.push([p[i][0] + nx * h, p[i][1] + ny * h]);
    R.unshift([p[i][0] - nx * h, p[i][1] - ny * h]);
  }
  shape(path, [...L, ...R]);
  for (let i = 0; i < kids; i++) {
    const q = p[Math.floor(mix(1, n - 2, (i + r()) / kids))],
      s = r.is(0.5) ? 1 : -1;
    bolt(
      path,
      r,
      q[0],
      q[1],
      q[0] + s * r.in(30, 95) * u,
      q[1] + r.in(36, 110) * u,
      w * 0.45,
      u * 0.75,
      kids > 2 ? 1 : 0,
      grow,
    );
  }
}

/** Everything that lightning shows: the sky, the roofs, the stones of both houses, the wet street. Returned in parts, each a few milliseconds of work. */
export function storm(ctx, S) {
  const { W, H, u, h, tall } = S,
    L = S.left,
    at = S.right,
    r = dice(501),
    roof = 11.3,
    end = 14;
  const C = S.corner,
    cx = at(C, 5)[0],
    a0 = L(-1, roof),
    a1 = L(end, roof),
    hx = S.man.x + 560 * S.man.s;
  // the far end of the street, left and right of him
  const far = [
    [a1[0], a1[1] + 62 * u],
    [mix(a1[0], hx, 0.32), a1[1] + 62 * u],
    [mix(a1[0], hx, 0.32), a1[1] + 26 * u],
    [mix(a1[0], hx, 0.4), a1[1] + 26 * u],
    [mix(a1[0], hx, 0.4), a1[1] + 90 * u],
    [mix(a1[0], hx, 0.72), a1[1] + 90 * u],
    [mix(a1[0], hx, 0.72), a1[1] + 150 * u],
    [hx, a1[1] + 150 * u],
    [mix(hx, cx, 0.62), a1[1] + 150 * u],
    [mix(hx, cx, 0.62), a1[1] + 112 * u],
    [cx + 2, a1[1] + 112 * u],
  ];
  const sky = () => {
    ctx.beginPath();
    ctx.moveTo(a0[0], -40);
    ctx.lineTo(...a0);
    ctx.lineTo(...a1);
    far.forEach((q) => ctx.lineTo(...q));
    ctx.lineTo(cx, -40);
    ctx.closePath();
    ctx.clip();
  };
  // clouds: bright edges where the billows turn, black bellies; the light sits behind them, to the left of his head
  const lx = tall ? W * 0.3 : W * 0.33,
    ly = tall ? H * 0.1 : H * 0.12,
    R = tall ? W * 0.7 : W * 0.34,
    f = 1 / (150 * u);
  // rolls of cloud, one behind the other: a bright scalloped edge above, then hatching that thins out to black
  const cloud = (x, y) => {
    const a = x * f,
      b = y * f,
      puff =
        Math.abs(drift2(a * 1.9 + 5, b * 1.3, 63)) * 0.62 +
        Math.abs(drift2(a * 4.3, b * 3.1 + 9, 64)) * 0.26 +
        Math.abs(drift2(a * 9.6 + 2, b * 7.3, 65)) * 0.1;
    const q = y / (112 * u) + 0.85 * drift2(a * 0.62 + 1, b * 0.5, 61) + puff * 1.15 - a * 0.16,
      t = q - Math.floor(q),
      d = Math.hypot((x - lx) / R, (y - ly) / (R * 0.75));
    return (1.35 * Math.pow(1 - t, 2.1) + 0.12 * drift2(a * 6, b * 6, 66)) * (0.32 + 0.95 * Math.exp(-d * d * 1.2));
  };
  const gap = 4.6 * u,
    bot = a1[1] + 160 * u;
  const from = -60 * u,
    to = cx + bot * 0.4 + 20,
    SHARE = 4;
  const clouds = (n) => () => {
    ctx.save();
    sky();
    fill(ctx, PAPER, (p) => {
      for (let c = from + gap * n; c < to; c += gap * SHARE)
        swell(
          p,
          (t) => [c - mix(-20, bot, t) * 0.364, mix(-20, bot, t)],
          Math.round((bot + 20) / (4.2 * u)),
          (t) => {
            const y = mix(-20, bot, t),
              x = c - y * 0.364;
            return x < -20 || x > cx + 10 ? 0 : gap * 1.03 * hold(cloud(x, y), 0, 1.12);
          },
          0.55,
        );
    });
    ctx.restore();
  };
  const bx = tall ? W * 0.2 : W * 0.31,
    by = a1[1] + 74 * u;
  const strike = () => {
    ctx.save();
    sky();
    fill(ctx, INK, (p) => bolt(p, dice(83), bx, -20, bx - 40 * u, by, 7 * u, u, 3, 9 * u));
    fill(ctx, PAPER, (p) => bolt(p, dice(83), bx, -20, bx - 40 * u, by, 7 * u, u));
    ctx.restore();
  };
  const wins = S.windows.filter((w) => w.side === 'left').map((w) => w.box),
    dark = (list) => (a, b, v0, v1) =>
      list.some(([c, d, e, f2]) => b > c - 0.12 && a < d + 0.12 && v1 > e - 0.12 && v0 < f2 + 0.12);
  const near = () =>
    fill(ctx, PAPER, (p) => {
      masonry(
        p,
        L,
        r,
        -0.6,
        end,
        0.2,
        roof - 0.5,
        (q, v) => {
          const [x, y] = L(q, v);
          return (
            (0.32 + 0.55 * ease(2, roof, v) + 0.24 * drift2(q * 0.6, v * 0.5, 71)) *
            mix(1, S.calm(y), ease(0.14, 0.19, x / W))
          );
        },
        dark(wins),
      );
      for (const v of [roof - 0.42, roof - 0.1])
        swell(
          p,
          (t) => L(mix(-0.6, end, t), v),
          60,
          () => 2.4 * u,
          0.3,
        );
      for (const [a, b, c, d] of wins) {
        swell(
          p,
          (t) => L(mix(a - 0.2, b + 0.2, t), c - 0.1),
          10,
          () => 2.2 * u,
          0.2,
        );
        swell(
          p,
          (t) => L(b + 0.1, mix(c, d, t)),
          10,
          () => 1.6 * u,
          0.2,
        );
      }
    });
  const front = () =>
    fill(ctx, PAPER, (p) => {
      const stop = tall ? 0 : at.u(W + 40),
        wr = S.windows.filter((w) => w.side !== 'left').map((w) => w.box);
      masonry(
        p,
        at,
        r,
        C + 0.1,
        -4.95,
        0.2,
        17,
        (q, v) => (0.95 - (q - C) * 0.24 + 0.2 * drift2(q, v * 0.6, 72) - 0.25 * ease(4, 0, v)) * S.calm(at(q, v)[1]),
        null,
      );
      if (stop > 6.5)
        masonry(
          p,
          at,
          r,
          6.4,
          stop,
          0.2,
          17,
          (q, v) => 0.62 + 0.3 * drift2(q * 0.5, v * 0.5, 73) - 0.3 * ease(4, 0, v),
          dark(wr),
        );
    });
  // the wet street throws the sky back
  const wet = () =>
    fill(ctx, PAPER, (p) => {
      for (let i = 0; i < (tall ? 40 : 130); i++) {
        const t = Math.pow(r(), 1.5),
          y = mix(h + 26 * u, H, t),
          x = r.in(-20, cx + 60 * u),
          l = r.in(14, 90) * u * (0.5 + t),
          k = ease(1, 0, Math.abs((x - W * 0.3) / (W * 0.4)));
        if (r() < 0.25 + 0.6 * k)
          dash(p, x - l / 2, y, x + l / 2, y + r.in(-0.6, 0.6), (1 + 3.4 * t) * u * r.in(0.5, 1), {
            a: 0.35,
            b: 0.5,
            k: 0.7,
          });
      }
    });
  return [clouds(0), clouds(1), clouds(2), clouds(3), strike, near, front, wet];
}

// ------------------------------------------------------------------ rain
/** Rain on a canvas, in a frame that leans 20 degrees; every drop keeps its lane. sort: [how many, length, width, speed] with [from, to] ranges, in px of a 900 px screen. */
export function rain(S, sorts, seed) {
  const { W, H } = S,
    k = Math.max(0.62, S.H / 900),
    r = dice(seed),
    all = [],
    X = W * COS + H * SIN;
  const top = (x) => Math.max(-x * (SIN / COS), (x * COS - W) / SIN),
    low = (x) => Math.min((H - x * SIN) / COS, (x * COS) / SIN);
  const place = (d) => {
    do d.x = r() * X;
    while (low(d.x) - top(d.x) < 60);
    d.l = r.in(...d.s[1]) * k;
    d.w = r.in(...d.s[2]) * k;
    d.v = r.in(...d.s[3]) * k;
    d.bead = r() < 0.3 ? r.in(0.05, 0.16) : 0;
    d.cut = r() < 0.35 ? r.in(0.3, 0.6) : 0;
  };
  sorts.forEach((s, j) => {
    for (let i = 0; i < s[0]; i++) {
      const d = { s, j, at: r() };
      place(d);
      d.y = mix(top(d.x), low(d.x) + d.l, r());
      all.push(d);
    }
  });
  all.sort((a, b) => a.at - b.at);
  return {
    count: all.length,
    /** all drops above the picture, ready to fall in */
    lift() {
      for (const d of all) d.y = top(d.x) - r() * 320 * k;
    },
    fall(dt, rush = 1, amount = 1) {
      const n = Math.round(all.length * amount);
      for (let i = 0; i < n; i++) {
        const d = all[i];
        d.y += d.v * dt * rush;
        if (d.y - d.l * 1.1 > low(d.x)) {
          place(d);
          d.y = top(d.x) - r() * 90 * k;
        }
      }
    },
    draw(ctx, dpr, rush = 1, amount = 1) {
      const n = Math.round(all.length * amount),
        g = 0.75 + 0.25 * rush;
      ctx.setTransform(dpr * COS, dpr * SIN, -dpr * SIN, dpr * COS, 0, 0);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const { x, y, w, bead, cut } = all[i],
          l = all[i].l * g,
          h = w / 2;
        // a long thin tail, a belly low down, a round foot
        ctx.moveTo(x, y - l);
        ctx.lineTo(x + h * 0.55, y - l * 0.5);
        ctx.lineTo(x + h, y - l * 0.16);
        ctx.lineTo(x + h * 0.5, y);
        ctx.lineTo(x - h * 0.5, y);
        ctx.lineTo(x - h, y - l * 0.16);
        ctx.lineTo(x - h * 0.45, y - l * 0.5);
        if (bead) {
          const b = y + l * bead + 4 * h;
          ctx.moveTo(x, b - 5 * h);
          ctx.lineTo(x + h * 0.8, b);
          ctx.lineTo(x, b + 2.4 * h);
          ctx.lineTo(x - h * 0.8, b);
        }
        if (cut) {
          const a = y - l * (1.12 + cut * 0.2),
            b = a - l * cut * 0.6;
          ctx.moveTo(x, b);
          ctx.lineTo(x + h * 0.42, (a + b) / 2);
          ctx.lineTo(x, a);
          ctx.lineTo(x - h * 0.42, (a + b) / 2);
        }
      }
      ctx.fillStyle = PAPER;
      ctx.fill();
    },
  };
}

/**
 * One splash, drawing k of 4: hairs of water thrown up to one side more than the other, a few drops, and on level ground (`ring`) a torn
 * ring that runs out and thins. Only hair lines and dots, never the same on both sides, so it stays water and never turns into a sign.
 */
export function splash(path, x, y, s, k, seed, ring) {
  const r = dice(seed * 7919 + 13),
    way = r.is(0.5) ? -1 : 1,
    n = 2 + Math.floor(r() * 2.4);
  for (let i = 0; i < n; i++) {
    const a = way * (0.75 - i * r.in(0.42, 0.7)) + r.in(-0.15, 0.15),
      v = r.in(0.4, 1) * (i === 1 ? 1.35 : 1),
      dx = Math.sin(a),
      dy = -Math.cos(a),
      from = [1.2, 3.8, 7.6, 0][k] * v,
      to = [4.4, 8, 9.6, 0][k] * v,
      fall = [0, 0, 1.2, 0][k];
    if (k < 3)
      dash(
        path,
        x + dx * from * s,
        y + (dy * from + fall) * s,
        x + dx * to * s,
        y + (dy * to + fall) * s,
        r.in(0.42, 0.7) * s,
        { a: 0.35, b: 0.5, k: 0.7, n: 3 },
      );
    if (k > 0 && r() < 0.7)
      dot(
        path,
        x + dx * [0, 9.4, 11.6, 13][k] * v * s,
        y + (dy * [0, 9.8, 11.2, 7.6][k] * v + [0, 0, 1.2, 4.4][k]) * s,
        [0, 0.44, 0.5, 0.4][k] * s,
      );
  }
  if (!ring) return;
  const w = [2.6, 5, 8.8, 12.4][k] * s,
    h = w * 0.23,
    t = [0.8, 0.6, 0.48, 0.34][k] * s;
  if (!k) {
    dash(path, x - w, y, x + w * r.in(0.4, 1), y, t, { a: 0.4, b: 0.5 });
    return;
  }
  let p = r() * 6.28;
  for (const l of [r.in(1.5, 2.1), r.in(0.8, 1.3), r.in(0.3, 0.6)]) {
    const q = p + l;
    swell(
      path,
      (v) => {
        const c = mix(p, q, v);
        return [x + Math.cos(c) * w, y + Math.sin(c) * h];
      },
      10,
      (v) => t * nib(0.35, 0.35, 0.6)(v) * (0.75 + 0.35 * Math.sin(mix(p, q, v))),
      0.1,
    );
    p = q + r.in(0.35, 0.95);
  }
}

// ------------------------------------------------------------------ smoke
/**
 * The smoke at time t (seconds): two strands that rise together, part and cross again, never twice alike; where they lie far apart
 * a few fine lines run between them, on the side away from the door. A third hair of smoke keeps its own way.
 */
export function smoke(ctx, x0, y0, tall, s, t) {
  const N = 96,
    A = [],
    B = [],
    C = [],
    up = (q) => Math.pow(q, 1.3);
  for (let i = 0; i <= N; i++) {
    const q = i / N,
      a = up(q),
      sway =
        30 * Math.sin(q * 5.6 - t * 0.95) +
        13 * Math.sin(q * 12.5 - t * 1.6 + 1.4) +
        14 * drift(q * 2.6 - t * 0.45, 91),
      x = x0 + q * tall * 0.12 + s * a * sway;
    const part = 26 * a * (0.55 + 0.75 * drift(q * 3.4 - t * 0.5, 97)) + 1.2;
    A.push(x + s * part * Math.sin(q * 8.2 - t * 1.2 + 0.4));
    B.push(x + s * (part * 0.8 * Math.sin(q * 6.1 - t * 0.9 + 2.6) + 9 * a * Math.sin(q * 15 - t * 2.1)));
    C.push(x + s * a * (18 + 26 * Math.sin(q * 7.1 - t * 1.05 + 4.1)));
  }
  const y = (i) => y0 - (i / N) * tall,
    ix = (q) => Math.round(q * N),
    end = (q, sd) => ease(1.03, 0.66, q + 0.15 * drift(q * 8 - t * 1.4 + sd * 5, 93));
  fill(ctx, PAPER, (p) => {
    swell(
      p,
      (q) => [A[ix(q)], y(ix(q))],
      N,
      (q) => s * (3.3 - 1.9 * q) * (0.8 + 0.45 * drift(q * 7 - t * 1.1, 98)) * end(q, 1),
      0.24 * s,
    );
    swell(
      p,
      (q) => [B[ix(q)], y(ix(q))],
      N,
      (q) => s * (2.4 - 1.3 * q) * (0.75 + 0.6 * drift(q * 9 - t * 1.3, 99)) * end(q, 2),
      0.24 * s,
    );
    swell(
      p,
      (q) => [C[ix(q)], y(ix(q))],
      N,
      (q) => s * 1.25 * ease(0.16, 0.42, q) * (0.45 + 0.9 * drift(q * 6 - t * 0.8, 96)) * end(q, 3),
      0.24 * s,
    );
    for (const [k, w, a] of [
      [0.13, 1.35, 0.26],
      [0.26, 1.15, 0.34],
      [0.4, 0.95, 0.3],
      [0.55, 0.8, 0.42],
      [0.71, 0.6, 0.38],
    ])
      swell(
        p,
        (q) => {
          const i = ix(q);
          return [mix(A[i], B[i], k + 0.05 * drift(q * 5 + k * 9 - t, 94)), y(i)];
        },
        N,
        (q) => {
          const i = ix(q);
          return (
            s *
            w *
            ease(6 * s, 15 * s, Math.abs(A[i] - B[i])) *
            ease(a - 0.1, a + 0.06, q) *
            end(q + 0.05, k * 9) *
            (0.55 + 0.7 * drift(q * 11 - t * 1.7 + k * 13, 95))
          );
        },
        0.24 * s,
      );
  });
}
/**
 * The ink that closes the picture when it scrolls away: black strokes that lean like the rain, solid at the foot, thinning to points
 * at the top, so the picture goes into the black page by hatching and never by a straight cut. Box: W wide, h high, top at y.
 */
export function shade(ctx, W, y, h, u) {
  const r = dice(907),
    k = 0.364,
    gap = 5.2 * u;
  fill(ctx, INK, (p) => {
    for (let x = -h * k - gap; x < W + gap; x += gap) {
      // long runs and short ones, in waves, so the teeth never line up
      const m = 0.5 + 0.26 * drift(x / (90 * u), 3) + 0.24 * drift(x / (19 * u), 4),
        top = y + h * hold(1 - m * r.in(0.82, 1.14), 0.02, 0.8),
        x0 = x + r.in(-0.8, 0.8) * u;
      swell(
        p,
        (t) => {
          const yy = mix(top, y + h + 2, t);
          return [x0 + (y + h - yy) * k, yy];
        },
        26,
        (t) => gap * 1.62 * Math.pow(t, 0.62) * (0.9 + 0.2 * drift(t * 6 + x * 0.1, 5)),
        0.15,
      );
    }
    shape(p, [
      [-2, y + h * 0.86],
      [W + 2, y + h * 0.86],
      [W + 2, y + h + 4],
      [-2, y + h + 4],
    ]);
  });
}
void RED;
void LIT;
void DEEP;
void stroke;
