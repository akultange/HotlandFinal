// The 3D rooms' stills (the phone speed audit's fix 6, 2026-12-10): each room drawn by its own scene, settled where a
// visitor first meets it, at a phone's, a laptop's and a desktop's size, saved as src/assets/rooms/<room>-<size>.webp.
// The page shows a room's still from two screens off until its 3D is ready, and the 3D then fades in over it in the
// same place and light, so the room is never a row of empty frames (GalleryLantern.astro, ModelsRupture.astro).
// Run it again whenever a room's look, its first artist or its pictures change:
//   node tools/stills/render.mjs [address of the home page, served: npm run dev, or a build on a port] [rooms] [sizes]
//   e.g. node tools/stills/render.mjs http://127.0.0.1:4321/ru/        (all)
//        node tools/stills/render.mjs http://127.0.0.1:4321/ru/ artists phone
// Playwright with Chrome (as tools/door3d/posters.mjs; adjust the two paths below). Without a graphics card each room
// is drawn in software (?gl=3d lets it): about half a minute a still. On a computer with one (Luka's MSI) it is quicker
// and the same.
import { createRequire } from 'module';
import fs from 'node:fs/promises';
import sharp from 'sharp';
// (Playwright from this project if it has it (npm i --no-save playwright), else from the cloud workspace's tools;
// Chrome as installed: CHROME_PATH, the workspace's, or the system's own. In the cloud there is no graphics card, so
// it draws in software; on a computer with one, with the card)
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright')); }
const cloud = await fs.access('/usr/bin/google-chrome').then(() => true, () => false);
const launch = () => (cloud
  ? chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  : chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--ignore-gpu-blocklist'] }));

const page0 = process.argv[2] || 'http://127.0.0.1:4321/ru/';
const onlyRooms = process.argv[3] ? process.argv[3].split(',') : null;
const onlySizes = process.argv[4] ? process.argv[4].split(',') : null;

// where each room is first met, settled: the artists' column once its entrance is over (the first 60svh of its track,
// ModelsRupture.astro's INTRO; on a phone the section is a screen and isn't held), the first artist facing us; the gallery's loop with its section in the middle of the
// screen
const ROOMS = [
  {
    id: 'artists', box: '.mco', canvas: '.mco-canvas', stage: '.mco-stage',
    // (the sharpness each draws at once the page is still: scene.js budget(), held here so a slow software frame
    // can't lower it)
    dpr: { phone: 2, laptop: 1, desk: 1 },
    at: () => { const t = document.querySelector('.mco-track'), r = t.getBoundingClientRect(); return r.top + scrollY + (r.height > innerHeight * 1.2 ? innerHeight * 0.6 : 0); },
    // (only the scene: its words, its arrows and the stage's own shading stay live over the still)
    hide: '.mco-ui, .mco-ui *, .mco-from, .mco-from * { visibility: hidden !important; } .mco-stage { -webkit-mask-image: none !important; mask-image: none !important; } .mco-stage::before, .mco-stage::after { display: none !important; }',
  },
  {
    id: 'gallery', box: '.glt', canvas: '.glt-canvas', stage: '.glt-stage',
    dpr: { phone: 1.25, laptop: 1, desk: 0.88 },
    at: () => { const s = document.querySelector('.gpk'); const r = s.getBoundingClientRect(); return r.top + scrollY + r.height / 2 - innerHeight / 2; },
    hide: '.glt-stage { -webkit-mask-image: none !important; mask-image: none !important; } .glt-stage::before, .glt-stage::after { display: none !important; }',
  },
];
// a phone at twice its points, as the rooms draw on one; a laptop and a desktop at one to one
const SIZES = [
  { id: 'phone', w: 390, h: 844, dpr: 2, phone: true },
  { id: 'laptop', w: 1440, h: 900, dpr: 1 },
  { id: 'desk', w: 1920, h: 1080, dpr: 1 },
];
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
// before the page: no 18+ door (answered this visit), Safari's silence about the line, and a clock that can be held
const BEFORE = `
  try { sessionStorage.setItem('age_ok', String(Date.now())); } catch {}
  Object.defineProperty(Navigator.prototype, 'connection', { get: () => undefined, configurable: true });
  const now0 = performance.now.bind(performance);
  performance.now = () => (window.__held != null ? window.__held : now0());
  const raf0 = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf0((t) => cb(window.__held != null ? window.__held : t));
`;

const b = await launch();
await fs.mkdir('src/assets/rooms', { recursive: true });
await fs.mkdir('tools/stills/out', { recursive: true });
for (const room of ROOMS) {
  if (onlyRooms && !onlyRooms.includes(room.id)) continue;
  for (const size of SIZES) {
    if (onlySizes && !onlySizes.includes(size.id)) continue;
    const ctx = await b.newContext({
      viewport: { width: size.w, height: size.h }, deviceScaleFactor: size.dpr,
      ...(size.phone ? { isMobile: true, hasTouch: true, userAgent: UA } : {}),
    });
    await ctx.addInitScript(BEFORE);
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|POST/.test(m.text())) errs.push(m.text()); });
    await p.goto(`${page0}${page0.includes('?') ? '&' : '?'}gl=3d&dpr=${room.dpr[size.id]}`, { waitUntil: 'load' });
    // down to the room as a visitor would come, a screen at a time
    const target = Math.round(await p.evaluate(`(${room.at})()`));
    for (let y = 0; y < target; y = Math.min(target, y + size.h)) { await p.evaluate(`scrollTo(0, ${y})`); await p.waitForTimeout(250); }
    await p.evaluate(`scrollTo(0, ${target})`);
    await p.waitForFunction((sel) => document.querySelector(sel)?.classList.contains('is-3d'), room.box, { timeout: 300000 });
    // its pictures in and every easing come to rest; then the clock held, and a few frames drawn at that moment
    await p.waitForTimeout(20000);
    await p.evaluate('window.__held = 43210.5');
    await p.waitForTimeout(4000);
    await p.addStyleTag({ content: `body * { visibility: hidden !important; } ${room.stage}, ${room.stage} * { visibility: visible !important; } ${room.hide}` });
    await p.waitForTimeout(1500);
    const r = await p.evaluate((sel) => { const c = document.querySelector(sel).getBoundingClientRect(); return { x: c.left, y: c.top, width: c.width, height: c.height }; }, room.canvas);
    const png = await p.screenshot({ clip: r });
    const out = `src/assets/rooms/${room.id}-${size.id}.webp`;
    await sharp(png).removeAlpha().webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(out);
    await fs.writeFile(`tools/stills/out/${room.id}-${size.id}.png`, png);
    const m = await sharp(out).metadata();
    console.log(out, `${m.width}x${m.height}`, `${((await fs.stat(out)).size / 1024).toFixed(0)} KB`, errs.length ? errs.join(' | ') : '');
    await ctx.close();
  }
}
await b.close();
