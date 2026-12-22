// The visitor's choice about cookies (CookieConsent.astro), and what follows from it.
// 152-ФЗ: analytics that sets cookies and reads the visitor's address and device is processing personal data, and
// needs the visitor's own consent: specific, informed, given by an act of their own (never by "continuing to use the
// site", never by a box ticked in advance), as easy to refuse as to give, and as easy to take back. So Yandex Metrica
// loads only after «Принять», never before; «Только необходимые» is as near and as large; and «Настройки cookie»
// at the foot of every page brings the card back, where taking consent back clears Metrica's cookies, and what it keeps
// in the browser's storage, at once.
// The choice is kept in this browser for a year (then the card asks again), with nothing sent anywhere but an
// anonymous count of yes and no (track.ts).
// The card comes once the 18+ door has opened (a question at the door, then a small card, never two at once), a
// moment after the page has settled, and it never covers the page: no veil, nothing to dismiss before booking.
import { track } from './track';

const KEY = 'hl-consent';
const YEAR = 365 * 24 * 3600 * 1000;
type Choice = { v: 1; a: boolean; t: number };
type Ym = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
const w = window as unknown as { ym?: Ym; __hlYm?: number };

const root = document.documentElement;
const card = document.getElementById('ck');
const counter = Number(card?.dataset.metrika || 0);

const read = (): Choice | null => {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null') as Choice | null;
    return c && c.v === 1 && typeof c.a === 'boolean' && Date.now() - c.t < YEAR ? c : null;
  } catch {
    return null;
  }
};

// Yandex Metrica's own tag (mc.yandex.ru/metrika/tag.js), started only here. No <noscript> pixel: without scripts
// there is no card to ask with, so there is no counting either.
const metrika = () => {
  if (!counter || w.__hlYm) return;
  // (the tag's own queue: calls made before it arrives wait in ym.a, as its snippet keeps them)
  const ym: Ym = w.ym || (function () {
    // eslint-disable-next-line prefer-rest-params
    (ym.a = ym.a || []).push(arguments as unknown as unknown[]);
  } as Ym);
  ym.l = Date.now();
  w.ym = ym;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
  document.head.appendChild(s);
  ym(counter, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  w.__hlYm = counter;
};

// Taking consent back: Metrica's cookies go (on this host and the domains above it, wherever the tag set them), and so
// does what the tag keeps in the browser's storage under the same _ym prefix (its visitor id, the date of the first
// visit, its queue of hits); the page then reloads, so the tag already running stops too.
const forget = () => {
  const names = document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n.startsWith('_ym'));
  const host = location.hostname.split('.');
  const scopes = [''];
  for (let i = 0; i < host.length - 1; i++) scopes.push(`; domain=.${host.slice(i).join('.')}`);
  for (const n of names) for (const d of scopes) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
  for (const store of [() => localStorage, () => sessionStorage]) {
    try {
      const s = store();
      for (const k of Object.keys(s)) if (k.startsWith('_ym')) s.removeItem(k);
    } catch { /* storage blocked: the tag could keep nothing there either */ }
  }
};

let hideTimer = 0;
const show = (asked = false) => {
  if (!card) return;
  clearTimeout(hideTimer);
  card.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('on')));
  // (brought back from the foot of the page: the keyboard is taken to it; on its own it never takes the focus)
  if (asked) card.querySelector<HTMLButtonElement>('[data-ck="yes"]')?.focus({ preventScroll: true });
};
const hide = () => {
  if (!card) return;
  card.classList.remove('on');
  hideTimer = window.setTimeout(() => { card.hidden = true; }, 600);
};

const choose = (yes: boolean) => {
  const before = read();
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, a: yes, t: Date.now() } satisfies Choice)); } catch { /* private mode: asked again next time */ }
  track(yes ? 'consent_yes' : 'consent_no');
  hide();
  if (yes) metrika();
  else if (before?.a || w.__hlYm) { forget(); setTimeout(() => location.reload(), 250); }
};

if (card) {
  card.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-ck]');
    if (b) choose(b.dataset.ck === 'yes');
  });
  // «Настройки cookie», at the foot of every page and in the cookie policy
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href$="#cookie-settings"]');
    if (!a) return;
    e.preventDefault();
    show(true);
  });

  // (with no counter set in site.ts there is nothing to consent to, so the card waits; on the dev server it asks anyway,
  // to be seen)
  const choice = read();
  if (choice?.a) metrika();
  if (!choice && (counter > 0 || import.meta.env.DEV)) {
    const ask = () => setTimeout(() => { if (!read()) show(); }, 1200);
    const gate = document.getElementById('gate');
    if (gate && !root.classList.contains('age-ok') && !gate.classList.contains('out')) addEventListener('hotland:gate', ask, { once: true });
    else if (document.readyState === 'complete') ask();
    else addEventListener('load', ask, { once: true });
  }
}
