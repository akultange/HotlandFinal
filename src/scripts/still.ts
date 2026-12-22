// A 3D room's still: a picture of the room (tools/pictures/scenes.mjs) that stands in its place until the room itself
// is drawn. Three sizes: a phone held upright, a laptop, a desktop; the room's <img> names them (data-phone, -laptop,
// -desk).
import { warmLater } from './warm';
import { PHONE } from '../data/screens';

/** The still this screen wants. */
function stillFor(img: HTMLElement): string {
  const d = img.dataset;
  if (matchMedia(PHONE).matches) return d.phone || '';
  return (innerWidth >= 1700 ? d.desk : d.laptop) || '';
}

/** Returns `drop`, which takes it away. */
export function roomStill(sec: HTMLElement, img: HTMLImageElement | null, fade = 1200) {
  if (!img) return { drop() {}, done() {} };
  const url = stillFor(img);
  if (!url) { img.remove(); return { drop() {}, done() {} }; }
  sec.classList.add('will-3d');
  // first in the door's queue, down the page: what is seen before anything else of the room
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
  const done = () => { if (!gone) setTimeout(() => { if (!gone) { gone = true; io.disconnect(); sec.classList.remove('will-3d'); img.remove(); } }, fade); };
  return { drop, done };
}
