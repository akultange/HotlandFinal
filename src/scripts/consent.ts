// The visitor's choice about cookies (CookieConsent.astro), and what follows from it. 152-ФЗ: analytics that sets
// cookies and reads the visitor's address and device is processing personal data, and needs the visitor's own
// consent: specific, informed, given by an act of their own, as easy to refuse as to give, and as easy to take back.
import { around } from './click';
import { onceOpen } from './door';
import { track } from './track';

const KEY = 'hl-consent';
const YEAR = 365 * 24 * 3600 * 1000;
type Choice = { v: 1; a: boolean; t: number };

const card = document.getElementById('cookie-settings');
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
  if (!counter || window.__hlYm) return;
  // the tag's own queue: calls made before it arrives wait in ym.a, as its snippet keeps them
  const ym: NonNullable<Window['ym']> = (window.ym ??= Object.assign((...call: unknown[]) => {
    (ym.a ??= []).push(call);
  }, {}));
  ym.l = Date.now();
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
  document.head.appendChild(s);
  ym(counter, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  window.__hlYm = counter;
};

// Taking consent back: Metrica's cookies go (on this host and the domains above it, wherever the tag set them).
const forget = () => {
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((n) => n.startsWith('_ym'));
  const host = location.hostname.split('.');
  const scopes = [''];
  for (let i = 0; i < host.length - 1; i++) scopes.push(`; domain=.${host.slice(i).join('.')}`);
  for (const n of names)
    for (const d of scopes) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
  for (const store of [() => localStorage, () => sessionStorage]) {
    try {
      const s = store();
      for (const k of Object.keys(s)) if (k.startsWith('_ym')) s.removeItem(k);
    } catch {
      /* storage blocked: the tag could keep nothing there either */
    }
  }
};

let hideTimer = 0;
const show = (asked = false) => {
  if (!card) return;
  clearTimeout(hideTimer);
  card.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('on')));
  if (asked) card.querySelector<HTMLButtonElement>('[data-ck="yes"]')?.focus({ preventScroll: true });
};
const hide = () => {
  if (!card) return;
  card.classList.remove('on');
  hideTimer = window.setTimeout(() => {
    card.hidden = true;
  }, 600);
};

const choose = (yes: boolean) => {
  const before = read();
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, a: yes, t: Date.now() } satisfies Choice));
  } catch {
    /* private mode: asked again next time */
  }
  track(yes ? 'consent_yes' : 'consent_no');
  hide();
  if (yes) metrika();
  else if (before?.a || window.__hlYm) {
    forget();
    setTimeout(() => location.reload(), 250);
  }
};

if (card) {
  card.addEventListener('click', (e) => {
    const answer = around(e, '[data-ck]');
    if (answer) choose(answer.dataset.ck === 'yes');
  });
  // «Настройки cookie», at the foot of every page and in the cookie policy
  document.addEventListener('click', (e) => {
    if (!around(e, 'a[href$="#cookie-settings"]')) return;
    e.preventDefault();
    show(true);
  });

  // with no counter set in site.ts there is nothing to consent to, so the card waits; on the dev server it asks
  // anyway, to be seen
  const choice = read();
  if (choice?.a) metrika();
  if (!choice && (counter > 0 || import.meta.env.DEV)) {
    const ask = () =>
      setTimeout(() => {
        if (!read()) show();
      }, 1200);
    // not over the beginning of the home page's film: once the name has come (Hero.astro)
    const clear = () => {
      if (document.querySelector('.hv.is-unnamed')) addEventListener('hotland:name', ask, { once: true });
      else ask();
    };
    onceOpen(() => {
      if (document.readyState === 'complete') clear();
      else addEventListener('load', clear, { once: true });
    });
  }
}
