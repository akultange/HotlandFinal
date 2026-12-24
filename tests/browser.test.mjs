// The pages in a browser (the Chrome on this machine; CHROME: its path, where it isn't found by itself).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright-core';
import { SECRET, missing, serve } from './server.mjs';

let skip = missing,
  site,
  browser;
if (!skip)
  try {
    browser = await chromium.launch({
      ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
      args: ['--hide-scrollbars'],
    });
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

const JOBS = ['artists', 'hostess', 'waiters', 'bartenders', 'managers'];
const touch = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true });
const PHONE = touch(390, 844);
const COMPUTER = { viewport: { width: 1440, height: 810 } };
const SCREENS = {
  'a computer': COMPUTER,
  'a small laptop': { viewport: { width: 1280, height: 620 } },
  'a very wide screen': { viewport: { width: 2560, height: 1080 } },
  'a phone': PHONE,
  'a small phone': touch(320, 568),
  'a phone on its side': touch(844, 390),
  'a tablet': touch(768, 954),
  'less motion': { ...PHONE, reducedMotion: 'reduce' },
};

/** A page of its own that keeps what goes wrong on it. The first screen's opening is not played, unless it is asked for. */
async function open(path, { opening = false, ...options } = COMPUTER) {
  const context = await browser.newContext(options);
  if (!opening && options.javaScriptEnabled !== false)
    await context.addInitScript(() => sessionStorage.setItem('seen', '1'));
  const page = await context.newPage();
  page.wrong = [];
  page.on('console', (m) => m.type() === 'error' && page.wrong.push(m.text()));
  page.on('pageerror', (e) => page.wrong.push(String(e)));
  page.on('response', (r) => r.status() >= 400 && page.wrong.push(`${r.status()} ${r.url()}`));
  await page.goto(site.address + path, { waitUntil: 'load' });
  return page;
}
const box = (locator) =>
  locator.evaluate((el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return { left, top, right, bottom };
  });
/** The box of the words themselves, whatever they stand in. */
const words = (locator) =>
  locator.evaluate((el) => {
    const range = document.createRange();
    const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const at = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    while (texts.nextNode()) {
      if (!texts.currentNode.data.trim()) continue;
      range.selectNodeContents(texts.currentNode);
      const { left, top, right, bottom } = range.getBoundingClientRect();
      if (right === left) continue; // not shown on this screen
      at.left = Math.min(at.left, left);
      at.top = Math.min(at.top, top);
      at.right = Math.max(at.right, right);
      at.bottom = Math.max(at.bottom, bottom);
    }
    return at;
  });

for (const [screen, options] of Object.entries(SCREENS)) {
  test(`every page is read to its foot without an error: ${screen}`, { skip }, async () => {
    for (const path of ['/', '/artists/', '/managers/', '/privacy/', '/nothing/']) {
      const page = await open(path, options);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.6) {
          scrollTo({ top: y, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 60));
        }
      });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(wide <= options.viewport.width, `${path}: ${wide}px wide`);
      assert.deepEqual(
        page.wrong.filter((w) => path !== '/nothing/' || !w.includes('404')),
        [],
        path,
      );
      await page.context().close();
    }
  });

  test(`the five jobs are all named on the first screen, each picture fills its box: ${screen}`, { skip }, async () => {
    const page = await open('/', options);
    const doors = page.locator('.doors > .door');
    assert.equal(await doors.count(), 5);
    const height = Math.max(options.viewport.height, 588); // under that the smallest phones scroll a little
    // on a wide screen the pictures begin on the first screen and go on under it
    const wide = options.viewport.width >= options.viewport.height;
    for (let i = 0; i < 5; i++) {
      const door = doors.nth(i);
      const at = await box(door),
        picture = await box(door.locator('.door-box'));
      const seen = wide ? picture.top + 40 : at.bottom - 1;
      assert.ok(at.top >= 0 && seen <= height, `${JOBS[i]}: ${JSON.stringify({ at, picture })}`);
      covers(await box(door.locator('.pic')), picture, JOBS[i]);
      const name = await words(door.locator('.door-name'));
      assert.ok(name.right <= at.right && name.bottom <= at.bottom + 1, `the name of ${JOBS[i]} is whole`);
    }
    // who the club is, and its street over the doors: clear of the logo, on the screen
    const who = await words(page.locator('.choice-words')),
      street = await box(page.locator('.choice-head .sky')),
      logo = await box(page.locator('.bar-logo .logo'));
    const { top } = await box(doors.first());
    assert.ok(Math.abs(street.bottom - top) < 1.5 && street.left >= 0 && street.right <= options.viewport.width);
    assert.ok(street.top > logo.bottom, 'the bar is a bar: nothing is drawn in it');
    assert.ok(who.bottom <= top && who.top > logo.bottom, JSON.stringify({ who, logo }));
    assert.deepEqual(await page.evaluate(touching), [], 'the words are clear of the towers, the names of their arrows');
    if (wide) {
      const beyond = await page.locator('h1').evaluate((el) => el.scrollWidth - el.clientWidth);
      assert.ok(beyond <= 0, `the heading is ${beyond}px longer than its place, and its last letter is cut`);
      const wall = await box(page.locator('.choice-head .sky-side').last()),
        card = await box(doors.last().locator('.door-box'));
      assert.ok(Math.abs(wall.right - card.right) < 2, 'the street ends where the cards end');
    }

    await page.goto(`${site.address}/hostess/`);
    await page.waitForTimeout(100);
    covers(await box(page.locator('.job-box .pic')), await box(page.locator('.job-box')), "the job's own page");
    await page.context().close();
  });
}
/** In the page: the first screen's lines of text that come too near a tower, and the names that reach their arrow. */
function touching() {
  const lines = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].filter((r) => r.width > 1);
  };
  const meet = (a, b) => a.left < b.right + 5 && a.right > b.left - 5 && a.top < b.bottom && a.bottom > b.top;
  const shown = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility());
  const towers = shown('.choice-head .sky-tower').map((el) => el.getBoundingClientRect());
  const found = shown('.choice-head :is(h1, p, .btn)')
    .filter((el) => lines(el).some((line) => towers.some((tower) => meet(line, tower))))
    .map((el) => el.textContent.trim());
  for (const arrow of shown('.choice .door-name > svg')) {
    const name = [...arrow.parentElement.querySelectorAll('span')].flatMap(lines);
    if (name.some((r) => r.right > arrow.getBoundingClientRect().left - 2)) found.push(arrow.parentElement.textContent);
  }
  return found;
}
function covers(picture, around, what) {
  for (const [side, sign] of Object.entries({ left: 1, top: 1, right: -1, bottom: -1 }))
    assert.ok((around[side] - picture[side]) * sign >= -0.6, `${what}: the picture ends inside its box at the ${side}`);
}

