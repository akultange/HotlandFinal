// HOTLAND, the first screen: a comic splash panel, drawn in code. Black, paper white, one red; no picture files.
//
//   import { mount } from './scene.js';
//   const scene = mount(root);      // root: an empty, positioned box that fills the first screen
//   await scene.ready;              // drawn, still black
//   scene.enter();                  // the opening, 1.5 s, then it lives by itself
//   scene.pause(); scene.play(); scene.setProgress(0..1); scene.destroy();
//
// options: still (true = only the still picture; follows prefers-reduced-motion by itself), lightning (false = none), pointer (false = the
// layers do not follow it), foot (false = no ink over the lower edge when it scrolls away), maxDpr (2), seed (the same chance every time)
import { stage } from './stage.js';
import { dice, mix, hold, ease, dot } from './ink.js';
import * as street from './street.js';
import { paving, mirror, gloss, wave, extent } from './wet.js';
import * as table from './table.js';
import * as man from './man.js';
import { storm, rain, splash, smoke, shade } from './weather.js';
import { passer, walker } from './people.js';

const { INK, PAPER, RED } = street;
const BEAT = 1000 / 12; // drawings change twelve times a second, as in drawn film
const LOOP = 6; // drawings in a loop of water
const tag = (name, cls, parent) => {
  const e = document.createElement(name);
  e.className = cls;
  parent?.append(e);
  return e;
};
const breathe = () =>
  new Promise((ok) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      ok();
    };
    c.port2.postMessage(0);
  });
const calm = () =>
  new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 400 }) : setTimeout(ok, 60)));

