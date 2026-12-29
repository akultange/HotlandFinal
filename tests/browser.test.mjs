// The site in a browser (the Chrome on this machine; CHROME: its path, where it isn't found by itself).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, test } from 'node:test';
import { SOFTWARE, openBrowser } from '../tools/pictures/browser.mjs';
import { SECRET, missing, serve } from './server.mjs';

let skip = missing,
  site,
  browser;
if (!skip)
  try {
    browser = await openBrowser(SOFTWARE);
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
      const off = await page.evaluate(() => {
        const { top, bottom } = document.querySelector('[data-wall]').getBoundingClientRect();
        return Math.max(Math.abs(top + scrollY), Math.abs(document.documentElement.scrollHeight - bottom - scrollY));
      });
      assert.ok(off <= 1, `${path}: the wall and the page end ${off}px apart`);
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

/** A phone at the 18+ door. card: with a graphics card; line: what the browser says of its line; slow: a line that is. */
async function atDoor({ card = false, line, slow = false }) {
  const context = await browser.newContext(PHONE);
  await context.addInitScript(
    (says) => {
      if (says.card) window.__hlGL = true;
      if (says.line) Object.defineProperty(Navigator.prototype, 'connection', { get: () => says.line });
    },
    { card, line },
  );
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
const SCENE = /three\.module|slab-/;

test('without a graphics card, on a slow line or saving data, the key opens the page at once', { skip }, async () => {
  const visitors = {
    'no graphics card': {},
    'a slow line': { card: true, slow: true },
    'saving data': { card: true, line: { effectiveType: '4g', saveData: true } },
  };
  for (const [name, visitor] of Object.entries(visitors)) {
    const page = await atDoor(visitor);
    await page.locator('.gk.is-rest').waitFor();
    await page.locator('[data-gate-yes]').click();
    await page.waitForFunction(() => document.documentElement.classList.contains('age-ok'), null, { timeout: 4000 });
    assert.ok(!(await page.locator('#gate').isVisible()), name);
    assert.ok(!page.asked.some((url) => SCENE.test(url)), `${name}: the 3D scene was asked for`);
    await page.context().close();
  }
});

test('a line the browser has not measured yet is not taken for a slow one', { skip }, async () => {
  // what Chrome says of any line until then
  const page = await atDoor({ card: true, line: { effectiveType: '4g', downlink: 1.45 } });
  await page.waitForRequest(SCENE);
  await page.context().close();
});

test('with the break running the page still answers a press', { skip }, async () => {
  const page = await open('/ru/membership/?gl=3d');
  await page.waitForSelector('html.breaks', { timeout: 20000 });
  const next = page.locator('.zones [data-op-key]').nth(2);
  await next.click();
  assert.equal(await next.getAttribute('aria-expanded'), 'true');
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

test('a headline that rises out of its mask keeps the tops of its Й and Ё', { skip }, async () => {
  const page = await open('/ru/', { reducedMotion: 'no-preference' });
  // the masks are the text splitter's own, so no page names their class: styles/motion.css
  await page.waitForSelector('main .sl-mask', { state: 'attached', timeout: 15_000 });
  const room = await page
    .locator('main .sl-mask')
    .first()
    .evaluate((m) => parseFloat(getComputedStyle(m).paddingTop) / parseFloat(getComputedStyle(m).fontSize));
  assert.ok(room >= 0.15, `${room}em above the line`);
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
