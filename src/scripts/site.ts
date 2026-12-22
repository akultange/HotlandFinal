// Small site-wide behaviours, loaded on every page.
import { saving } from './line';
import { track, linkEvent } from './track';

// ---------- Counting ----------
// The page view, and every tap on a booking, call, messenger or directions link.
track('view');
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  const name = a && linkEvent(a);
  if (name) track(name);
}, { capture: true });

// ---------- Links to a part of the same page ----------
// One that is far is gone to at once, not scrolled to across the whole page.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
  // A link that opens a window where you are is no jump: Вакансии's «Заполнить анкету» and its roles, #apply, open
  // the application (Apply.astro).
  if (!a || a.hasAttribute('data-apply')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.hash.length < 2) return;
  let target: Element | null = null;
  try {
    target = document.querySelector(decodeURIComponent(url.hash));
  } catch {
    return;
  }
  if (!target || Math.abs(target.getBoundingClientRect().top) < innerHeight * 3) return;
  e.stopPropagation();
  const html = document.documentElement;
  const was = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  requestAnimationFrame(() => requestAnimationFrame(() => { html.style.scrollBehavior = was; }));
}, { capture: true });

// ---------- WhatsApp links open with a ready message ----------
const hello = document.body.dataset.waHello;
if (hello) {
  const context = document.body.dataset.waContext;
  const text = context ? `${hello}: ${context}` : `${hello}.`;
  const greet = (a: HTMLAnchorElement) => {
    if (!a.href.includes('wa.me/') || a.hasAttribute('data-fallback-wa') || a.href.includes('text=')) return;
    a.href += (a.href.includes('?') ? '&' : '?') + 'text=' + encodeURIComponent(text);
  };
  document.querySelectorAll<HTMLAnchorElement>('a[href*="wa.me/"]').forEach(greet);
  // a built page keeps the number out of the link until someone reaches for it, and then calls this:
  // tools/build/guard.mjs
  window.__hlWa = greet;
}

// ---------- Events that have passed disappear from lists; an event page that has passed says so ----------
const today = new Date();
const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
document.querySelectorAll<HTMLElement>('[data-event-date]').forEach((el) => {
  if ((el.dataset.eventDate || '') < iso) el.hidden = true;
});
document.querySelectorAll<HTMLElement>('[data-events]').forEach((list) => {
  const any = list.querySelector('[data-event-date]:not([hidden])');
  const empty = list.parentElement?.querySelector<HTMLElement>('[data-events-empty]');
  if (!any && empty) { list.hidden = true; empty.hidden = false; }
});

// ---------- Films ----------
// Those marked data-autoplay play, muted, while they are on screen.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!still && 'IntersectionObserver' in window) {
  const onScreen = new Set<HTMLVideoElement>();
  let refused = false;
  const go = (v: HTMLVideoElement) => v.play()
    .then(() => { refused = false; })
    .catch((err: DOMException) => { if (err?.name === 'NotAllowedError') refused = true; });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = (e.target as HTMLElement).querySelector<HTMLVideoElement>('video[data-autoplay]') || (e.target as HTMLVideoElement);
      if (e.isIntersecting) { onScreen.add(v); go(v); }
      else { onScreen.delete(v); v.pause(); }
    });
  }, { threshold: 0.3 });
  const retry = () => { if (refused) onScreen.forEach((v) => { if (v.paused) go(v); }); };
  addEventListener('touchend', retry, { passive: true });
  addEventListener('click', retry);
  // watch the frame around the film: frames are clipped while they wait to be revealed
  document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((v) => io.observe(v.closest('.fig, .ptitle-media') || v));
}
if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const filmIn = (frame: HTMLElement) => {
    let film = frame.querySelector<HTMLVideoElement>('video.loop');
    if (!film) {
      film = document.createElement('video');
      film.className = 'loop';
      film.muted = true;
      film.loop = true;
      film.playsInline = true;
      film.preload = 'auto';
      film.setAttribute('aria-hidden', 'true');
      film.src = frame.dataset.loop!;
      frame.append(film);
    }
    return film;
  };
  const play = (frame: HTMLElement) => filmIn(frame).play().then(() => frame.classList.add('looping')).catch(() => {});
  const pause = (frame: HTMLElement) => {
    frame.classList.remove('looping');
    frame.querySelector<HTMLVideoElement>('video.loop')?.pause();
  };
  const auto = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? play : pause)(e.target as HTMLElement)), { threshold: 0.3 })
    : null;
  document.querySelectorAll<HTMLElement>('[data-loop]').forEach((frame) => {
    if (auto && frame.hasAttribute('data-autoloop')) return auto.observe(frame);
    const host = frame.closest<HTMLElement>('a, .fig') || frame;
    host.addEventListener('pointerenter', () => play(frame));
    host.addEventListener('pointerleave', () => pause(frame));
  });
}

