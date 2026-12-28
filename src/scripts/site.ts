// Small site-wide behaviours, loaded on every page.
import './films';
import { around, plain } from './click';
import { parts } from './parts';
import { linkEvent, track } from './track';

/** The place on this page that an address's #… names. */
function named(hash: string): HTMLElement | null {
  try {
    return hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  } catch {
    return null; // not a name at all
  }
}

// ---------- Counting ----------
// The page view, and every tap on a booking, call, messenger or directions link.
track('view');
document.addEventListener(
  'click',
  (e) => {
    const link = around<HTMLAnchorElement>(e, 'a[href]');
    const name = link && linkEvent(link);
    if (name) track(name);
  },
  { capture: true },
);

// ---------- Links to a part of the same page ----------
// One that is far is gone to at once, not scrolled to across the whole page.
document.addEventListener(
  'click',
  (e) => {
    const link = plain(e) && around<HTMLAnchorElement>(e, 'a[href*="#"]');
    // (a link that opens a window where you are is no jump: data-apply, Apply.astro)
    if (
      !link ||
      link.hasAttribute('data-apply') ||
      link.origin !== location.origin ||
      link.pathname !== location.pathname
    )
      return;
    const target = named(link.hash);
    if (!target || Math.abs(target.getBoundingClientRect().top) < innerHeight * 3) return;
    e.stopPropagation();
    const { style } = document.documentElement;
    const was = style.scrollBehavior;
    style.scrollBehavior = 'auto';
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        style.scrollBehavior = was;
      }),
    );
  },
  { capture: true },
);

// ---------- Arriving at a part of a page (/ru/#models: the way back from the gallery) ----------
// It is kept in place while what stands above it loads.
const aim = named(location.hash);
if (aim) {
  let held = true;
  const keep = () => {
    if (held) aim.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  const growing = new ResizeObserver(keep);
  growing.observe(document.body);
  const release = () => {
    held = false;
    growing.disconnect();
  };
  for (const move of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
    addEventListener(move, release, { once: true, passive: true });
  addEventListener(
    'load',
    () => {
      keep();
      setTimeout(release, 1600);
    },
    { once: true },
  );
  setTimeout(release, 6000);
}

// ---------- WhatsApp links open with a ready message ----------
// What the page is about is read as a link is pressed: on an occasion's page the evening's points may have been ticked since.
const { waHello } = document.body.dataset;
if (waHello) {
  const ours = new WeakMap<HTMLAnchorElement, string>();
  const greet = (link: HTMLAnchorElement) => {
    if (!link.href.includes('wa.me/')) return;
    if (link.href.includes('text=') && link.href !== ours.get(link)) return; // a request's own words (send.ts)
    const { waContext } = document.body.dataset;
    const to = new URL(link.href);
    to.search = `text=${encodeURIComponent(waContext ? `${waHello}: ${waContext}` : `${waHello}.`)}`;
    link.href = to.href;
    ours.set(link, link.href);
  };
  document.querySelectorAll<HTMLAnchorElement>('a[href*="wa.me/"]').forEach(greet);
  for (const type of ['click', 'auxclick'])
    document.addEventListener(
      type,
      (e) => {
        const link = around<HTMLAnchorElement>(e, 'a[href*="wa.me/"]');
        if (link) greet(link);
      },
      true,
    );
  // the built pages keep the number out of the link until someone reaches for it, and then call this (inline/reach.ts)
  window.__hlWa = greet;
}

// ---------- Nights that have passed leave the lists ----------
const today = new Date();
const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
for (const night of document.querySelectorAll<HTMLElement>('[data-event-date]'))
  night.hidden = night.dataset.eventDate! < date;
for (const list of document.querySelectorAll<HTMLElement>('[data-events]')) {
  if (list.querySelector('[data-event-date]:not([hidden])')) continue;
  const empty = list.parentElement?.querySelector<HTMLElement>('[data-events-empty]');
  if (empty) {
    list.hidden = true;
    empty.hidden = false;
  }
}

// ---------- Switching language keeps your place ----------
// How far down which part the visitor is, for the same page in the other language (inline/head.ts, inline/arrive.ts).
document.addEventListener('click', (e) => {
  const link = plain(e) && around<HTMLAnchorElement>(e, 'a[hreflang]');
  if (!link || link.origin !== location.origin || link.getAttribute('aria-current') === 'true') return;
  const boxes = parts().map((part) => part.getBoundingClientRect());
  const i = scrollY > 2 ? boxes.findIndex((box) => box.bottom > 0) : -1;
  const f = i < 0 ? 0 : Math.max(0, -boxes[i].top / Math.max(1, boxes[i].height));
  try {
    sessionStorage.setItem('hl-lang', JSON.stringify({ t: Date.now(), to: link.pathname, i, f }));
  } catch {
    /* no storage: the other page simply opens at its top */
  }
});
