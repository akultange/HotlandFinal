// The corridor's walk as frames, on a phone held upright (2026-12-10, Gio: "what if the corridor becomes video, frames,
// so it won't take so much memory?"). The corridor's own 3D scene walked a step at a time (tools/corridor/frames.mjs):
// 96 frames, under a megabyte in all, played here as the page scrolls on a plain 2D canvas: no WebGL, nothing to set
// up, a third of the 3D corridor's memory (only the frames about the guest are decoded: a few, let go as the walk moves
// on), and edges smoother than a phone's own 3D draws them.
// The walk is the scene's own: the page gives p (0 at the mouth, 1 under the light), the guest eases toward it as in
// the scene (shown), and stands at walk(shown) of the way; the frames stand at even steps of the way, and between two
// of them the next is laid over the last, a little more as the guest nears it, so a slow scroll glides.

export type FramePlayer = {
  /** where the walk is, 0..1, as the scene's set(p) */
  set(p: number): void;
  run(on: boolean): void;
  resize(): void;
  dispose(): void;
  /** once the first frame and a coarse set across the whole walk are in */
  ready: Promise<void>;
};

type Opts = {
  /** the guest's share of the way at the scene's eased scroll s (the phone's walk: corridor3d/scene.js) */
  walk: (s: number) => number;
  /** the share of the way the last frame stands at */
  uMax: number;
  /** how many frames are fetched at once */
  lanes?: number;
  /** decoded frames kept at most */
  keep?: number;
};

/** The first n frames the player fetches (coarse, across the whole walk): what the 18+ door's queue brings ahead. */
export const firstFrames = (urls: string[], n = 14) => order(urls.length).slice(0, n).map((i) => urls[i]);

/** Down the walk coarse to fine: first, last, middle, quarters, eighths... so a fast visitor meets the whole walk
 *  early, each step of it filled in as the rest comes. */
function order(n: number): number[] {
  const seen = new Set<number>(), out: number[] = [];
  const add = (i: number) => { if (i >= 0 && i < n && !seen.has(i)) { seen.add(i); out.push(i); } };
  add(0); add(n - 1);
  for (let step = n; step >= 1; step = Math.floor(step / 2)) {
    for (let i = 0; i < n; i += step) add(i);
    if (step === 1) break;
  }
  return out;
}

