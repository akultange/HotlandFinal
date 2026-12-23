// A 3D room's still: a picture of the room (tools/pictures/residents.mjs) that stands in its place until the room itself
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

/** Shows the still. `drop` takes it away at once, `done` once the room drawn over it has come up (`fade` ms). */
export function roomStill(sec: HTMLElement, img: HTMLImageElement | null, fade = 1200) {
  const url = img ? stillFor(img) : '';
  if (!img || !url) {
    img?.remove();
    return { drop() {}, done() {} };
  }
  sec.classList.add('will-3d');
  // first in the door's queue, down the page: what is seen before anything else of the room
  warmLater({ at: -1e7 + sec.getBoundingClientRect().top + scrollY, urls: () => [url] });
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        img.src = url;
        io.disconnect();
      }
    },
    { rootMargin: '200% 0px' },
  );
  io.observe(sec);
  let gone = false;
  const drop = () => {
    if (gone) return;
    gone = true;
    io.disconnect();
    sec.classList.remove('will-3d');
    img.remove();
  };
  return {
    drop,
    done() {
      setTimeout(drop, fade);
    },
  };
}
