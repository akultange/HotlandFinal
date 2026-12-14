// The pictures inside the page, on trial (2026-12-14, Gio: "I still dont like square images/videos... Im not sure how
// to make them more interesting, look at it as an art director"; data/variants.ts 'pics', styles/pictures.css). Until
// now each hung as a print (styles/finish.css, rule 1), the same flat box on a wall that now has depth and a moving
// light. Ways for them to belong to that wall:
//   light  (A) each picture lights the stone round it in its own colours, a film's light changing as it plays: the
//          wall's own shader does it, through the same relief the lamp lights (scripts/lights.ts, scripts/wallgl.ts)
//   step   (B) the singers, the flame, the dancer step out of their prints: the print's top becomes stone, and the
//          figure rises out of the print into the print's old place (the cut-outs: tools/pictures/step.mjs)
//   turn   (C) the pictures hang on pivots and turn to face you as the page carries them past, the lamp's glint
//          crossing their glass as they turn
// A was the one (Gio, the same day: "A is the best - still shitty but just a bit better - try polishing it, and create
// D and E versions... something similar"): its light now lies on the stone as the lamp's does, and comes up as each
// picture comes to the middle of the screen. Two more of its kind, drawn by the wall in the same way:
//   spot   (D) a spot hung over each picture lights the stone round it from above, the picture's shadow under it
//   inset  (E) each picture lies in the stone, a chamfer cut round it, its own light held in the chamfer
// Nothing here runs for the prints as they are.
import { follow, box, screen, pageY } from './place';
import { glows, GRID, SLOTS, type Glow } from './lights';

const root = document.documentElement;
const mode = () => root.getAttribute('data-v-pics') || 'prints';
/** The looks the wall draws (scripts/lights.ts, glows.look), and how dim each puts a picture's light away from the
 *  middle of the screen (glows.floor): D's spots come up the most as their pictures arrive. */
const LOOKS: Record<string, number> = { light: 1, spot: 2, inset: 3 };
const FLOOR = [1, 0.4, 0.12, 0.5];
const look = () => LOOKS[mode()] || 0;

/** The pictures inside the page's width (finish.css, rule 1's prints). The Афиша's posters light the stone too, but
 *  hold still: they hang as the club chose (styles/posters.css, A). */
const PICS = [
  '.sp-print:not(.is-cut)', // Караоке, Интерьер
  '.pty-stage', // the parties' film (the home page, Членство)
  '.nta-stage', // the night's four acts (О нас)
  '.cr-shot', // Работа's roles
  '.ab-entry-ph', // О нас: the entrance, the reception
  '.ptitle-media.ptitle-band', // an occasion's or a night's picture under its name
  ':is(.trio, .pa) .photo:not(.ph)', // an occasion's three
];
const POSTERS = '.poster .poster-frame';
const shown = (el: HTMLElement) => el.offsetWidth > 0 && el.offsetHeight > 0;
const pics = (withPosters: boolean) =>
  Array.from(document.querySelectorAll<HTMLElement>([...PICS, ...(withPosters ? [POSTERS] : [])].join(', '))).filter(shown);

/* ---------- light: the pictures' own light on the stone ---------- */

// (a picture brought down to GRID × GRID colours in steps, so that each is the mean of its part and not one point of
// it. It is drawn whole first, and its part the box shows taken from that: a photograph chosen from a srcset for
// another density than 1 is read by the canvas in its own pixels, not in the size the page gives it, and a part taken
// straight from it in the page's sizes was its top left corner on a 2x screen)
const whole = document.createElement('canvas');
whole.width = whole.height = 96;
const wx = whole.getContext('2d', { willReadFrequently: true })!;
const mid = document.createElement('canvas');
mid.width = mid.height = 32;
const mx = mid.getContext('2d', { willReadFrequently: true })!;
const small = document.createElement('canvas');
small.width = small.height = GRID;
const sx = small.getContext('2d', { willReadFrequently: true })!;
wx.imageSmoothingQuality = mx.imageSmoothingQuality = sx.imageSmoothingQuality = 'high';

type Src = HTMLImageElement | HTMLVideoElement;
type Lit = Glow & { src: Src | null; t: number };

/** What the picture shows now: its film where one is playing, else its photograph (the parties' and the night's
 *  stages: the scene that is on). The parties' film is drawn on the graphics card and can't be read back: its scene's
 *  first frame stands for it. */
function source(el: HTMLElement): Src | null {
  const scope = el.querySelector<HTMLElement>('.nta-shot.on') || el;
  for (const v of scope.querySelectorAll<HTMLVideoElement>('video')) if (!v.paused && v.readyState >= 2 && v.videoWidth) return v;
  const img = el.querySelector<HTMLImageElement>('img.pty-shot.on') || scope.querySelector<HTMLImageElement>('img');
  return img && img.complete && img.naturalWidth ? img : null;
}

const fits = new WeakMap<Src, [number, number]>();
/** The part of it the box shows (object-fit: cover, at its object-position), as shares of the whole: left, top, width,
 *  height. */
