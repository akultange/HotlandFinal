// Where the wall breaks. A crack goes the easiest way through the wall: the wall's strength is uneven, a word on it is a
// place it never crosses, a picture hangs over it; where words take the page's whole width, as on a phone, it runs off the
// page's edge and comes back past them. From that map the one long break is found, from the logo's light at the
// top of the page to the name at its foot, and the smaller ones that leave it.

export interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}
export interface Plan {
  /** The page, in CSS pixels, and the window's height. */
  w: number;
  h: number;
  vh: number;
  /** Words and drawings, never crossed; pictures, passed behind; those of them that nothing is to be drawn under. */
  words: Box[];
  covers: Box[];
  rising: Box[];
  from: [number, number];
  to: [number, number];
  /** 1 on a computer; the size of everything on a phone. */
  size: number;
  seed: number;
}
/** The numbers of one piece of a crack: x0 y0 x1 y1, its width at each end, how far the page is scrolled as it comes to each
 *  end, and how far it is from there to the name's light (-1 for a crack that leaves the long one). */
export const PIECE = 9;
/** Of one place where the face of the wall came off: x y, its radius, its depth, and the scroll. */
export const CHIP = 5;
export interface Break {
  pieces: Float32Array;
  chips: Float32Array;
  /** The scroll at which it starts, and at which it reaches the name. */
  first: number;
  last: number;
}

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (x: number, y: number, s: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** A value that wanders between 0 and 1 over the wall. */
const drift = (x: number, y: number, s: number) => {
  const x0 = Math.floor(x),
    y0 = Math.floor(y),
    u = x - x0,
    v = y - y0,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  const p = hash(x0, y0, s) * (1 - a) + hash(x0 + 1, y0, s) * a;
  const q = hash(x0, y0 + 1, s) * (1 - a) + hash(x0 + 1, y0 + 1, s) * a;
  return p * (1 - b) + q * b;
};

export function findBreak(plan: Plan): Break {
  const { w, h, vh, size, seed } = plan;
  const rand = rng(seed);
  const cell = size < 1 ? 7 : 10;
  // the map reaches OUT cells past the page's edges
  const OUT = 7;
  const gw = Math.max(8, Math.ceil(w / cell)) + 2 * OUT,
    gh = Math.max(8, Math.ceil(h / cell)),
    n = gw * gh;
  const col = (x: number) => Math.min(gw - 1, Math.max(0, Math.floor(x / cell) + OUT)),
    line = (y: number) => Math.min(gh - 1, Math.max(0, Math.floor(y / cell)));
  const at = (x: number, y: number) => line(y) * gw + col(x);

  // ---------- the wall's strength ----------
  const cost = new Float32Array(n);
  const free = new Uint8Array(n).fill(1); // 1 bare wall, 2 behind a picture or off the page, 0 words
  for (let y = 0, i = 0; y < gh; y++)
    for (let x = 0; x < gw; x++, i++) {
      const px = x * cell,
        py = y * cell;
      const a = drift(px / 150, py / 150, seed) - 0.5,
        b = drift(px / 52, py / 52, seed + 1) - 0.5,
        c = hash(x, y, seed + 2) - 0.5;
      cost[i] = Math.exp(3 * a + 2.6 * b + 1.5 * c);
      const side = Math.min(x, gw - 1 - x) - OUT; // from the page's edge
      if (side < 0) {
        cost[i] = 1.6 + a + b;
        free[i] = 2;
      } else if (side < 2) cost[i] *= 2.5;
    }
  const lay = (bx: Box, pad: number, f: (i: number) => void) => {
    if (bx.b + pad < 0 || bx.t - pad > h) return;
    const x0 = Math.max(OUT, col(bx.l - pad)),
      x1 = Math.min(gw - 1 - OUT, col(bx.r + pad)),
      y1 = line(bx.b + pad);
    for (let y = line(bx.t - pad); y <= y1; y++) for (let x = x0; x <= x1; x++) f(y * gw + x);
  };
  for (const c of plan.covers)
    lay(c, -cell * 0.5, (i) => {
      if (free[i] === 1) {
        free[i] = 2;
        cost[i] *= 1.7;
      }
    });
  // Round the words an edge is kept clear. It is dear to cross, the words themselves far dearer: where the only way is a
  // narrow gap, as between the header and a title as wide as the page, it is the edges that give.
  const clear = 20 * Math.max(0.8, size);
  for (const t of plan.words) lay(t, clear * 2, (i) => (cost[i] *= 1.35));
  const guard = (pad: number, dear: number) => {
    const done = new Uint8Array(n);
    for (const t of plan.words)
      lay(t, pad, (i) => {
        if (done[i]) return;
        done[i] = 1;
        cost[i] *= dear;
        free[i] = 0;
      });
  };
  guard(clear, 60);
  guard(clear * 0.3, 15);

  // ---------- the easiest way ----------
  const DX = [1, 0, -1, 0, 1, 1, -1, -1],
    DY = [0, 1, 0, -1, 1, -1, 1, -1];
  const dist = new Float32Array(n),
    len = new Float32Array(n),
    from = new Int32Array(n);
  const heapK = new Float32Array(n * 3 + 16),
    heapI = new Int32Array(n * 3 + 16);
  /** From the starts outward, until `goal` is reached (or everything within `reach`). */
  const spread = (starts: number[], goal: number, reach = Infinity) => {
    dist.fill(Infinity);
    from.fill(-1);
    let m = 0;
    const push = (k: number, i: number) => {
      if (m >= heapK.length - 1) return;
      let c = m++;
      while (c > 0) {
        const p = (c - 1) >> 1;
        if (heapK[p] <= k) break;
        heapK[c] = heapK[p];
        heapI[c] = heapI[p];
        c = p;
      }
      heapK[c] = k;
      heapI[c] = i;
    };
    for (const s of starts) {
      dist[s] = 0;
      len[s] = 0;
      push(0, s);
    }
    while (m > 0) {
      const k = heapK[0],
        i = heapI[0];
      const lk = heapK[--m],
        li = heapI[m];
      let c = 0;
      for (;;) {
        let d = 2 * c + 1;
        if (d >= m) break;
        if (d + 1 < m && heapK[d + 1] < heapK[d]) d++;
        if (heapK[d] >= lk) break;
        heapK[c] = heapK[d];
        heapI[c] = heapI[d];
        c = d;
      }
      heapK[c] = lk;
      heapI[c] = li;
      if (k > dist[i]) continue;
      if (i === goal) return;
      if (len[i] > reach) continue;
      const x = i % gw,
        y = (i / gw) | 0;
      for (let q = 0; q < 8; q++) {
        const nx = x + DX[q],
          ny = y + DY[q];
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const j = ny * gw + nx,
          l = q < 4 ? 1 : 1.4142,
          d = k + (l * (cost[i] + cost[j])) / 2;
        if (d < dist[j]) {
          dist[j] = d;
          len[j] = len[i] + l * cell;
          from[j] = i;
          push(d, j);
        }
      }
    }
  };
  const back = (i: number) => {
    const p: number[] = [];
    for (let g = 0; i >= 0 && g < n; g++) {
      p.push(i);
      i = from[i];
    }
    return p.reverse();
  };

  // ---------- the bare bands between the page's parts: the long break swings from one side to the other through them ----------
  const bare: { y: number; h: number }[] = [];
  let run = 0;
  for (let y = 0; y <= gh; y++) {
    let open = 0;
    if (y < gh) for (let x = 0; x < gw; x++) open += free[y * gw + x] === 1 ? 1 : 0;
    if (y < gh && open > (gw - 2 * OUT) * 0.93) run++;
    else {
      if (run * cell > 70 * size) bare.push({ y: (y - run / 2) * cell, h: run * cell });
      run = 0;
    }
  }
  const top = plan.from[1],
    foot = plan.to[1];
  const stops: [number, number][] = [plan.from];
  let side = rand() < 0.5 ? 0 : 1;
  for (const b of bare) {
    if (b.y < top + 120 * size || b.y > foot - 200 * size) continue;
    if (b.y - stops[stops.length - 1][1] < 260 * size) continue;
    side = 1 - side;
    const x = side ? 0.7 + 0.16 * rand() : 0.14 + 0.16 * rand();
    stops.push([x * w, b.y + (rand() - 0.5) * b.h * 0.3]);
  }
  // the last stretch comes straight down on the name's light
  const straight = 46 * size;
  stops.push([plan.to[0], Math.max(top + 40, foot - straight)]);

  const main: number[] = [];
  for (let i = 1; i < stops.length; i++) {
    const a = at(...stops[i - 1]),
      b = at(...stops[i]);
    spread([a], b);
    const p = back(b);
    main.push(...(main.length ? p.slice(1) : p));
  }
  // where the way comes back over itself, the loop is left out
  const seen = new Map<number, number>();
  const way: number[] = [];
  for (const i of main) {
    const k = seen.get(i);
    if (k !== undefined) for (const j of way.splice(k + 1)) seen.delete(j);
    else {
      seen.set(i, way.length);
      way.push(i);
    }
  }

  // ---------- from the map's cells to a line ----------
  const point = (i: number): [number, number] => {
    const x = i % gw,
      y = (i / gw) | 0;
    return [
      (x - OUT + 0.5 + 0.7 * (hash(x, y, seed + 5) - 0.5)) * cell,
      (y + 0.5 + 0.7 * (hash(x, y, seed + 6) - 0.5)) * cell,
    ];
  };
  const soften = (p: [number, number][]) => {
    const q: [number, number][] = p.map((a, i) =>
      i === 0 || i === p.length - 1
        ? a
        : [(p[i - 1][0] + 2 * a[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * a[1] + p[i + 1][1]) / 4],
    );
    return q;
  };
  const trunk = soften(way.map(point));
  trunk[0] = [plan.from[0], plan.from[1]];
  trunk.push([plan.to[0] + 1.5 * size, foot - straight * 0.4], [plan.to[0], foot]);

  // ---------- when each place breaks ----------
  // The break runs a little ahead of the reader: a place goes when it stands three quarters of the way down the window. A
  // stretch that runs sideways, or up, takes a little scrolling too, so it is seen to run.
  const ends = Math.max(1, h - vh);
  const N = trunk.length;
  const s = new Float32Array(N),
    along = new Float32Array(N);
  let most = -Infinity;
  for (let i = 0; i < N; i++) {
    const step = i ? Math.hypot(trunk[i][0] - trunk[i - 1][0], trunk[i][1] - trunk[i - 1][1]) : 0;
    along[i] = i ? along[i - 1] + step : 0;
    most = Math.max(most + step * 0.16, trunk[i][1] - vh * 0.76);
    s[i] = most;
  }
  // and all of it is done by the page's end
  const done = ends - 30;
  if (s[N - 1] > done) {
    const start = Math.max(s[0], done - vh * 1.1);
    const k = (done - start) / (s[N - 1] - start);
    for (let i = 0; i < N; i++) if (s[i] > start) s[i] = start + (s[i] - start) * k;
  }
  const whole = along[N - 1] || 1;
  /** How broken the wall is there: more towards the foot. */
  const harm = (i: number) => 0.68 + 0.32 * (along[i] / whole);

  const pieces: number[] = [];
  const width = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = along[i];
    const v = drift(a / 90, 3.7, seed + 9),
      u = drift(a / 26, 9.1, seed + 10);
    let wide = (2 + 3.6 * harm(i)) * size * (0.45 + 0.95 * v * v + 0.35 * u);
    wide *= Math.min(1, 0.12 + a / (150 * size)); // it starts from nothing
    width[i] = wide;
  }
  // into the name's light it narrows again
  for (let i = N - 1, a = 0; i >= 0 && a < 90 * size; i--) {
    a = whole - along[i];
    width[i] = Math.min(width[i], (1.4 + (a / (90 * size)) * 3) * size);
  }
  for (let i = 1; i < N; i++)
    pieces.push(...trunk[i - 1], ...trunk[i], width[i - 1], width[i], s[i - 1], s[i], whole - along[i]);

  // ---------- what leaves it: the easiest ways from the long break to places round it; where several go the same way first,
  // they share it, and it is wider ----------
  const root = new Map<number, number>();
  way.forEach((c, i) => root.set(c, i));
  // the break is open already: nothing is gained by running beside it
  const reach = 420 * size;
  spread(way, -1, reach);
  const flow = new Float32Array(n);
  const tips: number[] = [];
  const gap = 5; // cells between two places looked at
  for (let y = 1; y < gh - 1; y += gap)
    for (let x = 1; x < gw - 1; x += gap) {
      const i = Math.min(gh - 2, y + ((rand() * gap) | 0)) * gw + Math.min(gw - 2, x + ((rand() * gap) | 0));
      if (free[i] !== 1 || !isFinite(dist[i]) || len[i] < 26 * size || len[i] > reach) continue;
      // the way there, and where it leaves the long break
      let j = i,
        ok = true;
      while (from[j] >= 0) {
        j = from[j];
        if (free[j] === 0) ok = false;
      }
      const k = root.get(j);
      if (!ok || k === undefined) continue;
      if (trunk[k] && trunk[k][1] > foot - 70 * size) continue; // the name's own air
      // in bursts: a stretch with many, then a clean one
      const burst = drift(along[k] / (340 * size), 5.5, seed + 12);
      const p = 0.62 * harm(k) * Math.exp(-len[i] / (150 * size)) * Math.max(0, (burst - 0.32) * 2.6);
      if (rand() < p) tips.push(i);
    }
  for (const t of tips) for (let j = t; from[j] >= 0; j = from[j]) flow[j]++;
  const kids = new Map<number, number[]>();
  const taken = new Set<number>();
  for (const t of tips)
    for (let j = t; from[j] >= 0; j = from[j]) {
      if (taken.has(j)) break;
      taken.add(j);
      const p = from[j];
      const list = kids.get(p);
      if (list) list.push(j);
      else kids.set(p, [j]);
    }
  /** One line from a place on another line to its end; the broadest way on at each fork is its own, the others start there. */
  const grow = (p0: [number, number], first: number, s0: number, w0: number) => {
    const queue: [[number, number], number, number, number][] = [[p0, first, s0, w0]];
    while (queue.length) {
      const [start, c0, sBorn, wBorn] = queue.shift()!;
      let pts: [number, number][] = [start];
      const cells = [c0];
      let c = c0;
      for (;;) {
        const next = (kids.get(c) || []).sort((a, b) => flow[b] - flow[a]);
        if (!next.length) break;
        c = next[0];
        cells.push(c);
      }
      cells.forEach((i) => pts.push(point(i)));
      pts = soften(pts);
      let sNow = sBorn,
        wNow = Math.min(wBorn * 0.72, (0.75 + 0.62 * Math.sqrt(flow[c0])) * size);
      const total = pts.length - 1;
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        const left = 1 - i / total;
        const f = Math.min(wBorn * 0.72, (0.75 + 0.62 * Math.sqrt(flow[cells[i - 1]])) * size);
        const v = 0.6 + 0.75 * drift(pts[i][0] / 34, pts[i][1] / 34, seed + 14);
        const wNext = Math.max(0.16 * size, f * v * Math.min(1, 0.1 + left * 2.4));
        const sNext = sNow + l * 0.62;
        pieces.push(...pts[i - 1], ...pts[i], wNow, wNext, sNow, sNext, -1);
        // the others that start here
        for (const o of kids.get(cells[i - 1]) || []) if (o !== cells[i]) queue.push([pts[i], o, sNext, wNext * 1.2]);
        sNow = sNext;
        wNow = wNext;
      }
    }
  };
  way.forEach((c, i) => {
    for (const k of kids.get(c) || []) grow(trunk[i], k, s[i], width[i]);
  });

  // ---------- where the face came off: along the long break, at its bends and forks ----------
  const chips: number[] = [];
  for (let i = 3; i < N - 8; i++) {
    const a = trunk[i - 2],
      b = trunk[i],
      c = trunk[i + 2];
    const turn = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
    const bend = Math.min(turn, 2 * Math.PI - turn);
    const fork = kids.has(way[i]) ? 0.3 : 0;
    if (rand() > 0.1 * harm(i) + 0.12 * bend + fork * harm(i)) continue;
    const r = (3.5 + 11 * rand() * rand() * (0.6 + harm(i))) * size;
    const o = rand() * Math.PI * 2;
    chips.push(b[0] + Math.cos(o) * r * 0.55, b[1] + Math.sin(o) * r * 0.55, r, 0.35 + 0.4 * rand(), s[i] + 20);
  }

  // ---------- under a picture still to come up, nothing but a little inside its edge ----------
  const edge = 12 * size;
  const under = (x: number, y: number) =>
    plan.rising.some((b) => x > b.l + edge && x < b.r - edge && y > b.t + edge && y < b.b - edge);
  const bared = (list: number[], step: number, x: number, y: number) => {
    const kept: number[] = [];
    for (let i = 0; i < list.length; i += step)
      if (!under(list[i], list[i + 1]) || !under(list[i + x], list[i + y])) kept.push(...list.slice(i, i + step));
    return new Float32Array(kept);
  };
  return { pieces: bared(pieces, PIECE, 2, 3), chips: bared(chips, CHIP, 0, 1), first: s[0], last: s[N - 1] };
}
