// A drawing's shapes as outlines that stay sharp at any size: the line where the ink ends is followed to a fraction of a point, then
// put into as few curves as keep to it.
import sharp from 'sharp';

/** One picture as amounts of paper, 0 (ink) to 1, with its half-tones: `box` of it, in its own points. */
export async function paper(file, box) {
  const { data, info } = await sharp(file)
    .extract({ left: box.x, top: box.y, width: box.w, height: box.h })
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const v = new Float32Array(box.w * box.h);
  for (let i = 0; i < v.length; i++) v[i] = (data[i * info.channels] - 5) / 234;
  return { v, ...box };
}

/** The closed outlines of the places with more than half of paper, in the picture's points. */
export function outlines({ v, x: X, y: Y, w, h }, least = 6) {
  const W = w + 2;
  const H = h + 2;
  const at = (i, j) => (i < 1 || j < 1 || i > w || j > h ? 0 : v[(j - 1) * w + i - 1]);
  const next = new Map();
  for (let j = 0; j < H - 1; j++)
    for (let i = 0; i < W - 1; i++) {
      const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const k = c.reduce((n, a) => n * 2 + (a > 0.5 ? 1 : 0), 0);
      if (!k || k === 15) continue;
      const top = 2 * (j * W + i);
      const foot = 2 * ((j + 1) * W + i);
      const left = top + 1;
      const right = 2 * (j * W + i + 1) + 1;
      const full = c[0] + c[1] + c[2] + c[3] > 2;
      const go = {
        8: [left, top],
        4: [top, right],
        2: [right, foot],
        1: [foot, left],
        12: [left, right],
        6: [top, foot],
        3: [right, left],
        9: [foot, top],
        7: [top, left],
        11: [right, top],
        13: [foot, right],
        14: [left, foot],
        10: full ? [right, top, left, foot] : [left, top, right, foot],
        5: full ? [top, left, foot, right] : [top, right, foot, left],
      }[k];
      for (let n = 0; n < go.length; n += 2) next.set(go[n], go[n + 1]);
    }
  const point = (e) => {
    const n = e >> 1;
    const j = Math.floor(n / W);
    const i = n - j * W;
    const down = e & 1;
    const p = at(i, j);
    const q = down ? at(i, j + 1) : at(i + 1, j);
    const t = Math.min(0.999, Math.max(0.001, (0.5 - p) / (q - p || 1e-9)));
    return down ? [X + i - 0.5, Y + j + t - 0.5] : [X + i + t - 0.5, Y + j - 0.5];
  };
  const out = [];
  while (next.size) {
    const start = next.keys().next().value;
    const loop = [];
    for (let e = start; next.has(e);) {
      loop.push(point(e));
      const to = next.get(e);
      next.delete(e);
      e = to;
    }
    if (loop.length > 2 && Math.abs(area(loop)) > least) out.push(loop);
  }
  return out;
}
const area = (p) => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) / 2;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => mul(a, 1 / (len(a) || 1));
const mix = (c, w) => [0, 1].map((k) => c.reduce((s, p, i) => s + p[k] * w[i], 0));
const bend = (c, t) => mix(c, [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3]);

/** A run of points as curves that keep within `tol` of it (Schneider, 1990). */
function fit(pts, t1, t2, tol, out, depth = 0) {
  const n = pts.length;
  const a = pts[0];
  const b = pts[n - 1];
  if (n === 2) {
    const d = len(sub(b, a)) / 3;
    out.push([a, add(a, mul(t1, d)), add(b, mul(t2, d)), b]);
    return;
  }
  const u = [0];
  for (let i = 1; i < n; i++) u.push(u[i - 1] + len(sub(pts[i], pts[i - 1])));
  const long = u[n - 1] || 1;
  for (let i = 0; i < n; i++) u[i] /= long;
  let c;
  let worst;
  let split = n >> 1;
  for (let round = 0; round < 6; round++) {
    let c00 = 0;
    let c01 = 0;
    let c11 = 0;
    let x0 = 0;
    let x1 = 0;
    for (let i = 0; i < n; i++) {
      const t = u[i];
      const w = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3];
      const p = mul(t1, w[1]);
      const q = mul(t2, w[2]);
      const r = sub(pts[i], mix([a, b], [w[0] + w[1], w[2] + w[3]]));
      c00 += dot(p, p);
      c01 += dot(p, q);
      c11 += dot(q, q);
      x0 += dot(p, r);
      x1 += dot(q, r);
    }
    const det = c00 * c11 - c01 * c01;
    let d1 = det ? (x0 * c11 - x1 * c01) / det : 0;
    let d2 = det ? (c00 * x1 - c01 * x0) / det : 0;
    const seg = len(sub(b, a));
    if (d1 < seg * 1e-3 || d2 < seg * 1e-3 || d1 > seg * 4 || d2 > seg * 4) d1 = d2 = Math.max(seg, long * 0.6) / 3;
    c = [a, add(a, mul(t1, d1)), add(b, mul(t2, d2)), b];
    worst = 0;
    for (let i = 1; i < n - 1; i++) {
      const d = len(sub(bend(c, u[i]), pts[i]));
      if (d > worst) {
        worst = d;
        split = i;
      }
    }
    if (worst < tol) return void out.push(c);
    if (worst > tol * 6) break;
    for (let i = 1; i < n - 1; i++) {
      const t = u[i];
      const v1 = mix(
        [sub(c[1], c[0]), sub(c[2], c[1]), sub(c[3], c[2])],
        [3 * (1 - t) ** 2, 6 * (1 - t) * t, 3 * t * t],
      );
      const v2 = mix([sub(add(c[2], c[0]), mul(c[1], 2)), sub(add(c[3], c[1]), mul(c[2], 2))], [6 * (1 - t), 6 * t]);
      const e = sub(bend(c, t), pts[i]);
      const den = dot(v1, v1) + dot(e, v2);
      if (den) u[i] = Math.min(1, Math.max(0, t - dot(e, v1) / den));
    }
  }
  if (depth > 40) return void out.push(c);
  split = Math.min(n - 2, Math.max(1, split));
  const k = Math.min(3, split, n - 1 - split) || 1;
  const way = unit(sub(pts[split - k], pts[split + k]));
  fit(pts.slice(0, split + 1), t1, way, tol, out, depth + 1);
  fit(pts.slice(split), mul(way, -1), t2, tol, out, depth + 1);
}

