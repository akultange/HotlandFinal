// The pictures inside the page (2026-12-14, Gio: "I still dont like square images/videos... Im not sure how to make them
// more interesting, look at it as an art director"; data/variants.ts 'pics', styles/pictures.css). Until then each hung
// as a print (styles/finish.css, rule 1), the same flat box on a wall that now has depth and a moving light. Ways for
// them to belong to that wall were tried:
//   light  (A) each picture lights the stone round it in its own colours, a film's light changing as it plays: the
//          wall's own shader does it, through the same relief the lamp lights (scripts/lights.ts, scripts/wallgl.ts)
//   step   (B) the singers, the flame, the dancer step out of their prints: the print's top becomes stone, and the
//          figure rises out of the print into the print's old place (the cut-outs: tools/pictures/step.mjs)
//   turn   (C) the pictures hang on pivots and turn to face you as the page carries them past, the lamp's glint
//          crossing their glass as they turn
//   spot   (D) a spot hung over each picture lights the stone round it from above, the picture's shadow under it
//   inset  (E) each picture lies in the stone, a chamfer cut round it, its own light held in the chamfer
// A was chosen (Gio, the same day: "lets try option A - but make it 10x better... do it on every image... make
// everything click"): now every picture on the site gives the stone its light, the same way, each part of its edge in
// its own colours: the prints, the stages, the gallery's walk and its films, the menu's and the booking page's rooms, the
// posters; and the rooms as wide as the page (the home page's film, Интерьер's, the casting call's room, the
// residents'), whose light comes out of their fades into the stone above and below them. B to E stay in the code, out
// of the switch.
import { follow, box, screen, pageY } from './place';
import { glows, GRID, ZONES, ZW, type Glow } from './lights';

const root = document.documentElement;
const mode = () => root.getAttribute('data-v-pics') || 'light';
/** The looks the wall draws (scripts/lights.ts, glows.look), and how dim each puts a picture's light away from the
 *  middle of the screen (glows.floor): D's spots come up the most as their pictures arrive. */
const LOOKS: Record<string, number> = { light: 1, spot: 2, inset: 3 };
const FLOOR = [1, 0.4, 0.12, 0.5];
const look = () => LOOKS[mode()] || 0;

/** The pictures inside the page's width (finish.css, rule 1's prints): A lights round every one of them. */
const PICS = [
  '.sp-print:not(.is-cut)', // Караоке, Интерьер
  '.sp-hero--split .sp-hero-media:not(.is-cut)', // Караоке's first screen, its singer's film
  '.pty-stage', // the parties' film (the home page, Членство)
  '.nta-stage', // the night's four acts (О нас)
  // (Работа's roles light only round themselves since 2026-12-16, careers.astro: five lights side by side ran into one)
  '.ab-entry-ph', // О нас: the entrance, the reception
  '.ptitle-media.ptitle-band', // an occasion's or a night's picture under its name
  ':is(.trio, .pa) .photo:not(.ph)', // an occasion's three
  '.pic-room .photo:not(.ph, .is-cut, .cr-shot)', // the booking page's, an occasion's, the menu's rooms (not Работа's roles)
  '.gxd-ph', // the gallery's walk
  '.gxf-media', // the gallery's films
];
/** B to E were tried on these alone (the gallery, the rooms and the films came with A's second round). */
const FIRST = ['.sp-print:not(.is-cut)', '.pty-stage', '.nta-stage', '.cr-shot', '.ab-entry-ph', '.ptitle-media.ptitle-band', ':is(.trio, .pa) .photo:not(.ph)'];
/** The Афиша's posters light the stone too, but hold still: they hang as the club chose (styles/posters.css, A). */
const POSTERS = '.poster .poster-frame';
/** The rooms as wide as the page, and which of their edges go into the stone (finish.css, rule 2: --fade-room both,
 *  --fade-foot the foot). Their light comes from inside the fade, through the stone it lets show. */
