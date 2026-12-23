// Sends the application to the page's own server part (public/api/index.php). A request carries a pass: asked for when the
// form is first touched, good for one request, from three seconds later to three hours. A script that only knows the
// form's address gets nowhere, a request can't be sent twice, and the server, not the page, knows how long the form was
// open.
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

/** Someone has begun on the form: its pass is asked for. */
export function ready() {
  if (__SERVER__) asked ??= post('/api/start', {}, 8000).then(({ pass }) => (pass ? { pass, at: Date.now() } : null));
}

/** Sends the application. Resolves to whether it is on its way. */
export async function send(words: Record<string, unknown>): Promise<boolean> {
  for (const again of [true, false]) {
    ready();
    const own = await asked;
    asked = null; // one pass, one request
    const wait = own ? own.at + PASS_FROM - Date.now() : 0;
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const { ok, error = '' } = await post('/api/apply', { ...words, pass: own?.pass ?? '' }, 12_000);
    if (ok) return true;
    // a pass too young, too old or used already: once more, with a new one
    if (!again || !['pass', 'early', 'used'].includes(error)) return false;
  }
  return false;
}