/** Draws the whole picture for one size of the box. Nothing moves here; the layers come back in one object. */
async function draw(W, H, opt, alive) {
  const S = stage(W, H),
    { u } = S,
    M = Math.ceil(20 * u);
  let dpr = hold(window.devicePixelRatio || 1, 1, opt.maxDpr ?? 2);
  dpr = Math.min(dpr, Math.max(1, Math.sqrt(9.5e6 / (W * H))));
  const el = tag('div', 'hs-pic'),
    P = { S, dpr, el, W, H, lights: {}, cells: [], canvases: [] };
  const down = (v) => Math.floor(v * dpr) / dpr,
    up = (v) => Math.ceil(v * dpr) / dpr;
  const put = (e, x, y, w, h) => {
    Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    return e;
  };
  /** a canvas over the box [x, y, w, h]; draws in the coordinates of the screen */
  const sheet = (parent, cls, box, paint) => {
    const x = down(box[0]),
      y = down(box[1]),
      w = up(box[0] + box[2] - x),
      h = up(box[1] + box[3] - y),
      c = put(tag('canvas', `hs-sheet ${cls}`, parent), x, y, w, h);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d');
    c.home = () => ctx.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
    c.wipe = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      c.home();
      return ctx;
    };
    c.home();
    c.box = [x, y, w, h];
    c.pen = ctx;
    P.canvases.push(c);
    paint?.(ctx);
    return c;
  };
  /** a loop of drawings side by side in one canvas, shown through a window; only a transform moves */
  const cell = (parent, light, box, paint) => {
    const x = down(box[0]),
      y = down(box[1]),
      w = up(box[0] + box[2] - x),
      h = up(Math.min(box[1] + box[3], H + M) - y);
    if (w <= 0 || h <= 0) return;
    const cols = hold(Math.floor(4096 / (w * dpr)), 1, LOOP),
      rows = Math.ceil(LOOP / cols),
      e = put(tag('div', 'hs-cell', parent), x, y, w, h),
      c = put(tag('canvas', 'hs-sheet', e), 0, 0, w * cols, h * rows);
    c.width = Math.round(w * dpr) * cols;
    c.height = Math.round(h * dpr) * rows;
    const ctx = c.getContext('2d');
    for (let k = 0; k < LOOP; k++) {
      const a = k % cols,
        b = Math.floor(k / cols);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(a * w * dpr, b * h * dpr, w * dpr, h * dpr);
      ctx.clip();
      ctx.setTransform(dpr, 0, 0, dpr, (a * w - x) * dpr, (b * h - y) * dpr);
      paint(ctx, k);
      ctx.restore();
    }
    P.canvases.push(c);
    P.cells.push({
      light,
      e,
      at: (k) => {
        c.style.transform = `translate3d(${-(k % cols) * w}px,${-Math.floor(k / cols) * h}px,0)`;
      },
    });
  };
  const rest = async () => {
    await breathe();
    if (!alive()) throw 0;
  };
  const m0 = S.man,
    full = [-M, -M, W + 2 * M, H + 2 * M],
    at = S.right;

  // ---- the street
  const st = (P.street = tag('div', 'hs-group', el));
  P.streetAt = [at.x0, mix(S.h, at.base, 0.5)];
  st.style.transformOrigin = `${P.streetAt[0]}px ${P.streetAt[1]}px`;
  P.walls = sheet(st, '', full, (c) => {
    if (S.lamp) street.lamp(c, S);
    street.sideWall(c, S.left, S);
    street.frontWall(c, at, S);
    paving(c, S);
    street.doorDark(c, at);
  });
  await rest();
  P.storm = sheet(st, 'hs-off', full);
  for (const part of storm(P.storm.pen, S)) {
    part();
    await rest();
  }
  P.windows = S.windows.map((w, i) => {
    const A = w.side === 'left' ? S.left : at,
      [a, b, c, d] = w.box,
      q = [A(a, c), A(a, d), A(b, d), A(b, c)],
      x0 = Math.min(...q.map((p) => p[0])),
      x1 = Math.max(...q.map((p) => p[0])),
      y0 = Math.min(...q.map((p) => p[1])),
      y1 = Math.max(...q.map((p) => p[1])),
      box = [x0 - 14 * u, y0 - 12 * u, x1 - x0 + 28 * u, y1 - y0 + 26 * u];
    const e = sheet(st, '', box, (ctx) => {
      street.glass(ctx, A, w.box, 7 + i);
      street.mullions(ctx, A, w.box);
      street.reveal(ctx, A, w.box);
    });
    return { e, q, box, at: A, b: w.box, on: w.on };
  });
  await rest();
  const side = (sd, low) => {
    const x = at(sd * street.DOOR.strip, 5)[0],
      m = at.scale(sd * street.DOOR.strip),
      y0 = at(sd * street.DOOR.strip, low ? 3.4 : street.DOOR.tip + 0.5)[1],
      y1 = at(sd * street.DOOR.strip, low ? 0 : 3.2)[1];
    return [x - 2.9 * m, Math.max(-M, y0 - 6 * u), 5.8 * m, y1 - Math.max(-M, y0 - 6 * u) + 14 * u];
  };
  const lamps = {};
  for (const [sd, k] of [
    [-1, 'l'],
    [1, 'r'],
  ])
    for (const low of [1, 0]) {
      lamps[k + (low ? 'l' : 'u')] = sheet(st, '', side(sd, low), (c) => street.strip(c, at, sd, low, dpr));
    }
  await rest();
  {
    const a = at(-4.4, 0),
      b = at(4.6, 0),
      y = Math.max(-M, at(0, 17.6)[1] - 20 * u);
    P.door = sheet(st, '', [a[0], y, b[0] - a[0], at(0, 0, -2.6)[1] - y + 8 * u], (c) => {
      street.doorInside(c, at);
      street.people(c, at);
      street.banner(c, at);
      street.leaves(c, at);
      street.stairs(c, at);
    });
  }
  {
    // the way of the guests: from behind his arm, along the wall, up the carpet, in
    const x = m0.x + (S.tall ? 640 : 700) * m0.s,
      y = at(0, 0, -3)[1];
    P.from = at.u(at.dx + (x - at.dx) / (1 / (1 - (3 * 0.89) / 36)));
    const a = at(P.from - 1.2, 0, -3)[0],
      top = at(-3, street.DOOR.sill + 2.5)[1];
    P.guest = sheet(st, '', [a, top, at(3.6, 0, -3)[0] - a, y - top + 6 * u]);
  }
  {
    const a = at(-3.2, 8.7, 2.4),
      b = at(2.6, 5.4, 2.4),
      g = 12 * u;
    lamps.spiral = sheet(
      st,
      '',
      [a[0] - g, Math.min(a[1], b[1]) - g, b[0] - a[0] + 2 * g, Math.abs(b[1] - a[1]) + 2 * g],
      (c) => street.spiral(c, at, dpr),
    );
  }
  await rest();
  const pools = mirror(S);
  for (const [k, list] of Object.entries(pools))
    if (list.length) {
      cell(st, k, extent(list), (c, i) => wave(c, list, i, LOOP));
      await rest();
    }
  P.lamps = lamps;
  P.windows.forEach((w, i) => {
    lamps[`w${i}`] = w.e;
  });
  lamps.hall = P.door;
  P.pass = sheet(st, 'hs-off', [
    0,
    0,
    Math.max(...P.windows.map((w) => w.box[2])),
    Math.max(...P.windows.map((w) => w.box[3])),
  ]);

  // ---- rain behind him
  P.back = sheet(el, '', [0, 0, W, H]);

  // ---- the man
  const g = (P.man = tag('div', 'hs-group', el)),
    m = S.man,
    own = (c) => {
      c.translate(m.x, m.y);
      c.scale(m.s, m.s);
    },
    room = [m.x + 336 * m.s, m.y + 34 * m.s, 432 * m.s, H + M - m.y - 34 * m.s];
  P.manAt = [m.x + 555 * m.s, m.y + 230 * m.s];
  g.style.transformOrigin = `${P.manAt[0]}px ${P.manAt[1]}px`;
  sheet(g, '', room, (c) => {
    own(c);
    street.fill(c, INK, man.body);
  });
  // the neon on his arm: a layer of its own under the white, so it can go out with the tubes
  P.blush = sheet(g, '', room, (c) => {
    own(c);
    const none = new Path2D(),
      reds = [];
    man.strokes((n, black, red) => {
      if (!red) return none;
      const p = new Path2D();
      reds.push(p);
      return p;
    }, 0);
    c.fillStyle = RED;
    reds.forEach((p) => c.fill(p));
  });
  P.rim = tag('div', 'hs-group', g);
  const all = man.dots(),
    still = all.filter((d) => d[4] === 0);
  P.dust = all.filter((d) => d[4] > 0);
  P.inkMan = (v) => {
    const c = sheet(P.rim, v ? 'hs-off' : '', room, (ctx) => {
      own(ctx);
      const parts = [];
      man.strokes((n, black, red) => {
        const p = new Path2D();
        if (!red) parts.push([black ? INK : PAPER, p]);
        return p;
      }, v);
      for (const [ink, p] of parts) {
        ctx.fillStyle = ink;
        ctx.fill(p);
      }
      const k = dice(900 + v);
      street.fill(ctx, PAPER, (p) => {
        for (const [x, y, q] of still) dot(p, x, y, q * (v ? k.in(0.9, 1.08) : 1));
      });
    });
    P.rim.append(P.motes);
    return c;
  };
  P.motes = sheet(P.rim, '', [
    m.x + 330 * m.s,
    m.y + 470 * m.s,
    440 * m.s,
    Math.min(H + M, m.y + 860 * m.s) - m.y - 470 * m.s,
  ]);
  P.ink = [P.inkMan(0)];
  await rest();

  // ---- the table
  if (S.table) {
    const t = (P.table = tag('div', 'hs-group', el)),
      { x, y, rx, ry, tray: q } = S.table,
      box = [x - rx - 6 * u, y - 150 * u, Math.min(W + M, x + rx + 6 * u) - (x - rx - 6 * u), H + M - y + 150 * u];
    t.style.transformOrigin = `${x}px ${H}px`;
    sheet(t, '', [box[0], y - ry - 2, box[2], H + M - (y - ry - 2)], (c) => table.slab(c, S));
    for (const [k, list] of Object.entries(gloss(S)))
      if (list.length)
        cell(t, k, extent(list), (c, i) => {
          c.beginPath();
          c.ellipse(x, y, rx - 1.5 * u, ry - 1.5 * u, 0, 0, 7);
          c.clip();
          wave(c, list, i, LOOP);
        });
    cell(t, '', [S.table.glass[0] - 62 * u, S.table.glass[1] + 4 * u, 124 * u, 66 * u], (c, i) =>
      table.below(c, S, i, 0),
    );
    cell(t, '', [q[0] - 66 * u, q[1] + 2 * u, 132 * u, 42 * u], (c, i) => table.below(c, S, i, 1));
    let tip;
    sheet(t, '', box, (c) => {
      table.top(c, S);
      table.glow(c, S);
      table.glass(c, S);
      tip = table.tray(c, S).tip;
    });
    P.ember = [0.3, 0.65, 1].map((heat, i) =>
      sheet(t, i ? 'hs-off' : '', [tip[0] - 9 * u, tip[1] - 9 * u, 18 * u, 18 * u], (c) =>
        table.ember(c, S, tip, heat),
      ),
    );
    P.smoke = sheet(t, '', [tip[0] - 60 * u, tip[1] - 318 * u, Math.min(150 * u, W + M - tip[0] + 60 * u), 318 * u]);
    P.tip = tip;
    await rest();
  }

  // ---- rain and splashes in front of him
  P.front = sheet(el, '', [0, 0, W, H]);
  const few = S.tall ? 0.62 : 1,
    wide = hold(W / H / 1.6, 0.5, 1.25);
  // the ink that rises over its foot as it scrolls away
  if (opt.foot !== false) {
    const h = Math.round(H * (S.tall ? 0.2 : 0.21));
    P.foot = sheet(el, '', [0, H, W, h + 2], (c) => shade(c, W, H, h, u));
    P.foot.rise = h;
  }
  P.rainBack = rain(
    S,
    [
      [Math.round(250 * few * wide), [20, 58], [0.62, 1.05], [1150, 1500]],
      [Math.round(92 * few * wide), [60, 150], [1.1, 1.75], [1750, 2300]],
    ],
    5,
  );
  P.rainFront = rain(
    S,
    [
      [Math.round(20 * few * wide), [70, 150], [1.3, 1.9], [1900, 2400]],
      [Math.round(8 * few * wide) + 1, [220, 380], [2.3, 3.5], [2700, 3300]],
    ],
    2,
  ); // this start keeps the still picture clear in front of the door and the wordmark
  return P;
}

