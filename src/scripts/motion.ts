// Motion: headlines rise out of a mask and the rest follows, the light comes on in the pictures, the
// header tucks away on the way down, and the page scrolls smoothly with a mouse or trackpad. The page is complete
// without this file.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { doorShut, onceOpen, setUp } from './door';
import { idle } from './idle';
import { follow } from './place';
import { SplitText } from 'gsap/SplitText';
import type Lenis from 'lenis'; // fetched only where it is used: Start, below

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

const root = document.documentElement;
root.classList.add('motion-ready');
const motion = root.classList.contains('motion');
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Arriving from another language at the same place: what is on screen is simply there, with no entrance. */
const arriving = root.classList.contains('lang-in');

/** What rises into view: the list in motion.css, handed over by astro.config.ts. */
declare const __RISE__: string;
const RISE = __RISE__;
/** Pictures whose light comes on as they arrive, and posters (motion.css). */
const FRAMES = '.niche, .poster-frame';
/** Parts with an entrance of their own, or none. (The two :not(…) in motion.css end with the same list.) */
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

/** The web fonts, without waiting long: headlines are split into lines, which needs the real font. */
const fontsReady = () => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]);

/* ---------- Scroll reveals ----------
   .is-in starts an element's entrance (motion.css). Finding what to watch is done while the 18+ door still
   stands; the returned function starts the watching, once it opens. */
function reveals(): () => void {
  const targets = Array.from(document.querySelectorAll<HTMLElement>(`${RISE}, ${FRAMES}`)).filter(
    (el) => !el.closest(OWN),
  );
  // Whatever arrives together enters one after another: top to bottom, then left to right.
  const order = (a: HTMLElement, b: HTMLElement) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    return Math.abs(ra.top - rb.top) > 8 ? ra.top - rb.top : ra.left - rb.left;
  };
  // A picture waits fully clipped, and a clipped element never counts as visible: it is watched through its box.
  const watched = new Map<Element, HTMLElement[]>();
  targets.forEach((el) => {
    let box = el.matches(FRAMES) ? el.parentElement : null;
    while (box && getComputedStyle(box).display === 'contents') box = box.parentElement;
    const watch = box || el;
    watched.set(watch, [...(watched.get(watch) || []), el]);
  });
  let first = true; // the first screen waits a moment for its headline
  const seen: IntersectionObserverCallback = (entries, by) => {
    const now = entries
      .filter((e) => e.isIntersecting)
      .flatMap((e) => {
        by.unobserve(e.target);
        return watched.get(e.target) || [];
      });
    if (!now.length) return;
    const base = first && scrollY < 4 ? 0.25 : 0;
    if (first && arriving) {
      first = false;
      now.forEach((el) => el.classList.add('is-in', 'is-now'));
      return;
    }
    first = false;
    now.sort(order).forEach((el, i) => {
      el.style.setProperty('--d', `${base + Math.min(i, 8) * 0.08}s`);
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
    for (
      let el = e.target instanceof Element ? e.target.closest<HTMLElement>(RISE) : null;
      el;
      el = el.parentElement?.closest<HTMLElement>(RISE) ?? null
    ) {
      if (!el.classList.contains('is-in') && !el.closest(OWN)) el.classList.add('is-in', 'is-now');
    }
  });
  return () => watched.forEach((_, el) => (inRow(el) ? peek : io).observe(el));
}

/* ---------- Headlines rise out of a mask ---------- */
// SplitText collapses white space, no-break spaces included: only ordinary white space is collapsed here
const KEEP_NBSP = { reduceWhiteSpace: false, prepareText: (t: string) => t.replace(/[ \t\n\r\f\v]+/g, ' ') };
function headlines(ahead: boolean) {
  // Splitting measures every line, so the headings near the first screen are split at once and the rest as they come
  // near, or in the page's idle moments.
  const later: HTMLElement[] = [];
  document.querySelectorAll<HTMLElement>('.t-xl, .t-l').forEach((h) => {
    if (h.closest(OWN)) return;
    if (h.getBoundingClientRect().top < innerHeight * 1.5) whenShown(h, () => headline(h));
    else later.push(h);
  });
  if (!later.length) return;
  const done = new Set<HTMLElement>();
  const now = (h: HTMLElement) => {
    if (done.has(h)) return;
    done.add(h);
    near.unobserve(h);
    whenShown(h, () => safely(() => headline(h)));
  };
  const near = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && now(e.target as HTMLElement)), {
    rootMargin: '100% 0px',
  });
  later.forEach((h) => near.observe(h));
  const most = ahead ? 1200 : 4000;
  const step = (moment?: IdleDeadline) => {
    let n = 0;
    while (
      later.length &&
      (moment ? moment.timeRemaining() > (ahead ? 6 : 12) || (moment.didTimeout && n < 1) : n < 1)
    ) {
      now(later.shift()!);
      n++;
    }
    if (later.length) idle(step, most);
  };
  if (ahead) idle(step, most);
  else setTimeout(() => idle(step, most), 2200);
}
// A heading out of sight would be measured at no width at all: it is split when it first shows.
function whenShown(el: HTMLElement, run: () => void) {
  if (el.getClientRects().length) return run();
  const ro = new ResizeObserver(() => {
    if (!el.getClientRects().length) return;
    ro.disconnect();
    run();
  });
  ro.observe(el);
}
/** A split heading keeps its words as one label for screen readers; other elements may not carry a label. */
const ariaOf = (el: HTMLElement) => (/^H[1-6]$/.test(el.tagName) ? 'auto' : 'none') as 'auto' | 'none';
function headline(h: HTMLElement) {
  if (arriving && h.getBoundingClientRect().top < innerHeight) {
    h.classList.add('split');
    return;
  }
  SplitText.create(h, {
    ...KEEP_NBSP,
    aria: ariaOf(h),
    type: 'lines',
    mask: 'lines',
    linesClass: 'sl',
    autoSplit: true,
    onSplit(self) {
      h.classList.add('split', 'split-l');
      return gsap.from(self.lines, {
        yPercent: 160,
        duration: 1.25,
        ease: 'expo.out',
        stagger: 0.1,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true },
      });
    },
  });
}

/* ---------- Smooth scrolling, with a mouse or trackpad ---------- */
function smooth(L: typeof Lenis) {
  const lenis = new L({ lerp: 0.12, anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true });
  // for the parts that move the page themselves (place.ts)
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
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
  // Arriving from another language: whatever is on screen plays its entrance in the blink of an eye.
  if (arriving) {
    gsap.globalTimeline.timeScale(40);
    setTimeout(() => {
      gsap.globalTimeline.timeScale(1);
      root.classList.remove('lang-in');
    }, 1600);
  }
  setUp(() => {
    if (mouse)
      import('lenis').then(
        ({ default: L }) => safely(() => smooth(L)),
        (err) => console.error(err),
      );
    safely(header);
  });
  // While the 18+ door stands, everything is set up behind it with GSAP's clock held: opening it is one cheap step.
  const shut = doorShut();
  if (shut) gsap.globalTimeline.pause();
  let watch: (() => void) | null = null;
  // Each part is a task of its own, so the page can answer a tap in between.
  const pause = () => new Promise<void>((r) => setTimeout(r, 0));
  fontsReady().then(async () => {
    setUp(() => safely(() => headlines(shut)));
    await pause();
    setUp(() =>
      safely(() => {
        watch = reveals();
      }),
    );
    await pause();
    setUp(() => {
      ScrollTrigger.refresh();
      if (!doorShut()) watch?.();
    });
  });
  onceOpen(() => {
    gsap.globalTimeline.resume();
    watch?.();
  });
}
