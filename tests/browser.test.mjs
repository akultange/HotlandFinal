// The site in a browser (the Chrome on this machine; CHROME: its path, where it isn't found by itself).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, test } from 'node:test';
import { openBrowser } from '../tools/pictures/browser.mjs';
import { SECRET, missing, serve } from './server.mjs';

let skip = missing,
  site,
  browser;
if (!skip)
  try {
    browser = await openBrowser();
  } catch {
    skip = 'Chrome is not found';
  }
before(async () => {
  if (!skip) site = await serve({ RELAY_SECRET: SECRET });
});
after(async () => {
  await browser?.close();
  site?.stop();
});

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const COMPUTER = { viewport: { width: 1440, height: 810 } };
/** A page of its own that keeps what goes wrong on it. answered: past the 18+ question. */
async function open(path, { answered = true, ...options } = {}) {
  const context = await browser.newContext({ ...COMPUTER, ...options });
  if (answered)
    await context.addInitScript(() => {
      try {
        sessionStorage.setItem('age_ok', String(Date.now()));
      } catch {
        /* no storage on an error page */
      }
    });
  const page = await context.newPage();
  page.wrong = [];
  page.on('console', (m) => {
    if (m.type() === 'error') page.wrong.push(m.text());
  });
  page.on('pageerror', (e) => page.wrong.push(String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400) page.wrong.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(site.address + path, { waitUntil: 'load' });
  return page;
}
/** From the top of the page to its foot, a screen at a time. */
const read = (page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 120));
    }
  });

const pages = missing
  ? []
  : fs
      .readdirSync('dist/ru', { recursive: true })
      .map(String)
      .filter((f) => f.endsWith('index.html'))
      .map((f) => `/ru/${f.replaceAll('\\', '/').replace('index.html', '')}`);
for (const [screen, options] of [
  ['a computer', COMPUTER],
  ['a phone', PHONE],
]) {
  test(`every page opens and is read to its foot without an error: ${screen}`, { skip }, async () => {
    for (const path of pages) {
      const page = await open(path, options);
      await read(page);
      assert.deepEqual(page.wrong, [], path);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(wide <= 0, `${path}: ${wide}px wider than the screen`);
      await page.context().close();
    }
  });
}

test('the bare address leads to the Russian site, and shows nothing but its dark on the way', { skip }, async () => {
  const context = await browser.newContext(PHONE);
  const page = await context.newPage();
  const ground = (selector) =>
    page.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundColor, selector);
  // the page as it stands while the next one is on its way: without the line that moves it on
  const standing = fs.readFileSync('dist/index.html', 'utf8').replace(/<meta http-equiv="refresh"[^>]*>/, '');
  await page.route('**/standing/', (route) => route.fulfill({ contentType: 'text/html', body: standing }));
  await page.goto(`${site.address}/standing/`);
  assert.ok(!(await page.getByText('English').isVisible()));
  const dark = await ground('body');
  await page.goto(`${site.address}/`, { waitUntil: 'commit' });
  await page.waitForURL('**/ru/');
  assert.equal(await ground('.gk'), dark);
  await context.close();
});

test('the 18+ door stands until the key is pressed, and is not asked again on the visit', { skip }, async () => {
  const page = await open('/ru/', { answered: false });
  const door = page.locator('#gate');
  assert.ok(await door.isVisible());
  await page.locator('[data-gate-yes]').click();
  await page.waitForFunction(() => document.documentElement.classList.contains('age-ok'), null, { timeout: 30_000 });
  assert.ok(!(await door.isVisible()));
  await page.goto(`${site.address}/ru/menu/`);
  assert.ok(!(await door.isVisible()));
  assert.deepEqual(page.wrong, []);
  await page.context().close();
});

/** A phone at the 18+ door. line: what the browser says of its line; slow: a line that is. */
async function atDoor({ line, slow = false, ...options }) {
  const context = await browser.newContext({ ...PHONE, ...options });
  if (line)
    await context.addInitScript((says) => {
      Object.defineProperty(Navigator.prototype, 'connection', { get: () => says });
    }, line);
  const page = await context.newPage();
  if (slow) {
    const speed = 1_500_000 / 8;
    const conditions = { offline: false, latency: 100, downloadThroughput: speed, uploadThroughput: speed };
    await (await context.newCDPSession(page)).send('Network.emulateNetworkConditions', conditions);
  }
  page.asked = [];
  page.on('request', (r) => page.asked.push(r.url()));
  await page.goto(`${site.address}/ru/`, { waitUntil: 'commit' });
  return page;
}
const FALL = /img\/key\/drop/;

