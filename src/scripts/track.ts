// Anonymous counts: the page's views, taps on the ways to reach the club, the form opened and sent. They go to the page's
// own /api/event, which keeps them in a monthly file: no cookies, nothing about the person. (Once a visitor has accepted
// Yandex Metrica, each is also a Metrica goal of the same name.)
import { around } from './click';

export function track(e: string): void {
  try {
    if (e !== 'view' && window.ym && window.ymCounter) window.ym(window.ymCounter, 'reachGoal', e);
    if (location.origin !== __HOME__) return;
    const body = JSON.stringify({
      e,
      p: location.pathname,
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
function linkEvent(a: HTMLAnchorElement): string | null {
  const h = a.getAttribute('href') || '';
  if (h.startsWith('tel:')) return 'call';
  if (h.includes('t.me/')) return 'telegram';
  if (h.includes('/maps')) return 'route';
  if (h.endsWith('#apply')) return 'apply_open';
  return a.dataset.event ?? null;
}

// a page the browser gets ready ahead of a tap is not seen until then
if (document.prerendering) document.addEventListener('prerenderingchange', () => track('view'), { once: true });
else track('view');
document.addEventListener(
  'click',
  (e) => {
    const link = around<HTMLAnchorElement>(e, 'a[href]');
    const name = link && linkEvent(link);
    if (name) track(name);
  },
  { capture: true },
);