function crop(m: Src): [number, number, number, number] {
  const iw = m instanceof HTMLVideoElement ? m.videoWidth : m.naturalWidth;
  const ih = m instanceof HTMLVideoElement ? m.videoHeight : m.naturalHeight;
  const bw = m.clientWidth || iw, bh = m.clientHeight || ih;
  let at = fits.get(m);
  if (!at) {
    const p = getComputedStyle(m).objectPosition.split(' ').map((s) => (s.endsWith('%') ? parseFloat(s) / 100 : 0.5));
    at = [p[0] ?? 0.5, p[1] ?? 0.5];
    fits.set(m, at);
  }
  const s = Math.max(bw / iw, bh / ih);
  const sw = Math.min(iw, bw / s), sh = Math.min(ih, bh / s);
  return [((iw - sw) * at[0]) / iw, ((ih - sh) * at[1]) / ih, sw / iw, sh / ih];
}

function sample(g: Lit, m: Src) {
  try {
    const [l, t, w, h] = crop(m);
    wx.clearRect(0, 0, 96, 96);
    wx.drawImage(m, 0, 0, 96, 96);
    mx.clearRect(0, 0, 32, 32);
    mx.drawImage(whole, l * 96, t * 96, w * 96, h * 96, 0, 0, 32, 32);
    sx.clearRect(0, 0, GRID, GRID);
    sx.drawImage(mid, 0, 0, 32, 32, 0, 0, GRID, GRID);
    g.px.set(sx.getImageData(0, 0, GRID, GRID).data);
    // (and the light of the whole of it: the mean of its colours as light, each about its value's square, so that
    // its bright parts give the most)
    const sum = [0, 0, 0];
    for (let i = 0; i < g.px.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += (g.px[i + c] / 255) ** 2;
    g.whole = sum.map((v) => v / (GRID * GRID)) as [number, number, number];
    g.dirty = true;
  } catch {
    /* not drawable yet */
  }
  g.src = m;
}

/** How much of the picture is there: it comes with its entrance. */
function there(el: HTMLElement): number {
  let k = 1;
  for (let n: HTMLElement | null = el, i = 0; n && i < 4; n = n.parentElement, i++) k *= +getComputedStyle(n).opacity;
  return k;
}

/** How much of its light is seen now, of `o` of it there: it goes dark as its room does (Интерьер's walk: a room not
 *  yet reached is dark, styles/spaces.css), and between two scenes of a stage. */
function seen(el: HTMLElement, o: number): number {
  let k = o;
  const st = el.closest('[data-st]');
  if (st && st.closest('.sp.is-live') && !st.classList.contains('is-lit')) k *= 0.15;
  const dark = el.querySelector<HTMLElement>(':scope > .pty-dark, :scope > .nta-dark');
  if (dark) k *= 1 - +getComputedStyle(dark).opacity;
  return k;
}

let raf = 0;
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
const askWall = () => dispatchEvent(new Event('hl:wall'));

const toward = (a: number, to: number) => (Math.abs(to - a) < 0.004 ? to : a + (to - a) * 0.14);

function tick(now: number) {
  raf = 0;
  const n = look();
  if (!n || !glows.list.length) return;
  const y = pageY(), { h } = screen();
  let busy = false, changed = false;
  for (const g of glows.list as Lit[]) {
    const r = box(g.el, y);
    if (r.bottom < -h * 0.6 || r.top > h * 1.6) {
      if (g.k) { g.k = 0; changed = true; }
      continue;
    }
    const o = there(g.el), want = seen(g.el, o);
    const k = toward(g.k, want), oo = toward(g.o, o);
    if (k !== g.k || oo !== g.o) { g.k = k; g.o = oo; changed = true; if (k !== want || oo !== o) busy = true; }
    // (a spot's light is its own: the picture's colours aren't wanted)
    if (n === 2) continue;
    const m = source(g.el);
    if (m instanceof HTMLVideoElement) {
      busy = true;
      if (now - g.t > 80) { sample(g, m); g.t = now; changed = true; }
    } else if (m && m !== g.src) { sample(g, m); changed = true; }
  }
  if (changed) askWall();
  if (busy) wake();
}

function measure() {
  for (const g of glows.list) { const r = g.el.getBoundingClientRect(); g.x = r.left; g.w = r.width; }
}

function setLight(n: number) {
  glows.list.length = 0;
  glows.look = n;
  glows.floor = FLOOR[n] ?? 1;
  if (n) {
    // (the Афиша's posters take A's light and D's spot, but hang on their standoffs: never set into the stone)
    pics(n !== 3).slice(0, SLOTS).forEach((el, slot) => {
      const g: Lit = { el, slot, x: 0, w: 0, k: 0, o: 0, px: new Uint8ClampedArray(GRID * GRID * 4), whole: [0, 0, 0], dirty: true, src: null, t: -1e9 };
      glows.list.push(g);
    });
    measure();
    wake();
  }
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
  turning = pics(false);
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
