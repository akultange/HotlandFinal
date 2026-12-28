// Where everything stands: one camera for the street, and a composition for wide and for tall screens.
import { hold, ease } from './ink.js';

/**
 * A wall seen in perspective. u = metres along it (from x0), v = metres up from the ground, w = metres behind it (- = in front).
 *  x0: its place on the screen, base: its foot there, h: horizon, s: pixels in a metre there (upright), sx: the same along the wall,
 *  vx: where its level lines meet, dx: where lines going into it meet, z0: distance in metres.
 */
export function wall({ x0, base, h, s, sx, vx, dx, z0 = 36 }) {
  const c = -sx / (x0 - vx),
    hc = (base - h) / s;
  const at = (u, v, w = 0) => {
    const k = 1 / (1 + c * u),
      x = vx + (x0 - vx) * k,
      y = h - (v - hc) * s * k;
    if (!w) return [x, y];
    const r = 1 / (1 + (w * 0.89 * k) / z0);
    return [dx + (x - dx) * r, h + (y - h) * r];
  };
  /** pixels in a metre at u */
  at.scale = (u) => s / (1 + c * u);
  /** u at a place across the screen */
  at.u = (x) => ((x0 - vx) / (x - vx) - 1) / c;
  Object.assign(at, { h, hc, s, sx, vx, dx, x0, base });
  return at;
}

export function stage(W, H) {
  const tall = W / H < 0.95,
    bar = W < 760 ? 58 : 76,
    S = { W, H, tall, bar };
  if (!tall) {
    const u = H / 900,
      k = hold(W / H / 1.6, 0.9, 1.04),
      s = 1.045 * u * k;
    S.u = u;
    S.man = { s, x: W * 0.432 - 555 * s, y: bar + 18 * u - 42 * s };
    const w = hold(W * 0.178, H * 0.25, H * 0.34),
      x0 = W * 0.717,
      base = H * 0.628,
      h = H * 0.556,
      sx = w / 7.9,
      sy = Math.min(sx / 0.88, (base - bar - 9 * u) / 13);
    S.h = h;
    S.right = wall({ x0, base, h, s: sy, sx, vx: x0 - 2.6 * H, dx: x0 + 0.31 * H });
    const hc = S.right.hc,
      v = W * 0.43;
    S.left = wall({ x0: 0, base: h + hc * 80 * u, h, s: 80 * u, sx: v * 0.103, vx: v, dx: -0.4 * W, z0: 20 });
    {
      const q = S.left(11.5, 0);
      S.lamp = [W * 0.273, q[1] + 4 * u];
    }
    const tx = W * 0.788,
      ty = H * 0.948,
      ash = Math.min(tx + 168 * u, W - 92 * u);
    S.table = {
      x: tx,
      y: ty,
      rx: Math.max(W * 0.238, 335 * u),
      ry: 62 * u,
      s: u,
      glass: [Math.min(tx + 12 * u, ash - 146 * u), ty - 14 * u],
      tray: [ash, ty - 12 * u],
    };
  } else {
    const s = Math.min((W / 390) * 0.92, (H / 844) * 0.95),
      mx = W * 0.44,
      head = mx + 98 * s,
      u = s / 0.92;
    S.u = u;
    S.man = { s, x: mx - 555 * s, y: H * 0.43 - (319.6 - 0) * s };
    const x0 = head + (W - head) * 0.5,
      h = H * 0.372,
      base = H * 0.402,
      w = Math.min(hold((W - head) * 0.86, H * 0.1, H * 0.2), ((h - bar - 10 * u) / 12) * 0.88 * 7.9),
      sx = w / 7.9,
      sy = sx / 0.88;
    S.h = h;
    S.right = wall({ x0, base, h, s: sy, sx, vx: x0 - 1.5 * H, dx: x0 + 0.2 * H });
    const v = W * 0.5,
      ls = ((base - h) * 2.1) / S.right.hc;
    S.left = wall({ x0: 0, base: h + S.right.hc * ls, h, s: ls, sx: v * 0.12, vx: v, dx: -0.4 * W, z0: 20 });
    S.table = null;
  }
  // the band behind the wordmark: walls keep quiet there
  const mark = W * (W < 760 ? 0.82 : 0.58) * 0.0325,
    m = H * 0.43;
  S.calm = (y) => ease(mark + 6 * S.u, mark + 34 * S.u, Math.abs(y - m));
  // the corner of the club, in metres from the middle of the door
  S.corner = tall ? -5.6 : -6.75;
  // windows: side, box [u0, u1, v0, v1] in metres on that wall, lit at the start?
  S.windows = tall
    ? [
        { side: 'left', box: [0.55, 2.3, 3.4, 8.4], on: true },
        { side: 'left', box: [3.6, 5.3, 3.4, 8.4], on: false },
      ]
    : [
        { side: 'left', box: [1.15, 2.85, 3.5, 7.3], on: true },
        { side: 'left', box: [3.95, 5.5, 3.5, 7.3], on: false },
        { side: 'left', box: [6.35, 7.95, 3.5, 7.3], on: true },
        { side: 'right', box: [8.75, 11.05, 4.1, 8.9], on: true },
      ];
  return S;
}