export function mount(root, options = {}) {
  const quiet = options.still ?? matchMedia('(prefers-reduced-motion: reduce)').matches,
    host = tag('div', 'hs hs-dark', root),
    luck = dice(options.seed ?? (Math.random() * 1e9) | 0);
  host.setAttribute('aria-hidden', 'true');
  let P = null,
    job = 0,
    dead = false,
    playing = true,
    seen = true,
    raf = 0,
    last = 0,
    clock = 0,
    beatAt = 0,
    beat = 0,
    phase = 'dark',
    opened = 0,
    cue = 0;
  let progress = 0,
    posed = '',
    aim = [0, 0],
    look = [0, 0],
    amount = 1,
    slow = 0,
    frames = 0,
    spent = 0,
    skip = false;
  let queue = {},
    hits = [],
    walk = null,
    caller = null,
    due = {},
    stormy = 0,
    boil = 0,
    crown = { man: null, ground: null };

  // ------------------------------------------------------------ light
  const light = (k, v) => {
    const L = P.lights;
    L[k] = v;
    if (P.lamps[k]) P.lamps[k].style.opacity = v;
    for (const c of P.cells) if (c.light === k) c.e.style.opacity = v;
    // the long tube next to him lights his arm; without it the others give half of that
    if (/^[lr][lu]$/.test(k)) P.blush.style.opacity = L.lu > 0.5 ? 1 : L.ll > 0.5 || L.rl > 0.5 || L.ru > 0.5 ? 0.5 : 0;
  };
  const run = (k, list) => {
    queue[k] = list.slice();
  };
  const allOn = () => {
    for (const k of ['ll', 'lu', 'rl', 'ru', 'spiral', 'hall', 'lamp']) light(k, 1);
    P.windows.forEach((w, i) => light(`w${i}`, w.on ? 1 : 0));
  };
  const show = (e, on) => {
    if (e) e.style.visibility = on ? 'inherit' : 'hidden';
  };

  // ------------------------------------------------------------ things that are drawn anew
  /** the dots that leave his jacket; t in seconds, null = where they were printed */
  const motes = (t) => {
    const c = P.motes.wipe(),
      m = P.S.man;
    c.translate(m.x, m.y);
    c.scale(m.s, m.s);
    street.fill(c, PAPER, (p) => {
      P.dust.forEach(([x, y, r, b, loose], i) => {
        if (t === null) return dot(p, x, y, r);
        const life = 2.6 + ((i * 0.618) % 1) * 3.4,
          q = (t / life + ((i * 0.377) % 1)) % 1,
          out = x < 540 ? -1 : 1,
          far = (4 + 15 * loose) * q,
          k = r * Math.min(1, 3.2 * q + 0.35) * (1 - q * q * 0.85);
        dot(p, x + far * (out * 0.55 - 0.3) + Math.sin(i + q * 5) * 0.8, y + far * (0.5 + 0.5 * b), k);
      });
    });
  };
  const curl = (t) => {
    if (P.smoke) smoke(P.smoke.wipe(), P.tip[0] - 1.5 * P.S.u, P.tip[1] - 5 * P.S.u, 305 * P.S.u, P.S.u, t);
  };
  const heat = (t) => {
    if (P.ember) {
      const h = 0.5 + 0.5 * Math.sin(t * 0.95) + 0.12 * Math.sin(t * 3.1),
        k = h > 0.72 ? 2 : h > 0.3 ? 1 : 0;
      P.ember.forEach((e, i) => show(e, i === k));
    }
  };
  /** water that bursts: on him, on the ground, on the table */
  const spots = () => {
    const G = man.G,
      m = P.S.man,
      list = [];
    for (const [k, a, b] of [
      ['shoulderL', 0.02, 0.62],
      ['shoulderR', 0.08, 0.95],
      ['hairL', 0, 0.36],
      ['hairR', 0, 0.42],
      ['armR', 0.3, 0.62],
      ['shoulderL', 0.02, 0.4],
      ['shoulderR', 0.1, 0.8],
    ])
      for (let i = Math.floor(a * (G[k].length - 1)); i < b * (G[k].length - 1); i++) {
        const [p, q] = [G[k][i], G[k][i + 1]];
        list.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, k[0] === 'h' ? 0.7 : 1]);
      }
    P.spots = list;
    P.spotAt = ([x, y]) => [m.x + x * m.s, m.y + y * m.s];
  };
  const burst = (share = 1) => {
    const { S } = P,
      u = S.u;
    hits = hits.filter((h) => ++h.k < 4);
    for (let n = 1.25 * share; n > 0; n--)
      if (luck() < n) {
        const s = luck.pick(P.spots);
        hits.push({ on: 'man', p: P.spotAt(s), s: u * 1.15 * s[2] * luck.in(0.7, 1.2), k: 0, id: (luck() * 1e6) | 0 });
      }
    for (let n = (S.tall ? 1.6 : 3.1) * share; n > 0; n--)
      if (luck() < n) {
        const t = Math.pow(luck(), 0.75),
          y = mix(S.right.base + 8 * u, S.H + 10, t);
        hits.push({
          on: 'ground',
          p: [luck() * S.W, y],
          s: u * mix(0.36, 1.5, t) * luck.in(0.75, 1.15),
          k: 0,
          id: (luck() * 1e6) | 0,
        });
      }
    if (S.table && luck() < 0.95 * share) {
      const a = luck() * 6.283,
        k = Math.sqrt(luck()) * 0.9,
        p = [S.table.x + S.table.rx * k * Math.cos(a), S.table.y + S.table.ry * k * Math.sin(a)],
        hidden = [S.table.glass, S.table.tray].some((g) => Math.abs(p[0] - g[0]) < 74 * u && p[1] < g[1] + 12 * u);
      if (!hidden) hits.push({ on: 'table', p, s: u * luck.in(0.8, 1.25), k: 0, id: (luck() * 1e6) | 0 });
    }
    crown = {};
    for (const h of hits) splash((crown[h.on] ??= new Path2D()), h.p[0], h.p[1], h.s, h.k, h.id, h.on !== 'man');
  };
  /** the rain itself, and the splashes on top of it */
  const fall = (dt, rush) => {
    P.rainBack.fall(dt, rush, amount);
    P.rainFront.fall(dt, rush, amount);
  };
  const shower = (rush) => {
    const { S, dpr } = P;
    let c = P.back.wipe();
    P.rainBack.draw(c, dpr, rush, amount);
    P.back.home();
    // rain takes the colour of the light it falls through
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = RED;
    const at = S.right,
      a = at(-5.7, 0)[0],
      b = at(5.9, 0)[0];
    if (P.lights.lu || P.lights.ru) c.fillRect(a, 0, b - a, at.base + 6 * S.u);
    P.windows.forEach((w, i) => {
      if (P.lights[`w${i}`] > 0.5) c.fillRect(w.box[0], w.box[1], w.box[2], w.box[3]);
    });
    c.globalCompositeOperation = 'source-over';
    // and is lost in front of the white tubes
    for (const [k, sd, v0, v1] of [
      ['ll', -1, 0.45, 3.28],
      ['lu', -1, 3.55, 26],
      ['rl', 1, 0.45, 3.28],
      ['ru', 1, 3.55, 26],
    ])
      if (P.lights[k] > 0.5) {
        const x = at(sd * street.DOOR.strip, 5, -0.12)[0],
          y0 = Math.max(0, at(0, v1)[1]),
          y1 = at(0, v0)[1] + 8 * S.u,
          w = at.s * 0.16;
        c.clearRect(x - w, y0, 2 * w, y1 - y0);
      }
    if (crown.ground) {
      c.fillStyle = PAPER;
      c.fill(crown.ground);
    }
    c = P.front.wipe();
    P.rainFront.draw(c, dpr, rush, amount);
    P.front.home();
    c.fillStyle = PAPER;
    for (const [k, t] of [
      ['man', P.manNow],
      ['table', P.tableNow],
    ])
      if (crown[k]) {
        c.save();
        if (t) {
          c.translate(t[0] + t[3], t[1] + t[4]);
          c.scale(t[2], t[2]);
          c.translate(-t[3], -t[4]);
        }
        c.fill(crown[k]);
        c.restore();
      }
  };
  /** someone walks past behind a lit window */
  const passBy = () => {
    if (!walk) return;
    const { w, dir } = walk,
      c = P.pass.wipe(),
      [a, b, c0, d] = w.b,
      t = (walk.t += BEAT / 3400);
    if (t > 1 || P.lights[walk.k] < 0.5) {
      show(P.pass, false);
      walk = null;
      return;
    }
    const uu = mix(a - 1.15, b + 1.15, dir > 0 ? t : 1 - t),
      foot = w.at(uu, mix(c0, d, 0.12)),
      h = (w.at(uu, c0)[1] - w.at(uu, d)[1]) * 0.19;
    c.save();
    c.setTransform(P.dpr, 0, 0, P.dpr, -down(w.box[0]) * P.dpr, -down(w.box[1]) * P.dpr);
    c.beginPath();
    w.q.forEach((q) => c.lineTo(...q));
    c.closePath();
    c.clip();
    street.fill(c, INK, (p) => passer(p, foot[0], foot[1], h, dir, t * 26));
    c.restore();
  };
  const down = (v) => Math.floor(v * P.dpr) / P.dpr;

  /** a guest on his way in; t = seconds since he came round the corner. false when he has gone in */
  const guest = (t, look) => {
    const c = P.guest.wipe(),
      at = P.S.right,
      D = street.DOOR.sill,
      step = 0.7,
      pace = 1.5,
      along = (0.35 - P.from) / pace,
      UP = 0.4;
    let pose;
    if (t < along) {
      const d = t * pace;
      pose = [P.from + d, 0, -3, (d / step) * Math.PI, { view: 'side', open: 1, look }];
    } else if ((t -= along) < 7 * UP) {
      const i = Math.floor(t / UP),
        f = t / UP - i,
        e = i + ease(0.1, 0.8, f);
      pose = [
        0.35 + 0.02 * e,
        (D / 7) * e,
        mix(-2.75, 0, e / 7),
        (i + f) * Math.PI,
        { lift: 0.22, open: hold(1.35 - (e - 3) / 2.4, 0, 1), look },
      ];
    } else if ((t -= 7 * UP) < 3.4)
      pose = [mix(0.49, -0.15, ease(0.6, 3.4, t)), D, t * 1.35, ((t * 1.35) / step) * Math.PI, { lift: 0.09, look }];
    else if ((t -= 3.4) < 2)
      pose = [-0.15 - t * 1.4, D, 4.6, ((t * 1.4) / step) * Math.PI, { view: 'side', flip: -1, look }];
    else return false;
    street.fill(c, INK, (p) => walker(p, at, ...pose));
    return true;
  };

  // ------------------------------------------------------------ where things stand: pointer and scroll
  const pose = () => {
    const { S, dpr } = P,
      e = progress,
      key = `${e.toFixed(4)} ${look[0].toFixed(3)} ${look[1].toFixed(3)}`;
    if (key === posed) return;
    posed = key;
    const u = S.u,
      set = (el, x, y, s) => {
        const q = (v) => (s === 1 ? Math.round(v * dpr) / dpr : v);
        el.style.transform = `translate3d(${q(x)}px,${q(y)}px,0)${s === 1 ? '' : ` scale(${s.toFixed(5)})`}`;
        return [q(x), q(y), s];
      };
    P.streetNow = [...set(P.street, -look[0] * 5 * u, -look[1] * 2.5 * u + e * 0.1 * S.H, 1 + e * 0.3), ...P.streetAt];
    P.manNow = [
      ...set(P.man, -look[0] * 11 * u - e * 0.03 * S.W, -look[1] * 4 * u + e * 0.17 * S.H, 1 + e * 0.15),
      ...P.manAt,
    ];
    if (P.table)
      P.tableNow = [
        ...set(P.table, -look[0] * 19 * u + e * 0.03 * S.W, -look[1] * 7 * u + e * 0.1 * S.H, 1 + e * 0.26),
        S.table.x,
        S.H,
      ];
    if (P.foot)
      P.foot.style.transform = `translate3d(0,${-Math.round(ease(0, 0.24, e) * P.foot.rise * dpr) / dpr}px,0)`;
  };

  // ------------------------------------------------------------ the opening
  const CUES = [
    [
      0,
      () => {
        show(P.storm, true);
        show(P.walls, true);
      },
    ],
    [
      95,
      () => {
        show(P.storm, false);
        show(P.walls, false);
      },
    ],
    ...[1, 2, 3, 4, 5, 6, 7].map((k) => [
      150 + k * 66,
      () => {
        const a = [0, 14, 30, 47, 64, 82, 100, 130][k];
        P.rim.style.clipPath = k > 6 ? '' : `polygon(0 0,100% 0,100% ${Math.max(0, a - 9)}%,0 ${a + 5}%)`;
        show(P.rim, true);
      },
    ]),
    [
      430,
      () => {
        show(P.walls, true);
        show(P.table, true);
      },
    ],
    [470, () => run('rl', [1, 0, 1])],
    [520, () => run('ll', [1, 0, 0, 1])],
    [600, () => run('ru', [0.6, 0, 1, 0, 1])],
    [690, () => run('lu', [1, 0, 1, 1, 0, 1])],
    [
      760,
      () => {
        show(P.guest, true);
        run('hall', [0.45, 1]);
        amount = 0;
        P.rainBack.lift();
        P.rainFront.lift();
      },
    ],
    [860, () => run('spiral', [1, 0, 1, 0, 1])],
    [900, () => light('lamp', 1)],
    [980, () => P.windows.forEach((w, i) => w.on && later(i, () => run(`w${i}`, i % 2 ? [0, 1] : [1, 0, 1])))],
    [
      1520,
      () => {
        phase = 'live';
        amount = 1;
        plan();
        finish();
      },
    ],
  ];
  const later = (n, fn) => {
    due[`cue${n}`] = [clock + n * 130, fn];
  };
  const black = () => {
    for (const e of [P.storm, P.walls, P.rim, P.table, P.pass, P.guest]) show(e, false);
    for (const k of ['ll', 'lu', 'rl', 'ru', 'spiral', 'hall', 'lamp', ...P.windows.map((_, i) => `w${i}`)])
      light(k, 0);
    queue = {};
    hits = [];
    crown = {};
    walk = null;
    caller = { t: FIRST(), look: { coat: true } };
    due = {};
    stormy = 0;
    amount = 0;
  };
  const FIRST = () => (0.35 - P.from) / 1.5 + 0.4 * 3.3; // the first guest is already on the carpet
  /** the complete picture, nothing moving */
  const settle = () => {
    show(P.storm, false);
    show(P.walls, true);
    show(P.rim, true);
    show(P.table, true);
    show(P.guest, true);
    P.rim.style.clipPath = '';
    amount = 1;
    allOn();
    motes(null);
    caller = { t: FIRST(), look: { coat: true } };
    guest(caller.t, caller.look);
    curl(2.2);
    heat(1.2);
    hits = [];
    for (let i = 0; i < 3; i++) burst(1);
    pose();
    shower(1);
  };

  // ------------------------------------------------------------ what happens now and then
  const plan = () => {
    due = {
      neon: [clock + luck.in(1800, 4200), neon],
      window: [clock + luck.in(3000, 6000), pane],
      pass: [clock + luck.in(1200, 3200), stroll],
      storm: [clock + luck.in(7000, 11000), flash],
    };
    if (!caller) due.guest = [clock + luck.in(2500, 6000), arrive];
  };
  const arrive = () => {
    caller = {
      t: 0,
      look: luck.pick([
        { coat: true, hat: true },
        { coat: true, umbrella: true },
        { coat: true, hat: true, umbrella: true },
        {},
        { umbrella: true },
      ]),
    };
  };
  const neon = () => {
    const k = luck.pick(['ll', 'lu', 'rl', 'ru', 'ru', 'spiral']);
    run(
      k,
      luck.pick([
        [0, 1],
        [0, 1, 0, 0, 1],
        [0, 0, 1, 0, 1, 1, 0, 1],
        [0.4, 1, 0, 1],
      ]),
    );
    due.neon = [clock + luck.in(2600, 7200), neon];
  };
  const pane = () => {
    const lit = P.windows.map((w, i) => i).filter((i) => P.lights[`w${i}`] > 0.5),
      dark = P.windows.map((w, i) => i).filter((i) => !lit.includes(i)),
      off = lit.length > (P.S.tall ? 1 : 2) && (luck.is(0.5) || !dark.length),
      i = luck.pick(off ? lit : dark.length ? dark : lit);
    if (i !== undefined && !(walk && walk.k === `w${i}`)) {
      const on = !off;
      P.windows[i].on = on;
      run(`w${i}`, on ? [1, 0, 0, 1] : [0]);
    }
    due.window = [clock + luck.in(4200, 9500), pane];
  };
  const stroll = () => {
    const lit = P.windows.map((w, i) => i).filter((i) => P.lights[`w${i}`] > 0.5 && P.windows[i].q[3][0] < P.W);
    if (lit.length && !walk) {
      const i = luck.pick(lit),
        w = P.windows[i];
      walk = { w, k: `w${i}`, dir: luck.is(0.5) ? 1 : -1, t: 0 };
      Object.assign(P.pass.style, { left: `${down(w.box[0])}px`, top: `${down(w.box[1])}px` });
      P.pass.wipe();
      show(P.pass, true);
    }
    due.pass = [clock + luck.in(6500, 13000), stroll];
  };
  const flash = () => {
    if (options.lightning !== false) {
      show(P.storm, true);
      stormy = clock + 100;
    }
    due.storm = [clock + luck.in(9000, 14000), flash];
  };

  // ------------------------------------------------------------ time
  const onBeat = () => {
    beat++;
    for (const k of Object.keys(queue)) {
      light(k, queue[k].shift());
      if (!queue[k].length) delete queue[k];
    }
    const t = clock / 1000;
    // the door's reflection trembles on every drawing, the far and small ones on every second
    P.cells.forEach((c, i) => {
      const k = (/^[lr][lu]$|^hall$/.test(c.light) ? beat : (beat + i) >> 1) % LOOP;
      if (k !== c.k) c.at((c.k = k));
    });
    if (beat % 2 === 0 && P.ink.length > 1) {
      boil = (boil + 1 + (luck.is(0.35) ? 1 : 0)) % P.ink.length;
      P.ink.forEach((c, i) => show(c, i === boil && phase !== 'dark'));
    }
    motes(t);
    curl(t);
    heat(t);
    if (caller) {
      if (phase === 'live') caller.t += BEAT / 1000;
      if (!guest(caller.t, caller.look)) {
        caller = null;
        due.guest = [clock + luck.in(5000, 12000), arrive];
      }
    }
    if (phase === 'live' || clock - opened > 1000) burst(1 + progress);
    passBy();
  };
  const advance = (dt, paint = true) => {
    clock += dt;
    if (phase === 'opening') {
      while (cue < CUES.length && clock - opened >= CUES[cue][0]) CUES[cue++][1]();
      if (phase === 'opening') amount = ease(790, 1500, clock - opened);
    }
    for (const k of Object.keys(due))
      if (due[k] && clock >= due[k][0]) {
        const f = due[k][1];
        delete due[k];
        f();
      }
    if (stormy && clock >= stormy) {
      stormy = 0;
      show(P.storm, false);
    }
    if (clock - beatAt >= BEAT) {
      beatAt = clock - ((clock - beatAt) % BEAT);
      onBeat();
    }
    look = look.map((v, i) => (Math.abs(aim[i] - v) < 0.002 ? aim[i] : v + (aim[i] - v) * Math.min(1, dt / 170)));
    const rush = 1 + 1.5 * progress;
    pose();
    fall(dt / 1000, rush);
    if (paint) shower(rush);
  };
  const tick = (now) => {
    raf = 0;
    if (!going()) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(60, now - last);
    if (dt < 12 && last) return;
    last = now;
    // a phone that cannot keep up gets every second drawing of the rain
    if (++frames > 20) {
      spent += dt;
      if (frames === 80) {
        slow = spent / 60 > 23 ? 1 : 0;
      }
    }
    if (slow) {
      skip = !skip;
      owed += dt;
      if (skip) return;
      advance(Math.min(80, owed));
      owed = 0;
    } else advance(dt);
  };
  let owed = 0;
  const going = () =>
    !dead &&
    P &&
    playing &&
    seen &&
    !document.hidden &&
    !quiet &&
    !options.manual &&
    (phase === 'opening' || phase === 'live');
  const wake = () => {
    if (!raf && going()) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };

  // ------------------------------------------------------------ building, and building again when the box changes
  /** the second and third drawing of him; they can wait until the opening is over */
  const finish = async () => {
    const mine = P;
    for (const v of [1, 2]) {
      await calm();
      if (dead || mine !== P || quiet || mine.ink.length > v) return;
      mine.ink.push(mine.inkMan(v));
    }
  };
  const build = async () => {
    const id = ++job,
      W = root.clientWidth,
      H = root.clientHeight;
    if (!W || !H) return;
    let next;
    try {
      next = await draw(W, H, options, () => id === job && !dead);
    } catch (e) {
      if (e) throw e;
      return;
    }
    if (id !== job || dead) return;
    const old = P;
    P = next;
    posed = '';
    spots();
    host.append(P.el);
    if (old) {
      old.windows.forEach((w, i) => {
        if (P.windows[i]) P.windows[i].on = w.on;
      });
      old.el.remove();
      old.canvases.forEach((c) => {
        c.width = c.height = 0;
      });
    }
    if (phase === 'dark') {
      black();
      pose();
    } else {
      phase = quiet ? 'still' : 'live';
      settle();
      if (!quiet) {
        plan();
        finish();
      }
    }
    wake();
  };
  let timer = 0,
    wanted = false;
  const sized = new ResizeObserver(() => {
    if (!P || root.clientWidth !== P.W || root.clientHeight !== P.H) {
      clearTimeout(timer);
      timer = setTimeout(() => build().then(() => wanted && start()), 220);
    }
  });
  const ready = build().then(() => {
    if (!dead) sized.observe(root);
  });
  const inView = new IntersectionObserver((e) => {
    seen = e[e.length - 1].isIntersecting;
    wake();
  });
  inView.observe(root);
  const hid = () => wake();
  document.addEventListener('visibilitychange', hid);
  const point = (e) => {
    if (e.pointerType === 'mouse') aim = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1];
  };
  if (!quiet && options.pointer !== false && matchMedia('(hover: hover) and (pointer: fine)').matches)
    window.addEventListener('pointermove', point, { passive: true });

  const start = (lit) => {
    if (dead || !P) return;
    wanted = false;
    host.classList.remove('hs-dark');
    if (quiet || lit || !playing) {
      phase = quiet ? 'still' : 'live';
      settle();
      if (!quiet) {
        plan();
        finish();
      }
      return;
    }
    black();
    phase = 'opening';
    opened = clock;
    cue = 0;
    wake();
  };

  return {
    ready,
    /** The opening; `lit`: without it, straight to the lit, raining street. Once is enough; calling it again plays it again. */
    enter(lit = false) {
      wanted = true;
      return ready.then(() => start(lit));
    },
    play() {
      playing = true;
      wake();
    },
    pause() {
      playing = false;
      if (P && phase === 'opening') {
        phase = 'live';
        settle();
        plan();
      }
    },
    /** 0 = at rest, 1 = the first screen has left the window. */
    setProgress(p) {
      const v = hold(+p || 0, 0, 1);
      if (v === progress) return;
      progress = v;
      if (P && !raf && !quiet) requestAnimationFrame(() => P && !dead && pose());
    },
    /** For the walk through the door (walk.js): the picture's layers and where each stands. `now`: all of it there, every lamp burning. */
    layers(now = false) {
      if (!P || dead) return null;
      if (now) {
        if (phase === 'opening') {
          phase = 'live';
          settle();
        }
        queue = {};
        stormy = 0;
        allOn();
        show(P.storm, false);
        show(P.pass, false);
        pose();
      }
      return P;
    },
    /** For tests: moves the clock by hand (with options.manual). */
    step(ms) {
      for (let left = ms; left > 0; left -= 1000 / 60) advance(Math.min(left, 1000 / 60), left <= 1000 / 60);
    },
    destroy() {
      dead = true;
      job++;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      sized.disconnect();
      inView.disconnect();
      document.removeEventListener('visibilitychange', hid);
      window.removeEventListener('pointermove', point);
      P?.canvases.forEach((c) => {
        c.width = c.height = 0;
      });
      host.remove();
      P = null;
    },
  };
}
