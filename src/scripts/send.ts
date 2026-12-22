// Sends a form to the site's own server part (public/api/index.php), for every form on the site. Each request carries
// a pass: asked for when the form opens, good for one request, from three seconds later to three hours. A script that
// only knows the forms' address gets nowhere, a request can't be sent twice, and the server, not the page, knows how
// long the form was open.

/** False on the copy that GitHub Pages serves, where there is nothing to ask (astro.config.ts). */
declare const __SERVER__: boolean;

type Pass = { pass: string; at: number };
type Answer = { ok?: boolean; error?: string; pass?: string };
const PASS_FROM = 3300; // ms: the server's three seconds and a little, from when the pass arrived
let asked: Promise<Pass | null> | null = null;

async function post(url: string, words: Record<string, unknown>, within: number): Promise<Answer> {
  try {
    const answer = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(words),
      signal: AbortSignal.timeout(within),
    });
    return (await answer.json()) as Answer;
  } catch {
    return {}; // no line, no server, or no answer in time
  }
}

/** A form has opened: its pass is asked for. */
export function ready() {
  if (__SERVER__) asked ??= post('/api/start', {}, 8000).then(({ pass }) => (pass ? { pass, at: Date.now() } : null));
}

/** Sends a form's words to the managers. Resolves to whether they are on their way. */
export async function send(url: string, words: Record<string, unknown>): Promise<boolean> {
  const about = { ...words, lang: document.documentElement.lang.slice(0, 2), page: location.pathname };
  for (const again of [true, false]) {
    ready();
    const own = await asked;
    asked = null; // one pass, one request
    const wait = own ? own.at + PASS_FROM - Date.now() : 0;
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const { ok, error = '' } = await post(url, { ...about, pass: own?.pass ?? '' }, 12_000);
    if (ok) return true;
    // a pass too young, too old or used already: once more, with a new one
    if (!again || !['pass', 'early', 'used'].includes(error)) return false;
  }
  return false;
}

/** The form's button while its request is on the way: it says so, and can't be pressed again. */
export async function sending<T>(button: HTMLButtonElement, words: string, work: () => Promise<T>): Promise<T> {
  const label = [...button.childNodes];
  button.disabled = true;
  button.textContent = words;
  try {
    return await work();
  } finally {
    button.disabled = false;
    button.replaceChildren(...label);
  }
}

/** Where to answer, as the managers read it: a messenger, or a call, whatever the guest's language. */
export const answerBy = (way: string) => (!way || way === 'WhatsApp' || way === 'Telegram' ? way : 'Звонок');

/** The club's WhatsApp with these words in the message, for a form that couldn't be sent (its number is written
 *  in the page as data that is not a number: tools/build/guard.mjs). */
export function whatsapp(form: HTMLElement, words: string) {
  const { wa = '', kw } = form.dataset;
  return `${kw ? atob(kw) : wa}?text=${encodeURIComponent(words)}`;
}