test('the first time the doors open over the name of the page; after that they are open', { skip }, async () => {
  for (const options of [COMPUTER, PHONE]) {
    const page = await open('/', { ...options, opening: true });
    const root = page.locator('html');
    assert.match(await root.getAttribute('class'), /\bfirst\b/);
    // on a phone what is said goes away as the doors open: there is time to read it. On a computer it stays
    if (options === PHONE) {
      const written = await page.evaluate(async () => {
        const all = document.getAnimations().filter((a) => a.effect.target.closest('.sky-large, .choice-title'));
        await Promise.all(all.map((a) => a.finished));
        return performance.now();
      });
      await page.waitForSelector('html.open', { state: 'attached' });
      assert.ok((await page.evaluate(() => performance.now())) - written > 1500, 'time to read who the club is');
    }
    await page.waitForFunction(() => !document.documentElement.classList.contains('first'), null, { timeout: 8000 });
    const opened = await page.locator('.door-box').evaluateAll((all) => all.map((el) => getComputedStyle(el).clipPath));
    assert.deepEqual(opened, Array(5).fill('none'));
    for (const said of ['h1', '.choice-words p', '.choice-head .sky-line', '.door-name'])
      assert.ok(await page.locator(said).first().isVisible(), said);
    assert.equal(await page.locator('.choice-more').isVisible(), options === COMPUTER);
    await page.reload();
    assert.doesNotMatch(await root.getAttribute('class'), /\bfirst\b/);
    assert.deepEqual(page.wrong, []);
    await page.context().close();
  }
});

// Chrome offers to translate the page, and the words grow longer
for (const [width, height] of [
  [1280, 620],
  [1440, 789],
  [1536, 703],
  [1920, 945],
])
  test(`translated by the browser the first screen still holds: ${width}×${height}`, { skip }, async () => {
    const page = await open('/', { viewport: { width, height } });
    await page.evaluate(() => {
      const say = (selector, text) => {
        const [first, ...rest] = document.querySelectorAll(selector);
        first.innerHTML = `<font><font>${text}</font></font>`;
        rest.forEach((el) => el.remove());
      };
      say('.choice-head h1', 'We are assembling the first team');
      say('.choice-words > p > span:first-child', "New men's club and karaoke");
      say('.choice-more .btn-main', 'Choose a role');
      say('.choice-more p', 'A one-minute questionnaire, a response within two days');
      say('[data-role="managers"] .door-name > span', 'Hall managers');
    });
    const { top } = await box(page.locator('.choice > .doors'));
    assert.ok((await words(page.locator('.choice-words'))).bottom < top && top < height - 60);
    assert.deepEqual(await page.evaluate(touching), []);
    await page.context().close();
  });