/** An outline as curves, its corners kept: where it turns by more than 62 degrees. `soft`: how many times it is smoothed first. */
export function curves(loop, tol, soft = 0) {
  let p = loop;
  for (let r = 0; r < soft; r++)
    p = p.map((q, i) => mix([p[(i + p.length - 1) % p.length], q, p[(i + 1) % p.length]], [0.25, 0.5, 0.25]));
  const n = p.length;
  const s = [0];
  for (let i = 1; i <= n; i++) s.push(s[i - 1] + len(sub(p[i % n], p[i - 1])));
  const total = s[n];
  const along = (i, d) => {
    const x = (s[i] + d + total) % total;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (s[m] <= x) lo = m;
      else hi = m;
    }
    const t = (x - s[lo]) / (s[lo + 1] - s[lo] || 1);
    return mix([p[lo % n], p[(lo + 1) % n]], [1 - t, t]);
  };
  const reach = Math.min(2.6, total / 8);
  const turn = p.map((q, i) => {
    const c = dot(unit(sub(q, along(i, -reach))), unit(sub(along(i, reach), q)));
    return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
  });
  const far = (i, j) => (s[j] - s[i] + total) % total;
  const corners = [];
  for (let i = 0; i < n; i++) {
    if (turn[i] < 62) continue;
    let sharpest = true;
    for (let k = 1; sharpest && k < n && far(i, (i + k) % n) <= reach; k++) sharpest = turn[(i + k) % n] <= turn[i];
    for (let k = 1; sharpest && k < n && far((i - k + n) % n, i) <= reach; k++)
      sharpest = turn[(i - k + n) % n] < turn[i];
    if (sharpest) corners.push(i);
  }
  const out = [];
  if (!corners.length) {
    const way = unit(sub(p[1], p[n - 1]));
    fit([...p, p[0]], way, mul(way, -1), tol, out);
  }
  corners.forEach((from, c) => {
    const to = corners[(c + 1) % corners.length];
    const run = [p[from]];
    for (let i = (from + 1) % n; i !== to; i = (i + 1) % n) run.push(p[i]);
    run.push(p[to]);
    const m = Math.max(1, Math.min(3, Math.floor(run.length / 3)));
    fit(run, unit(sub(run[m], run[0])), unit(sub(run[run.length - 1 - m], run[run.length - 1])), tol, out);
  });
  return out;
}

/** Outlines as an SVG path in whole numbers, `k` of them to a point of the drawing. */
export function path(shapes, k) {
  const R = (v) => Math.round(v * k);
  const say = (n) => (n < 0 ? String(n) : ` ${n}`);
  let d = '';
  let x = 0;
  let y = 0;
  for (const cs of shapes) {
    const x0 = R(cs[0][0][0]);
    const y0 = R(cs[0][0][1]);
    d += d ? `m${x0 - x}${say(y0 - y)}` : `M${x0}${say(y0)}`;
    x = x0;
    y = y0;
    let was = '';
    for (const c of cs) {
      const q = [1, 2, 3].flatMap((i) => [R(c[i][0]) - x, R(c[i][1]) - y]);
      if (q.every((n) => !n)) continue;
      const long = Math.hypot(q[4], q[5]) || 1;
      const off = (i) => Math.abs(q[i] * q[5] - q[i + 1] * q[4]) / long;
      const kind = off(0) < 0.12 * k && off(2) < 0.12 * k ? 'l' : 'c';
      const nums = kind === 'l' ? q.slice(4) : q;
      d += (was === kind ? say(nums[0]) : kind + nums[0]) + nums.slice(1).map(say).join('');
      was = kind;
      x += q[4];
      y += q[5];
    }
    d += 'z';
    x = x0;
    y = y0;
  }
  return d;
}