const ROOMS: { sel: string; top: boolean; foot: boolean }[] = [
  { sel: '.hero .hv-film', top: false, foot: true }, // the home page's film
  { sel: '.sp-hero--full .sp-hero-media', top: false, foot: true }, // Интерьер's
  { sel: '.cc-room', top: true, foot: true }, // the casting call's room (О нас, Контакты)
  { sel: '.mco-stage', top: true, foot: true }, // the residents' room
];
const shown = (el: HTMLElement) => el.offsetWidth > 0 && el.offsetHeight > 0;
const pics = (sels: string[], withPosters: boolean) =>
  Array.from(new Set(document.querySelectorAll<HTMLElement>([...sels, ...(withPosters ? [POSTERS] : [])].join(', ')))).filter(shown);

/* ---------- light: the pictures' own light on the stone ---------- */

// (each picture drawn as the page shows it into a small canvas the shape of its box (its picture's crop and place in
// it, its filter, black where the box shows none of it), LONG points along its longer side; its colours read from that.
// Drawn first into one the graphics card keeps (BIG along its longer side: big enough that the browser keeps it there),
// so that a film's frame or a 3D room is made small on the card, and only the small picture is read back, never a
// whole frame)
const LONG = 64;
const BIG = 384;
const gcv = document.createElement('canvas');
const gcx = gcv.getContext('2d', { alpha: false })!;
gcx.imageSmoothingQuality = 'high';
const cv = document.createElement('canvas');
const cx = cv.getContext('2d', { willReadFrequently: true })!;
cx.imageSmoothingQuality = 'high';
const small = document.createElement('canvas');
small.width = small.height = GRID;
const sx = small.getContext('2d', { willReadFrequently: true })!;
sx.imageSmoothingQuality = 'high';
/** A screen value's light (about its value to the power 2.2). */
const LIN = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);

type Src = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;
/** One picture laid in the box: its media, and its box on the screen (null: the whole of the element's). */
type Layer = { m: Src; r: DOMRect | null };
type Lit = Glow & {
  /** What it showed when last read (its media and their addresses): read again when that changes. */
  key: string;
  /** When a film's frame was last read. */
  t: number;
  /** Its colours as light, ZW × 3, and the whole's: as last read (aim) and as shown (cur, easing to them). */
  aim: Float32Array;
  cur: Float32Array;
  read: boolean;
  /** Its colours as shown are on their way to those last read. */
  moving: boolean;
  liftTo: number;
  /** A picture the graphics card draws (its 3D room, its ink film) is to be read the next time it is drawn. */
  want: boolean;
};

/** A picture the graphics card draws, where it is the one on show: the residents' room in 3D, the parties' ink film.
 *  Read only straight after it is drawn (its drawing isn't kept once the page shows it): its renderer says so with
 *  'hl:drawn' (rupture3d/scene.js, scripts/inkfilm.ts). */
function card(el: HTMLElement): HTMLCanvasElement | null {
  if (el.classList.contains('mco-stage')) return el.closest('.mco.is-3d') ? el.querySelector<HTMLCanvasElement>('canvas.mco-canvas') : null;
  if (el.classList.contains('pty-stage')) return el.classList.contains('has-film') ? el.querySelector<HTMLCanvasElement>('canvas.pty-film') : null;
  return null;
}

/** What the picture shows now: its film where one is playing, else its photograph (the parties' and the night's
 *  stages: the scene that is on). */
function source(el: HTMLElement): Src | null {
  const scope = el.querySelector<HTMLElement>('.nta-shot.on') || el;
  for (const v of scope.querySelectorAll<HTMLVideoElement>('video')) if (!v.paused && v.readyState >= 2 && v.videoWidth) return v;
  const img = el.querySelector<HTMLImageElement>('img.pty-shot.on') || scope.querySelector<HTMLImageElement>('img');
  return img && img.complete && img.naturalWidth ? img : null;
}
const ready = (m: HTMLImageElement | null): m is HTMLImageElement => !!m && m.complete && m.naturalWidth > 0;

/** What the picture shows, layer by layer: the picture the graphics card draws where there is one (card); the
 *  residents' room without its 3D, its still (the room as its first frame shows it, ModelsRupture.astro) and the
 *  resident on show. */
