// Anonymous counts: page views and taps on booking, call, WhatsApp, Telegram, directions and the club's channel, sent
// to the site's own /api/event, which keeps them in a monthly file. No cookies, no personal data. (Once a visitor has
// accepted Yandex Metrica in the cookie card, each tap is also a Metrica goal of the same name.)

/** The site's own address (data/site.ts, by way of astro.config.ts): a copy anywhere else has no server to count. */
declare const __HOME__: string;

export function track(e: string): void {
  try {
    // where the visitor has accepted Yandex Metrica, the same tap is also a goal there, by the same name: consent.ts
    if (e !== 'view' && window.ym && window.__hlYm) window.ym(window.__hlYm, 'reachGoal', e);
    if (location.origin !== __HOME__) return;
    const body = JSON.stringify({
      e,
      p: location.pathname,
      l: document.documentElement.lang.slice(0, 2),
      r: document.referrer ? new URL(document.referrer).hostname : '',
      m: matchMedia('(max-width: 899px)').matches,
    });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/event', new Blob([body], { type: 'text/plain' }));
    else fetch('/api/event', { method: 'POST', body, keepalive: true });
  } catch {
    /* measurement must never break the page */
  }
}

/** What a link does, for measurement. */
export function linkEvent(a: HTMLAnchorElement): string | null {
  // a link that says what it is: the club's Telegram channel is 'channel', not a message to a manager
  if (a.dataset.event) return a.dataset.event;
  const h = a.getAttribute('href') || '';
  if (h.startsWith('tel:')) return 'call';
  if (/^https:\/\/(wa\.me|www\.whatsapp\.com)\//.test(h)) return 'whatsapp';
  if (/^https:\/\/(t\.me|telegram\.org)\//.test(h)) return 'telegram';
  if (/^https:\/\/vk\.(com|ru|me)\//.test(h)) return 'vk';
  // a map: maps.google.com, maps.apple.com, or Yandex's own yandex.ru/maps/… (the club's link)
  if (h.includes('maps.') || /\/maps(\/|\?|$)/.test(h)) return 'route';
  if (/\/booking\/(\?|#|$)/.test(h) || h === '#book-form') return 'book';
  return null;
}
