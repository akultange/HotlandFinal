// HOTLAND CMS, online (a Cloudflare Worker of its own: wrangler.cms.jsonc, `npm run deploy:cms`). The /cms page on
// any copy of the site talks to it; it keeps no data of its own: it reads the nights from the GitHub repository and
// saves them back there as one commit (their JSON file and any new photos and films), and every copy of the site
// built from the repository shows them (GitHub Pages builds itself within a couple of minutes).
//   POST /api/cms/login    { pin }                       → { token }      (5 tries a minute from one address)
//   GET  /api/cms/content  (Authorization: Bearer token) → { events, media, mediaBase, mode }
//   POST /api/cms/save     { content, files }            → { ok, commit }
// Its settings, once (Cloudflare → Workers & Pages → hotland-cms → Settings → Variables and Secrets, or a terminal):
//   npx wrangler secret put GITHUB_TOKEN -c wrangler.cms.jsonc   a token that may write the repository's contents
//   npx wrangler secret put CMS_PIN -c wrangler.cms.jsonc        the PIN, 8 signs or more (without it nobody gets in)
// The repository, its branch and the sites allowed to call it are in wrangler.cms.jsonc (vars).
import { check, files as dataFiles, upload, issue, valid, same, derive, PATHS, SAVE_MAX, type Upload } from './cms-core';

interface Env {
  GITHUB_TOKEN?: string;
  CMS_PIN?: string;
  CMS_SECRET?: string;
  CMS_REPO: string;
  CMS_BRANCH: string;
  /** The sites whose /cms page may call this one, separated by commas (their origins). */
  CMS_ORIGINS: string;
  /** Tries at the PIN from one address (wrangler.cms.jsonc → ratelimits). */
  LOGIN?: RateLimit;
}

class GitHubError extends Error {
  constructor(public status: number, detail: string) { super(`GitHub ${status}: ${detail.slice(0, 300)}`); }
}