function layers(el: HTMLElement): Layer[] {
  const c = card(el);
  if (c && c.width > 2) return [{ m: c, r: c.getBoundingClientRect() }];
  if (el.classList.contains('mco-stage')) {
    const out: Layer[] = [];
    const still = el.querySelector<HTMLImageElement>('.mco-still');
    if (ready(still)) out.push({ m: still, r: null });
    const pic = el.closest('.mco')?.querySelector<HTMLImageElement>('.mco-pic.on img') ?? null;
    if (ready(pic)) out.push({ m: pic, r: pic.getBoundingClientRect() });
    return out;
  }
  const m = source(el);
  return m ? [{ m, r: m.getBoundingClientRect() }] : [];
}
const keyOf = (ls: Layer[]) =>
  ls.map((l) => (l.m instanceof HTMLCanvasElement ? 'c:' + l.m.className : (l.m instanceof HTMLVideoElement ? 'v:' : '') + (l.m.currentSrc || l.m.getAttribute('src') || ''))).join('|');
/** It changes by itself: a film, a picture the card draws. */
const moves = (ls: Layer[]) => ls.some((l) => !(l.m instanceof HTMLImageElement));

/** Where in its box the media's picture is drawn (object-fit, object-position), on the screen: left, top, width,
 *  height. */
function drawn(m: Src, r: DOMRect): [number, number, number, number] {
  const iw = m instanceof HTMLVideoElement ? m.videoWidth : m instanceof HTMLCanvasElement ? m.width : m.naturalWidth;
  const ih = m instanceof HTMLVideoElement ? m.videoHeight : m instanceof HTMLCanvasElement ? m.height : m.naturalHeight;
  const cs = getComputedStyle(m);
  let w = r.width, h = r.height;
  const fit = cs.objectFit;
  if (fit === 'cover' || fit === 'contain' || fit === 'scale-down') {
    let k = fit === 'cover' ? Math.max(r.width / iw, r.height / ih) : Math.min(r.width / iw, r.height / ih);
    if (fit === 'scale-down') k = Math.min(1, k);
    w = iw * k; h = ih * k;
  } else if (fit === 'none') { w = iw; h = ih; }
  const [px, py] = cs.objectPosition.split(' ');
  const off = (v: string | undefined, free: number) => (!v ? free / 2 : v.endsWith('%') ? (parseFloat(v) / 100) * free : parseFloat(v) || 0);
  return [r.left + off(px, r.width - w), r.top + off(py, r.height - h), w, h];
}

/** The filters and the see-through between the media and the picture's box (a past night's poster is grey and dim). */
function look2d(m: Element, el: HTMLElement): { filter: string; alpha: number } {
  const fs: string[] = [];
  let alpha = 1;
  for (let n: Element | null = m; n && n !== el.parentElement; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.filter && cs.filter !== 'none') fs.unshift(cs.filter);
    if (n !== el) alpha *= +cs.opacity;
  }
  return { filter: fs.join(' ') || 'none', alpha };
}

/** The picture drawn into the small canvas, as the page shows it; false where it can't be (not yet loaded). */
function compose(g: Lit, ls: Layer[]): [number, number, number] | null {
  const eb = g.el.getBoundingClientRect();
  if (eb.width < 2 || eb.height < 2 || !ls.length) return null;
  const S = BIG / Math.max(eb.width, eb.height);
  const gw = Math.max(4, Math.round(eb.width * S)), gh = Math.max(4, Math.round(eb.height * S));
  if (gcv.width < gw) gcv.width = BIG;
  if (gcv.height < gh) gcv.height = BIG;
  gcx.globalAlpha = 1;
  gcx.filter = 'none';
  gcx.fillStyle = '#000';
  gcx.fillRect(0, 0, gw, gh);
  for (const { m, r: own } of ls) {
    const r = own ?? eb;
    const [x, y, w, h] = drawn(m, r);
    const st = look2d(m, g.el);
    gcx.save();
    gcx.beginPath();
    gcx.rect((r.left - eb.left) * S, (r.top - eb.top) * S, r.width * S, r.height * S);
    gcx.clip();
    gcx.globalAlpha = st.alpha;
    gcx.filter = st.filter;
    gcx.drawImage(m, (x - eb.left) * S, (y - eb.top) * S, w * S, h * S);
    gcx.restore();
  }
  const s = LONG / Math.max(eb.width, eb.height);
  const cw = Math.max(4, Math.round(eb.width * s)), ch = Math.max(4, Math.round(eb.height * s));
  if (cv.width !== cw) cv.width = cw;
  if (cv.height !== ch) cv.height = ch;
  cx.drawImage(gcv, 0, 0, gw, gh, 0, 0, cw, ch);
  return [cw, ch, s];
}

