// The picture a messenger or a social network shows when the site's address is sent: public/og/hotland.jpg, 1200 x 630.
//   node tools/pictures/preview.mjs
// The club's logo (data/art-steel.ts) on the site's wall, and the wall breaking through its light, drawn by the site's own
// code (src/scripts/break). The name is 584 px of the 1200: Telegram and VK show the whole picture, WhatsApp may cut a square
// from its middle, and in both the name stays whole.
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
const grain = `data:image/png;base64,${fs.readFileSync(new URL('public/img/wall/grain.png', root)).toString('base64')}`;

const W = 584,
  k = W / L.box[2];
const mid = (L.top + L.foot) / 2; // the capitals' middle stands a little above the picture's
const left = (1200 - W) / 2,
  top = 306 - mid * k;

const browser = await openBrowser(SOFTWARE);
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; background: #0c0c0d; }
  canvas { position: absolute; inset: 0; }
  body::after { content: ''; position: absolute; z-index: 2; inset: 0; background: url(${grain}) 0 0 / 128px 128px; }
  svg { position: absolute; z-index: 1; left: ${left}px; top: ${top.toFixed(1)}px; width: ${W}px; height: ${(L.box[3] * k).toFixed(1)}px; overflow: visible; }
</style><canvas></canvas><svg viewBox="0 0 ${L.box[2]} ${L.box[3]}"><defs>${L.defs}</defs>${L.under || ''}${L.aura}${L.sign}${L.core}${L.letters}<g${L.clip ? ` clip-path="url(#${L.clip})"` : ''}>${L.reflect}</g></svg>`);
await page.addScriptTag({ content: breaks });
await page.evaluate(
  ({ name, light, ends }) => {
    const H = 630,
      size = 1.5;
    const plan = { w: 1200, h: H, vh: H, covers: [], rising: [], size };
    // from the picture's top down to the light, and from its foot up to it (found upside down, then turned over)
    const over = (b) => ({ l: b.l, r: b.r, t: H - b.b, b: H - b.t });
    const a = globalThis.breaks.findBreak({
      ...plan,
      words: [name],
      from: [ends[0], -40],
      to: [light.x, light.t],
      seed: 55,
    });
    const z = globalThis.breaks.findBreak({
      ...plan,
      words: [over(name)],
      from: [ends[1], -40],
      to: [light.x, H - light.b],
      seed: 21,
    });
    for (let i = 0; i < z.pieces.length; i += 9) for (const y of [1, 3]) z.pieces[i + y] = H - z.pieces[i + y];
    for (let i = 0; i < z.chips.length; i += 5) z.chips[i + 1] = H - z.chips[i + 1];
    const both = (p) => Float32Array.from([...a[p], ...z[p]]);
    const pen = globalThis.breaks.pen(document.querySelector('canvas'), () => {});
    pen.load({ ...a, pieces: both('pieces'), chips: both('chips') }, size);
    pen.size(1200, H, 1);
    pen.draw(1e4, 0, 0, 1);
  },
  {
    name: { l: left - 10, r: left + W + 10, t: top + L.top * k - 16, b: top + L.foot * k + 16 },
    light: { x: left + (252.2 / 544.8) * W, t: 200, b: 420 },
    ends: [700, 450],
  },
);
await page.waitForTimeout(400);
await page.screenshot({ path: fileURLToPath(new URL('public/og/hotland.jpg', root)), type: 'jpeg', quality: 88 });
await browser.close();
console.log('public/og/hotland.jpg');
