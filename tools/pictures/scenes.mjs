// The stills that stand in for the 3D scenes until they are ready, or where they can't be drawn, taken from the scenes
// themselves. Run it again when a scene changes, with the site being served (npm run dev, or npm run build and npm run
// preview):
//   node tools/pictures/scenes.mjs [door] [residents] [http://localhost:4321/ru/]
//   door         public/img/door/door-<window's shape>-<lit|dark>.webp: with the lamp on, and with only the sign burning
//   residents    src/assets/rooms/artists-<phone|laptop|desk>.webp
import sharp from 'sharp';
import { FRAMES } from '../../src/scenes/door/frames.js';
import { SOFTWARE, openBrowser } from './browser.mjs';

const args = process.argv.slice(2);
const home = args.find((a) => a.startsWith('http')) ?? 'http://localhost:4321/ru/';
const asked = args.filter((a) => !a.startsWith('http'));
const wanted = (name) => !asked.length || asked.includes(name);
const browser = await openBrowser(SOFTWARE);

/** A page of its own, told before it loads what to draw (window.hlStill, src/globals.d.ts). */
async function open({ width, height, dpr, phone = false }, still) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    isMobile: phone,
    hasTouch: phone,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => {
    throw e;
  });
  await page.addInitScript((s) => {
    window.hlStill = s;
  }, still);
  return page;
}
const save = async (picture, file, quality) => {
  const { width, height, size } = await sharp(picture)
    .removeAlpha()
    .webp({ quality, effort: 6, smartSubsample: true })
    .toFile(file);
  console.log(`${file}  ${width} x ${height}, ${Math.round(size / 1024)} KB`);
};

/** One frame of the door at each poster's size, read from the scene's own canvas. */
async function door() {
  for (const { id, w, h } of FRAMES) {
    // a phone's at half the size and two pixels to a point, as a phone draws it
    const dpr = w < 900 ? 2 : 1;
    for (const kind of ['lit', 'dark']) {
      const page = await open({ width: w / dpr, height: h / dpr, dpr }, { dpr, door: kind });
      await page.goto(`${home}?gl=3d`);
      await page.waitForFunction(() => window.hlStill.drawn, null, { timeout: 600_000 });
      const picture = Buffer.from(
        (await page.evaluate(() => document.getElementById('d3-scene').toDataURL())).split(',')[1],
        'base64',
      );
      const size = await sharp(picture).metadata();
      if (size.width !== w || size.height !== h)
        throw new Error(`the door ${id}: drawn ${size.width} x ${size.height}, wanted ${w} x ${h}`);
      await save(picture, `public/img/door/door-${id}-${kind}.webp`, kind === 'lit' ? 80 : 82);
      await page.context().close();
    }
  }
}

/** The residents' room as it stands once the page has come to it: the scene alone, its words left to the page. */
async function residents() {
  const SCREENS = [
    { id: 'phone', width: 390, height: 844, dpr: 2, phone: true },
    { id: 'laptop', width: 1440, height: 900, dpr: 1 },
    { id: 'desk', width: 1920, height: 1080, dpr: 1 },
  ];
  for (const screen of SCREENS) {
    const page = await open(screen, { dpr: screen.dpr });
    // past the 18+ question, and with a clock that can be held
    await page.addInitScript(() => {
      sessionStorage.setItem('age_ok', String(Date.now()));
      const now = performance.now.bind(performance),
        frame = window.requestAnimationFrame.bind(window);
      performance.now = () => window.held ?? now();
      window.requestAnimationFrame = (fn) => frame((t) => fn(window.held ?? t));
    });
    await page.goto(`${home}?gl=3d`);
    // down to the room as a visitor comes, a screen at a time
    const to = await page.evaluate(() => {
      const r = document.querySelector('.mco-track').getBoundingClientRect();
      return Math.round(r.top + scrollY + (r.height > innerHeight * 1.2 ? innerHeight * 0.6 : 0));
    });
    for (let y = 0; y <= to; y += screen.height) {
      await page.evaluate((v) => scrollTo(0, v), y);
      await page.waitForTimeout(250);
    }
    await page.evaluate((v) => scrollTo(0, v), to);
    await page.waitForFunction(() => document.querySelector('.mco')?.classList.contains('is-3d'), null, {
      timeout: 300_000,
    });
    // everything at rest, then the clock held and a few frames drawn at that moment
    await page.waitForTimeout(20_000);
    await page.evaluate(() => {
      window.held = 43210.5;
    });
    await page.waitForTimeout(4000);
    await page.addStyleTag({
      content: `
      body * { visibility: hidden !important; }
      .mco-stage { visibility: visible !important; mask: none !important; -webkit-mask: none !important; }
      .mco-stage::before, .mco-stage::after { display: none !important; }
      .mco-canvas { visibility: visible !important; }`,
    });
    await page.waitForTimeout(1500);
    await save(await page.locator('.mco-canvas').screenshot(), `src/assets/rooms/artists-${screen.id}.webp`, 80);
    await page.context().close();
  }
}

if (wanted('door')) await door();
if (wanted('residents')) await residents();
await browser.close();