/** How much of each part's colour is the colour of its most vivid light (as bright as the part is): red velvet at a
 *  picture's foot gives the stone under it red light, not the brown of the velvet and the dark floor together. */
const VIVID = 0.75;
// (each part's sums: its light, r g b; its weight; its brightness; its vivid light, r g b, and that light's weight)
const P = 9;
const sums = new Float64Array((ZW + 1) * P);
const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
/** A pixel's light, added to part a's sums with weight w. */
function add(a: number, w: number, r: number, g: number, b: number) {
  const y = lum(r, g, b), hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  const c = hi > 1e-5 ? (hi - lo) / hi : 0;
  // (a vivid light counts for its hue many times over a grey one; a dark one hardly at all)
  const v = w * (c * c + 0.03) * Math.sqrt(y);
  const o = a * P;
  sums[o] += w * r; sums[o + 1] += w * g; sums[o + 2] += w * b; sums[o + 3] += w; sums[o + 4] += w * y;
  sums[o + 5] += v * r; sums[o + 6] += v * g; sums[o + 7] += v * b; sums[o + 8] += v;
}
/** Part a's colour, as light, into out at o: its light, its hue taken mostly from its most vivid light (VIVID). */
function part(a: number, out: Float32Array, o: number) {
  const s0 = a * P, w = sums[s0 + 3] || 1;
  const r = sums[s0] / w, g = sums[s0 + 1] / w, b = sums[s0 + 2] / w, y = sums[s0 + 4] / w;
  let vr = r, vg = g, vb = b;
  if (sums[s0 + 8] > 1e-9) {
    const v = sums[s0 + 8], hr = sums[s0 + 5] / v, hg = sums[s0 + 6] / v, hb = sums[s0 + 7] / v;
    const k = y / Math.max(1e-6, lum(hr, hg, hb));
    vr = hr * k; vg = hg * k; vb = hb * k;
  }
  out[o] = r + (vr - r) * VIVID; out[o + 1] = g + (vg - g) * VIVID; out[o + 2] = b + (vb - b) * VIVID;
}

/** Its colours as light, read off the small canvas: ZONES along each side, each the light of the picture near that
 *  part of its edge, read a little way in (the nearer the edge, the more it counts), and the light of the whole of it.
 *  A room's from inside its fades (t0, b0: rows of the canvas). */
function colours(d: Uint8ClampedArray, cw: number, ch: number, t0: number, b0: number, out: Float32Array) {
  sums.fill(0);
  const y0 = Math.min(ch - 2, Math.max(0, Math.round(t0))), y1 = Math.max(y0 + 2, Math.min(ch, Math.round(ch - b0)));
  const hh = y1 - y0;
  const m = Math.min(cw, hh);
  const tau = Math.max(0.75, 0.16 * m), deep = Math.max(1, Math.min(Math.ceil(3 * tau), Math.floor(m / 2)));
  const put = (side: number, u: number, w: number, i: number) => {
    const z = u * ZONES - 0.5;
    let j = Math.floor(z), f = z - j;
    if (j < 0) { j = 0; f = 0; } else if (j >= ZONES - 1) { j = ZONES - 1; f = 0; }
    const a = side * ZONES + j;
    const r = LIN[d[i]], gg = LIN[d[i + 1]], b = LIN[d[i + 2]];
    add(a, w * (1 - f), r, gg, b);
    if (f > 0) add(a + 1, w * f, r, gg, b);
  };
  for (let k = 0; k < deep; k++) {
    const w = Math.exp(-k / tau);
    const top = (y0 + k) * cw, foot = (y1 - 1 - k) * cw;
    for (let x = 0; x < cw; x++) {
      put(0, (x + 0.5) / cw, w, (top + x) * 4);
      put(2, 1 - (x + 0.5) / cw, w, (foot + x) * 4);
    }
    for (let y = y0; y < y1; y++) {
      const v = (y - y0 + 0.5) / hh;
      put(1, v, w, (y * cw + cw - 1 - k) * 4);
      put(3, 1 - v, w, (y * cw + k) * 4);
    }
  }
  // (and the light of the whole of it)
  for (let y = y0; y < y1; y++) for (let x = 0, i = y * cw * 4; x < cw; x++, i += 4) add(ZW, 1, LIN[d[i]], LIN[d[i + 1]], LIN[d[i + 2]]);
  for (let a = 0; a <= ZW; a++) part(a, out, a * 3);
}

