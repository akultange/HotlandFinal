// The visitor's choice about cookies (components/Cookies.astro), and what follows from it. 152-ФЗ: analytics that sets
// cookies and reads the visitor's address and device needs the visitor's own consent: given by an act of their own, as
// easy to refuse as to give, and as easy to take back.
import { around } from './click';
import { track } from './track';

const KEY = 'hotland-consent';
const YEAR = 365 * 24 * 3600 * 1000;
type Choice = { yes: boolean; at: number };

const card = document.getElementById('cookie-settings');
const counter = Number(card?.dataset.metrika || 0);

const read = (): Choice | null => {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null') as Choice | null;
    return c && typeof c.yes === 'boolean' && Date.now() - c.at < YEAR ? c : null;
  } catch {
    return null;
  }
};

/** Yandex Metrica's own tag, started only here. */
function metrika() {
  if (!counter || window.ymCounter) return;
  // the tag's own queue: calls made before it arrives wait in ym.a, as its snippet keeps them
  const ym: NonNullable<Window['ym']> = (window.ym ??= Object.assign((...call: unknown[]) => {
    (ym.a ??= []).push(call);
  }, {}));
  ym.l = Date.now();
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
  document.head.append(tag);
  ym(counter, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  window.ymCounter = counter;
}

/** Consent taken back: Metrica's cookies go, on this host and the domains above it, and what it keeps in the browser. */
function forget() {
  const names = document.cookie.split(';').map((c) => c.split('=')[0].trim());
  const host = location.hostname.split('.');
  const scopes = ['', ...host.slice(0, -1).map((_, i) => `; domain=.${host.slice(i).join('.')}`)];
  for (const n of names.filter((n) => n.startsWith('_ym')))
    for (const d of scopes) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
  try {
    for (const box of [localStorage, sessionStorage])
      for (const k of Object.keys(box)) if (k.startsWith('_ym')) box.removeItem(k);
  } catch {
    /* storage closed to the page: the tag could keep nothing there either */
  }
}

if (card) {
  const show = () => {
    card.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('on')));
  };
  card.addEventListener('click', (e) => {
    const answer = around(e, '[data-answer]');
    if (!answer) return;
    const yes = answer.dataset.answer === 'yes';
    const before = read();
    try {
      localStorage.setItem(KEY, JSON.stringify({ yes, at: Date.now() } satisfies Choice));
    } catch {
      /* a private window: asked again next time */
    }
    track(yes ? 'consent_yes' : 'consent_no');
    card.classList.remove('on');
    setTimeout(() => (card.hidden = true), 600);
    if (yes) metrika();
    else if (before?.yes) {
      forget();
      setTimeout(() => location.reload(), 250);
    }
  });
  // «Настройки cookie», in the footer and in the cookie policy
  document.addEventListener('click', (e) => {
    if (!around(e, 'a[href$="#cookie-settings"]')) return;
    e.preventDefault();
    show();
    card.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  });
  const choice = read();
  if (choice?.yes) metrika();
  else if (!choice) setTimeout(show, 2600);
}
