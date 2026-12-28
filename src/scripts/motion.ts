// Motion: titles are struck on, pictures hatched in, words follow (motion.css); the header tucks away on the way down; and the page
// scrolls smoothly with a mouse or trackpad. The page is complete without this file.
import { doorShut, onceOpen, setUp } from './door';
import { follow } from './place';
import type Lenis from 'lenis'; // fetched only where it is used: Start, below

const root = document.documentElement;
root.classList.add('motion-ready');
const motion = root.classList.contains('motion');
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Arriving from another language at the same place: what is on screen is simply there, with no entrance. */
const arriving = root.classList.contains('lang-in');

/** What comes in with a rise: the list in motion.css, handed over by astro.config.ts. */
declare const __RISE__: string;
/** Titles, struck on; pictures, hatched in. */
const STRUCK = '.t-xl, .t-l, .struck';
const INKED = '.photo, .panel, .inked';
const RISE = `${__RISE__}, ${STRUCK}`;
/** Parts with an entrance of their own, or none. (Every :not(…) in motion.css ends with the same list.) */
const OWN = '.hero, .gate, .mnav, dialog';

/** Run one part; if it fails, show the page as it is rather than leave anything hidden. */
function safely(part: () => void) {
  try {
    part();
  } catch (err) {
    root.classList.remove('motion');
    console.error(err);
  }
}

/* ---------- Entrances ----------
   .is-in starts an element's entrance (motion.css). Finding what to watch is done while the 18+ question still
   stands; the returned function starts the watching, once it is answered. */
function reveals(): () => void {
  const targets = Array.from(document.querySelectorAll<HTMLElement>(`${RISE}, ${INKED}`)).filter(
    (el) => !el.closest(OWN),
  );
  // Whatever arrives together enters one after another: top to bottom, then left to right.
  const order = (a: HTMLElement, b: HTMLElement) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    return Math.abs(ra.top - rb.top) > 8 ? ra.top - rb.top : ra.left - rb.left;
  };
  let first = true; // the first screen waits a moment for its headline
  const seen: IntersectionObserverCallback = (entries, by) => {
    const now = entries
      .filter((e) => e.isIntersecting)
      .map((e) => {
        by.unobserve(e.target);
        return e.target as HTMLElement;
      });
    if (!now.length) return;
    const base = first && scrollY < 4 ? 0.12 : 0;
    if (first && arriving) {
      first = false;
      now.forEach((el) => el.classList.add('is-in', 'is-now'));
      return;
    }
    first = false;
    // every position is read before anything is changed, so the page's style is worked out once
    now.sort(order).forEach((el, i) => {
      el.style.setProperty('--d', `${(base + Math.min(i, 8) * 0.06).toFixed(2)}s`);
      if (el.matches(INKED)) {
        el.classList.add('is-inking');
        el.addEventListener('animationend', (e) => {
          if (e.target === el) el.classList.remove('is-inking');
        });
        setTimeout(() => el.classList.remove('is-inking'), 2600);
      }
      el.classList.add('is-in');
    });
  };
  const io = new IntersectionObserver(seen, { threshold: 0.12 });
  // In a row swiped sideways the next item only peeks in, by less than that 12%: there, any part of it counts.
  const peek = new IntersectionObserver(seen, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  const sideways = new Map<Element, boolean>();
  const inRow = (el: Element) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      let row = sideways.get(p);
      if (row === undefined) {
        row = p.scrollWidth > p.clientWidth + 40 && /auto|scroll/.test(getComputedStyle(p).overflowX);
        sideways.set(p, row);
      }
      if (row) return true;
    }
    return false;
  };
  // Whatever takes the keyboard's focus is simply there, at once.
  document.addEventListener('focusin', (e) => {
    const all = `${RISE}, ${INKED}`;
    for (
      let el = e.target instanceof Element ? e.target.closest<HTMLElement>(all) : null;
      el;
      el = el.parentElement?.closest<HTMLElement>(all) ?? null
    ) {
      if (!el.classList.contains('is-in') && !el.closest(OWN)) el.classList.add('is-in', 'is-now');
    }
  });
  // a picture taller than eight screens' worth would never show 12% of itself: any part of a tall one counts
  return () =>
    targets.forEach((el) => (inRow(el) || el.offsetHeight > innerHeight * 4 ? peek : io).observe(el));
}

/* ---------- Smooth scrolling ----------
   With a mouse or trackpad everywhere, and with a finger on pages that ask for it (heavyScroll, Base.astro): there
   the page follows the finger exactly and glides on more calmly than a phone's own throw, so one flick is one
   screen. */
function smooth(L: typeof Lenis, touch = false) {
  const EXP = 1.6;
  const lenis = new L({
    lerp: 0.12,
    anchors: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
    ...(touch ? { syncTouch: true, syncTouchLerp: 0.055, touchInertiaExponent: EXP } : {}),
  });
  if (touch) {
    // The throw is the finger's speed in pixels a frame to a power: on a screen faster than 60 frames a second those
    // pixels are fewer, so the power is raised to throw as far.
    let n = 0,
      t0 = 0;
    const count = (t: number) => {
      if (!n) t0 = t;
      if (++n < 32) {
        requestAnimationFrame(count);
        return;
      }
      const dt = (t - t0) / 31;
      if (dt > 4 && dt < 13)
        lenis.options.touchInertiaExponent = (EXP * Math.log(33)) / Math.log(33 * (dt / (1000 / 60)));
    };
    requestAnimationFrame(count);
  }
  // for the parts that move the page themselves (place.ts)
  window.__lenis = lenis;
  const raf = (t: number) => {
    lenis.raf(t);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
  if (doorShut()) {
    lenis.stop();
    onceOpen(() => lenis.start());
  }
  addEventListener('menu:toggle', (e) => ((e as CustomEvent<boolean>).detail ? lenis.stop() : lenis.start()));
}

/* ---------- Header: tucks away on the way down, comes back on the way up ----------
   Over the home page's hero it stays: the hero's logo flies up into it (Hero.astro). */
function header() {
  const hdr = document.getElementById('hdr');
  if (!hdr) return;
  let last = scrollY;
  let menuOpen = false;
  const hero = document.querySelector<HTMLElement>('.hero');
  let from = 160;
  const measure = () => {
    from = hero ? Math.max(160, hero.offsetTop + hero.offsetHeight - hdr.offsetHeight) : 160;
  };
  measure();
  addEventListener('resize', measure);
  addEventListener('load', measure);
  const show = () => root.classList.remove('hdr-hide');
  const update = (at: number) => {
    const y = Math.max(0, at);
    if (Math.abs(y - last) < 8) return;
    const away = y > last && y > from && !menuOpen;
    root.classList.toggle('hdr-hide', away && !hdr.querySelector(':focus-visible'));
    last = y;
  };
  follow(update);
  addEventListener('menu:toggle', (e) => {
    menuOpen = (e as CustomEvent<boolean>).detail;
    if (menuOpen) show();
  });
  hdr.addEventListener('focusin', show);
}

/* ---------- Start ---------- */
if (motion) {
  if (arriving) setTimeout(() => root.classList.remove('lang-in'), 1600);
  const heavy = !mouse && document.body.dataset.scroll === 'heavy';
  setUp(() => {
    if (mouse || heavy)
      import('lenis').then(
        ({ default: L }) => safely(() => smooth(L, heavy)),
        (err) => console.error(err),
      );
    safely(header);
  });
  let watch: (() => void) | null = null;
  setUp(() =>
    safely(() => {
      watch = reveals();
    }),
  );
  onceOpen(() => watch?.());
}