test('the first time says who the club is before anything else, and a touch is enough to go on', { skip }, async () => {
  for (const options of [COMPUTER, PHONE]) {
    const page = await open('/', { ...options, opening: true });
    // on a computer it is said where it stays; on a phone over the whole screen, and then it goes up to its place
    const wide = options === COMPUTER;
    await page.waitForSelector(wide ? 'html.told .choice-head .sky.draws' : 'html.told .sky-large');
    await page.waitForTimeout(2000);
    const street = await box(page.locator(wide ? '.choice-head .sky' : '.sky-large')),
      title = await box(page.locator(wide ? '.choice-words' : '.choice-what')),
      { height, width } = options.viewport;
    const said = page.locator(wide ? '.choice-words' : '.choice-what');
    assert.match(await said.innerText(), /мужской клуб\s+и\s+караоке/i);
    assert.ok(street.left >= 0 && street.right <= width && title.left >= 0 && title.right <= width);
    assert.ok(wide ? title.top < street.bottom : street.bottom < title.top);
    assert.ok(title.bottom < height && street.bottom < height);
    const counted = await page.evaluate(
      () =>
        new Promise((r) => {
          new PerformanceObserver(() => r(true)).observe({ type: 'largest-contentful-paint', buffered: true });
          setTimeout(r, 500, false);
        }),
    );
    assert.ok(counted, 'to the browser it is what the page shows: without it Lighthouse has nothing to measure');
    await page.mouse.click(width / 2, height - 20);
    assert.match(await page.locator('html').getAttribute('class'), /\bopen\b/);
    await page.waitForFunction(() => !document.documentElement.classList.contains('first'), null, { timeout: 4000 });
    assert.equal(new URL(page.url()).pathname, '/', 'that touch chose no job');
    assert.equal(await page.locator('.sky-large').count(), 0);
    assert.equal(await page.locator('.choice-head .sky').isVisible(), true);
    assert.deepEqual(page.wrong, []);
    await page.context().close();
  }
});

test(
  'a card is lit under the pointer and under the keyboard, moves nothing, and leads to its job',
  { skip },
  async () => {
    const page = await open('/');
    const places = () =>
      page.locator('.choice .door').evaluateAll((all) =>
        all.map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [x, y, width, height].map(Math.round);
        }),
      );
    const lit = (job) =>
      page
        .locator(`.choice [data-role="${job}"] .door-light`)
        .evaluate((el) => new DOMMatrix(getComputedStyle(el, '::before').transform).a > 0.98);
    const usual = await places();
    await page.hover('[data-role="waiters"] .door-name');
    await page.waitForTimeout(1300);
    assert.deepEqual([await lit('waiters'), await lit('hostess')], [true, false]);
    assert.deepEqual(await places(), usual, 'the others stay where they are');

    await page.mouse.move(5, 5);
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement?.matches('[data-role="managers"]'))) break;
    }
    await page.waitForTimeout(1300);
    assert.deepEqual([await lit('managers'), await lit('waiters')], [true, false]);
    await page.keyboard.press('Enter');
    await page.waitForURL('**/managers/');
    assert.equal((await page.locator('h1').textContent()).trim().replace(/\s+/g, ' '), 'Менеджеры зала');
    assert.deepEqual(page.wrong, []);
    await page.context().close();
  },
);

// the windows people really have: the screen without the browser's own bars
for (const [width, height] of [
  [1366, 625],
  [1536, 703],
  [1920, 945],
  [3440, 1300],
])
  test(
    `the button leads to the jobs, and no picture cuts a head or a raised hand: ${width}×${height}`,
    { skip },
    async () => {
      const page = await open('/', { viewport: { width, height } });
      await page.waitForTimeout(100);
      await page.click('.choice-more .btn-main');
      await page.waitForTimeout(1500);
      const bar = await box(page.locator('.bar'));
      for (const job of JOBS) {
        const door = page.locator(`.choice [data-role="${job}"]`);
        const around = await box(door.locator('.door-box')),
          picture = await box(door.locator('.pic'));
        const begins = await door.locator('.pic').evaluate((el) => Number(el.style.getPropertyValue('--tip')));
        assert.ok(begins > 0 && picture.top + begins * (picture.bottom - picture.top) > around.top + 6, job);
        covers(picture, around, job);
        const name = await words(door.locator('.door-name'));
        assert.ok(name.top > bar.bottom && around.bottom <= height, `${job} is not whole on the screen`);
      }
      await page.context().close();
    },
  );

test("a job's picture comes closer as its page is read, and never leaves its box", { skip }, async () => {
  const page = await open('/hostess/');
  const picture = page.locator('.job-box .pic');
  const wide = () => picture.evaluate((el) => el.getBoundingClientRect().width);
  const whole = await wide();
  for (const [part, closer] of [
    [0.3, 1.1],
    [0.8, 1.6],
  ]) {
    await page.evaluate(
      (k) => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * k, behavior: 'instant' }),
      part,
    );
    await page.waitForTimeout(200);
    assert.ok((await wide()) > whole * closer, `${part}: ${await wide()} against ${whole}`);
    covers(await box(picture), await box(page.locator('.job-box')), `read to ${part}`);
  }
  await page.context().close();
});

