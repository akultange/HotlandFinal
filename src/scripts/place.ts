// Where a part stands on the page, read once and again only when the page's length changes (2026-12-01, Luka:
// "everything must be faster, smoother"). The parts that follow the scroll (the house rules' objects, the club's
// cards, the gallery's lantern, the artists' column) asked the browser for their box on every frame of every scroll,
// each just after another part had changed something, so the browser laid the whole page out again several times a
// frame. Now they ask here: a subtraction from the page's scroll.
type Spot = { top: number; height: number };
const lenis = () => (window as unknown as { __lenis?: { scroll: number } }).__lenis;
/** How far the page is scrolled, now: the smooth scroller's own number when it runs (asking the browser for scrollY
 *  makes it lay the page out first if anything has changed since: in the middle of a frame's writes, a whole layout).
 *  For measuring, beside the boxes it is measured with; a part that follows the scroll draws from the frame's own
 *  number instead (follow, below). */
export const pageY = () => {
  const l = lenis();
  return l ? l.scroll : scrollY;
};
const spots = new Map<Element, Spot>();
const read = (el: Element) => {
  const r = el.getBoundingClientRect();
  spots.set(el, { top: r.top + scrollY, height: r.height });
};
let watching = false;
let stale = false;
function watch() {
  if (watching) return;
  watching = true;
  // (measured again at the start of the next frame, before anything is written, and the parts near the screen drawn
  // again from the new boxes: follow, below)
  const again = () => { stale = true; for (const p of parts) if (p.near) p.asked = true; queue(); };
  // (anything above a part that grows or shrinks moves it: the page's length changes with it)
  if ('ResizeObserver' in window) new ResizeObserver(again).observe(document.body);
  addEventListener('resize', again);
  addEventListener('load', again);
}

/** The part's box on the screen (top, bottom, height), from where it stands on the page: with the page scrolled to
 *  `at` (a frame's own number, in a part that follows the scroll), or as it is now. */
export function box(el: Element, at = pageY()) {
  let s = spots.get(el);
  if (!s) { read(el); watch(); s = spots.get(el)!; }
  const top = s.top - at;
  return { top, bottom: top + s.height, height: s.height };
}

/* ---------- A calm moment for heavy work (2026-12-10, the speed round after the benchmark) ----------
   A 3D room's setting up (its pictures sent to the graphics card, its effects built, its first frame drawn) holds the
   screen for a moment however finely it is cut: done while the page moved, it froze the scroll for a sixth of a
   second or more as each room came near. Now each such step waits for a still page (no scroll, wheel, touch or key
   for QUIET ms; a step that takes a tenth of a second or more, for HEAVY ms, a reader's pause rather than the gap
   between two flicks), one step to a frame. Should the reader not stop, a light step goes once its room is three
   quarters of a screen from being seen, a heavy one in the next gap between two flicks from then on, and a third of
   a screen off at the latest. And no room starts before afterDoor (below). */
const QUIET = 160, HEAVY = 450;
let stirred = -1e9;
const stir = () => { stirred = performance.now(); };
for (const t of ['pointerdown', 'wheel', 'touchmove', 'keydown']) addEventListener(t, stir, { passive: true, capture: true });
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));
/** Resolves at the next calm moment, at least a frame from now. `near(s)`: whether what the work is for is within
 *  s screens of being seen. */
export async function calm(near?: (screens: number) => boolean, heavy = false): Promise<void> {
  for (;;) {
    await frame();
    const rest = performance.now() - stirred;
    if (rest >= (heavy ? HEAVY : QUIET)) return;
    if (near && (heavy ? near(0.35) || (rest >= QUIET && near(0.75)) : near(0.75))) return;
  }
}
/** For a calm(): whether `el` is within s screens of being seen. */
export const nearing = (el: Element) => (s: number) => {
  const r = box(el), h = screen().h;
  return r.top < h * (1 + s) && r.bottom > -h * s;
};

