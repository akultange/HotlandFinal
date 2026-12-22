// What a build adds to Astro's own work (astro.config.ts → integrations), in this order:
//   1. smaller copies of the photographs, for the widths the pages name (src/data/images.ts);
//   2. two stylesheets a page: the one every page shares, and the page's own, put together from its parts';
//   3. for each page, its scripts' own imports, listed for the browser to fetch early; for the 18+ door, its files;
//   4. a fingerprint of the contents in every picture's and film's address, so a replaced one is never shown stale;
//   5. the media no page names are left out (a past night's poster, say);
//   6. guard.mjs: short scripts, nothing for robots to collect, only the site's own scripts allowed to run.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import bundle, { scripts } from './bundle.mjs';
import { guard } from './guard.mjs';

/** The copies are kept between builds: only a new or changed photograph is worked on. */
const CACHE = path.join(process.cwd(), 'node_modules', '.cache', 'hotland-images');
/** A copy's address: /media/w/480/model-08.webp */
const COPY = /\/media\/w\/(\d{2,4})\/([A-Za-z0-9._-]+\.(?:webp|png|jpe?g))/g;
/** A picture or film named by a page or a stylesheet: right after a quote, a bracket, a space or a comma. */
const ASSET =
  /(?<=["'(\s,=]|&quot;|&#34;)\/(?:media|video|img)\/[A-Za-z0-9._@/-]+\.(?:webp|avif|png|jpe?g|svg|gif|mp4|webm)(?=["')\s,]|&quot;|&#34;)/g;
const TYPE = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };

const sha = (data, n = 8) => createHash('sha1').update(data).digest('hex').slice(0, n);
const read = (dist, url) => fs.readFile(path.join(dist, url));

async function files(dir, ext) {
  const all = await fs.readdir(dir, { withFileTypes: true, recursive: true });
  return all.filter((e) => e.isFile() && e.name.endsWith(ext)).map((e) => path.join(e.parentPath, e.name));
}

/** A photograph from public/media at one width. */
async function copy(publicDir, width, file) {
  const input = await fs.readFile(path.join(publicDir, 'media', file));
  const cached = path.join(CACHE, `${sha(input, 16)}-${width}-${file}`);
  try {
    return await fs.readFile(cached);
  } catch {
    /* not made yet */
  }
  let img = sharp(input).resize({ width, withoutEnlargement: true });
  if (file.endsWith('.webp')) img = img.webp({ quality: 76, effort: 5 });
  else if (file.endsWith('.png')) img = img.png({ compressionLevel: 9 });
  else img = img.jpeg({ quality: 80, mozjpeg: true });
  const out = await img.toBuffer();
  await fs.mkdir(CACHE, { recursive: true });
  await fs.writeFile(cached, out);
  return out;
}

/** 1. The copies the pages name. */
async function copies(dist, publicDir, pages) {
  const wanted = new Set();
  for (const p of pages) for (const m of (await fs.readFile(p, 'utf8')).matchAll(COPY)) wanted.add(m[0]);
  await Promise.all(
    [...wanted].map(async (url) => {
      const [, , , width, file] = url.split('/');
      const out = path.join(dist, url);
      await fs.mkdir(path.dirname(out), { recursive: true });
      await fs.writeFile(out, await copy(publicDir, Number(width), file));
    }),
  );
  return wanted.size;
}

/** 2. A page's stylesheets after the first, which every page shares, as one file: about.css, menu.css. */
async function sheets(dist, pages) {
  const LINKS = /(?:<link rel="stylesheet" href="\/_astro\/[^"]+\.css">\s*)+/;
  const joined = new Map();
  const used = new Set();
  for (const p of pages) {
    const html = await fs.readFile(p, 'utf8');
    const block = html.match(LINKS)?.[0];
    if (!block) continue;
    const [shared, ...own] = [...block.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    used.add(shared);
    if (!own.length) continue;
    const key = own.join();
    if (!joined.has(key)) {
      const css = (await Promise.all(own.map((u) => fs.readFile(path.join(dist, u), 'utf8')))).join('');
      const page =
        path.relative(dist, p).split(path.sep).slice(1, -1).join('-') || (p.endsWith('404.html') ? '404' : 'home');
      const url = `/_astro/${page}.${sha(css)}.css`;
      await fs.writeFile(path.join(dist, url), css);
      joined.set(key, url);
    }
    used.add(joined.get(key));
    await fs.writeFile(
      p,
      html.replace(LINKS, `<link rel="stylesheet" href="${shared}"><link rel="stylesheet" href="${joined.get(key)}">`),
    );
  }
  for (const f of await files(path.join(dist, '_astro'), '.css'))
    if (!used.has(`/_astro/${path.basename(f)}`)) await fs.rm(f);
}

/** All a script brings with it at once: its imports, and theirs. */
function importsOf(url, seen = new Set()) {
  for (const i of scripts.get(url)?.imports ?? [])
    if (!seen.has(i)) {
      seen.add(i);
      importsOf(i, seen);
    }
  return seen;
}

/** 3. A <link rel="modulepreload"> for each script a page's own scripts import. */
async function preloads(pages) {
  for (const p of pages) {
    const html = await fs.readFile(p, 'utf8');
    const entries = [...html.matchAll(/<script type="module" src="(\/_astro\/[^"]+\.js)"/g)].map((m) => m[1]);
    const need = new Set(entries.flatMap((e) => [...importsOf(e)]).filter((u) => !entries.includes(u)));
    if (need.size)
      await fs.writeFile(
        p,
        html.replace(
          '</head>',
          `${[...need].map((u) => `<link rel="modulepreload" href="${u}" fetchpriority="low">`).join('')}</head>`,
        ),
      );
  }
}

/** 3. The 18+ door's scene: its scripts and the pictures it is drawn from, for the page to fetch as it opens
 *  (Base.astro). A small screen gets the half-size copies of the pictures that have one. */
async function doorFiles(pages) {
  const scene = [...scripts].find(([, s]) => s.source.endsWith('/src/scenes/door/scene.js'))?.[0];
  if (!scene) throw new Error("assets: the 18+ door's scene is not in the build");
  const chunks = [scene, ...importsOf(scene)];
  const pictures = [...new Set(chunks.flatMap((c) => scripts.get(c).assets))].filter((u) => u.endsWith('.webp'));
  const name = (u) => path.posix.basename(u).replace(/(\.phone)?\.[\w-]+\.webp$/, '');
  const halves = pictures.filter((u) => /\.phone\.[\w-]+\.webp$/.test(u));
  const full = pictures.filter((u) => !halves.includes(u));
  const halved = new Set(halves.map(name));
  const list = JSON.stringify({
    full: [...chunks, ...full],
    small: [...chunks, ...halves, ...full.filter((u) => !halved.has(name(u)))],
  });
  for (const p of pages) {
    const html = await fs.readFile(p, 'utf8');
    if (html.includes('"__DOOR_FILES__"'))
      await fs.writeFile(
        p,
        html.replaceAll('"__DOOR_FILES__"', () => list),
      );
  }
}

/** 4. Fingerprints in the addresses of pictures and films. */
async function fingerprints(dist, pages) {
  const known = new Map();
  const version = (url) => {
    if (!known.has(url))
      known.set(
        url,
        read(dist, url).then(
          (data) => sha(data),
          () => null,
        ),
      );
    return known.get(url);
  };
  const stamp = async (text) => {
    const marks = new Map();
    for (const url of new Set(text.match(ASSET))) marks.set(url, await version(url));
    return text.replace(ASSET, (url) => (marks.get(url) ? `${url}?v=${marks.get(url)}` : url));
  };
  // the stylesheets first: they are kept for a year under their name, so one that changes here is named anew
  const renamed = [];
  for (const css of await files(path.join(dist, '_astro'), '.css')) {
    const before = await fs.readFile(css, 'utf8');
    const after = await stamp(before);
    if (after === before) continue;
    const name = path.basename(css).replace(/\.[\w-]+\.css$/, `.${sha(after)}.css`);
    await fs.writeFile(path.join(path.dirname(css), name), after);
    await fs.rm(css);
    renamed.push([path.basename(css), name]);
  }
  for (const p of pages) {
    let html = await fs.readFile(p, 'utf8');
    for (const [from, to] of renamed) html = html.replaceAll(`/_astro/${from}`, `/_astro/${to}`);
    await fs.writeFile(p, await stamp(html));
  }
}

/** 5. Pictures and films in the built folder that no page, stylesheet or script names. */
async function prune(dist) {
  const texts = (await Promise.all(['.html', '.css', '.js', '.webmanifest'].map((ext) => files(dist, ext)))).flat();
  const named = new Set();
  for (const f of texts)
    for (const [name] of (await fs.readFile(f, 'utf8')).matchAll(/[\w@.-]+\.(?:webp|avif|png|jpe?g|svg|mp4|webm)/g))
      named.add(name);
  const media = (await Promise.all(['media', 'video', 'img'].map((dir) => files(path.join(dist, dir), '')))).flat();
  const extra = media.filter((f) => !named.has(path.basename(f)));
  await Promise.all(extra.map((f) => fs.rm(f)));
  return extra.length;
}

export default function assets() {
  let publicDir = '';
  return {
    name: 'hotland-assets',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => updateConfig({ vite: { plugins: [bundle()] } }),
      'astro:config:done': ({ config }) => {
        publicDir = fileURLToPath(config.publicDir);
      },
      // `npm run dev` makes a copy when a page asks for it
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const m = req.url?.split('?')[0].match(/^\/media\/w\/(\d+)\/([A-Za-z0-9._-]+\.(\w+))$/);
          if (!m) return next();
          try {
            const body = await copy(publicDir, Number(m[1]), m[2]);
            res.setHeader('Content-Type', TYPE[m[3]] || 'application/octet-stream');
            res.end(body);
          } catch (e) {
            next(e);
          }
        });
      },
      'astro:build:done': async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const pages = await files(dist, '.html');
        const made = await copies(dist, publicDir, pages);
        await sheets(dist, pages);
        await preloads(pages);
        await doorFiles(pages);
        await fingerprints(dist, pages);
        const left = await prune(dist);
        await guard(dist);
        logger.info(
          `${pages.length} pages; ${made} smaller copies of photographs; ${left} files no page names, left out`,
        );
      },
    },
  };
}
