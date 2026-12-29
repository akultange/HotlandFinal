// What stands on the wall: the words and the drawings a crack goes round, and the pictures it goes behind.
import type { Lamp } from './draw';
import type { Box } from './path';

/** The film of a first screen that goes into the wall at its foot: what is behind it would show there. */
const FILMS = '.hv-film, .sp-hero--full .sp-hero-media';
/** What hides the wall: the openings in it with their pictures, the posters on it. */
const COVERS = '.niche, .op-row, .poster-frame, .cc-room, .vcard, main video, main iframe';
/** Where no break is drawn, though one may pass: behind the posters, which come up on the wall; between the residents. */
const RISING = '.poster-frame, .op-row, .cc-room';
/** Pictures nearer each other than this hang as one: the break doesn't show between them. */
const ROW = 64;
/** What is on the wall with the wall showing through it: a crack behind it would cross it. */
const THINGS =
  'main svg, main img, main canvas, main :is(input, textarea, select, button, li, details, .btn, .lnk, .mrow), .ft :is(svg, li, .btn, .ic-btn)';
/** A list is one thing, its rows and the room beside their words; one of pictures is not. */
const LISTS = ':is(main, .ft) :is(ul, ol, dl, .mrows, .mgroup, .bm-tabs, .vs-fact)';
const PICTURES = 'img, canvas, video';
/** Words that are not on the wall. */
const ELSEWHERE = '.sr-only, script, style, template, dialog, noscript, [hidden], details:not([open]) > :not(summary)';

type Offset = [x: number, y: number];

export function standing(): { words: Box[]; covers: Box[]; rising: Box[] } {
  const words: Box[] = [],
    covers: Box[] = [],
    rising: Box[] = [];
  const y = scrollY;

  // What is still to come in stands aside from its place, by a transform: it is taken where it will be.
  const aside = new Map<Element, Offset>();
  const moved = (el: Element | null): Offset => {
    if (!el || el === document.body) return [0, 0];
    const known = aside.get(el);
    if (known) return known;
    const { transform, translate } = getComputedStyle(el);
    const [ox, oy] = moved(el.parentElement);
    const m = transform === 'none' ? null : new DOMMatrixReadOnly(transform);
    const [tx, ty = 0] = translate === 'none' ? [0] : translate.split(' ').map(parseFloat);
    const at: Offset = [ox + (m?.m41 ?? 0) + tx, oy + (m?.m42 ?? 0) + ty];
    aside.set(el, at);
    return at;
  };
  // What is held on the screen while its part of the page goes by stands on all of that part.
  const held = new Map<Element, Element | null>();
  const holder = (el: Element | null): Element | null => {
    if (!el || el === document.body) return null;
    const known = held.get(el);
    if (known !== undefined) return known;
    const h = getComputedStyle(el).position === 'sticky' ? el : holder(el.parentElement);
    held.set(el, h);
    return h;
  };
  const add = (list: Box[], el: Element, r: DOMRect) => {
    if (r.width < 2 || r.height < 2) return;
    const [dx, dy] = list === words || el.matches(RISING) ? moved(el) : [0, 0];
    const box = { l: r.left - dx, t: r.top - dy, r: r.right - dx, b: r.bottom - dy };
    if (box.r < 0 || box.l > innerWidth) return;
    const h = holder(el);
    if (list === covers && !h && el.matches(RISING)) rising.push({ ...box, t: box.t + y, b: box.b + y });
    if (h?.parentElement) {
      const on = h.getBoundingClientRect(),
        run = h.parentElement.getBoundingClientRect();
      box.t = Math.min(box.t, run.top + (box.t - on.top));
      box.b = Math.max(box.b, run.bottom - (on.bottom - box.b));
    }
    list.push({ l: box.l, t: box.t + y, r: box.r, b: box.b + y });
  };

  const hung = new Set(document.querySelectorAll<HTMLElement>(COVERS));
  const over = (el: Element) => {
    for (let p = el.parentElement; p; p = p.parentElement) if (hung.has(p)) return true;
    return false;
  };
  hung.forEach((el) => add(covers, el, el.getBoundingClientRect()));
  document.querySelectorAll(FILMS).forEach((el) => add(words, el, el.getBoundingClientRect()));
  document.querySelectorAll<HTMLElement>(`${THINGS}, ${LISTS}`).forEach((el) => {
    if (hung.has(el) || over(el) || el.closest(ELSEWHERE)) return;
    // the words of a row that holds pictures stand under them
    if (el.matches(`li, ${LISTS}`) && el.querySelector(PICTURES)) return;
    add(words, el, el.getBoundingClientRect());
  });
  // the header, whole: the break comes out from under it
  const bar = document.querySelector('.hdr')?.getBoundingClientRect();
  if (bar) words.push({ l: 0, t: 0, r: innerWidth, b: bar.height - 16 });
  const range = document.createRange();
  for (const part of document.querySelectorAll('main, .ft')) {
    const text = document.createTreeWalker(part, NodeFilter.SHOW_TEXT, (n) =>
      n.nodeValue?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
    );
    while (text.nextNode()) {
      const el = text.currentNode.parentElement;
      if (!el || el.closest(ELSEWHERE)) continue;
      range.selectNodeContents(text.currentNode);
      add(words, el, range.getBoundingClientRect());
    }
  }
  const hanging = [...rising];
  for (const a of hanging)
    for (const b of hanging) {
      const t = Math.max(a.t, b.t),
        foot = Math.min(a.b, b.b);
      if (b.l <= a.r || b.l - a.r > ROW || foot - t < 60) continue;
      rising.push({ l: a.r - 14, t, r: b.l + 14, b: foot });
      covers.push({ l: a.r, t, r: b.l, b: foot });
    }
  return { words, covers, rising };
}

