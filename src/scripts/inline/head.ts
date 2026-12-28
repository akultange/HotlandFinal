// The first moments of a page: what the stylesheets have to know before anything is drawn, as classes on <html>. Stands
// in the page's head, bundled and minified (data/inline.ts; layouts/Base.astro).
//   js, motion             scripts run; the visitor has not asked for less motion
//   loading                the preloader stands before the page (components/Preloader.astro)
//   page-on                the page is given over: its entrance runs; page-new: the preloader has just opened on it
//   age-ok                 the 18+ question is answered, on this visit or an earlier one (scripts/age-kept.ts)
//   door-unasked           a page that doesn't ask (data-door="none"), opened before the question was answered
//   lang-in                just come from the same page in another language
import { answered, keep } from '../age-kept';
import { around, plain } from '../click';
import { fetchFirst } from '../first';

const root = document.documentElement;
const has = (name: string) => root.classList.contains(name);
const add = (...names: string[]) => root.classList.add(...names);

/** The browser's storage can be closed to a page (a private window, strict settings): then nothing is remembered. */
function stored(box: 'localStorage' | 'sessionStorage', key: string, value?: string): string | null {
  try {
    if (value !== undefined) window[box].setItem(key, value);
    return window[box].getItem(key);
  } catch {
    return null;
  }
}

/** The 18+ question: asked over the page (scripts/age.ts) until it is answered, and then not again. */
function question() {
  add('js');
  if (answered()) {
    add('age-ok');
    keep();
  } else if (root.dataset.door === 'none') {
    unasked();
    add('age-ok');
  }
}

/** A document (the privacy policy and those beside it) can be read before the question is answered, but nothing on it leads past the
 *  question: bookings go through the booking page, which asks, and other sites are not opened from it. */
function unasked() {
  add('door-unasked');
  const pressed = (e: MouseEvent) => e.type === 'click' && plain(e);
  const onClick = (e: MouseEvent) => {
    if (!has('door-unasked')) return;
    if (around(e, '[data-door-back]')) {
      let ours = false;
      try {
        ours = new URL(document.referrer).origin === location.origin;
      } catch {
        /* opened directly */
      }
      if (pressed(e) && ours && history.length > 1) {
        e.preventDefault();
        history.back();
      }
      return;
    }
    const el = around(e, '[data-contact], [data-open], a[href]');
    if (el instanceof HTMLAnchorElement) {
      // another site: only from the document's own text; a booking: on its page, not in the window over this one
      const elsewhere = el.origin !== location.origin;
      if (elsewhere && !el.closest('main')) e.preventDefault();
      if (elsewhere ? !el.closest('main') : pressed(e) && /\/booking\/?$/.test(el.pathname)) e.stopPropagation();
    } else if (el && (el.matches('[data-open]') || pressed(e))) {
      e.preventDefault();
      e.stopPropagation();
      if (el.matches('[data-contact]')) location.href = new URL('../about/#contacts', location.href).href;
    }
  };
  addEventListener('click', onClick, true);
  addEventListener('auxclick', onClick, true);
  // returned to with Back after the question was answered: as open as any other page
  addEventListener('pageshow', (e) => {
    if (e.persisted && answered()) root.classList.remove('door-unasked');
  });
}

/** The home page's entrance plays in full once per visit (styles/hero.css). */
function entrance() {
  if (!/\/(ru|en|zh)\/?$/.test(location.pathname)) return;
  if (stored('sessionStorage', 'hl-hero-seen')) add('hero-again');
  stored('sessionStorage', 'hl-hero-seen', '1');
}

/** Motion, for those who have not asked for less of it, and only if its script starts in time (scripts/motion.ts):
 *  otherwise, three seconds after the page is free to begin, everything is simply shown. */
function motion() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  add('motion');
  const arm = () =>
    setTimeout(() => {
      if (!has('motion-ready')) root.classList.remove('motion');
    }, 3000);
  if (has('loading')) addEventListener('hotland:open', arm, { once: true });
  else arm();
}

/** The preloader: once a visit, on the page the visit begins with. Not on a document, not for a guest who comes from another of the
 *  club's pages or has asked for less motion. Should its script not have led in by then, after ten seconds the page is simply there. */
function preloader() {
  let inside = false;
  try {
    inside = new URL(document.referrer).origin === location.origin;
  } catch {
    /* opened directly */
  }
  const seen = stored('sessionStorage', 'hl-in') || stored('sessionStorage', 'age_ok');
  stored('sessionStorage', 'hl-in', '1');
  const less = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (seen || inside || less || root.dataset.door === 'none') return void add('page-on');
  add('loading');
  setTimeout(() => {
    if (has('page-on')) return;
    add('page-on');
    root.classList.remove('loading');
    dispatchEvent(new Event('hotland:open'));
  }, 10_000);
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
    add('lang-in');
    if (from.i >= 0) {
      const hold = document.createElement('link');
      hold.rel = 'expect';
      hold.href = '#hl-end';
      hold.setAttribute('blocking', 'render');
      document.head.append(hold);
    }
    addEventListener(
      'pagereveal',
      (e) => {
        e.viewTransition?.types?.add('lang');
      },
      { once: true },
    );
  } catch {
    /* not ours */
  }
}

preloader();
question();
entrance();
motion();
language();
fetchFirst(has('loading') ? 'loader' : 'page');