/** Whether the line is slow or metered (data saver, 2G/3G, or under 3 Mbit/s by the browser's own estimate): the
 *  3D rooms then fetch only as they come near. Where the browser does not say (Safari), not. */
export function slowLine(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string; downlink?: number } }).connection;
  if (!c) return false;
  return Boolean(c.saveData) || /2g|3g/.test(c.effectiveType || '') || (typeof c.downlink === 'number' && c.downlink > 0 && c.downlink < 3);
}

/** Once the page is free: the 18+ door gone (.age-ok) and the page loaded, then an idle moment. The 3D rooms start no
 *  sooner, so nothing of theirs competes with the door or the first screen. */
export function afterDoor(fn: () => void) {
  const root = document.documentElement;
  const idle = () => { if ('requestIdleCallback' in window) requestIdleCallback(() => fn(), { timeout: 1500 }); else setTimeout(fn, 300); };
  const loaded = () => { if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true }); };
  if (!document.getElementById('gate') || root.classList.contains('age-ok')) return loaded();
  const mo = new MutationObserver(() => { if (root.classList.contains('age-ok')) { mo.disconnect(); loaded(); } });
  mo.observe(root, { attributes: true, attributeFilter: ['class'] });
}

/* ---------- One frame for everything that follows the scroll (2026-12-10, the phone speed audit) ----------
   A dozen parts follow the page's scroll (the wall, the house lights, the header, the hero's logo, the 3D rooms, the
   house rules' objects, the club's cards...). Each read the scroll, or the screen's height, or its own box, on every
   frame, each just after another had written something, so the browser worked the page's styles out again for each
   reader: several times a frame, the most of a phone's time while it scrolled. Now the scroll is read once a frame,
   first thing (this module's listener hears the scroll before any other), and the screen's size only when it
   changes; then every part that follows the scroll draws, in one go, from that one number, reading nothing more. */
let y = pageY();
let vw = innerWidth, vh = innerHeight;
type Part = { draw: (y: number) => void; near: boolean; asked: boolean };
const parts: Part[] = [];
let queued = 0, moved = false;
const run = () => {
  queued = 0;
  if (stale) { stale = false; spots.forEach((_, el) => read(el)); y = pageY(); }
  const l = lenis();
  if (l) y = l.scroll;
  const all = moved;
  moved = false;
  for (const p of parts) {
    if (!p.asked && !(all && p.near)) continue;
    p.asked = false;
    try { p.draw(y); } catch (err) { console.warn(err); }
  }
};
const queue = () => { if (!queued) queued = requestAnimationFrame(run); };
// (caught on its way down, before anything else hears of it: GSAP's ScrollTrigger listens on the document, which
// hears a page's scroll before the window does; a sideways strip's own scroll is not the page's)
addEventListener('scroll', (e) => { if (e.target !== document) return; y = pageY(); moved = true; stir(); queue(); }, { passive: true, capture: true });
addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; y = pageY(); }, { passive: true });

/** The screen's size, as it was when it last changed (a phone's browser bar coming or going changes the height). */
export const screen = () => ({ w: vw, h: vh });

/** A part that follows the scroll: draw(y) runs on each frame the page has moved while the part is near the screen,
 *  and on the next frame when asked; y is how far the page is scrolled. Nothing in draw asks the browser where
 *  anything is: the screen's size is screen(), a part's box is box(el, y). */
export function follow(draw: (y: number) => void, near = true) {
  const p: Part = { draw, near, asked: false };
  parts.push(p);
  return {
    /** Draw on the next frame (the page changed under it: measured again, its screen turned, its 3D arrived). */
    ask() { p.asked = true; queue(); },
    /** Near the screen, so drawn as the page moves (and at once, as it comes near); away from it, left as it is. */
    near(on: boolean) { const was = p.near; p.near = on; if (on && !was) { p.asked = true; queue(); } },
  };
}
