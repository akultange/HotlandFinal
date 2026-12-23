// The stills that stand in for the residents' room until it is drawn, or where it can't be, taken from the room itself:
// src/assets/rooms/artists-<phone|laptop|desk>.webp. Run it again when the room changes, with the site being served (npm run
// dev, or npm run build and npm run preview):
//   node tools/pictures/residents.mjs [http://localhost:4321/ru/]
import sharp from 'sharp';
import { SOFTWARE, openBrowser } from './browser.mjs';

const home = process.argv[2] ?? 'http://localhost:4321/ru/';
const SCREENS = [
  { id: 'phone', width: 390, height: 844, dpr: 2, phone: true },
  { id: 'laptop', width: 1440, height: 900, dpr: 1, phone: false },
  { id: 'desk', width: 1920, height: 1080, dpr: 1, phone: false },
];

const browser = await openBrowser(SOFTWARE);
for (const { id, width, height, dpr, phone } of SCREENS) {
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
  // told before it loads to hold the room still (src/globals.d.ts), past the 18+ question, and with a clock that can be held
  await page.addInitScript(
    (still) => {
      window.hlStill = still;
      sessionStorage.setItem('age_ok', String(Date.now()));
      const now = performance.now.bind(performance),
        frame = window.requestAnimationFrame.bind(window);
      performance.now = () => window.held ?? now();
      window.requestAnimationFrame = (fn) => frame((t) => fn(window.held ?? t));
    },
    { dpr },
  );
  await page.goto(`${home}?gl=3d`);
  // down to the room as a visitor comes, a screen at a time
  const to = await page.evaluate(() => {
    const r = document.querySelector('.mco-track').getBoundingClientRect();
    return Math.round(r.top + scrollY + (r.height > innerHeight * 1.2 ? innerHeight * 0.6 : 0));
  });
  for (let y = 0; y <= to; y += height) {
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
  // the room alone, its words left to the page
  await page.addStyleTag({
    content: `
      body * { visibility: hidden !important; }
      .mco-stage { visibility: visible !important; mask: none !important; -webkit-mask: none !important; }
      .mco-stage::before, .mco-stage::after { display: none !important; }
      .mco-canvas { visibility: visible !important; }`,
  });
  await page.waitForTimeout(1500);
  const file = `src/assets/rooms/artists-${id}.webp`;
  const { size } = await sharp(await page.locator('.mco-canvas').screenshot())
    .removeAlpha()
    .webp({ quality: 80, effort: 6, smartSubsample: true })
    .toFile(file);
  console.log(`${file}  ${Math.round(size / 1024)} KB`);
  await context.close();
}
await browser.close();
