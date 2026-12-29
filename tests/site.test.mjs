// The built site, file by file (npm run build first): the pages' heads, their links, what must never be readable in them,
// and the scripts allowed to run.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const DIST = path.resolve('dist');
const LANGUAGES = ['ru', 'en', 'zh'];
const files = fs
  .readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => path.relative(DIST, path.join(e.parentPath, e.name)).replaceAll('\\', '/'));
const read = (file) => fs.readFileSync(path.join(DIST, file), 'utf8');
const pages = files
  .filter((f) => f.endsWith('.html'))
  .map((file) => {
    const html = read(file);
    return { file, html, body: html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '') };
  });
/** The pages of the site itself: not the bare address and the 404. */
const full = pages.filter((p) => LANGUAGES.includes(p.file.split('/')[0]));
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const text = (s) => s.replaceAll('&amp;', '&').replaceAll('&#38;', '&');

test('there are pages, as many in each language', () => {
  const count = Object.fromEntries(LANGUAGES.map((l) => [l, full.filter((p) => p.file.startsWith(`${l}/`)).length]));
  assert.ok(count.ru >= 15);
  assert.deepEqual(new Set(Object.values(count)).size, 1, JSON.stringify(count));
});

test('every page has one title, one description, one main heading, its address and its other languages', () => {
  for (const { file, html } of full) {
    for (const [what, re] of Object.entries({
      title: /<title>([^<]+)<\/title>/g,
      description: /<meta name="description" content="([^"]+)"/g,
      heading: /<h1\b([^>]*)>/g,
      address: /<link rel="canonical" href="([^"]+)"/g,
    }))
      assert.equal(all(html, re).length, 1, `${file}: ${what}`);
    assert.deepEqual(
      all(html, /<link rel="alternate" hreflang="([^"]+)"/g).sort(),
      ['en', 'ru', 'x-default', 'zh-Hans'],
      file,
    );
  }
});

test("titles and descriptions are the pages' own", () => {
  for (const re of [/<title>([^<]+)<\/title>/, /<meta name="description" content="([^"]+)"/]) {
    const seen = new Map();
    for (const { file, html } of full) {
      const words = re.exec(html)[1];
      assert.ok(!seen.has(words), `${file} and ${seen.get(words)}: ${words}`);
      seen.set(words, file);
    }
  }
});

test('every link, picture and film leads to something that is there', () => {
  const places = new Map(pages.map(({ file, body }) => [file, new Set(all(body, /\sid="([^"]+)"/g))]));
  const missing = [];
  for (const { file, body, html } of pages) {
    const named = [
      ...all(body, /\s(?:href|src|poster|data-src|data-poster)="([^"]+)"/g),
      ...all(body, /\ssrcset="([^"]+)"/g).flatMap((s) => s.split(',').map((x) => x.trim().split(' ')[0])),
      ...all(html, /<link\b[^>]*\shref="([^"]+)"/g),
    ]
      .map(text)
      .filter((u) => u && !/^(?:[a-z]+:|\/\/)/i.test(u));
    for (const url of new Set(named)) {
      const to = new URL(url, `http://site/${file}`);
      let target = decodeURIComponent(to.pathname).slice(1);
      if (!target || target.endsWith('/')) target += 'index.html';
      if (!files.includes(target)) missing.push(`${file} → ${url}`);
      else if (to.hash.length > 1 && !places.get(target)?.has(decodeURIComponent(to.hash.slice(1))))
        missing.push(`${file} → ${url}: no such place on the page`);
    }
  }
  assert.deepEqual(missing, []);
});

