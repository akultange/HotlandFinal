// The picture a messenger or a social network shows when the site's address is sent: public/og/hotland.jpg, 1200 x 630.
//   node tools/pictures/preview.mjs
// The club's logo (data/art-steel.ts) on the site's concrete, and nothing else. The name is 584 px of the 1200: Telegram
// and VK show the whole picture, WhatsApp may cut a square from its middle, and in both the name stays whole.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openBrowser } from './browser.mjs';

const root = new URL('../../', import.meta.url);
const L = JSON.parse(fs.readFileSync(new URL('src/data/art-steel.ts', root), 'utf8').match(/export const logoSteel = (\{.*?\}) as const;/s)[1]);
const stone = `data:image/webp;base64,${fs.readFileSync(new URL('public/img/concrete/concrete.webp', root)).toString('base64')}`;
const W = 584, k = W / L.box[2];
const mid = (L.top + L.foot) / 2;                       // the capitals' middle stands a little above the picture's

const browser = await openBrowser();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; background: #0b0b0c; }
  div { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #131314 url(${stone}) 46% 40% / 768px auto; }
  div::before { content: ''; position: absolute; inset: 0; background: radial-gradient(62% 80% at 49% 48%, rgb(7 7 8 / .5), rgb(7 7 8 / .76) 60%, rgb(7 7 8 / .93)); }
  div::after { content: ''; position: absolute; inset: 0; mix-blend-mode: screen; background: radial-gradient(21% 58% at 48.1% 50%, rgb(150 10 5 / .42), rgb(120 8 4 / .16) 45%, transparent 74%); }
  svg { position: absolute; z-index: 1; left: ${(1200 - W) / 2}px; top: ${(306 - mid * k).toFixed(1)}px; width: ${W}px; height: ${(L.box[3] * k).toFixed(1)}px; overflow: visible; }
</style><div><svg viewBox="0 0 ${L.box[2]} ${L.box[3]}"><defs>${L.defs}</defs>${L.under || ''}${L.aura}${L.sign}${L.core}${L.letters}<g${L.clip ? ` clip-path="url(#${L.clip})"` : ''}>${L.reflect}</g></svg></div>`);
await page.waitForTimeout(400);
await page.screenshot({ path: fileURLToPath(new URL('public/og/hotland.jpg', root)), type: 'jpeg', quality: 88 });
await browser.close();
console.log('public/og/hotland.jpg');