// (in development: what the light costs the page, for measuring from outside: window.__picCost)
const cost = { tick: 0, tickMax: 0, ticks: 0, sample: 0, sampleMax: 0, samples: 0, worst: '' };
if (import.meta.env.DEV) (globalThis as unknown as { __picCost: typeof cost }).__picCost = cost;

/** Read the picture's colours again: as they are now (`at` once), or to be eased to (a film's, a new scene's). */
function sample(g: Lit, ls: Layer[]) {
  const t0 = import.meta.env.DEV ? performance.now() : 0;
  try {
    const size = compose(g, ls);
    if (!size) return;
    const [cw, ch, s] = size;
    const d = cx.getImageData(0, 0, cw, ch).data;
    colours(d, cw, ch, g.inset[0] * s, g.inset[1] * s, g.aim);
    if (!g.read) { g.cur.set(g.aim); g.read = true; show(g); } else g.moving = true;
    // (E's: the picture brought down to GRID × GRID)
    if (glows.look === 3) {
      sx.clearRect(0, 0, GRID, GRID);
      sx.drawImage(cv, 0, 0, cw, ch, 0, 0, GRID, GRID);
      g.px.set(sx.getImageData(0, 0, GRID, GRID).data);
      g.dirty = true;
    }
  } catch {
    /* not drawable yet */
  }
  g.key = keyOf(ls);
  if (import.meta.env.DEV) {
    const dt = performance.now() - t0;
    cost.sample += dt; cost.samples++;
    if (dt > cost.sampleMax) { cost.sampleMax = dt; cost.worst = g.el.className.slice(0, 30) + ' ' + keyOf(ls).slice(-40); }
  }
}

/** Its colours as shown, handed to the wall. */
function show(g: Lit) {
  for (let a = 0; a < ZW; a++) {
    for (let c = 0; c < 3; c++) g.zones[a * 4 + c] = Math.round(255 * Math.sqrt(Math.max(0, g.cur[a * 3 + c])));
    g.zones[a * 4 + 3] = 255;
  }
  g.whole = [g.cur[ZW * 3], g.cur[ZW * 3 + 1], g.cur[ZW * 3 + 2]];
  g.dirty = true;
}

/** Its colours as shown a step nearer to those last read (a film's light follows its film within a few frames, without
 *  the flicker of each read); true while they are still on their way. */
function ease(g: Lit): boolean {
  let far = 0;
  for (let i = 0; i < g.cur.length; i++) {
    const dv = g.aim[i] - g.cur[i];
    far = Math.max(far, Math.abs(dv));
    g.cur[i] += dv * 0.22;
  }
  if (far < 0.0004) g.cur.set(g.aim);
  show(g);
  return far >= 0.0004;
}

/** How much of the picture is there: it comes with its entrance. */
function there(el: HTMLElement): number {
  let k = 1;
  for (let n: HTMLElement | null = el, i = 0; n && i < 4; n = n.parentElement, i++) k *= +getComputedStyle(n).opacity;
  return k;
}

/** How much of its light is seen now, of `o` of it there: it goes dark as its room does (Интерьер's walk: a room not
 *  yet reached is dark, styles/spaces.css), between two scenes of a stage, under the casting call's room until its
 *  bulbs are on, and as the home page's film leaves (its shade, hero.css .hv5-film::after). */
function seen(el: HTMLElement, o: number): number {
  let k = o;
  const st = el.closest('[data-st]');
  if (st && st.closest('.sp.is-live') && !st.classList.contains('is-lit')) k *= 0.15;
  const dark = el.querySelector<HTMLElement>(':scope > .pty-dark, :scope > .nta-dark, .cc-dark');
  if (dark) k *= 1 - +getComputedStyle(dark).opacity;
  if (el.classList.contains('hv-film')) k *= 1 - (+getComputedStyle(el, '::after').opacity || 0);
  return k;
}