test('no name used twice on a page, every picture described', () => {
  for (const { file, body } of pages) {
    const ids = all(body, /\sid="([^"]+)"/g);
    assert.equal(new Set(ids).size, ids.length, `${file}: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
    for (const img of all(body, /(<img\b[^>]*>)/g)) assert.match(img, /\salt(?:=|\s|>)/, `${file}: ${img}`);
  }
});

test('nothing for robots to collect, no notes left in the pages', () => {
  for (const { file, html, body } of pages) {
    assert.doesNotMatch(
      html,
      /wa\.me\/\+?\d|mailto:|tel:\+?\d|\+7[\s\u00a0(-]*\d{3}[\s\u00a0)-]*\d{3}/,
      `${file}: a number or a mail`,
    );
    assert.doesNotMatch(body, /[\w.%+-]+@[\w-]+\.\w{2,}/, `${file}: a mail`);
    assert.doesNotMatch(body, /<!--/, `${file}: a comment`);
  }
});

test('only the scripts named in the content policy stand in the pages', () => {
  const policy = /Content-Security-Policy "([^"]+)"/.exec(read('.htaccess'))[1];
  assert.doesNotMatch(policy, /script-src[^;]*'unsafe-(?:inline|eval)'/);
  for (const { file, html, body } of pages) {
    for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (!code || /\ssrc=|type="application\//.test(attributes)) continue;
      const hash = createHash('sha256').update(code).digest('base64');
      assert.ok(policy.includes(`'sha256-${hash}'`), `${file}: ${code.slice(0, 80)}`);
    }
    assert.doesNotMatch(body, /<[^>]+\son[a-z]+=/i, `${file}: an on…= attribute`);
  }
});

test('structured data can be read', () => {
  const blocks = full.flatMap((p) => all(p.html, /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g));
  assert.ok(blocks.length);
  for (const json of blocks) assert.ok(JSON.parse(json)['@context']);
});

test('search engines: the whole site is open to them, or the whole site is not', () => {
  assert.equal(new Set(full.map((p) => /<meta name="robots" content="noindex"/.test(p.html))).size, 1);
});

test('the sitemap names every page the home page leads to, and no other', () => {
  const reached = new Set(['ru/index.html']);
  for (const file of reached) {
    for (const url of all(pages.find((p) => p.file === file).body, /<a\b[^>]*\shref="(\/[^"#?]*)/g))
      reached.add(`${url.slice(1)}index.html`);
  }
  const listed = all(read('sitemap.xml'), /<loc>([^<]+)<\/loc>/g).map(
    (address) => `${new URL(address).pathname.slice(1)}index.html`,
  );
  assert.deepEqual(listed.sort(), [...reached].sort());
});

test('a messenger where the club has no account: its own site, and nothing about writing to the club there', () => {
  const lines = {
    whatsapp:
      /WhatsApp[^<]*(?:в сообщении|in the message|写在消息中)|напишите в WhatsApp|message us on WhatsApp|请通过WhatsApp/,
    telegram: /удобнее прислать в Telegram|easiest on Telegram|通过Telegram发送更方便/,
  };
  for (const { file, body } of full) {
    for (const [name, rest] of [
      ...body.matchAll(/href="https:\/\/(?:www\.)?(whatsapp|telegram)\.(?:com|org)\/([^"]*)"/g),
    ].map((m) => m.slice(1))) {
      assert.equal(rest, '', `${file}: more than the address of ${name}`);
      assert.doesNotMatch(body, lines[name], `${file}: ${name}`);
    }
  }
});

test('the list of nights is whole: a name, a date, a picture and its words for every night', () => {
  const { coming, past } = JSON.parse(fs.readFileSync('src/data/events.json', 'utf8'));
  const nights = [...coming, ...past];
  assert.equal(new Set(nights.map((n) => n.slug)).size, nights.length, 'two nights have one slug');
  for (const { slug, date, title } of nights) {
    assert.match(slug, /^[a-z0-9-]+$/);
    assert.ok(/^\d{4}-\d\d-\d\d$/.test(date) && !Number.isNaN(Date.parse(date)), `${slug}: the date ${date}`);
    assert.ok(title.ru && title.en, `${slug}: its name`);
  }
  for (const { slug, img, loop, alt } of coming) {
    assert.ok(alt.ru && alt.en && alt.zh, `${slug}: what is in the picture`);
    for (const file of loop ? [img, loop] : [img])
      assert.ok(fs.existsSync(`public/media/${file}`), `${slug}: no public/media/${file}`);
  }
});

test('the server is given its rules, and nothing it should not have', () => {
  for (const file of ['.htaccess', 'api/index.php', 'api/.htaccess', 'robots.txt', '404.html'])
    assert.ok(files.includes(file), file);
  assert.deepEqual(
    files.filter((f) => /secrets\.php$|\.(?:md|map|ts|env|zip|psd|py)$|\.DS_Store/.test(f)),
    [],
  );
});
