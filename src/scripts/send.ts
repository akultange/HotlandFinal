// Sends a form to the site's own server part (public/api/index.php), for every form on the site. Each request carries
// a pass: asked for when the form opens, good for one request, from three seconds later to three hours. A script that
// only knows the forms' address gets nowhere, a request can't be sent twice, and the server, not the page, knows how
// long the form was open.
type Pass = { pass: string; at: number };
const PASS_FROM = 3300; // ms: the server's three seconds and a little, from when the pass arrived
let got: Promise<Pass | null> | null = null;

const within = (ms: number) => (typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(ms) : undefined);
const ask = (): Promise<Pass | null> => fetch('/api/start', { method: 'POST', signal: within(8000) })
  .then((r) => (r.ok ? r.json() : null))
  .then((j: { pass?: string } | null) => (j && typeof j.pass === 'string' ? { pass: j.pass, at: Date.now() } : null))
  .catch(() => null);

export function ready() { got ||= ask(); }

export async function send(url: string, words: Record<string, unknown>) {
  for (let again = false; ; again = true) {
    ready();
    const p = await got;
    got = null; // one pass, one request
    const wait = p ? PASS_FROM - (Date.now() - p.at) : 0;
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...words, pass: p?.pass || '' }),
      signal: within(12000),
    });
    const res = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (r.ok && res.ok) return;
    if (!again && ['pass', 'early', 'used'].includes(res.error || '')) continue;
    throw new Error(res.error || String(r.status));
  }
}

/** The club's WhatsApp with these words in the message, for a form that couldn't be sent (its number is written
 *  in the page as data that is not a number: tools/build/guard.mjs). */
export function whatsapp(form: HTMLElement, words: string) {
  let to = form.dataset.wa || '';
  if (form.dataset.kw) try { to = atob(form.dataset.kw); } catch { }
  return `${to}?text=${encodeURIComponent(words)}`;
}
