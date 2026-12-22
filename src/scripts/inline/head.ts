// The first moments of a page: what the stylesheets have to know before anything is drawn, as classes on <html>. Stands
// in the page's head, bundled and minified (data/inline.ts; layouts/Base.astro).
//   js, motion             scripts run; the visitor has not asked for less motion
//   age-ok, gate-…         the 18+ question was answered within the last half hour
//   door-unasked           a page without the door (data-door="none"), opened before the question was answered
//   d3, d3-seen            the 18+ door is drawn in three dimensions; this visitor has seen it before
//   gl-wall                the wall behind the page is drawn by the graphics card
//   lang-in, door-still    just come from the same page in another language
import { bitmapsOk } from '../bitmap';
import { hardwareGL } from '../gpu';
import { saving } from '../line';

const root = document.documentElement;
const has = (name: string) => root.classList.contains(name);
const add = (...names: string[]) => root.classList.add(...names);
/** Moving between pages within half an hour is one visit, as analytics count one. */
const VISIT = 30 * 60 * 1000;

/** The browser's storage can be closed to a page (a private window, strict settings): then nothing is remembered. */
function stored(box: 'localStorage' | 'sessionStorage', key: string, value?: string): string | null {
  try {
    if (value !== undefined) window[box].setItem(key, value);
    return window[box].getItem(key);
  } catch {
    return null;
  }
}
const answered = () => {
  const at = Number(stored('sessionStorage', 'age_ok'));
  return at > 0 && Date.now() - at < VISIT;
};

/** The 18+ question: asked on every visit, not again within one. */
function question() {
  add('js');
  if (answered()) {
    add('age-ok', 'gate-run', 'gate-past');
    stored('sessionStorage', 'age_ok', String(Date.now()));
  }
  if (root.dataset.door !== 'none') return;
  if (!has('age-ok')) unasked();
  add('age-ok', 'gate-run', 'gate-past');
}

/** A document the door links to can be read before the question is answered, but nothing on it leads past the
 *  question: bookings go through the booking page, which asks, and other sites are not opened from it. */
function unasked() {
  add('door-unasked');
  const plain = (e: MouseEvent) => e.type === 'click' && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  const onClick = (e: MouseEvent) => {
    if (!has('door-unasked') || !(e.target instanceof Element)) return;
    if (e.target.closest('[data-door-back]')) {
      let ours = false;
      try { ours = new URL(document.referrer).origin === location.origin; } catch { /* opened directly */ }
      if (plain(e) && ours && history.length > 1) { e.preventDefault(); history.back(); }
      return;
    }
    const el = e.target.closest<HTMLElement>('[data-book], [data-apply], [data-contact], [data-open], a[href]');
    if (!el) return;
    if (el.matches('[data-open]')) { e.preventDefault(); e.stopPropagation(); return; }
    const link = el instanceof HTMLAnchorElement;
    if (link && !el.matches('[data-book], [data-apply], [data-contact]')) {
      if (el.origin !== location.origin) {
        if (!el.closest('main')) { e.preventDefault(); e.stopPropagation(); }
        return;
      }
      if (!/\/booking\/?$/.test(el.pathname)) return;
    }
    if (!plain(e) || e.defaultPrevented) return;
    e.stopPropagation();
    if (link) return;
    e.preventDefault();
    const type = el.dataset.bookType;
    const to = el.matches('[data-book]') ? `../booking/${type ? `?type=${encodeURIComponent(type)}` : ''}` : el.matches('[data-apply]') ? '../careers/#apply' : '../about/#contacts';
    location.href = new URL(to, location.href).href;
  };
  addEventListener('click', onClick, true);
  addEventListener('auxclick', onClick, true);
  // returned to with Back after the question was answered: as open as any other page
  addEventListener('pageshow', (e) => { if (e.persisted && answered()) root.classList.remove('door-unasked'); });
}