test(
  'on a slow line, saving data or with less motion asked for, the key opens the page at once',
  { skip },
  async () => {
    const visitors = {
      'a slow line': { slow: true },
      'saving data': { line: { effectiveType: '4g', saveData: true } },
      'less motion': { reducedMotion: 'reduce' },
    };
    for (const [name, visitor] of Object.entries(visitors)) {
      const page = await atDoor(visitor);
      await page.locator('.gk.is-rest').waitFor();
      await page.locator('[data-gate-yes]').click();
      await page.waitForFunction(() => document.documentElement.classList.contains('age-ok'), null, { timeout: 4000 });
      assert.ok(!(await page.locator('#gate').isVisible()), name);
      assert.ok(!page.asked.some((url) => FALL.test(url)), `${name}: the film of the key was asked for`);
      await page.context().close();
    }
  },
);

test('a line the browser has not measured yet is not taken for a slow one', { skip }, async () => {
  // what Chrome says of any line until then
  const page = await atDoor({ line: { effectiveType: '4g', downlink: 1.45 } });
  await page.waitForRequest(FALL);
  await page.context().close();
});

test('the key can be pressed while it falls, and leads in once', { skip }, async () => {
  const page = await atDoor({ reducedMotion: 'no-preference' });
  await page.locator('.gk.is-playing').waitFor({ timeout: 15_000 });
  await page.locator('[data-gate-yes]').click();
  await page.waitForFunction(() => document.documentElement.classList.contains('age-ok'), null, { timeout: 8000 });
  assert.equal(await page.locator('.gk').count(), 1, 'the second half of the door is left on the page');
  assert.equal(await page.locator('body > [inert]').count(), 0, 'the page is still out of reach');
  await page.context().close();
});

test('a sign is hit when it is reached, and not before', { skip }, async () => {
  const page = await open('/ru/', { reducedMotion: 'no-preference' });
  const sign = page.locator('.sign').first();
  const is = (name) => sign.evaluate((el, n) => el.classList.contains(n), name);
  assert.ok(!(await is('is-hit')));
  await sign.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForSelector('.sign.is-ready.is-lit.is-hit', { timeout: 15_000 });
  await page.context().close();
});

test('the words on the wall are said once', { skip }, async () => {
  const page = await open('/ru/about/');
  const tree = await page.locator('main').ariaSnapshot();
  for (const words of ['heading "О нас"', 'heading "Правила дома"', 'Фото и видео в зале запрещены'])
    assert.equal(tree.replaceAll('\u00a0', ' ').split(words).length - 1, 1, words);
  await page.context().close();
});

test("a resident's name shows her picture, by a press or by the arrows", { skip }, async () => {
  const page = await open('/ru/');
  const names = page.locator('#models .cast-name, .cast .cast-name');
  const shown = () => page.locator('.cast-shot.on img').first().getAttribute('src');
  const first = await shown();
  await names.nth(2).click();
  assert.equal(await names.nth(2).getAttribute('aria-pressed'), 'true');
  const third = await shown();
  assert.notEqual(third, first);
  await page.keyboard.press('ArrowDown');
  assert.notEqual(await shown(), third);
  await page.context().close();
});

test('a photograph opens on the whole screen and gives the focus back', { skip }, async () => {
  const page = await open('/ru/gallery/');
  const one = page.locator('[data-view=photos]').nth(1);
  await one.click();
  await page.waitForSelector('#viewer[open] img');
  const src = () => page.locator('#viewer img').getAttribute('src');
  const was = await src();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await src(), was);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await src(), was);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#viewer:not([open])', { state: 'attached' });
  assert.ok(await one.evaluate((el) => el === document.activeElement));
  await page.context().close();
});

test('the page can be read without scripts', { skip }, async () => {
  const page = await open('/ru/about/', { javaScriptEnabled: false, answered: false });
  assert.ok(await page.locator('h1').isVisible());
  assert.ok(!(await page.locator('#gate').isVisible()));
  await page.context().close();
});

/** The relay has been here: the site knows that what it keeps is collected. */
const relayed = () => fetch(`${site.address}/api/outbox`, { method: 'POST', headers: { 'x-relay-secret': SECRET } });

