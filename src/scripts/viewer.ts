// The gallery's viewer (components/GalleryViewer.astro), for the photographs and the films (Gallery.astro). A press on one opens it on
// the whole screen; the arrows, a swipe sideways or a press on either half of the screen cut to the next; Esc, a pull down or the cross
// close it, and the page stands at the picture that was last seen.
import { PHONE } from '../data/screens';
import { modal } from './dialog';
import { silent } from './play';

type Entry = { src: string; srcPhone?: string; poster?: string; posterPhone?: string; cap?: string; alt: string };
type Kind = 'photos' | 'films';

export function viewer(dlg: HTMLDialogElement, data: Record<Kind, Entry[]>) {
  const find = <T extends HTMLElement = HTMLElement>(sel: string) => dlg.querySelector<T>(sel)!;
  const stage = find('.vw-stage'),
    count = find('.vw-n'),
    cap = find('.vw-cap'),
    [name, words] = Array.from(cap.children);
  /** The pictures on the page, in the lists' order. */
  const hung: Record<Kind, HTMLElement[]> = {
    photos: [...document.querySelectorAll<HTMLElement>('[data-view="photos"]')],
    films: [...document.querySelectorAll<HTMLElement>('[data-view="films"]')],
  };
  const upright = matchMedia(PHONE);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { open, close } = modal(dlg, { lock: 'viewing' });
  let kind: Kind = 'photos',
    at = 0;

  function photo({ src, alt }: Entry) {
    const img = new Image();
    img.src = src;
    img.alt = alt;
    img.draggable = false;
    // until it is here, its smaller copy that hangs on the page
    const small = hung.photos[at].querySelector('img');
    if (!img.complete && small?.complete && small.currentSrc) {
      img.style.background = `url("${small.currentSrc}") center / contain no-repeat`;
      img.addEventListener('load', () => img.removeAttribute('style'), { once: true });
    }
    return img;
  }
  function film(one: Entry) {
    const video = silent((upright.matches && one.srcPhone) || one.src);
    video.poster = (upright.matches && one.posterPhone) || one.poster!;
    video.removeAttribute('aria-hidden');
    video.setAttribute('aria-label', one.alt);
    if (still) video.controls = true;
    else void video.play().catch(() => {});
    return video;
  }
  function show(i: number) {
    const list = data[kind];
    at = (i + list.length) % list.length;
    const one = list[at];
    stage.replaceChildren(kind === 'photos' ? photo(one) : film(one));
    count.textContent = `${at + 1} / ${list.length}`;
    cap.hidden = !one.cap;
    name.textContent = one.cap ?? '';
    words.textContent = one.cap ? one.alt : '';
    // the ones beside it come while this one is looked at
    if (kind === 'photos') for (const d of [1, -1]) new Image().src = list[(at + d + list.length) % list.length].src;
  }

  for (const k of ['photos', 'films'] as const)
    hung[k].forEach((one, i) =>
      one.addEventListener('click', () => {
        kind = k;
        dlg.setAttribute('aria-label', dlg.dataset[k === 'photos' ? 'labelPhotos' : 'labelFilms']!);
        show(i);
        open();
      }),
    );
  dlg.addEventListener('close', () => {
    stage.replaceChildren();
    const last = hung[kind][at],
      { top, bottom } = last.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) last.scrollIntoView({ block: 'center', behavior: 'instant' });
    last.focus({ preventScroll: true });
  });
  find('.vw-close').addEventListener('click', close);
  find('.vw-prev').addEventListener('click', () => show(at - 1));
  find('.vw-next').addEventListener('click', () => show(at + 1));
  dlg.addEventListener('keydown', (e) => {
    // a film with its own controls has the focus: the arrows are its own
    if (e.target instanceof HTMLVideoElement) return;
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (way) show(at + way);
  });

  // a finger: sideways to the next, down to close
  let from: { x: number; y: number } | null = null;
  stage.addEventListener('pointerdown', (e) => {
    from = e.target instanceof HTMLVideoElement && e.target.controls ? null : { x: e.clientX, y: e.clientY };
  });
  stage.addEventListener('pointerup', (e) => {
    if (!from) return;
    const x = e.clientX - from.x,
      y = e.clientY - from.y;
    from = null;
    if (Math.abs(x) > 46 && Math.abs(x) > Math.abs(y)) show(at + (x < 0 ? 1 : -1));
    else if (y > 90) close();
    else if (Math.hypot(x, y) < 8) show(at + (e.clientX < innerWidth / 2 ? -1 : 1));
  });
}