/** The home page's entrance plays in full once per visit (styles/global.css, Home hero). */
function entrance() {
  if (!/^\/(ru|en|zh)\/?$/.test(location.pathname)) return;
  if (stored('sessionStorage', 'hl-hero-seen')) add('hero-again');
  stored('sessionStorage', 'hl-hero-seen', '1');
}

/** While one page changes into the next, the glass parts kept in place trade their blur for a plain tint
 *  (styles/global.css, html.vt): Safari pictures the blur as a square past their round edges. */
function pageChange() {
  const done = () => root.classList.remove('vt');
  addEventListener('pageswap', (e) => { if (e.viewTransition) add('vt'); });
  addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) return;
    add('vt');
    e.viewTransition.finished.then(done, done);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) done(); });
}

/** Motion, for those who have not asked for less of it, and only if its script starts in time (scripts/motion.ts):
 *  otherwise, three seconds after the page is free to begin, everything is simply shown. */
function motion() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  add('motion');
  if (hardwareGL() && bitmapsOk()) add('gl-wall');
  if (!has('age-ok') && window.WebGL2RenderingContext && !saving() && !/[?&]door=2d\b/.test(location.search)) add('d3');
  const arm = () => setTimeout(() => { if (!has('motion-ready')) root.classList.remove('motion'); }, 3000);
  if (has('age-ok')) return void arm();
  addEventListener('hotland:gate', arm, { once: true });
  addEventListener('DOMContentLoaded', () => { if (!document.getElementById('gate')) arm(); }, { once: true });
}

/** From the same page in another language (scripts/site.ts notes where the visitor was): it opens at the same place,
 *  and is drawn only once it is there (inline/arrive.ts, at the end of the body). */
function language() {
  const note = stored('sessionStorage', 'hl-lang');
  if (!note) return;
  stored('sessionStorage', 'hl-lang', '');
  try {
    const from = JSON.parse(note) as { t: number; to: string; i: number; f: number };
    if (Date.now() - from.t > 8000 || from.to !== location.pathname) return;
    window.__hlLang = from;
    add('lang-in', 'door-still');
    if (from.i >= 0) {
      const hold = document.createElement('link');
      hold.rel = 'expect';
      hold.href = '#hl-end';
      hold.setAttribute('blocking', 'render');
      document.head.append(hold);
    }
    addEventListener('pagereveal', (e) => { e.viewTransition?.types?.add('lang'); }, { once: true });
  } catch { /* not ours */ }
}

/** The 18+ door in three dimensions: its picture for this shape of window, and, where a graphics card will draw it, its
 *  scene's files, asked for before the page's own scripts are read. */
function door() {
  const data = document.getElementById('door-data')?.textContent;
  if (!data || !has('d3')) return;
  const { frames, files } = JSON.parse(data) as { frames: [upTo: number, lit: string, dark: string][]; files: { full: string[]; small: string[] } | string };
  if (stored('localStorage', 'hl-door-seen')) add('d3-seen');
  const fetchEarly = (href: string, kind: 'picture' | 'texture' | 'script') => {
    const link = document.createElement('link');
    link.rel = kind === 'script' ? 'modulepreload' : 'preload';
    if (kind !== 'script') link.as = 'image';
    if (kind === 'texture') link.crossOrigin = 'anonymous';
    link.href = href;
    link.setAttribute('fetchpriority', 'low');
    document.head.append(link);
  };
  const shape = innerWidth / Math.max(1, innerHeight);
  const [, lit, dark] = frames.find(([upTo]) => shape <= upTo) ?? frames[frames.length - 1];
  if (!has('d3-seen') && !has('door-still')) fetchEarly(dark, 'picture');
  fetchEarly(lit, 'picture');
  // named by the build (tools/build/assets.mjs); in development the scene asks for them itself
  if (typeof files === 'string' || !hardwareGL()) return;
  for (const file of Math.min(innerWidth, innerHeight) < 600 ? files.small : files.full) fetchEarly(file, file.endsWith('.js') ? 'script' : 'texture');
}

question();
entrance();
pageChange();
motion();
language();
door();
