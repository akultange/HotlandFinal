// The picture a messenger or a social network shows when the site's address is sent: public/og/hotland.jpg, 1200 x 630.
//   node tools/pictures/preview.mjs
// The club's logo (data/art-steel.ts) on the site's wall (src/styles/wall.css), under its red lamp, and the break coming down on its
// light, drawn by the site's own code (src/scripts/break), as at the foot of every page. The name is 584 px of the 1200: Telegram and VK show the whole picture,
// WhatsApp may cut a square from its middle, and in both the name stays whole.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { SOFTWARE, openBrowser } from './browser.mjs';

const root = new URL('../../', import.meta.url);
/** Some of the site's own modules, as one script. */
const pack = async (contents, format, globalName) => {
  const stdin = { contents, resolveDir: fileURLToPath(root), loader: 'ts' };
  const made = await build({ stdin, bundle: true, write: false, format, globalName });
  return made.outputFiles[0].text;
};
const art = await pack(`export { logoSteel } from './src/data/art-steel';`, 'esm');
const { logoSteel: L } = await import(`data:text/javascript,${encodeURIComponent(art)}`);
const breaks = await pack(
  `export { pen } from './src/scripts/break/draw'; export { findBreak } from './src/scripts/break/path';`,
  'iife',
  'breaks',
);
const wall = (name, type) =>
  `url(data:image/${type};base64,${fs.readFileSync(new URL(`public/img/wall/${name}.${type}`, root)).toString('base64')})`;
/** The wall's colours, as src/styles/global.css has them. */
const colour = (name) => fs.readFileSync(new URL('src/styles/global.css', root), 'utf8').match(`--${name}: (#\\w+)`)[1];
const [dark, seen, warm, red] = ['wall', 'wall-seen', 'lamp-warm', 'lamp-red'].map(colour);
/** The lamps: where each one's light lies (left, top, width), its colour, how bright. */
const lamps = [{ box: [-60, -150, 1320], colour: red, o: 0.95 }];

const W = 584,
  k = W / L.box[2];
const mid = (L.top + L.foot) / 2; // the capitals' middle stands a little above the picture's
const left = (1200 - W) / 2,
  top = 306 - mid * k;

const browser = await openBrowser(SOFTWARE);
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; height: 630px; overflow: hidden; position: relative; }
  body, .lamp { background: ${wall('plaster', 'webp')} 0 0 / 1400px; }
  body { background: linear-gradient(color-mix(in srgb, ${dark} 89%, #000) 0 0), ${wall('plaster', 'webp')} 0 0 / 1400px, color-mix(in srgb, ${warm} 11%, #000); background-blend-mode: screen, multiply; }
  .lamp { position: absolute; aspect-ratio: 38 / 31; background-color: var(--c); background-blend-mode: multiply; mask: ${wall('lamp', 'webp')} 0 0 / 100% 100% no-repeat; }
  canvas { position: absolute; inset: 0; }
  body::after { content: ''; position: absolute; z-index: 2; inset: 0; background: ${wall('grain', 'png')}; }
  svg { position: absolute; z-index: 1; left: ${left}px; top: ${top.toFixed(1)}px; width: ${W}px; height: ${(L.box[3] * k).toFixed(1)}px; overflow: visible; }
</style>${lamps.map(({ box: [x, y, w], colour, o }) => `<div class="lamp" style="left:${x}px;top:${y}px;width:${w}px;opacity:${o};--c:${colour}"></div>`).join('')}<canvas></canvas><svg viewBox="0 0 ${L.box[2]} ${L.box[3]}"><defs>${L.defs}</defs>${L.under || ''}${L.aura}${L.sign}${L.core}${L.letters}<g${L.clip ? ` clip-path="url(#${L.clip})"` : ''}>${L.reflect}</g></svg>`);
await page.addScriptTag({ content: breaks });
await page.evaluate(
  ({ name, to, lamps, seen }) => {
    const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const plan = { w: 1200, h: 630, vh: 630, words: [name], covers: [], rising: [], size: 1, big: 1.7, seed: 3 };
    const pen = globalThis.breaks.pen(document.querySelector('canvas'), () => {});
    pen.load(
      globalThis.breaks.findBreak({ ...plan, from: [930, -30], to }),
      lamps.map(({ box: [x, y, w], colour, o }) => ({ box: [x, y, w, (w * 31) / 38], tint: [...parts(colour), o] })),
      parts(seen),
    );
    pen.size(1200, 630, 1);
    pen.draw(1e4, 0, 0.68, 0);
  },
  {
    name: { l: left - 10, r: left + W + 10, t: top + L.top * k - 16, b: top + L.foot * k + 16 },
    to: [left + (252.2 / 544.8) * W, 208],
    lamps,
    seen,
  },
);
await page.waitForTimeout(400);
await page.screenshot({ path: fileURLToPath(new URL('public/og/hotland.jpg', root)), type: 'jpeg', quality: 88 });
await browser.close();
console.log('public/og/hotland.jpg');