test('a booking goes to the managers, and the guest is thanked', { skip }, async () => {
  await relayed();
  const page = await open('/ru/membership/', PHONE);
  await page.locator('main a[href*="/booking/"]').first().click();
  const form = page.locator('#book-dlg form');
  await form.locator('input[name=name]').fill('Иван Гость');
  await form.locator('input[name=phone]').fill('+7 999 111-22-33');
  await form.locator('input[name=consent]').press('Space');
  await form.locator('button[type=submit]').click();
  await page.waitForSelector('#book-dlg form[data-state=done]', { timeout: 15_000 });
  assert.ok(site.waiting().some((t) => t.includes('Иван Гость') && t.includes('+7 999 111-22-33')));
  assert.deepEqual(page.wrong, []);
  await page.context().close();
});

test('a question goes to the managers', { skip }, async () => {
  await relayed();
  const page = await open('/en/about/');
  await page.locator('main [data-contact=question]').first().click();
  const form = page.locator('#ask form');
  await form.locator('[name=name]').fill('John Guest');
  await form.locator('[name=phone]').fill('+44 7700 900123');
  await form.locator('[name=question]').fill('Is there a dress code?');
  await form.locator('[name=consent]').press('Space');
  await form.locator('button[type=submit]').click();
  await page.waitForSelector('#ask form[data-state=done]', { timeout: 15_000 });
  assert.ok(site.waiting().some((t) => t.includes('John Guest') && t.includes('Is there a dress code?')));
  assert.deepEqual(page.wrong, []);
  await page.context().close();
});

test('an application goes to the managers, step by step', { skip }, async () => {
  await relayed();
  const page = await open('/ru/careers/', PHONE);
  await page.locator('main [data-apply]').first().click();
  const form = page.locator('#apply-dlg form');
  await form.locator('[name=role]').first().check({ force: true });
  await form.locator('[name=name]').fill('Мария Гостева');
  await form.locator('[name=phone]').fill('8 916 000 00 01');
  await form.locator('[data-apl-next]').click();
  await form.locator('[name=consent]').press('Space');
  await form.locator('button[type=submit]').click();
  await page.waitForSelector('#apply-dlg form[data-step=done]', { timeout: 15_000 });
  assert.ok(site.waiting().some((t) => t.includes('Мария Гостева')));
  assert.deepEqual(page.wrong, []);
  await page.context().close();
});

test('a window opens from the keyboard, closes on Escape and gives the focus back', { skip }, async () => {
  const page = await open('/ru/booking/');
  const button = page.locator('main [data-book]').first();
  await page.keyboard.press('Escape'); // the page opens its window by itself
  await page.waitForSelector('#book-dlg:not([open])', { state: 'attached' });
  await button.focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('#book-dlg[open]');
  assert.ok(await page.evaluate(() => document.querySelector('#book-dlg').contains(document.activeElement)));
  await page.keyboard.press('Escape');
  await page.waitForSelector('#book-dlg:not([open])', { state: 'attached' });
  assert.ok(await button.evaluate((b) => b === document.activeElement));
  await page.context().close();
});

test("the menu's tabs are worked with the arrows", { skip }, async () => {
  const page = await open('/ru/menu/');
  const tabs = page.locator('[role=tab]');
  const chosen = () => page.locator('[role=tab][aria-selected=true]').getAttribute('id');
  await tabs.first().focus();
  assert.equal(await chosen(), 'tab-bar');
  await page.keyboard.press('ArrowRight');
  assert.equal(await chosen(), 'tab-kitchen');
  assert.ok(await page.locator('#kitchen').isVisible());
  assert.ok(!(await page.locator('#bar').isVisible()));
  await page.keyboard.press('End');
  assert.equal(await chosen(), 'tab-entry');
  await page.context().close();
});

test('nothing is asked of Yandex before the visitor agrees', { skip }, async () => {
  const page = await open('/ru/about/');
  const asked = [];
  await page.route(/yandex/, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: 'text/javascript', body: '' });
  });
  await page.locator('#cookie-settings').waitFor({ timeout: 15_000 });
  assert.deepEqual(asked, []);
  await page.locator('[data-ck=yes]').click();
  await page.waitForTimeout(1000);
  assert.ok(asked.length);
  await page.context().close();
});

test('a script slipped into a page does not run', { skip }, async () => {
  const context = await browser.newContext(COMPUTER);
  const page = await context.newPage();
  await page.route('**/ru/terms/', async (route) => {
    const response = await route.fetch();
    return route.fulfill({
      response,
      body: (await response.text()).replace(
        '</body>',
        '<script>window.slipped = 1</script><img src="x" onerror="window.slipped = 1"></body>',
      ),
    });
  });
  await page.goto(`${site.address}/ru/terms/`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.slipped), undefined);
  await context.close();
});
