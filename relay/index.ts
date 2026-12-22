// The way to Telegram. The club's hosting is in Russia, where servers can't reach Telegram, so the site keeps each
// request in its outbox (public/api/index.php). Once a minute this Cloudflare Worker, outside Russia, collects the
// outbox, posts what waits to the managers' chat and reports back which requests went, so the site lets go of them.
// Settings: OUTBOX_URL in wrangler.jsonc; TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID and RELAY_SECRET (the one in the site's
// api/secrets.php) as secrets: npx wrangler secret put <NAME> -c relay/wrangler.jsonc

interface Env {
  OUTBOX_URL?: string;
  RELAY_SECRET?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  /** For a local test only: another address for Telegram's Bot API. */
  TELEGRAM_API?: string;
}

/** Posts one message (its text is written and escaped by the site). */
async function toTelegram(env: Env, text: string): Promise<boolean> {
  try {
    const r = await fetch(
      `${env.TELEGRAM_API || 'https://api.telegram.org'}/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(6000),
      },
    );
    return r.ok;
  } catch {
    return false;
  }
}

/** What waits in the outbox; `ack` names the requests that went, which the site then deletes. */
async function outbox(env: Env, ack: string[]): Promise<{ id: string; text: string }[]> {
  const r = await fetch(env.OUTBOX_URL!, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-relay-secret': env.RELAY_SECRET! },
    body: JSON.stringify({ ack }),
    signal: AbortSignal.timeout(10000),
  });
  const res = (await r.json().catch(() => ({}))) as { ok?: boolean; items?: { id: string; text: string }[] };
  if (!r.ok || !res.ok) throw new Error(`outbox ${r.status}`);
  return res.items || [];
}

export async function collect(env: Env): Promise<void> {
  if (!env.OUTBOX_URL || !env.RELAY_SECRET || !env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  try {
    const items = await outbox(env, []);
    const sent: string[] = [];
    for (const it of items) {
      if (typeof it?.id !== 'string' || typeof it.text !== 'string') continue;
      if (await toTelegram(env, it.text.slice(0, 4000))) sent.push(it.id);
    }
    if (sent.length) await outbox(env, sent);
    // the outcome only, never a guest's details
    if (items.length) console.log(JSON.stringify({ t: 'outbox', waiting: items.length, sent: sent.length }));
  } catch (e) {
    console.log(JSON.stringify({ t: 'outbox', error: String(e) }));
  }
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(collect(env));
  },
} satisfies ExportedHandler<Env>;
