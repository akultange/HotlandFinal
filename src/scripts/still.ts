// A 3D room's still (the phone speed audit's fix 6, 2026-12-10): the room drawn by its own scene, settled where a
// visitor first meets it (tools/stills/render.mjs), shown in the 3D's own place from two screens off until the 3D is
// ready, which then fades in over it, the same room in the same light. Until now a room waiting for its 3D showed its
// flat stand-in, its pictures still on their way: a row of empty frames on a phone's first visit.
// Three sizes: a phone held upright, a laptop, a desktop; the room's <img> names them (data-phone, -laptop, -desk).
import { warmLater } from './warm';

/** The still this screen wants. */
export function stillFor(img: HTMLElement): string {
  const d = img.dataset;
  if (matchMedia('(max-width: 899px) and (orientation: portrait)').matches) return d.phone || '';
  return (innerWidth >= 1700 ? d.desk : d.laptop) || '';
}

/** Show `img` for the room `sec` (marked .will-3d while it stands for the 3D) until the 3D comes: fetched two screens
 *  ahead at the browser's normal priority, and behind the 18+ door first of all (scripts/warm.ts). Returns `drop`,
 *  which takes it away: the 3D has failed or gone (the flat stand-in comes back), or the visitor has moved on from
 *  the first picture before the 3D came; and `done`, for once the 3D has faded in over it. */
export function roomStill(sec: HTMLElement, img: HTMLImageElement | null, fade = 1200) {
  if (!img) return { drop() {}, done() {} };
  const url = stillFor(img);
  if (!url) { img.remove(); return { drop() {}, done() {} }; }
  sec.classList.add('will-3d');
  // (first in the door's queue, down the page: what is seen before anything else of the room)
  warmLater({ at: -1e7 + sec.getBoundingClientRect().top + scrollY, urls: () => [url] });
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { img.src = url; io.disconnect(); } }, { rootMargin: '200% 0px' });
  io.observe(sec);
  let gone = false;
  const drop = () => {
    if (gone) return;
    gone = true;
    io.disconnect();
    sec.classList.remove('will-3d');
    img.remove();
  };
  // (left under the 3D until it has faded in, then let go: its decoded picture is a screen's worth of memory)
  // (and the room no longer waits: should its 3D go later, its flat stand-in comes back, as before)
  const done = () => { if (!gone) setTimeout(() => { if (!gone) { gone = true; io.disconnect(); sec.classList.remove('will-3d'); img.remove(); } }, fade); };
  return { drop, done };
}