// ---------- Arriving at a part of a page (/ru/#models: the way back from the gallery) ----------
// It is kept in place while what stands above it loads.
(() => {
  let aim: HTMLElement | null = null;
  try { aim = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch { aim = null; }
  if (!aim || !('ResizeObserver' in window)) return;
  const target = aim;
  let held = true;
  const keep = () => { if (held) target.scrollIntoView({ block: 'start', behavior: 'instant' }); };
  const ro = new ResizeObserver(keep);
  ro.observe(document.body);
  const release = () => {
    if (!held) return;
    held = false;
    ro.disconnect();
  };
  for (const t of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) addEventListener(t, release, { once: true, passive: true });
  addEventListener('load', () => { keep(); setTimeout(release, 1600); }, { once: true });
  setTimeout(release, 6000);
})();

// ---------- Films over photographs, on a touch screen ----------
// There is no pointer to start them: the one most in view plays.
if (!still && !saving() && !matchMedia('(hover: hover) and (pointer: fine)').matches && 'IntersectionObserver' in window) {
  const DOCK = 90; // the call/book bar along the bottom of the screen
  const frames = [...document.querySelectorAll<HTMLElement>('[data-loop]')];
  let current: HTMLElement | null = null;
  let refused = false; // the phone would not start a film without a touch (iPhone in Low Power Mode)
  const filmOf = (frame: HTMLElement) => {
    let film = frame.querySelector<HTMLVideoElement>('video.loop');
    if (!film) {
      film = document.createElement('video');
      film.className = 'loop';
      // muted and inline both as properties and as attributes: Safari on the iPhone checks the attributes
      film.muted = true;
      film.defaultMuted = true;
      film.setAttribute('muted', '');
      film.loop = true;
      film.playsInline = true;
      film.setAttribute('playsinline', '');
      film.setAttribute('webkit-playsinline', '');
      film.preload = 'auto';
      film.setAttribute('aria-hidden', 'true');
      film.src = frame.dataset.loop!;
      frame.append(film);
    }
    return film;
  };
  const start = (frame: HTMLElement) => {
    const film = filmOf(frame);
    film.play()
      .then(() => { refused = false; if (current === frame) frame.classList.add('looping'); })
      .catch((err: DOMException) => { if (err?.name === 'NotAllowedError') refused = true; });
    const next = frames[frames.indexOf(frame) + 1];
    if (!next) return;
    if (film.readyState >= 4) filmOf(next);
    else film.addEventListener('canplaythrough', () => { if (current === frame) filmOf(next); }, { once: true });
  };
  const stop = (frame: HTMLElement) => {
    frame.classList.remove('looping');
    frame.querySelector<HTMLVideoElement>('video.loop')?.pause();
  };
  const drop = (frame: HTMLElement) => {
    const film = frame.querySelector<HTMLVideoElement>('video.loop');
    if (!film || frame === current) return;
    frame.classList.remove('looping');
    film.pause();
    film.removeAttribute('src');
    film.load();
    film.remove();
  };
  // watched by their parts of the page, not one by one: a card along a sideways row is out of sight while its row is
  // in view
  const far = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) frames.forEach((f) => { if (e.target.contains(f)) drop(f); });
  }), { rootMargin: '200% 0px' });
  new Set(frames.map((f) => f.closest('section') || f)).forEach((part) => far.observe(part));
  // how much of each photo is on screen above the dock, 0 to 1, along both axes (a photo taller or wider than the
  // screen counts as fully in view when it fills it)
  const share = new Map<HTMLElement, number>();
  const pick = () => {
    const cx = innerWidth / 2;
    const cy = (innerHeight - DOCK) / 2;
    let best: HTMLElement | null = null;
    let bestD = Infinity;
    share.forEach((s, f) => {
      if (s < 0.34) return;
      const r = f.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
      if (d < bestD) { bestD = d; best = f; }
    });
    if (best === current) return;
    if (current) stop(current);
    current = best;
    if (current) start(current);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const f = e.target as HTMLElement;
      const root = e.rootBounds;
      if (!e.isIntersecting || !root) { share.delete(f); return; }
      const b = e.boundingClientRect;
      const i = e.intersectionRect;
      share.set(f, (i.width / Math.min(b.width, root.width)) * (i.height / Math.min(b.height, root.height)));
    });
    pick();
  }, { threshold: Array.from({ length: 21 }, (_, k) => k / 20), rootMargin: `0px 0px -${DOCK}px 0px` });
  frames.forEach((frame) => io.observe(frame));
  // in Low Power Mode the iPhone starts films only from a touch: the next touch starts the one in view
  addEventListener('touchend', () => { if (refused && current) start(current); }, { passive: true });
}

// ---------- Switching language keeps your place ----------
document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.('a[hreflang]') as HTMLAnchorElement | null;
  const m = e as MouseEvent;
  if (!a || m.defaultPrevented || m.button || m.metaKey || m.ctrlKey || m.shiftKey || m.altKey || a.getAttribute('aria-current') === 'true') return;
  try {
    const to = new URL(a.href, location.href);
    if (to.origin !== location.origin) return;
    const y = scrollY;
    const main = document.getElementById('main');
    const ft = document.querySelector<HTMLElement>('footer.ft');
    const blocks = [...(main ? Array.from(main.children) : []), ...(ft ? [ft] : [])].filter((el): el is HTMLElement => el instanceof HTMLElement && el.offsetHeight > 0);
    let at = { i: -1, f: 0 };
    if (y > 2) {
      for (let i = 0; i < blocks.length; i++) {
        const r = blocks[i].getBoundingClientRect();
        if (r.bottom > 0) { at = { i, f: Math.max(0, -r.top / Math.max(1, r.height)) }; break; }
      }
    }
    sessionStorage.setItem('hl-lang', JSON.stringify({ t: Date.now(), to: to.pathname, ...at }));
  } catch { /* no storage: the other page simply opens at its top */ }
});