function github(env: Env) {
  const call = async <T = any>(method: string, path: string, body?: unknown): Promise<T> => {
    const r = await fetch(`https://api.github.com/repos/${env.CMS_REPO}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'hotland-cms',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw new GitHubError(r.status, await r.text());
    return (await r.json()) as T;
  };
  const decode = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, '')), (c) => c.charCodeAt(0)));
  const branch = encodeURIComponent(env.CMS_BRANCH);
  return {
    async read(path: string) {
      const f = await call<{ content: string }>('GET', `/contents/${path}?ref=${branch}`);
      return JSON.parse(decode(f.content));
    },
    async media() {
      const list = await call<{ name: string; type: string }[]>('GET', `/contents/${PATHS.media}?ref=${branch}`);
      return list.filter((f) => f.type === 'file').map((f) => f.name);
    },
    /** One commit on the branch's tip with these files; tried again once if the branch moved meanwhile. */
    async commit(message: string, changes: { path: string; text?: string; base64?: string }[]) {
      for (let attempt = 0; ; attempt++) {
        const ref = await call<{ object: { sha: string } }>('GET', `/git/ref/heads/${branch}`);
        const tip = await call<{ tree: { sha: string } }>('GET', `/git/commits/${ref.object.sha}`);
        const tree = [];
        for (const c of changes) {
          const blob = await call<{ sha: string }>('POST', '/git/blobs', c.base64 != null ? { content: c.base64, encoding: 'base64' } : { content: c.text, encoding: 'utf-8' });
          tree.push({ path: c.path, mode: '100644', type: 'blob', sha: blob.sha });
        }
        const t = await call<{ sha: string }>('POST', '/git/trees', { base_tree: tip.tree.sha, tree });
        const commit = await call<{ sha: string }>('POST', '/git/commits', {
          message, tree: t.sha, parents: [ref.object.sha], author: { name: 'HOTLAND CMS', email: 'cms@hotland.club' },
        });
        try {
          await call('PATCH', `/git/refs/heads/${branch}`, { sha: commit.sha, force: false });
          return commit.sha;
        } catch (e) {
          if (attempt === 0 && e instanceof GitHubError && e.status === 422) continue;
          throw e;
        }
      }
    },
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const origin = req.headers.get('origin') || '';
    const allowed = env.CMS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean).includes(origin);
    const cors: Record<string, string> = allowed
      ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-max-age': '600', vary: 'origin' }
      : {};
    const json = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...cors } });

    if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: cors });
    if (origin && !allowed) return json({ ok: false, error: 'origin' }, 403);
    const route = url.pathname.replace(/^\/api\/cms\/?/, '').replace(/\/$/, '');
    if (!url.pathname.startsWith('/api/cms')) return json({ ok: false, error: 'route' }, 404);
    // (no PIN of its own: until 2026-12-22 it fell back to 1234, written in this public file, for anyone to change the site)
    if (!env.GITHUB_TOKEN || (env.CMS_PIN || '').length < 8) return json({ ok: false, error: 'not-configured' }, 503);
    const secret = env.CMS_SECRET || (await derive(env.GITHUB_TOKEN));
    const gh = github(env);

    try {
      if (route === 'login' && req.method === 'POST') {
        const ip = req.headers.get('cf-connecting-ip') || 'unknown';
        if (env.LOGIN && !(await env.LOGIN.limit({ key: ip })).success) return json({ ok: false, error: 'wait' }, 429);
        const { pin } = (await req.json().catch(() => ({}))) as { pin?: string };
        if (!same(String(pin ?? ''), env.CMS_PIN!)) {
          console.log(JSON.stringify({ cms: 'login', ok: false }));
          return json({ ok: false, error: 'pin' }, 401);
        }
        return json({ ok: true, token: await issue(secret) });
      }

      const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      if (!(await valid(secret, token))) return json({ ok: false, error: 'auth' }, 401);

      if (route === 'content' && req.method === 'GET') {
        const [events, media] = await Promise.all([gh.read(PATHS.events), gh.media()]);
        return json({
          ok: true, mode: 'github', events, media,
          mediaBase: `https://raw.githubusercontent.com/${env.CMS_REPO}/${env.CMS_BRANCH}/${PATHS.media}/`,
        });
      }

      if (route === 'save' && req.method === 'POST') {
        if (Number(req.headers.get('content-length') || 0) > SAVE_MAX.bytes * 1.4) return json({ ok: false, error: 'too-big' }, 413);
        const body = (await req.json()) as { content?: unknown; files?: Upload[] };
        const sent = Array.isArray(body.files) ? body.files.slice(0, SAVE_MAX.files + 1) : [];
        if (sent.length > SAVE_MAX.files) return json({ ok: false, errors: [`no more than ${SAVE_MAX.files} new files at once`] }, 400);
        const uploads: { path: string; base64: string; name: string }[] = [];
        for (const f of sent) {
          const u = upload(f);
          if (!u.ok) return json({ ok: false, errors: [u.error] }, 400);
          uploads.push({ path: `${PATHS.media}/${f.name}`, base64: f.data, name: f.name });
        }
        const media = new Set([...(await gh.media()), ...uploads.map((u) => u.name)]);
        const result = check(body.content, (f) => media.has(f));
        if (!result.ok) return json({ ok: false, errors: result.errors }, 400);
        // only the files the nights now name (a photo replaced before saving isn't kept)
        const named = new Set<string>();
        for (const n of [...result.content.events.coming, ...result.content.events.past]) { named.add(n.img); named.add(n.img.replace(/\.webp$/, '.jpg')); if (n.loop) named.add(n.loop); }
        const keep = uploads.filter((u) => named.has(u.name));
        const data = dataFiles(result.content);
        const c = result.content;
        const sha = await gh.commit(
          `CMS: ${c.events.coming.length} coming nights, ${c.events.past.length} past${keep.length ? `; ${keep.length} new file${keep.length > 1 ? 's' : ''}` : ''}`,
          [...keep.map((u) => ({ path: u.path, base64: u.base64 })), ...Object.entries(data).map(([path, text]) => ({ path, text }))],
        );
        console.log(JSON.stringify({ cms: 'save', commit: sha, files: keep.length }));
        return json({ ok: true, mode: 'github', commit: sha });
      }

      return json({ ok: false, error: 'route' }, 404);
    } catch (e) {
      console.log(JSON.stringify({ cms: 'error', detail: String(e).slice(0, 400) }));
      const status = e instanceof GitHubError && (e.status === 401 || e.status === 403) ? 503 : 502;
      return json({ ok: false, error: status === 503 ? 'github-token' : 'github', detail: String(e).slice(0, 200) }, status);
    }
  },
};
