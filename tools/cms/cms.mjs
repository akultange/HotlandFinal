// The CMS's part of the build and of `npm run dev` (astro.config.mjs → integrations; the page: src/pages/cms.astro).
//
// 1. On a developer's machine the /cms page saves here, into the project itself: the dev server answers the same three
//    calls the online Worker does (worker/cms.ts), with the same rules (worker/cms-core.ts), but writes the nights'
//    file (src/data/cms/events.json) and the new photos and films (public/media/) straight into the project. Commit
//    and push them as any change. The PIN is CMS_PIN from the environment, or 1234; only this computer is answered
//    (a dev server opened to the network with --host doesn't open the project's files with it).
// 2. A photo the CMS sent from a browser that can't write WebP (Safari) arrives as cms-….jpg; the pages name it as
//    cms-….webp, which is made here from it, before the build renders a page and whenever the dev server starts or
//    saves. (The repository keeps the .jpg; each build makes its .webp.)
//
// Plain JavaScript on purpose. Node loads astro.config.mjs, and what it imports, by itself only while none of it is
// TypeScript; otherwise Astro loads the config through a Vite loader that it closes straight after, and every
// `import()` those files make later fails ("Vite module runner has been closed"): the build's own picture copies
// (tools/build/assets.mjs imports sharp when it first needs it) stopped the build. So the CMS's rules, TypeScript
// shared with the Worker, are loaded by the dev server itself when the first call comes.
import fs from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

/** Where the CMS's photos and films go (the same as PATHS.media in worker/cms-core.ts). */
const MEDIA = 'public/media';

/** Every cms-….jpg in public/media gets its .webp (once). */
async function webps(root, log) {
  const dir = path.join(root, MEDIA);
  const jpgs = readdirSync(dir).filter((f) => /^cms-.+\.jpg$/.test(f) && !existsSync(path.join(dir, f.replace(/\.jpg$/, '.webp'))));
  if (!jpgs.length) return;
  const { default: sharp } = await import('sharp');
  for (const f of jpgs) {
    await sharp(path.join(dir, f)).webp({ quality: 86, effort: 5 }).toFile(path.join(dir, f.replace(/\.jpg$/, '.webp')));
  }
  log(`${jpgs.length} CMS photo${jpgs.length > 1 ? 's' : ''} made WebP`);
}

/** A request's JSON body, up to `max` bytes. */
function body(req, max) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > max) { reject(new Error('too-big')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

/** @returns {import('astro').AstroIntegration} */
export default function cms() {
  let root = process.cwd();
  return {
    name: 'hotland-cms',
    hooks: {
      'astro:config:setup': ({ updateConfig, logger, command }) => {
        if (command !== 'dev') return;
        // (a Vite plugin of its own, ahead of Astro's: Astro's dev server would answer /api/cms/… itself)
        updateConfig({ vite: { plugins: [{ name: 'hotland-cms-dev', enforce: 'pre', configureServer: (server) => serve(server, logger) }] } });
      },
      'astro:config:done': ({ config }) => { root = decodeURIComponent(config.root.pathname).replace(/^\/([A-Za-z]:)/, '$1'); },
      'astro:build:start': async ({ logger }) => { await webps(root, (m) => logger.info(m)); },
      'astro:server:setup': async ({ logger }) => { await webps(root, (m) => logger.info(m)); },
    },
  };

  function serve(server, logger) {
    const secret = randomBytes(32).toString('hex');
    const media = () => path.join(root, MEDIA);
    /** The rules (worker/cms-core.ts), as the dev server loads them. */
    const rules = () => server.ssrLoadModule('/worker/cms-core.ts');
    const handle = async (req, res, next) => {
      if (!req.url?.startsWith('/api/cms/')) return next();
      const route = req.url.replace(/^\/api\/cms\/?/, '').split('?')[0].replace(/\/$/, '');
      const send = (status, data) => {
        res.statusCode = status;
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.setHeader('cache-control', 'no-store');
        res.end(JSON.stringify(data));
      };
      const from = String(req.socket?.remoteAddress || '');
      if (!/^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(from) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(String(req.headers.host || ''))) return send(403, { ok: false, error: 'origin' });
      try {
        const { check, files: dataFiles, upload, issue, valid, same, PATHS, SAVE_MAX } = await rules();
        if (route === 'login' && req.method === 'POST') {
          const { pin } = await body(req, 1 << 12);
          if (!same(String(pin ?? ''), process.env.CMS_PIN || '1234')) return send(401, { ok: false, error: 'pin' });
          return send(200, { ok: true, token: await issue(secret) });
        }
        const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
        if (!(await valid(secret, token))) return send(401, { ok: false, error: 'auth' });
        if (route === 'content' && req.method === 'GET') {
          const events = JSON.parse(await fs.readFile(path.join(root, PATHS.events), 'utf8'));
          return send(200, { ok: true, mode: 'local', events, media: readdirSync(media()), mediaBase: '/media/' });
        }
        if (route === 'save' && req.method === 'POST') {
          const b = await body(req, SAVE_MAX.bytes * 1.4);
          const sent = Array.isArray(b.files) ? b.files : [];
          if (sent.length > SAVE_MAX.files) return send(400, { ok: false, errors: [`no more than ${SAVE_MAX.files} new files at once`] });
          const uploads = [];
          for (const f of sent) {
            const u = upload(f);
            if (!u.ok) return send(400, { ok: false, errors: [u.error] });
            uploads.push({ name: f.name, bytes: u.bytes });
          }
          const names = new Set(uploads.map((u) => u.name));
          const result = check(b.content, (f) => names.has(f) || existsSync(path.join(media(), path.basename(f))));
          if (!result.ok) return send(400, { ok: false, errors: result.errors });
          // only the files the nights now name (a photo replaced before saving isn't kept)
          const named = new Set();
          for (const n of [...result.content.events.coming, ...result.content.events.past]) { named.add(n.img); named.add(n.img.replace(/\.webp$/, '.jpg')); if (n.loop) named.add(n.loop); }
          for (const u of uploads) if (named.has(u.name)) await fs.writeFile(path.join(media(), u.name), u.bytes);
          for (const [p, text] of Object.entries(dataFiles(result.content))) await fs.writeFile(path.join(root, p), text);
          await webps(root, (m) => logger.info(m));
          logger.info(`CMS saved: ${result.content.events.coming.length} coming nights, ${result.content.events.past.length} past, ${uploads.length} new files`);
          return send(200, { ok: true, mode: 'local' });
        }
        return send(404, { ok: false, error: 'route' });
      } catch (e) {
        return send(String(e).includes('too-big') ? 413 : 500, { ok: false, error: 'server', detail: String(e).slice(0, 200) });
      }
    };
    logger.info('CMS: /cms saves into this project (PIN from CMS_PIN, or 1234)');
    // (first in the dev server's line, once every plugin has added its own: Astro's would answer /api/cms/… with its
    // trailing-slash page)
    return () => {
      const stack = server.middlewares.stack;
      if (Array.isArray(stack)) stack.unshift({ route: '', handle });
      else server.middlewares.use(handle);
    };
  }
}
