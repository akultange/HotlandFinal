// The 18+ door's posters (src/door3d/frames.js): the scene itself drawn still at each poster's size, lit (the lamp on)
// and dark (only the sign burning), saved as public/img/door/door-<id>-<lit|dark>.webp. AgeGate.astro shows them
// while the scene loads, and the scene takes their place framed and lit exactly as they are, so run this again
// whenever the scene's look changes.
//   node tools/door3d/posters.mjs [address of a page with the door, served: npm run dev, or a build on a port]
// Playwright with Chrome (as raster.mjs; adjust the two paths below to where those are installed). Without a graphics
// card each frame is drawn in software: a few seconds each.
import { createRequire } from 'module';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { FRAMES } from '../../src/door3d/frames.js';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
const page = process.argv[2] || 'http://127.0.0.1:4321/ru/';
const only = process.argv[3] ? process.argv[3].split(',') : null;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await fs.mkdir('public/img/door', { recursive: true });
for (const f of FRAMES) {
  if (only && !only.includes(f.id)) continue;
  // a phone's poster at twice its window's size, as a phone draws the scene (and with a phone's measure of dust)
  const dpr = f.w < 900 ? 2 : 1;
  for (const kind of ['lit', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: f.w / dpr, height: f.h / dpr }, deviceScaleFactor: dpr });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.goto(`${page}?door=3d&d3poster=${kind}&dpr=${dpr}&msaa=4`, { waitUntil: 'load' });
    await p.waitForFunction(() => document.documentElement.dataset.d3poster === 'ready', null, { timeout: 600000 });
    const png = await p.evaluate(() => document.getElementById('d3-scene').toDataURL('image/png'));
    const buf = Buffer.from(png.split(',')[1], 'base64');
    const meta = await sharp(buf).metadata();
    if (meta.width !== f.w || meta.height !== f.h) throw new Error(`poster ${f.id}: drawn ${meta.width} x ${meta.height}, wanted ${f.w} x ${f.h}`);
    const out = `public/img/door/door-${f.id}-${kind}.webp`;
    await sharp(buf).removeAlpha().webp({ quality: kind === 'lit' ? 80 : 82, effort: 6, smartSubsample: true }).toFile(out);
    await fs.writeFile(`tools/door3d/out/door-${f.id}-${kind}.png`, buf).catch(() => {});
    console.log(out, `${((await fs.stat(out)).size / 1024).toFixed(0)} KB`, errs.length ? errs.join(' | ') : '');
    await ctx.close();
  }
}
await b.close();
