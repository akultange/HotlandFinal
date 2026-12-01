// What is cast into the wall: the club's lily, pressed into the concrete in a wide lattice.
//   node tools/wall/cast.mjs
// The brandbook's second graphic element, the secret symbol ("embossed in the ice, pressed into the wax, inlaid in
// the concrete table"): on the page's wall it is a stamp left by the formwork, one every few hand-widths, set
// diamond-wise so the rows never line up into a grid. Drawn as a recess seen under a light from above: its floor in
// shadow, the upper lip's shadow just inside the top edge, the lower lip catching the light.
// The tile is 0.36 of the stone's width by a third of the stone's length (tools/wall/stone.mjs: 1.1245 of its
// width), so the lattice closes exactly where the stone's strip meets itself (styles/wall.css sizes it so).
// Writes public/img/wall/lilies.svg, and lily.svg: the same stamp alone, for a phone, where the lilies keep to the
// screen's edges (styles/wall.css, --cast-edge; 2026-12-01, Luka of the lattice's middle column behind every card:
// "move it somewhere else").
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const root = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const brand = fs.readFileSync(path.join(root, 'src', 'data', 'brand.ts'), 'utf8');
const LILY = brand.match(/export const LILY_MARK = '([^']+)'/)[1];
const [, , LW, LH] = brand.match(/export const LILY_MARK_BOX = '([^']+)'/)[1].split(' ').map(Number);

const STONE = 1.1245;                 // the stone strip's length over its width
const ACROSS = 0.36, DOWN = 3;        // the tile: this part of the stone's width, by the strip's length over this
const TW = +(1440 * ACROSS).toFixed(2), TH = +(1440 * STONE / DOWN).toFixed(2); // as it stands on a wall 1440 wide
const H = 124, k = H / LH, W = LW * k; // the stamp: a hand high there (smaller, its fine strokes read as a scratch)
const at = [[TW / 2, TH / 2], [0, 0], [TW, 0], [0, TH], [TW, TH]];
const box = `x="-6" y="-6" width="${(LW + 12).toFixed(2)}" height="${(LH + 12).toFixed(2)}"`;
// (the lips' shadow and light are the stamp's own shape less the same shape moved: what is left inside its top
// edges, and inside its bottom ones; the distances are in the lily's own units, before it is scaled)
// (the lily's strokes are fine: as a stamp it is cut a little fuller, by a line round its shape)
const defs = `<defs><path id="l" d="${LILY}" stroke-width="1.5" stroke-linejoin="round"/>` +
  `<mask id="t" maskUnits="userSpaceOnUse" ${box}><use href="#l" fill="#fff" stroke="#fff"/><use href="#l" y="2.4" fill="#000" stroke="#000"/></mask>` +
  `<mask id="b" maskUnits="userSpaceOnUse" ${box}><use href="#l" fill="#fff" stroke="#fff"/><use href="#l" y="-1.6" fill="#000" stroke="#000"/></mask>` +
  `<g id="m"><g opacity=".3"><use href="#l" y="1.5" fill="#fff" stroke="#fff"/></g><g opacity=".42"><use href="#l" fill="#000" stroke="#000"/></g>` +
  `<rect ${box} fill="#000" fill-opacity=".6" mask="url(#t)"/><rect ${box} fill="#fff" fill-opacity=".75" mask="url(#b)"/></g></defs>`;
const stamp = ([cx, cy]) => `<use href="#m" transform="translate(${(cx - W / 2).toFixed(2)} ${(cy - H / 2).toFixed(2)}) scale(${k.toFixed(4)})"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}" viewBox="0 0 ${TW} ${TH}">${defs}${at.map(stamp).join('')}</svg>\n`;
const out = path.join(root, 'public', 'img', 'wall', 'lilies.svg');
fs.writeFileSync(out, svg);
console.log('lilies.svg', TW, 'x', TH, (svg.length / 1024).toFixed(1), 'KB');
const one = `<svg xmlns="http://www.w3.org/2000/svg" width="${(LW + 12).toFixed(2)}" height="${(LH + 12).toFixed(2)}" viewBox="-6 -6 ${(LW + 12).toFixed(2)} ${(LH + 12).toFixed(2)}">${defs}<use href="#m"/></svg>`;
fs.writeFileSync(path.join(root, 'public', 'img', 'wall', 'lily.svg'), one);
console.log('lily.svg', (one.length / 1024).toFixed(1), 'KB');