let raf = 0;
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
const askWall = () => dispatchEvent(new Event('hl:wall'));

const toward = (a: number, to: number, by = 0.14) => (Math.abs(to - a) < 0.004 ? to : a + (to - a) * by);
/** How often a film's colours are read (ms), and a change of colour alone (a film's, eased) has the wall drawn again
 *  at most (HUE_MS; the page's own movement draws it every frame anyway): a phone's less often, for its battery. */
const PHONE = matchMedia('(max-width: 899px)').matches;
// (a computer's were 90 and 33 until 2026-12-15, Luka: "i hear how my pc gets louder on that section", of the parties'
// film: each read of a film drawn by the card waits for the card, and each colour step redrew the whole wall; the light
// eases between them, so these steps don't show)
const EVERY = PHONE ? 140 : 150;
const HUE_MS = PHONE ? 66 : 50;
let hueAt = 0;

function tick(now: number) {
  if (import.meta.env.DEV) {
    const t0 = performance.now();
    tick0(now);
    const dt = performance.now() - t0;
    cost.tick += dt; cost.ticks++; cost.tickMax = Math.max(cost.tickMax, dt);
  } else tick0(now);
}
function tick0(now: number) {
  raf = 0;
  const n = look();
  if (!n || !glows.list.length) return;
  const y = pageY(), { h, w } = screen();
  let busy = false, changed = false, hue = false;
  for (const g of glows.list as Lit[]) {
    let top: number, bottom: number;
    if (g.live) {
      const hb = box(g.host, y);
      if (hb.bottom < -h || hb.top > 2 * h) { top = 1e9; bottom = 1e9; }
      else {
        const r = g.el.getBoundingClientRect();
        top = r.top; bottom = r.bottom;
        if (r.right < -w * 0.6 || r.left > w * 1.6) top = bottom = 1e9;
      }
    } else ({ top, bottom } = box(g.el, y));
    if (bottom < -h * 0.6 || top > h * 1.6) {
      if (g.k) { g.k = 0; changed = true; }
      continue;
    }
    const o = there(g.el), want = seen(g.el, o);
    const k = toward(g.k, want), oo = toward(g.o, o), lift = toward(g.lift, g.liftTo, 0.12);
    if (k !== g.k || oo !== g.o || lift !== g.lift) {
      g.k = k; g.o = oo; g.lift = lift; changed = true;
      if (k !== want || oo !== o || lift !== g.liftTo) busy = true;
    }
    // (a spot's light is its own: the picture's colours aren't wanted)
    if (n === 2) continue;
    const ls = layers(g.el);
    if (moves(ls)) {
      busy = true;
      // (a film read every EVERY ms; a picture the card draws asked for, and read as it is next drawn: setLight)
      if (now - g.t > EVERY) {
        if (ls[0].m instanceof HTMLCanvasElement) g.want = true;
        else { sample(g, ls); g.t = now; }
      }
    } else if (ls.length && keyOf(ls) !== g.key) sample(g, ls);
    if (g.moving) { g.moving = ease(g); hue = true; if (g.moving) busy = true; }
    else if (g.dirty) hue = true;
  }
  if (changed || (hue && now - hueAt >= HUE_MS)) { askWall(); hueAt = now; }
  else if (hue) busy = true;
  if (busy) wake();
}

/** Where the pictures are across the screen, and which of them move by themselves: read as the window changes. */
function measure() {
  glows.live = false;
  for (const g of glows.list as Lit[]) {
    const r = g.el.getBoundingClientRect();
    g.x = r.left; g.w = r.width;
    g.live = !!g.el.closest('.gxd.is-3d, .gxf.is-strip') || pinned(g.el);
    if (g.live) glows.live = true;
    if (g.live && g.kind === 1 && !g.corners) g.corners = corners(g.el) ?? undefined;
    if (g.kind === 2) g.inset = fades(g.el);
    // (their colours read again at their new size)
    g.key = '';
  }
}
/** Four marks of no size at a picture's corners (top left, top right, foot right, foot left), for the wall to find
 *  them wherever the page shows them (lights.ts, Glow.corners); none where the picture can't hold them. */
