// Where a part stands on the page, read once and again only when the page's length changes (2026-12-01, Luka:
// "everything must be faster, smoother"). The parts that follow the scroll (the house rules' objects, the club's
// cards, the gallery's lantern, the artists' column) asked the browser for their box on every frame of every scroll,
// each just after another part had changed something, so the browser laid the whole page out again several times a
// frame. Now they ask here: a subtraction from the page's scroll.
type Spot = { top: number; height: number };
/** How far the page is scrolled: the smooth scroller's own number when it runs (asking the browser for scrollY makes
 *  it lay the page out first if anything has changed since: in the middle of a frame's writes, a whole layout). */
export const pageY = () => {
  const l = (window as unknown as { __lenis?: { scroll: number } }).__lenis;
  return l ? l.scroll : scrollY;
};
const spots = new Map<Element, Spot>();
const read = (el: Element) => {
  const r = el.getBoundingClientRect();
  spots.set(el, { top: r.top + scrollY, height: r.height });
};
let watching = false;
function watch() {
  if (watching) return;
  watching = true;
  let queued = false;
  const again = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; spots.forEach((_, el) => read(el)); });
  };
  // (anything above a part that grows or shrinks moves it: the page's length changes with it)
  if ('ResizeObserver' in window) new ResizeObserver(again).observe(document.body);
  addEventListener('resize', again);
  addEventListener('load', again);
}

/** The part's box on the screen now (top, bottom, height), from where it stands on the page. */
export function box(el: Element) {
  let s = spots.get(el);
  if (!s) { read(el); watch(); s = spots.get(el)!; }
  const top = s.top - pageY();
  return { top, bottom: top + s.height, height: s.height };
}
