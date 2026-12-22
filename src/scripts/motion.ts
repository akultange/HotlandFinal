// Motion: headlines rise out of a mask and the rest follows, pictures' lights come on, the wall's needle grows, the
// header tucks away on the way down, and the page scrolls smoothly with a mouse or trackpad. The page is complete
// without this file.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { follow, pageY } from './place';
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

/** What rises into view: the list in global.css (Motion), handed over by astro.config.mjs. */
declare const __RISE__: string;
const RISE = __RISE__;
/** Pictures whose light comes on as they arrive (global.css, Motion). */
const FRAMES = '.photo, .ptitle-media, .poster-frame, .ab-entry-ph, .pty-stage';
/** The dark that slides down off a picture as its light comes on (.rv-shade), taken away once it is lit. */
function shade(el: HTMLElement, delay: number) {
  const i = document.createElement('i');
  i.className = 'rv-shade';
  i.setAttribute('aria-hidden', 'true');
  i.style.setProperty('--rd', `${delay.toFixed(2)}s`);
  el.appendChild(i);
  setTimeout(() => i.remove(), (delay + 1.6) * 1000);
}
/** Parts with an entrance of their own, or none. (The two :not(…) in global.css, Motion, end with the same list.) */
const OWN = '.hero, .gate, .mnav, dialog, .pty-words';

/** Run one part; if it fails, show the page as it is rather than leave anything hidden. */
function safely(part: () => void) {
  try {
    part();
  } catch (err) {
    root.classList.remove('motion');
    console.error(err);
  }
}

/** After the 18+ question, or right away if it has been answered. */
function afterGate(fn: () => void) {
  const gate = document.getElementById('gate');
  if (!gate || root.classList.contains('age-ok') || gate.classList.contains('out')) fn();
  else addEventListener('hotland:gate', fn, { once: true });
}

/** The web fonts, without waiting long: headlines are split into lines, which needs the real font. */
const fontsReady = () =>
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 900))]);

/* ---------- Scroll reveals ----------
   .is-in starts an element's entrance (global.css, Motion). Finding what to watch is done while the 18+ door still
   stands; the returned function starts the watching, once it opens. */
function reveals(): () => void {
  const targets = Array.from(document.querySelectorAll<HTMLElement>(`${RISE}, ${FRAMES}`)).filter((el) => !el.closest(OWN));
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
      const now = entries.filter((e) => e.isIntersecting).flatMap((e) => {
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
      // every position is read before anything is changed, so the page's style is worked out once
      const sorted = now.sort(order);
      const lit = sorted.map((el) => el.matches(FRAMES) && getComputedStyle(el).position !== 'static');
      sorted.forEach((el, i) => {
        const d = base + Math.min(i, 8) * 0.08;
        el.style.setProperty('--d', `${d}s`);
        el.classList.add('is-in');
        if (lit[i]) shade(el, d * 0.6);
      });
  };
  const io = new IntersectionObserver(seen, { threshold: 0.12 });
  // In a row swiped sideways the next item only peeks in, by less than that 12%: there, any part of it counts.
  const peek = new IntersectionObserver(seen, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  const sideways = new Map<Element, boolean>();
  const inRow = (el: Element) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      let row = sideways.get(p);
      if (row === undefined) { row = p.scrollWidth > p.clientWidth + 40 && /auto|scroll/.test(getComputedStyle(p).overflowX); sideways.set(p, row); }
      if (row) return true;
    }
    return false;
  };
  // Whatever takes the keyboard's focus is simply there, at once.
  document.addEventListener('focusin', (e) => {
    for (let el = e.target instanceof Element ? e.target.closest<HTMLElement>(RISE) : null; el; el = el.parentElement?.closest<HTMLElement>(RISE) ?? null) {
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
  const near = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && now(e.target as HTMLElement)), { rootMargin: '100% 0px' });
  later.forEach((h) => near.observe(h));
  const idle = (fn: (d?: IdleDeadline) => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: ahead ? 1200 : 4000 }) : setTimeout(fn, 60));
  const step = (d?: IdleDeadline) => {
    let n = 0;
    while (later.length && (d ? d.timeRemaining() > (ahead ? 6 : 12) || (d.didTimeout && n < 1) : n < 1)) { now(later.shift()!); n++; }
    if (later.length) idle(step);
  };
  if (ahead) idle(step);
  else setTimeout(() => idle(step), 2200);
}
// A heading out of sight would be measured at no width at all: it is split when it first shows.
function whenShown(el: HTMLElement, run: () => void) {
  if (el.getClientRects().length) return run();
  if (!('ResizeObserver' in window)) return run();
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
  if (arriving && h.getBoundingClientRect().top < innerHeight) { h.classList.add('split'); return; }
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

/* ---------- Depth: on a wide screen a page's own picture drifts inside its frame ---------- */
function depth() {
  gsap.matchMedia().add('(min-width: 900px)', () => {
    const frames = Array.from(document.querySelectorAll<HTMLElement>('.ptitle-media'));
    frames.forEach((frame) => {
      const img = frame.querySelector('img');
      if (!img) return;
      frame.classList.add('px');
      gsap.fromTo(
        img,
        { '--py': '-7%' },
        { '--py': '7%', ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } },
      );
    });
    return () => frames.forEach((f) => f.classList.remove('px'));
  });
}

