// The last thing a build does to its pages: what a stranger could read in them or slip into them (the security audit of
// 2026-12-22; Luka: "number to not be shown in code so number seeker bots wont see it, full security audit").
//
// 1. No notes to ourselves. HTML comments are for the code; a visitor's «view source» gets none of them.
// 2. No numbers and no mail to harvest. A WhatsApp link holds the club's number and a mail link its address, on every
//    page; robots collect them by the shape. Here each becomes data that has no such shape (base64, as the phone's
//    already is: data/phone.ts), and a few lines at the foot of the page put them back: a mail where it is written, at
//    once; a link's own address only when someone reaches for it (a pointer over it, a touch, the keyboard). Without
//    scripts a mail reads «hello [at] …». The build stops if a number or a mail is still readable in a page.
// 3. A content policy. Each page says which scripts are its own: the site's files, its inline scripts by their
//    fingerprint, and Yandex Metrica's. Anything else, however it got into a page, does not run. (The rest of the
//    policy, the same for every page, is the server's: public/.htaccess, public/_headers.)
// 4. The CMS's page is left out, unless it is asked for (PUBLIC_CMS=1): it was made to try the idea.
//
// It runs at the end of `astro build` (tools/build/assets.mjs), and once more after a build whose addresses are moved
// under a folder (tools/build/github-pages.mjs), since a script changed is a new fingerprint.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const METRICA = 'https://mc.yandex.ru https://mc.yandex.com https://yastatic.net';
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const plain = (s) => s.replace(/&amp;/g, '&').replace(/&#38;/g, '&');

/** The page in pieces: its scripts and styles as they are, everything between them through `f`. */
const outside = (html, f) => html.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/i).map((s, i) => (i % 2 ? s : f(s))).join('');

/* Puts back what is hidden (2). `data-k` a link's address, `data-kw` a form's WhatsApp (scripts/send.ts reads it
   itself), `data-km` a mail in the text (`data-kb`: it may break after the @). */
const REACH = `(function (d) {
  var t = function (s) { try { return atob(s || ''); } catch (e) { return ''; } };
  d.querySelectorAll('[data-km]').forEach(function (s) {
    var m = t(s.getAttribute('data-km')), at = m.indexOf('@') + 1;
    if (!at) return;
    s.textContent = m;
    if (s.hasAttribute('data-kb')) s.insertBefore(d.createElement('wbr'), s.firstChild.splitText(at));
    s.removeAttribute('data-km');
  });
  var reach = function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[data-k]');
    if (!a) return;
    var u = t(a.getAttribute('data-k'));
    a.removeAttribute('data-k');
    if (!u || a.getAttribute('href') !== '#') return;
    a.setAttribute('href', u);
    if (window.__hlWa) window.__hlWa(a);
  };
  ['pointerover', 'pointerdown', 'touchstart', 'focusin', 'click', 'auxclick', 'contextmenu'].forEach(function (n) { d.addEventListener(n, reach, { capture: true, passive: true }); });
})(document);`;

function hide(html) {
  let n = 0;
  const out = outside(html, (s) => s
    .replace(/<!--[\s\S]*?-->/g, '')
    // (a mail's link keeps a mark of its own, `data-mail`: its letters stay small by it, styles/type-tenor.css)
    .replace(/\bhref="((?:https:\/\/wa\.me\/|mailto:)[^"]+)"/g, (_, u) => (n++, `href="#" data-k="${b64(plain(u))}"${u.startsWith('mailto:') ? ' data-mail' : ''}`))
    .replace(/\bdata-wa="(https:\/\/wa\.me\/[^"]+)"/g, (_, u) => (n++, `data-wa="" data-kw="${b64(plain(u))}"`))
    // (a mail in the text; what stands inside a tag is passed over whole)
    .replace(/<(?!wbr)[^>]*>|([A-Za-z0-9._%+-]+)@(<wbr\s*\/?>)?([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g, (all, who, br, where) =>
      (who ? (n++, `<span data-km="${b64(`${who}@${where}`)}"${br ? ' data-kb' : ''}>${who} [at] ${where}</span>`) : all)));
  return n && !out.includes('data-reach') ? out.replace('</body>', () => `<script data-reach>${REACH}</script></body>`) : out;
}

/** What a robot could still take: a number or a mail in a page's code. */
const LEAK = /wa\.me\/\+?\d{6,}|mailto:|tel:\+?\d|\+7[\s\u00a0(-]*\d{3}[\s\u00a0)-]*\d{3}[\s\u00a0-]*\d{2}|[A-Za-z0-9._%+-]+@(?:<wbr\s*\/?>)?[A-Za-z0-9-]+\.(?:ru|su|com|club|net|org)\b/;

function policy(html) {
  const own = new Set();
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\ssrc=/i.test(m[1]) || /type="(?:application\/(?:ld\+)?json|importmap)"/i.test(m[1]) || !m[2]) continue;
    own.add(`'sha256-${createHash('sha256').update(m[2].replace(/\r\n?/g, '\n')).digest('base64')}'`);
  }
  const say = `script-src 'self' ${[...own].join(' ')} ${METRICA}; object-src 'none'; base-uri 'self'`;
  const meta = `<meta http-equiv="Content-Security-Policy" content="${say}">`;
  const bare = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  const at = bare.match(/<meta charset="?[^>]*>/i);
  if (!at) return null;
  return bare.replace(at[0], () => at[0] + meta);
}

export async function guard(dist) {
  if (process.env.PUBLIC_CMS !== '1') {
    await fs.rm(path.join(dist, 'cms'), { recursive: true, force: true });
    // (and its script, which no other page asks for)
    const built = path.join(dist, '_astro');
    for (const f of await fs.readdir(built).catch(() => [])) if (/^cms\./.test(f)) await fs.rm(path.join(built, f));
  }
  const pages = [];
  for (const e of await fs.readdir(dist, { withFileTypes: true, recursive: true })) if (e.isFile() && e.name.endsWith('.html')) pages.push(path.join(e.parentPath ?? e.path, e.name));
  for (const p of pages) {
    let html = await fs.readFile(p, 'utf8');
    // (the CMS's own page, where it is wanted, keeps its script's words as they are)
    html = hide(html);
    const leak = html.match(LEAK);
    if (leak) throw new Error(`guard: «${leak[0]}» can still be read in ${path.relative(dist, p)}`);
    const handler = outside(html, (s) => s.replace(/"[^"]*"/g, '""')).match(/<[^>]+\son[a-z]+=/i);
    if (handler) throw new Error(`guard: an on…= attribute in ${path.relative(dist, p)} (${handler[0].slice(0, 80)}): the content policy would stop it, use a script`);
    const said = policy(html);
    if (!said) throw new Error(`guard: no <meta charset> in ${path.relative(dist, p)}`);
    await fs.writeFile(p, said);
  }
  // the scripts and the stylesheets are the site's own words too
  for (const f of await fs.readdir(path.join(dist, '_astro')).catch(() => [])) {
    if (!/\.(js|css)$/.test(f)) continue;
    const m = (await fs.readFile(path.join(dist, '_astro', f), 'utf8')).match(/wa\.me\/\+?\d{6,}|mailto:[a-z]|\+7[\s\u00a0(-]*\d{3}[\s\u00a0)-]*\d{3}[\s\u00a0-]*\d{2}/);
    if (m) throw new Error(`guard: «${m[0]}» can still be read in _astro/${f}`);
  }
  return pages.length;
}