export function framePlayer(canvas: HTMLCanvasElement, urls: string[], o: Opts): FramePlayer {
  const N = urls.length;
  const lanes = o.lanes ?? 4, keep = o.keep ?? 5;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const blobs: (Blob | null)[] = new Array(N).fill(null);
  const bms = new Map<number, ImageBitmap>();            // decoded, most recently used last
  const decoding = new Map<number, Promise<void>>();
  let p = 0, shown = 0, placed = false, running = false, raf = 0, dead = false, dirty = true;

  // ---------- fetching: coarse to fine, a few at a time ----------
  const queue = order(N);
  const coarse = new Set(queue.slice(0, Math.min(N, 14)));
  let left = coarse.size;
  let readyRes!: () => void;
  const ready = new Promise<void>((r) => { readyRes = r; });
  const pump = async () => {
    while (queue.length && !dead) {
      const i = queue.shift()!;
      try {
        const res = await fetch(urls[i]);
        if (!res.ok) throw new Error(String(res.status));
        blobs[i] = await res.blob();
      } catch { /* a frame that didn't come: its neighbours stand in */ }
      if (coarse.has(i) && --left === 0) prime();
      dirty = true;
    }
  };
  for (let k = 0; k < lanes; k++) pump();
  // (ready once the frame where the guest stands, or the nearest come, is decoded and drawn: the page can show the
  // canvas then without a black moment)
  const prime = () => {
    // (nothing came: the page keeps its picture of the corridor)
    if (!blobs.some(Boolean)) return;
    let k = Math.round(at());
    if (!blobs[k]) { let d = Infinity; blobs.forEach((b, i) => { if (b && Math.abs(i - at()) < d) { d = Math.abs(i - at()); k = i; } }); }
    decode(k);
    (decoding.get(k) ?? Promise.resolve()).then(() => { if (!dead) { draw(); readyRes(); } });
  };

  // ---------- decoding: only about the guest ----------
  const decode = (i: number) => {
    if (i < 0 || i >= N || bms.has(i) || decoding.has(i) || !blobs[i]) return;
    const job = createImageBitmap(blobs[i]!).then((bm) => {
      decoding.delete(i);
      if (dead) { bm.close(); return; }
      bms.set(i, bm);
      // (only the few nearest the guest are kept)
      while (bms.size > keep) {
        const far = [...bms.keys()].sort((a, b) => Math.abs(b - at()) - Math.abs(a - at()))[0];
        bms.get(far)!.close(); bms.delete(far);
      }
      dirty = true;
      if (running && !raf) raf = requestAnimationFrame(loop);
    }, () => { decoding.delete(i); });
    decoding.set(i, job);
  };
  /** the frame index the guest stands at (fractional) */
  const at = () => Math.min(N - 1, Math.max(0, (o.walk(shown) / o.uMax) * (N - 1)));
  /** a decoded frame as near i as there is */
  const nearest = (i: number): number => {
    let best = -1, d = Infinity;
    for (const k of bms.keys()) { const dk = Math.abs(k - i); if (dk < d) { d = dk; best = k; } }
    return best;
  };

  // ---------- drawing: the frame laid as the screen's cover, the next over it ----------
  const lay = (bm: ImageBitmap, alpha: number) => {
    const cw = canvas.width, ch = canvas.height;
    const s = Math.max(cw / bm.width, ch / bm.height);
    const sw = cw / s, sh = ch / s;
    ctx.globalAlpha = alpha;
    ctx.drawImage(bm, (bm.width - sw) / 2, (bm.height - sh) / 2, sw, sh, 0, 0, cw, ch);
  };
  const draw = () => {
    const f = at(), i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1), a = f - i0;
    // (the two about the guest, their neighbours, and one more the way the page is going)
    for (const k of [i0, i1, i0 - 1, i1 + 1, p >= shown ? i1 + 2 : i0 - 2]) decode(k);
    const b0 = bms.get(i0), b1 = bms.get(i1);
    if (b0 && b1 && a > 0.01) { lay(b0, 1); lay(b1, a); }
    else if (b0 && a <= 0.5) lay(b0, 1);
    else if (b1) lay(b1, 1);
    else if (b0) lay(b0, 1);
    else { const k = nearest(f); if (k < 0) return false; lay(bms.get(k)!, 1); }
    ctx.globalAlpha = 1;
    return true;
  };
  let last = '';
  const loop = () => {
    raf = 0;
    if (!running || dead) return;
    shown += (p - shown) * 0.14;
    if (Math.abs(p - shown) < 1e-4) shown = p;
    const key = `${at().toFixed(3)}|${bms.size}`;
    if (key !== last || dirty) { if (draw()) { last = key; dirty = false; } }
    // (on while the guest still eases toward the page, or a frame is still coming)
    if (Math.abs(p - shown) > 1e-4 || decoding.size || dirty) raf = requestAnimationFrame(loop);
  };
  const resize = () => {
    // (as sharp as the frames are drawn: the phone's own 1.3, tools/corridor/frames.mjs)
    const k = Math.min(devicePixelRatio || 1, 1.3);
    const w = Math.max(1, Math.round((canvas.clientWidth || innerWidth) * k)), h = Math.max(1, Math.round((canvas.clientHeight || innerHeight) * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    dirty = true;
    if (running && !raf) raf = requestAnimationFrame(loop);
  };
  resize();

  return {
    set(v) {
      p = Math.min(1, Math.max(0, v));
      if (!placed) { placed = true; shown = p; }
      if (running && !raf) raf = requestAnimationFrame(loop);
    },
    run(on) {
      running = !!on;
      if (running && !raf) { dirty = true; raf = requestAnimationFrame(loop); }
      if (!running && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    resize,
    dispose() {
      dead = true; running = false;
      if (raf) cancelAnimationFrame(raf);
      for (const bm of bms.values()) bm.close();
      bms.clear(); blobs.fill(null);
      canvas.width = canvas.height = 0;
    },
    ready,
  };
}