/** Where the logo's light stands in it: the L's stem, a share of the logo's width (data/art-steel.ts, stem). */
const STEM = 252.2 / 544.8;
const stem = (logo: Element) => {
  const r = logo.getBoundingClientRect();
  return { x: r.left + r.width * STEM, top: r.top, height: r.height };
};

/** The break's two ends: under the logo's light at the top of the page (the first screen's film, at its foot; else the
 *  header's), and over the L of the name in the footer. In the film of a door it is the door's corner, where a wall gives
 *  way first. */
export function ends(): { from: Offset; to: Offset } | null {
  const name = document.querySelector('.ftg-name .logo');
  const head = document.querySelector('.hdr .logo');
  if (!name || !head) return null;
  const film = document.querySelector('main .hv, main .sp-hero--full .sp-hero-media');
  const door = film?.matches('.sp-hero-media') ? (innerWidth < 900 ? 0.78 : 0.672) : 0.5;
  const over = stem(head),
    under = stem(name);
  let from: Offset = [over.x, over.top + over.height + 12];
  if (film) {
    const r = film.getBoundingClientRect();
    from = [r.left + r.width * door, r.bottom + scrollY + 2];
  }
  return { from, to: [under.x, under.top + scrollY - under.height * 0.95] };
}

/** A colour as the page has it, `rgb(…)`, in parts of one. */
const parts = (colour: string) =>
  (colour.match(/[\d.]+/g) ?? []).slice(0, 3).map((n) => +n / 255) as [number, number, number];

/** The lamps over the wall (styles/wall.css: .lit, .lamp), as they stand on the page. */
export function lamps(): Lamp[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.lit:not(:has(.lamp)), .lamp')).flatMap((el) => {
    const own = el.matches('.lamp'),
      part = own ? el.closest('.lit')! : el,
      at = part.getBoundingClientRect(),
      s = getComputedStyle(el, own ? null : '::before');
    const [left, top, width, height] = [s.left, s.top, s.width, s.height].map(parseFloat);
    if (!(width > 0 && height > 0)) return [];
    return {
      box: [at.left + scrollX + left, at.top + scrollY + top, width, height],
      tint: [...parts(s.backgroundColor), parseFloat(s.getPropertyValue('--lamp-o')) || 0.95],
    };
  });
}
/** The wall's colour where no lamp falls on it. */
export const dim = () => parts(getComputedStyle(document.documentElement).backgroundColor);
