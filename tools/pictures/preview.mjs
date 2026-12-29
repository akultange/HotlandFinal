// The picture a messenger or a social network shows when the site's address is sent: public/og/hotland.jpg, 1200 x 630.
//   node tools/pictures/preview.mjs
// The first shot of the opening film (public/video/hero-d.webp), and the club's logo at its foot (data/art-steel.ts), as on the home page.
// He and the name both stand within the middle square, which is all that WhatsApp may show.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { openBrowser } from './browser.mjs';

const root = new URL('../../', import.meta.url);
const stdin = {
  contents: `export { logoSteel } from './src/data/art-steel';`,
  resolveDir: fileURLToPath(root),
  loader: 'ts',
};
const art = (await build({ stdin, bundle: true, write: false, format: 'esm' })).outputFiles[0].text;
const { logoSteel: L } = await import(`data:text/javascript,${encodeURIComponent(art)}`);
const shot = fs.readFileSync(new URL('public/video/hero-d.webp', root)).toString('base64');

const W = 584,
  k = W / L.box[2];
const browser = await openBrowser();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; height: 630px; overflow: hidden; position: relative; background: #060708 url(data:image/webp;base64,${shot}) 50% 0 / 1260px; }
  body::before { content: ''; position: absolute; inset: 40% 0 0; background: linear-gradient(transparent, #000 88%); }
  svg { position: absolute; left: ${(1200 - W) / 2}px; top: ${(540 - L.foot * k).toFixed(1)}px; width: ${W}px; height: ${(L.box[3] * k).toFixed(1)}px; overflow: visible; }
</style><svg viewBox="0 0 ${L.box[2]} ${L.box[3]}"><defs>${L.defs}</defs>${L.under || ''}${L.aura}${L.sign}${L.core}${L.letters}<g${L.clip ? ` clip-path="url(#${L.clip})"` : ''}>${L.reflect}</g></svg>`);
await page.waitForTimeout(400);
await page.screenshot({ path: fileURLToPath(new URL('public/og/hotland.jpg', root)), type: 'jpeg', quality: 88 });
await browser.close();
console.log('public/og/hotland.jpg');
