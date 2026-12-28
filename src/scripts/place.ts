// Where a part stands on the page: read once, and again only when the page's length changes, so that asking while the
// page scrolls costs a subtraction, not a layout.

type Spot = { top: number; height: number };
const lenis = () => window.__lenis;
/** How far the page is scrolled, now: the smooth scroller's own number when it runs (asking the browser for
 *  scrollY makes it lay the page out first if anything has changed since: in the middle of a frame's writes, a
 *  whole layout). */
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
  // measured again at the start of the next frame, before anything is written, and the parts near the screen drawn
  // again from the new boxes: follow, below
  const again = () => {
    stale = true;
    for (const p of parts) if (p.near) p.asked = true;
    queue();
  };
  // anything above a part that grows or shrinks moves it: the page's length changes with it
  new ResizeObserver(again).observe(document.body);
  addEventListener('resize', again);
  addEventListener('load', again);
}

/** The part's box on the screen (top, bottom, height), from where it stands on the page: with the page scrolled
 *  to `at` (a frame's own number, in a part that follows the scroll), or as it is now. */
export function box(el: Element, at = pageY()) {
  let s = spots.get(el);
  if (!s) {
    read(el);
    watch();
    s = spots.get(el)!;
  }
  const top = s.top - at;
  return { top, bottom: top + s.height, height: s.height };
}

/* ---------- One frame for everything that follows the scroll ----------
   Several parts follow the page's scroll: the wall's break, the header, the hero's logo, the house rules' drawings, the
   club's cards. */
let y = pageY();
let vw = innerWidth,
  vh = innerHeight;
type Part = { draw: (y: number) => void; near: boolean; asked: boolean };
const parts: Part[] = [];
let queued = 0,
  moved = false;
const run = () => {
  queued = 0;
  if (stale) {
    stale = false;
    spots.forEach((_, el) => read(el));
    y = pageY();
  }
  const l = lenis();
  if (l) y = l.scroll;
  const all = moved;
  moved = false;
  for (const p of parts) {
    if (!p.asked && !(all && p.near)) continue;
    p.asked = false;
    try {
      p.draw(y);
    } catch (err) {
      console.warn(err);
    }
  }
};
const queue = () => {
  if (!queued) queued = requestAnimationFrame(run);
};
// caught on its way down, before anything else hears of it: GSAP's ScrollTrigger listens on the document, which hears
// a page's scroll before the window does; a sideways strip's own scroll is not the page's
addEventListener(
  'scroll',
  (e) => {
    if (e.target !== document) return;
    y = pageY();
    moved = true;
    queue();
  },
  { passive: true, capture: true },
);
addEventListener(
  'resize',
  () => {
    vw = innerWidth;
    vh = innerHeight;
    y = pageY();
  },
  { passive: true },
);

export const screen = () => ({ w: vw, h: vh });

/** A part that follows the scroll: draw(y) runs on each frame the page has moved while the part is near the
 *  screen, and on the next frame when asked; y is how far the page is scrolled. */
export function follow(draw: (y: number) => void, near = true) {
  const p: Part = { draw, near, asked: false };
  parts.push(p);
  return {
    /** Draw on the next frame (the page changed under it: measured again, its screen turned, its 3D arrived). */
    ask() {
      p.asked = true;
      queue();
    },
    /** Near the screen, so drawn as the page moves (and at once, as it comes near); away from it, left as it is. */
    near(on: boolean) {
      const was = p.near;
      p.near = on;
      if (on && !was) {
        p.asked = true;
        queue();
      }
    },
  };
}
