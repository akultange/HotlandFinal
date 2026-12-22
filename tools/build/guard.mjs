// The last thing a build does to its pages: nothing in them for robots to collect, nothing for anyone to slip in.
//   - HTML comments are left out, and the pages' own scripts are written short.
//   - A WhatsApp link holds the club's number and a mail link its address; robots find them by their shape. They are
//     written apart here and put back by scripts/inline/reach.ts. The build stops if one can still be read.
//   - Only the site's own scripts may run: the few that stand inside the pages are named by their fingerprints in the
//     server's content policy (.htaccess) or, where there is no such server, in each page. An on…= attribute would never
//     run, so the build stops at one.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { build, transform } from 'esbuild';

const METRICA = 'https://mc.yandex.ru https://mc.yandex.com https://yastatic.net';
const PIECES = /(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/i;
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const plain = (s) => s.replace(/&(?:amp|#38);/g, '&');

/** The page with its scripts and styles as they are and everything between them through `f`. */
const outside = (html, f) =>
  html
    .split(PIECES)
    .map((s, i) => (i % 2 ? s : f(s)))
    .join('');

/** Whether a script tag holds code of its own (not an address, not data). */
const isCode = (attributes) =>
  !/\ssrc=/i.test(attributes) && !/type="(?:application\/(?:ld\+)?json|importmap)"/i.test(attributes);

async function short(html) {
  const parts = html.split(PIECES);
  for (let i = 1; i < parts.length; i += 2) {
    const m = parts[i].match(/^<script\b([^>]*)>([\s\S]*)<\/script>$/i);
    if (!m || !isCode(m[1]) || !m[2].trim()) continue;
    const { code } = await transform(m[2], { minify: true, target: 'es2020', charset: 'utf8', legalComments: 'none' });
    parts[i] = `<script${m[1]}>${code.trim()}</script>`;
  }
  return parts.join('');
}

function hide(html, reach) {
  let n = 0;
  const out = outside(html, (s) =>
    s
      .replace(/<!--[\s\S]*?-->/g, '')
      // a mail's link keeps a mark, `data-mail`: the stylesheet leaves its letters small by it (styles/type.css)
      .replace(
        /\bhref="((?:https:\/\/wa\.me\/|mailto:)[^"]+)"/g,
        (_, to) => (n++, `href="#" data-k="${b64(plain(to))}"${to.startsWith('mailto:') ? ' data-mail' : ''}`),
      )
      // a form's WhatsApp, read by scripts/send.ts
      .replace(/\bdata-wa="(https:\/\/wa\.me\/[^"]+)"/g, (_, to) => (n++, `data-wa="" data-kw="${b64(plain(to))}"`))
      // a mail in the text; what stands inside a tag is passed over whole
      .replace(
        /<(?!wbr)[^>]*>|([A-Za-z0-9._%+-]+)@(<wbr\s*\/?>)?([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g,
        (all, who, br, where) =>
          who
            ? (n++, `<span data-km="${b64(`${who}@${where}`)}"${br ? ' data-kb' : ''}>${who} [at] ${where}</span>`)
            : all,
      ),
  );
  return n ? out.replace('</body>', () => `<script>${reach}</script></body>`) : out;
}

/** A number or a mail that a robot could still take from a page, or from a script or a stylesheet. */
const LEAK = {
  page: /wa\.me\/\+?\d{6,}|mailto:|tel:\+?\d|\+7[\s\u00a0(-]*\d{3}[\s\u00a0)-]*\d{3}[\s\u00a0-]*\d{2}|[A-Za-z0-9._%+-]+@(?:<wbr\s*\/?>)?[A-Za-z0-9-]+\.(?:ru|su|com|club|net|org)\b/,
  file: /wa\.me\/\+?\d{6,}|mailto:[a-z]|\+7[\s\u00a0(-]*\d{3}[\s\u00a0)-]*\d{3}[\s\u00a0-]*\d{2}/,
};

/** The fingerprints of the scripts inside a page, as a content policy names them. */
const fingerprints = (html) =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes, code]) => code && isCode(attributes))
    .map(([, , code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);

/** Runs over a finished build; again after github-pages.mjs, which changes the addresses inside the scripts. */
export async function guard(dist) {
  const all = (await fs.readdir(dist, { withFileTypes: true, recursive: true }))
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));
  const { outputFiles } = await build({
    entryPoints: ['src/scripts/inline/reach.ts'],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    legalComments: 'none',
    write: false,
  });
  const reach = outputFiles[0].text.trim();
  const rules = path.join(dist, '.htaccess');
  const served = all.includes(rules);
  const scripts = new Set();
  for (const file of all) {
    const where = path.relative(dist, file).replaceAll(path.sep, '/');
    if (/^_astro\/.+\.(?:js|css)$/.test(where)) {
      const leak = (await fs.readFile(file, 'utf8')).match(LEAK.file);
      if (leak) throw new Error(`guard: «${leak[0]}» can be read in ${where}`);
    }
    if (!file.endsWith('.html')) continue;
    let html = hide(await short(await fs.readFile(file, 'utf8')), reach);
    const leak = html.match(LEAK.page);
    if (leak) throw new Error(`guard: «${leak[0]}» can be read in ${where}`);
    const handler = outside(html, (s) => s.replace(/"[^"]*"/g, '""')).match(/<[^>]+\son[a-z]+=/i);
    if (handler)
      throw new Error(
        `guard: an on…= attribute in ${where} (${handler[0].slice(0, 80)}): the content policy stops it, use a script`,
      );
    const own = fingerprints(html);
    if (served) for (const f of own) scripts.add(f);
    else {
      const policy = `<meta http-equiv="Content-Security-Policy" content="script-src 'self' ${own.join(' ')} ${METRICA}; object-src 'none'; base-uri 'self'">`;
      html = html.replace(/<meta charset="?utf-8"?>/i, (charset) => charset + policy);
      if (!html.includes(policy)) throw new Error(`guard: no <meta charset> in ${where}`);
    }
    await fs.writeFile(file, html);
  }
  if (!served) return;
  const text = await fs.readFile(rules, 'utf8');
  const place = "script-src 'self' SCRIPTS-IN-PAGES";
  if (!text.includes(place))
    throw new Error('guard: the content policy in public/.htaccess has no place for the scripts');
  await fs.writeFile(rules, text.replace(place, `script-src 'self' ${[...scripts].sort().join(' ')}`));
}
