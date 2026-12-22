// The CMS's part of the project (astro.config.ts → integrations). In `npm run dev` the page is at /cms/ and saves straight
// into this folder; a build carries it only with PUBLIC_CMS=1, and then it saves through the Worker (worker.ts).
import fs from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

/** Where the CMS's photos and films go (PATHS.media in core.ts). */
const MEDIA = 'public/media';

/** Every cms-….jpg in public/media gets its .webp (once). */
async function webps(root, log) {
  const dir = path.join(root, MEDIA);
  const jpgs = readdirSync(dir).filter(
    (f) => /^cms-.+\.jpg$/.test(f) && !existsSync(path.join(dir, f.replace(/\.jpg$/, '.webp'))),
  );
  if (!jpgs.length) return;
  for (const f of jpgs) {
    await sharp(path.join(dir, f))
      .webp({ quality: 86, effort: 5 })
      .toFile(path.join(dir, f.replace(/\.jpg$/, '.webp')));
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
      if (size > max) {
        reject(new Error('too-big'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

/** @returns {import('astro').AstroIntegration} */
export default function cms() {
  let root = process.cwd();
  return {
    name: 'hotland-cms',
    hooks: {
      'astro:config:setup': ({ updateConfig, injectRoute, logger, command }) => {
        if (command === 'dev' || process.env.PUBLIC_CMS === '1')
          injectRoute({ pattern: '/cms', entrypoint: new URL('./page.astro', import.meta.url) });
        if (command !== 'dev') return;
        // a Vite plugin of its own, ahead of Astro's: Astro's dev server would answer /api/cms/… itself
        updateConfig({
          vite: {
            plugins: [{ name: 'hotland-cms-dev', enforce: 'pre', configureServer: (server) => serve(server, logger) }],
          },
        });
      },
      'astro:config:done': ({ config }) => {
        root = fileURLToPath(config.root);
      },
      'astro:build:start': async ({ logger }) => {
        await webps(root, (m) => logger.info(m));
      },
      'astro:server:setup': async ({ logger }) => {
        await webps(root, (m) => logger.info(m));
      },
    },
  };

  function serve(server, logger) {
    const secret = randomBytes(32).toString('hex');
    const media = () => path.join(root, MEDIA);
    /** The rules (core.ts), as the dev server loads them. */
    const rules = () => server.ssrLoadModule('/cms/core.ts');
    const handle = async (req, res, next) => {
      if (!req.url?.startsWith('/api/cms/')) return next();
      const route = req.url
        .replace(/^\/api\/cms\/?/, '')
        .split('?')[0]
        .replace(/\/$/, '');
      const send = (status, data) => {
        res.statusCode = status;
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.setHeader('cache-control', 'no-store');
        res.end(JSON.stringify(data));
      };
      const from = String(req.socket?.remoteAddress || '');
      if (
        !/^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(from) ||
        !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(String(req.headers.host || ''))
      )
        return send(403, { ok: false, error: 'origin' });
      try {
        const { check, named, files: dataFiles, upload, issue, valid, same, PATHS, SAVE_MAX } = await rules();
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
          if (sent.length > SAVE_MAX.files)
            return send(400, { ok: false, errors: [`no more than ${SAVE_MAX.files} new files at once`] });
          const uploads = [];
          for (const f of sent) {
            const u = upload(f);
            if (!u.ok) return send(400, { ok: false, errors: [u.error] });
            uploads.push({ name: f.name, bytes: u.bytes });
          }
          const names = new Set(uploads.map((u) => u.name));
          const result = check(b.content, (f) => names.has(f) || existsSync(path.join(media(), path.basename(f))));
          if (!result.ok) return send(400, { ok: false, errors: result.errors });
          const { coming, past } = result.content.events;
          const used = named([...coming, ...past]);
          for (const u of uploads) if (used.has(u.name)) await fs.writeFile(path.join(media(), u.name), u.bytes);
          for (const [p, text] of Object.entries(dataFiles(result.content)))
            await fs.writeFile(path.join(root, p), text);
          await webps(root, (m) => logger.info(m));
          logger.info(`CMS saved: ${coming.length} coming nights, ${past.length} past, ${uploads.length} new files`);
          return send(200, { ok: true, mode: 'local' });
        }
        return send(404, { ok: false, error: 'route' });
      } catch (e) {
        return send(String(e).includes('too-big') ? 413 : 500, {
          ok: false,
          error: 'server',
          detail: String(e).slice(0, 200),
        });
      }
    };
    logger.info('CMS: /cms saves into this project (PIN from CMS_PIN, or 1234)');
    // first in the dev server's line, once every plugin has added its own: Astro's would answer /api/cms/… with its
    // trailing-slash page
    return () => {
      const stack = server.middlewares.stack;
      if (Array.isArray(stack)) stack.unshift({ route: '', handle });
      else server.middlewares.use(handle);
    };
  }
}