function corners(el: HTMLElement): HTMLElement[] | null {
  if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement || el instanceof HTMLCanvasElement) return null;
  if (getComputedStyle(el).position === 'static') return null;
  const had = Array.from(el.querySelectorAll<HTMLElement>(':scope > .lt-corner'));
  if (had.length === 4) return had;
  had.forEach((n) => n.remove());
  return [['0', '0'], ['100%', '0'], ['100%', '100%'], ['0', '100%']].map(([x, y]) => {
    const i = document.createElement('i');
    i.className = 'lt-corner';
    i.setAttribute('aria-hidden', 'true');
    i.style.cssText = `position:absolute;left:${x};top:${y};width:0;height:0;margin:0;padding:0;border:0;pointer-events:none;visibility:hidden`;
    el.append(i);
    return i;
  });
}
const pinned = (el: HTMLElement) => {
  for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
    const p = getComputedStyle(n).position;
    if (p === 'sticky' || p === 'fixed') return true;
  }
  return false;
};
/** A room's fades, top and foot, in CSS px: finish.css --fade-d (34% of the screen's height, 150 to 320px, and never
 *  more than 34% of the room's). */
function fades(el: HTMLElement): [number, number] {
  const spec = ROOMS.find((r) => el.matches(r.sel));
  if (!spec) return [0, 0];
  const fd = Math.min(Math.max(150, Math.min(320, 0.34 * innerHeight)), 0.34 * el.offsetHeight);
  return [spec.top ? fd : 0, spec.foot ? fd : 0];
}

let hovers: AbortController | null = null;
let draws: AbortController | null = null;
function setLight(n: number) {
  glows.reset();
  hovers?.abort();
  hovers = null;
  draws?.abort();
  draws = new AbortController();
  glows.look = n;
  glows.floor = FLOOR[n] ?? 1;
  if (!n) return askWall();
  // (A lights every picture, the rooms as wide as the page among them; D and E only the prints they were tried on; the
  // Афиша's posters take A's light and D's spot, but hang on their standoffs: never set into the stone)
  const all = pics(n === 1 ? PICS : FIRST, n !== 3).map((el) => ({ el, kind: 1 }));
  if (n === 1) for (const r of ROOMS) for (const el of document.querySelectorAll<HTMLElement>(r.sel)) if (shown(el)) all.push({ el, kind: 2 });
  const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hover) hovers = new AbortController();
  for (const { el, kind } of all) {
    const g: Lit = {
      el, kind, slot: -1, used: 0, inset: [0, 0], live: false, host: (el.closest('section') as HTMLElement) || document.body,
      x: 0, w: 0, k: 0, o: 0, lift: 0, liftTo: 0, px: new Uint8ClampedArray(GRID * GRID * 4), zones: new Uint8ClampedArray(ZW * 4),
      whole: [0, 0, 0], dirty: true, key: '', t: -1e9, aim: new Float32Array(ZW * 3 + 3), cur: new Float32Array(ZW * 3 + 3), read: false, moving: false,
      want: false,
    };
    glows.list.push(g);
    // (a picture the card draws: read as it is drawn, when asked)
    for (const c of el.querySelectorAll<HTMLCanvasElement>('canvas.mco-canvas, canvas.pty-film')) {
      c.addEventListener('hl:drawn', () => {
        if (!g.want || card(el) !== c) return;
        g.want = false;
        g.t = performance.now();
        sample(g, [{ m: c, r: c.getBoundingClientRect() }]);
        wake();
      }, { signal: draws.signal });
    }
    // (a computer's pointer over a picture lifts its light a little: lights.ts LIFT)
    if (hovers && kind === 1) {
      const on = () => { g.liftTo = 1; wake(); };
      const off = () => { g.liftTo = 0; wake(); };
      el.addEventListener('pointerenter', on, { signal: hovers.signal });
      el.addEventListener('pointerleave', off, { signal: hovers.signal });
    }
  }
  measure();
  wake();
  askWall();
}

/* ---------- step: the figures that step out of their prints ---------- */

// each photograph whose figure steps out: how much of its top becomes stone (its share of the photograph's height),
// and its shape (width over height). The cut-outs are tools/pictures/step.mjs's.
const STEPS: Record<string, { cut: number; ir: number }> = {
  'gallery-22-teal-singer': { cut: 0.36, ir: 1344 / 2016 },
  'gallery-09-singer': { cut: 0.31, ir: 1500 / 2000 },
  'gallery-21-flame-bar': { cut: 0.25, ir: 1344 / 2016 },
  'gallery-19-red-arches': { cut: 0.3, ir: 864 / 1152 },
};

