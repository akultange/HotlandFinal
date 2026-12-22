// The link-preview picture (public/og/hotland.jpg, 1200 x 630): what a messenger or a social network shows when the
// site's address is sent. The club's own logo (its brandbook's steel letters and the glowing sign, data/art-steel.ts)
// on the site's concrete, and nothing else. The name is 584px of the 1200: Telegram and VK show the whole picture,
// WhatsApp may cut a square from its middle, and in both the name stays whole. One picture for the three languages,
// as it carries no words.
//
//   node tools/og/og.mjs     (needs Playwright and a Chrome: npm i -D playwright, or point PLAYWRIGHT_FROM at a
//                             folder that has it; CHROME at the browser)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const L = JSON.parse(fs.readFileSync(path.join(root, 'src/data/art-steel.ts'), 'utf8').match(/export const logoSteel = (\{.*?\}) as const;/s)[1]);
const img = (f) => `data:image/webp;base64,${fs.readFileSync(path.join(root, 'public/img/concrete', f)).toString('base64')}`;
const W = 584, k = W / L.box[2], mid = (L.top + L.foot) / 2; // (the capitals' middle stands a little above the picture's)
const html = `<!doctype html><meta charset="utf-8"><style>
  html, body { margin: 0; background: #0b0b0c; }
  .p { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #131314 url(${img('concrete.webp')}) 46% 40% / 768px auto; }
  .p::before { content: ''; position: absolute; inset: 0; background: radial-gradient(62% 80% at 49% 48%, rgb(7 7 8 / .5), rgb(7 7 8 / .76) 60%, rgb(7 7 8 / .93)); }
  .p::after { content: ''; position: absolute; inset: 0; mix-blend-mode: screen; background: radial-gradient(21% 58% at 48.1% 50%, rgb(150 10 5 / .42), rgb(120 8 4 / .16) 45%, transparent 74%); }
  svg { position: absolute; z-index: 1; left: ${(1200 - W) / 2}px; top: ${(306 - mid * k).toFixed(1)}px; width: ${W}px; height: ${(L.box[3] * k).toFixed(1)}px; overflow: visible; }
</style><div class="p"><svg viewBox="0 0 ${L.box[2]} ${L.box[3]}"><defs>${L.defs}</defs>${L.under || ''}${L.aura}${L.sign}${L.core}${L.letters}<g${L.clip ? ` clip-path="url(#${L.clip})"` : ''}>${L.reflect}</g></svg></div>`;
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage();
await page.setContent(html);
await page.waitForTimeout(400);
const out = path.join(root, 'public/og/hotland.jpg');
await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
await browser.close();
console.log('written', out);
