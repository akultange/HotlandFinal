// The phone's corridor as frames. The corridor's own scene walked a step at a time on a phone's screen, each frame
// drawn at the phone's own sharpness (1.3x: so its glow spreads exactly as the phone's does) and multisampled (so its
// edges come out smoother than the phone draws them live), saved as src/assets/corridor/phone-NNN.webp.
import { createRequire } from 'module';
import fs from 'node:fs/promises';
import sharp from 'sharp';
// Playwright from this project if it has it (npm i --no-save playwright), else from the cloud workspace's tools;
// Chrome as installed: CHROME_PATH, the workspace's, or the system's own.
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright')); }
const cloud = await fs.access('/usr/bin/google-chrome').then(() => true, () => false);
const launch = () => (cloud
  ? chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  : chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--ignore-gpu-blocklist'] }));

const page0 = process.argv[2] || 'http://127.0.0.1:4321/ru/';
const N = +(process.argv[3] || 96);
// The frames stand at even steps of the way (so each moves the eye as far as the last), to 99% of it: past that the
// light has taken the screen (Corridor.astro, PHONE.light).
const U_MAX = 0.99;
const sAt = (u) => 1 - Math.pow(1 - u, 2 / 3);
const DRAW = 1.3;   // The phone's own

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA });
await ctx.addInitScript(`try { sessionStorage.setItem('age_ok', String(Date.now())); } catch {}
  Object.defineProperty(Navigator.prototype, 'connection', { get: () => undefined, configurable: true });`);
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${page0}${page0.includes('?') ? '&' : '?'}gl=3d&corr=3d&corrframes&corrdpr=${DRAW}`, { waitUntil: 'load' });
const top = await p.evaluate(() => Math.round(document.querySelector('.corr').getBoundingClientRect().top + scrollY - innerHeight));
for (let y = 0; y < top; y = Math.min(top, y + 844)) { await p.evaluate(`scrollTo(0, ${y})`); await p.waitForTimeout(200); }
await p.waitForFunction(() => !!window.__corr && document.querySelector('.corr')?.classList.contains('is-3d'), null, { timeout: 300000 });
await p.waitForTimeout(8000);
const [cw, ch] = await p.evaluate(() => window.__corr.size());
console.log(`drawing ${N} frames at ${cw}x${ch}`);
await fs.mkdir('src/assets/corridor', { recursive: true });
let bytes = 0;
for (let i = 0; i < N; i++) {
  const u = (i / (N - 1)) * U_MAX;
  // the haze drifts and the grain changes as the guest walks: about twelve seconds of it over the whole walk
  const png = await p.evaluate(([s, t]) => window.__corr.shot(s, t), [sAt(u), 20 + i * 0.125]);
  const buf = Buffer.from(png.split(',')[1], 'base64');
  const out = `src/assets/corridor/phone-${String(i).padStart(3, '0')}.webp`;
  await sharp(buf).removeAlpha().webp({ quality: 76, effort: 6, smartSubsample: true }).toFile(out);
  bytes += (await fs.stat(out)).size;
  if (i % 12 === 0 || i === N - 1) console.log(out, `${(bytes / 1024).toFixed(0)} KB so far`);
}
console.log(`done: ${N} frames, ${(bytes / 1024 / 1024).toFixed(2)} MB`, errs.length ? errs.join(' | ') : '');
await b.close();