/* ---------- The mark on the wall between two sections (WallMark.astro) ---------- */
function wallMarks() {
  // The needle grows from its middle (--n), the two hairlines draw out from it (--k), a highlight rides along (--g).
  document.querySelectorAll<HTMLElement>('[data-wmark]').forEach((el) => {
    gsap.fromTo(el, { '--n': 0 }, { '--n': 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 80%', scrub: 0.4 } });
    gsap.fromTo(el, { '--k': 0 }, { '--k': 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 50%', scrub: 0.5 } });
    gsap.fromTo(el, { '--g': 0.04 }, { '--g': 0.96, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: true } });
  });
}

/* ---------- Smooth scrolling ----------
   With a mouse or trackpad everywhere, and with a finger on pages that ask for it (heavyScroll, Base.astro): there
   the page follows the finger exactly and glides on more calmly than a phone's own throw, so one flick is one
   screen. */
function smooth(L: typeof Lenis, touch = false) {
  const EXP = 1.6;
  const lenis = new L({ lerp: 0.12, anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true,
    ...(touch ? { syncTouch: true, syncTouchLerp: 0.055, touchInertiaExponent: EXP } : {}) });
  if (touch) {
    // The throw is the finger's speed in pixels a frame to a power: on a screen faster than 60 frames a second those
    // pixels are fewer, so the power is raised to throw as far.
    let n = 0, t0 = 0;
    const count = (t: number) => {
      if (!n) t0 = t;
      if (++n < 32) { requestAnimationFrame(count); return; }
      const dt = (t - t0) / 31;
      if (dt > 4 && dt < 13) lenis.options.touchInertiaExponent = (EXP * Math.log(33)) / Math.log(33 * (dt / (1000 / 60)));
    };
    requestAnimationFrame(count);
  }
  // for the parts that move the page themselves: GalleryDepth.astro, place.ts
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  const gate = document.getElementById('gate');
  if (gate && !root.classList.contains('age-ok') && !gate.classList.contains('out')) {
    lenis.stop();
    addEventListener('hotland:gate', () => lenis.start(), { once: true });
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
  const measure = () => { from = hero ? Math.max(160, hero.offsetTop + hero.offsetHeight - hdr.offsetHeight) : 160; };
  measure();
  addEventListener('resize', measure);
  addEventListener('load', measure);
  const show = () => root.classList.remove('hdr-hide');
  // The reading line along the header's edge is a scroll-driven animation (nav.css), except in Safari, where that
  // animation can bring the page down on a phone: there it is drawn here.
  const drawn = typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()') && CSS.supports('font: -apple-system-body');
  let reach = 1;
  let read = '';
  const span = () => { reach = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
  const line = (at: number) => {
    const r = Math.min(1, Math.max(0, at / reach)).toFixed(4);
    if (r !== read) { read = r; hdr.style.setProperty('--read', r); }
  };
  if (drawn) {
    span();
    line(pageY());
    addEventListener('resize', () => { span(); line(pageY()); });
    addEventListener('load', () => { span(); line(pageY()); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { span(); line(pageY()); }).observe(document.body);
  }
  const update = (at: number) => {
    if (drawn) line(at);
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
    setTimeout(() => { gsap.globalTimeline.timeScale(1); root.classList.remove('lang-in'); }, 1600);
  }
  const heavy = !mouse && document.body.dataset.scroll === 'heavy';
  if (mouse || heavy) import('lenis').then(({ default: L }) => safely(() => smooth(L, heavy)), (err) => console.error(err));
  safely(header);
  // Each part of the set-up is a task of its own, so the page can answer a tap in between.
  const pause = () => new Promise<void>((r) => setTimeout(r, 0));
  // While the 18+ door stands, everything is set up behind it with GSAP's clock held, so that opening is one cheap
  // step.
  const door = document.getElementById('gate');
  const shut = !!door && !root.classList.contains('age-ok') && !door.classList.contains('out');
  if (shut) gsap.globalTimeline.pause();
  let watch: (() => void) | null = null;
  let opened = !shut;
  fontsReady().then(async () => {
    safely(() => headlines(shut));
    await pause();
    safely(() => { watch = reveals(); });
    await pause();
    safely(depth);
    safely(wallMarks);
    ScrollTrigger.refresh();
    if (opened) watch?.();
  });
  afterGate(() => {
    opened = true;
    gsap.globalTimeline.resume();
    watch?.();
  });
}