test('from job to job and back: every page is whole when it is there', { skip }, async () => {
  const page = await open('/');
  const whole = async (path) => {
    await page.waitForURL(site.address + path);
    await page.waitForTimeout(1900);
    assert.deepEqual(page.wrong, [], path);
    const left = await page.evaluate(() => ({
      passage: document.getAnimations().filter((a) => a.effect?.pseudoElement?.startsWith('::view-transition')).length,
      unseen: [...document.querySelectorAll('.door-box, .job-box, h1, h1 *, .job-under > *')].filter((el) => {
        const { opacity, clipPath } = getComputedStyle(el);
        return opacity !== '1' || !['none', 'inset(0px)'].includes(clipPath);
      }).length,
    }));
    assert.deepEqual(left, { passage: 0, unseen: 0 }, path);
  };
  await page.click('[data-role="hostess"]');
  await whole('/hostess/');
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.click('.others [data-role="bartenders"]');
  await whole('/bartenders/');
  assert.equal(await page.evaluate(() => scrollY), 0);
  // the browser's own Back: where it was read
  await page.goBack();
  await whole('/hostess/');
  assert.ok((await page.evaluate(() => scrollY)) > 1000);
  await page.click('.bar-back');
  await whole('/');
  await page.context().close();
});

test("on a phone the bar at the foot leads to the job's form and steps down over it", { skip }, async () => {
  const page = await open('/waiters/', PHONE);
  assert.ok(await page.locator('.dock .btn').isVisible());
  await page.waitForTimeout(300);
  await page.locator('.dock .btn').tap();
  await page.locator('.dock.away').waitFor({ state: 'attached' });
  await page.waitForFunction(() => {
    const { top } = document.querySelector('#apply-h').getBoundingClientRect();
    return top > 0 && top < innerHeight * 0.5;
  });
  await page.context().close();
});

test('the form says what is missing, one thing at a time, and an application goes', { skip }, async () => {
  const page = await open('/artists/');
  await page.locator('#apply').scrollIntoViewIfNeeded();
  const send = page.locator('#apply [type="submit"]');
  const said = page.locator('#apply [data-foot]');
  await send.click();
  assert.equal(await said.textContent(), 'Как вас зовут?');
  assert.equal(await page.evaluate(() => document.activeElement.name), 'name');
  await page.locator('#f-name').fill('Анна');
  await send.click();
  assert.equal(await said.textContent(), 'Оставьте телефон: по нему ответит менеджер.');
  await page.locator('#f-phone').fill('+7 900 123-45-67');
  await send.click();
  assert.equal(await said.textContent(), 'Отметьте согласие на обработку данных.');
  await page.locator('[name="consent"]').check();
  assert.equal(await said.textContent(), '');
  for (const kind of ['Танец', 'Вокал']) await page.locator('.chip', { hasText: kind }).click();
  await page.locator('#f-about').fill('Шесть лет на сцене');

  // the relay has not come yet: the words are kept and can be sent again
  await send.click();
  await page.locator('[data-end="failed"]').waitFor({ timeout: 15_000 });
  await fetch(`${site.address}/api/outbox`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-relay-secret': SECRET },
    body: '{}',
  });
  await page.locator('[data-again]').click();
  await page.locator('[data-end="sent"]').waitFor({ timeout: 15_000 });
  const [application] = site.waiting().filter((t) => t.includes('Анна'));
  assert.match(application, /Анкета: Артистка шоу — HOTLAND/);
  assert.match(application, /\+7 900 123-45-67/);
  assert.match(application, /Telegram/);
  assert.match(application, /Танец, Вокал\. Шесть лет на сцене/);
  await page.context().close();
});

test('without scripts everything is there: the choice, the job, its form, the way to the club', { skip }, async () => {
  const page = await open('/', { ...PHONE, javaScriptEnabled: false });
  assert.doesNotMatch(await page.content(), /<html[^>]*class="[^"]*(?:motion|first)/);
  assert.ok(await page.locator('[data-role="managers"]').isVisible());
  await page.locator('[data-role="artists"]').tap();
  await page.waitForURL('**/artists/');
  for (const words of ['Что даёт клуб', 'Что нужно', 'Как всё проходит', 'Анкета', 'Вопросы и ответы', 'Другие роли'])
    assert.ok(await page.getByRole('heading', { name: words, exact: true }).first().isVisible(), words);
  assert.ok(await page.locator('.foot a[href^="https://t.me/"]').isVisible());
  await page.context().close();
});
