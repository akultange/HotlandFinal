// The site in a browser (the Chrome on this machine; CHROME: its path, where it isn't found by itself).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, test } from 'node:test';
import { SOFTWARE, openBrowser } from '../tools/pictures/browser.mjs';
import { SECRET, missing, serve } from './server.mjs';

let skip = missing, site, browser;
if (!skip) try { browser = await openBrowser(SOFTWARE); } catch { skip = 'Chrome is not found'; }
before(async () => { if (!skip) site = await serve({ RELAY_SECRET: SECRET }); });
after(async () => { await browser?.close(); site?.stop(); });

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const COMPUTER = { viewport: { width: 1440, height: 810 } };
/** A page of its own that keeps what goes wrong on it. answered: past the 18+ question. */
async function open(path, { answered = true, ...options } = {}) {
  const context = await browser.newContext({ ...COMPUTER, ...options });
  if (answered) await context.addInitScript(() => { try { sessionStorage.setItem('age_ok', String(Date.now())); } catch { /* no storage on an error page */ } });
  const page = await context.newPage();
  page.wrong = [];
  page.on('console', (m) => { if (m.type() === 'error') page.wrong.push(m.text()); });
  page.on('pageerror', (e) => page.wrong.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400) page.wrong.push(`${r.status()} ${r.url()}`); });
  await page.goto(site.address + path, { waitUntil: 'load' });
  return page;
}
/** From the top of the page to its foot, a screen at a time. */
const read = (page) => page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += innerHeight) {
    scrollTo({ top: y, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 120));
  }
});

const pages = missing ? [] : fs.readdirSync('dist/ru', { recursive: true }).map(String).filter((f) => f.endsWith('index.html')).map((f) => `/ru/${f.replaceAll('\\', '/').replace('index.html', '')}`);
for (const [screen, options] of [['a computer', COMPUTER], ['a phone', PHONE]]) {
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

test('the page can be read without scripts', { skip }, async () => {
  const page = await open('/ru/about/', { javaScriptEnabled: false, answered: false });
  assert.ok(await page.locator('h1').isVisible());
  assert.ok(!(await page.locator('#gate').isVisible()));
  await page.context().close();
});

test('a booking goes to the managers, and the guest is thanked', { skip }, async () => {
  // the relay has been here
  await fetch(`${site.address}/api/outbox`, { method: 'POST', headers: { 'x-relay-secret': SECRET } });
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

test('nothing is asked of Yandex before the visitor agrees', { skip }, async () => {
  const page = await open('/ru/about/');
  const asked = [];
  await page.route(/yandex/, (route) => { asked.push(route.request().url()); return route.fulfill({ contentType: 'text/javascript', body: '' }); });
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
    return route.fulfill({ response, body: (await response.text()).replace('</body>', '<script>window.slipped = 1</script><img src="x" onerror="window.slipped = 1"></body>') });
  });
  await page.goto(`${site.address}/ru/terms/`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.slipped), undefined);
  await context.close();
});
