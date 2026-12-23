// The built pages, file by file (npm run build first): their heads, their links, what must never be readable in them, and
// the scripts allowed to run.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const DIST = path.resolve('dist');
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
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const text = (s) => s.replaceAll('&amp;', '&').replaceAll('&#38;', '&');

test('every page has one title, one description, one main heading and its address', () => {
  assert.ok(pages.length >= 9);
  for (const { file, html } of pages)
    for (const [what, re] of Object.entries({
      title: /<title>([^<]+)<\/title>/g,
      description: /<meta name="description" content="([^"]+)"/g,
      heading: /<h1\b([^>]*)>/g,
      address: /<link rel="canonical" href="([^"]+)"/g,
    }))
      assert.equal(all(html, re).length, 1, `${file}: ${what}`);
});

test('every link and picture leads to something that is there', () => {
  const places = new Map(pages.map(({ file, body }) => [file, new Set(all(body, /\sid="([^"]+)"/g))]));
  const missing = [];
  for (const { file, body, html } of pages) {
    const named = [
      ...all(body, /\s(?:href|src)="([^"]+)"/g),
      ...all(body, /\ssrcset="([^"]+)"/g).flatMap((set) => set.split(',').map((one) => one.trim().split(' ')[0])),
      ...all(html, /<link\b[^>]*\shref="([^"]+)"/g),
      ...all(html, /<meta property="og:image" content="https?:\/\/[^/]+([^"]+)"/g),
    ]
      .map(text)
      .filter((u) => !/^(?:[a-z]+:|\/\/|#$)/i.test(u));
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

const NAMES = {
  artists: 'Артистки шоу',
  hostess: 'Хостес',
  waiters: 'Официанты',
  bartenders: 'Бармены',
  managers: 'Менеджеры зала',
};
const words = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|\s+/g, ' ')
    .trim();

test('the first page leads to every job, and a job has a page, a preview and a line in the sitemap of its own', () => {
  const first = pages.find((p) => p.file === 'index.html');
  const map = read('sitemap.xml');
  for (const [slug, name] of Object.entries(NAMES)) {
    assert.match(first.body, new RegExp(`<a[^>]*href="/${slug}/"`), slug);
    const page = pages.find((p) => p.file === `${slug}/index.html`);
    assert.equal(words(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(page.body)[1]), name);
    assert.ok(files.includes(`cards/${slug}.jpg`), `the preview of ${slug}: npm run cards`);
    assert.ok(page.html.includes(`/cards/${slug}.jpg"`), slug);
    assert.ok(map.includes(`/${slug}/</loc>`), slug);
  }
});

test('the first page and every job say who the club is and where, for whoever has not heard of it', () => {
  for (const slug of ['', ...Object.keys(NAMES)]) {
    const { body } = pages.find((p) => p.file === `${slug && `${slug}/`}index.html`);
    const before = words(body.split('id="gives-h"')[0]);
    assert.match(before, /мужской клуб и караоке/i, slug);
    assert.match(before, /Новый Арбат, 21/, slug);
    assert.equal(all(body, /class="(sky)[\s"]/g).length, 1, `${slug}: the street, once`);
  }
});

test('the page of a job speaks of that job alone: the others are named only at its foot', () => {
  for (const [slug, name] of Object.entries(NAMES)) {
    const { body } = pages.find((p) => p.file === `${slug}/index.html`);
    const [own, foot] = body.split('id="others-h"');
    for (const [other, its] of Object.entries(NAMES)) {
      if (other === slug) continue;
      // in any case and number: «официант», «менеджера зала»
      const [first, second = ''] = its.split(' ');
      const it = new RegExp(first.replace(/[иы]$/, '\\S*') + (other === 'managers' ? ` ${second}` : ''), 'i');
      assert.doesNotMatch(words(own), it, `${name}: ${its}`);
      assert.match(words(foot), it, `${name}: ${its} at the foot`);
    }
  }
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
      /mailto:|tel:\+?\d|\+7[\s\u00a0(-]*\d{3}[\s\u00a0)-]*\d{3}/,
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

test('the server is given its rules, and nothing it should not have', () => {
  for (const file of ['.htaccess', 'api/index.php', 'api/.htaccess', 'robots.txt', 'sitemap.xml', '404.html'])
    assert.ok(files.includes(file), file);
  assert.deepEqual(
    files.filter((f) => /secrets\.php$|\.(?:md|map|ts|env|zip|psd|py)$|\.DS_Store/.test(f)),
    [],
  );
});