function setStep(on: boolean) {
  document.querySelectorAll('.sp-step').forEach((n) => n.remove());
  document.querySelectorAll<HTMLElement>('.sp-hang.has-step').forEach((n) => n.classList.remove('has-step'));
  if (!on) return;
  for (const img of document.querySelectorAll<HTMLImageElement>('.sp-hang:not(.is-cut) > .sp-print > img')) {
    const name = (img.getAttribute('src') || '').split('/').pop()!.replace(/\.\w+(\?.*)?$/, '');
    const s = STEPS[name];
    const hang = img.closest<HTMLElement>('.sp-hang');
    if (!s || !hang) continue;
    hang.classList.add('has-step');
    hang.style.setProperty('--cut', String(s.cut));
    hang.style.setProperty('--ir', String(s.ir));
    hang.style.setProperty('--rs', String(s.ir / (1 - s.cut)));
    const st = document.createElement('img');
    st.className = 'sp-step';
    st.alt = '';
    st.setAttribute('aria-hidden', 'true');
    st.decoding = 'async';
    st.src = `/media/step/${name}-step.webp`;
    hang.append(st);
  }
}

/* ---------- turn: the pictures on pivots ---------- */

let turning: HTMLElement[] = [];
function setTurn(on: boolean) {
  for (const el of turning) { for (const k of ['--turn', '--side', '--turn-max', '--persp']) el.style.removeProperty(k); el.querySelector(':scope > .pic-glint')?.remove(); }
  turning = [];
  if (!on) return;
  const { w } = screen();
  const phone = matchMedia('(max-width: 899px)').matches;
  turning = pics(FIRST, false);
  for (const el of turning) {
    const r = el.getBoundingClientRect();
    // (at most 22° on a computer and 16° on a phone; a wide picture less, as its far edge would otherwise come well out
    // of the wall, and seen from further off)
    el.style.setProperty('--turn-max', Math.max(5, (phone ? 16 : 22) * Math.min(1, 560 / Math.max(1, r.width))).toFixed(2));
    el.style.setProperty('--persp', `${Math.round(Math.max(1200, r.width * 2.4))}px`);
    // (a picture left of the screen's middle turns one way, one right of it the other: the two of a pair turn to each
    // other)
    el.style.setProperty('--side', r.left + r.width / 2 < w / 2 - 20 ? '1' : r.left + r.width / 2 > w / 2 + 20 ? '-1' : '1');
    const i = document.createElement('i');
    i.className = 'pic-glint';
    i.setAttribute('aria-hidden', 'true');
    el.append(i);
  }
  turnAsk();
}
const { ask: turnAsk } = follow((y) => {
  if (mode() !== 'turn') return;
  const { h } = screen();
  for (const el of turning) {
    const b = box(el, y);
    if (b.bottom < -80 || b.top > h + 80) continue;
    // from 1 as it comes in at the foot of the screen to -1 as it goes out at the top; 0 with its middle on the
    // screen's
    const t = Math.max(-1, Math.min(1, (b.top + b.height / 2 - h / 2) / (h / 2 + b.height / 2)));
    el.style.setProperty('--turn', t.toFixed(4));
  }
});

/* ---------- the switch ---------- */

let was = '';
function apply() {
  const m = mode();
  if (m === was) return;
  was = m;
  setLight(look());
  setStep(m === 'step');
  setTurn(m === 'turn');
}

const start = () => {
  apply();
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-v-pics'] });
  addEventListener('resize', () => { if (look()) { measure(); wake(); } if (mode() === 'turn') turnAsk(); });
  // (what can change a picture's light: the page moving (its light comes up towards the screen's middle: the wall is
  // asked even where it stands still, data-wall-still), its entrance, its room lit, a film starting, a picture loaded)
  follow(() => { if (look()) { wake(); askWall(); } });
  new MutationObserver(() => { if (look()) wake(); }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
  for (const t of ['playing', 'pause', 'seeked', 'load']) document.addEventListener(t, () => { if (look()) wake(); }, { capture: true });
};
if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
