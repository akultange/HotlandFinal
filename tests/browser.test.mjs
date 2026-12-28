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
/** A page of its own that keeps what goes wrong on it. answered: past the preloader and the 18+ question. */
async function open(path, { answered = true, ...options } = {}) {
  const context = await browser.newContext({ ...COMPUTER, ...options });
  if (answered)
    await context.addInitScript(() => {
      try {
        sessionStorage.setItem('age_ok', '1');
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
      // a phone's browser zooms out to show a page that is too wide: its own width is no measure
      const wide = await page.evaluate(
        (screen) => Math.max(document.documentElement.scrollWidth, innerWidth) - screen,
        options.viewport.width,
      );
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
  assert.equal(await ground('#loader'), dark);
  await context.close();
});

/** The question is asked: over the page, once the preloader has gone by itself. */
const asked = (page) => page.waitForSelector('#gate[open]', { timeout: 12_000 });
const inert = (page) => page.locator('main').evaluate((main) => main.inert);

test('the preloader goes by itself, and the 18+ question stands until it is answered', { skip }, async () => {
  const page = await open('/ru/', { answered: false });
  const [loader, question] = [page.locator('#loader'), page.locator('#gate')];
  assert.ok(await loader.isVisible());
  assert.ok(!(await question.isVisible()));
  await asked(page);
  assert.ok(!(await loader.isVisible()));
  // the page behind it is out of reach: the keyboard goes round the card, and Esc does not close it
  assert.ok(await inert(page));
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    assert.ok(!(await page.evaluate(() => document.activeElement.closest('main, .hdr, .ft'))));
  }
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await asked(page);
  // «no» leads nowhere but back
  await page.locator('[data-gate-no]').click();
  assert.ok(await page.locator('#gate-bye').isVisible());
  assert.ok(await inert(page));
  await page.locator('[data-gate-back]').click();
  await page.locator('[data-gate-yes]').click();
  await question.waitFor({ state: 'hidden' });
  assert.ok(!(await inert(page)));
  assert.deepEqual(page.wrong, []);

  // on the same visit neither comes again; on the next only the preloader
  await page.goto(`${site.address}/ru/menu/`);
  assert.ok(!(await loader.isVisible()));
  assert.ok(!(await question.isVisible()));
  const answer = (await page.context().cookies()).find((c) => c.name === 'hotland_18');
  assert.ok(answer.expires > Date.now() / 1000 + 300 * 86_400);
  const next = await page.context().newPage();
  await next.goto(`${site.address}/ru/`);
  assert.ok(await next.locator('#loader').isVisible());
  await next.locator('#loader').waitFor({ state: 'hidden', timeout: 12_000 });
  await next.waitForTimeout(2200);
  assert.ok(!(await next.locator('#gate').isVisible()));
  assert.ok(!(await inert(next)));
  await page.context().close();
});

test('a press hurries the preloader on, and does not answer the question', { skip }, async () => {
  const page = await open('/ru/', { answered: false, ...PHONE });
  await page.waitForSelector('html.page-go');
  await page.locator('#loader').tap({ position: { x: 200, y: 400 } });
  await page.locator('#loader').waitFor({ state: 'hidden', timeout: 4000 });
  await asked(page);
  assert.deepEqual(page.wrong, []);
  await page.context().close();
});

test('for less motion there is no preloader, and the page is simply there', { skip }, async () => {
  const page = await open('/ru/', { answered: false, reducedMotion: 'reduce' });
  assert.ok(!(await page.locator('#loader').isVisible()));
  await asked(page);
  await page.locator('[data-gate-yes]').click();
  await page.locator('#gate').waitFor({ state: 'hidden' });
  assert.ok(await page.locator('main').isVisible());
  assert.deepEqual(page.wrong, []);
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
  await form.locator('[name=role]').first().check();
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

test('the first screen is drawn, and can be stopped from the keyboard', { skip }, async () => {
  const page = await open('/ru/', { reducedMotion: 'no-preference' });
  await page.locator('[data-hero-scene].is-live canvas').first().waitFor({ state: 'attached', timeout: 30_000 });
  const toggle = page.locator('[data-video-toggle]');
  const says = await toggle.innerText();
  await toggle.focus();
  await page.keyboard.press('Enter');
  assert.ok(await toggle.evaluate((b) => b.classList.contains('paused')));
  assert.notEqual(await toggle.innerText(), says);
  assert.deepEqual(page.wrong, []);
  await page.context().close();
});

test('for less motion every drawing stands still', { skip }, async () => {
  const page = await open('/ru/', { reducedMotion: 'reduce' });
  await read(page);
  assert.ok(await page.locator('.hv-still').isVisible());
  assert.equal(await page.locator('main video').count(), 0);
  assert.deepEqual(page.wrong, []);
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
