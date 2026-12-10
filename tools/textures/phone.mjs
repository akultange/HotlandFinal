// Phone copies of the 3D rooms' maps (the phone audit's fix 3, 2026-12-10). A phone draws each room at about 1.3 to
// 2 times a 390-point screen, so it never reads the top level of the full maps: the graphics card samples their
// smaller copies anyway. Made once from the full maps, half their width, so a phone downloads, decodes and holds a
// quarter of the pixels with the same picture on its screen. Run again whenever a full map changes:
//   node tools/textures/phone.mjs
// (Each copy sits beside its map as <name>.phone.webp; the scenes pick it where `small` is true.)
import sharp from 'sharp';
import { statSync } from 'node:fs';

const maps = [
  // the artists' column (rupture3d)
  ['src/column3d/assets/pillar-c.webp', 608, 88],
  ['src/column3d/assets/pillar-n.webp', 608, 92],
  ['src/column3d/assets/pillar-o.webp', 608, 88],
  // the club's stone, floor: the artists' room, the gallery, the 18+ door
  ['src/door3d/assets/wall-c.webp', 512, 88],
  ['src/door3d/assets/wall-n.webp', 512, 92],
  ['src/door3d/assets/wall-o.webp', 512, 88],
  ['src/door3d/assets/floor-m.webp', 512, 88],
  // the 18+ door's slab, for a phone shown the live 3D door
  ['src/door3d/assets/slab-c.webp', 384, 88],
  ['src/door3d/assets/slab-n.webp', 384, 92],
  ['src/door3d/assets/slab-o.webp', 384, 88],
];

const kB = (f) => (statSync(f).size / 1024).toFixed(0);
for (const [src, width, quality] of maps) {
  const out = src.replace(/\.webp$/, '.phone.webp');
  // (normal maps keep their colour channels sharper: smartSubsample, and a higher quality)
  await sharp(src).resize({ width, kernel: 'lanczos3' }).webp({ quality, effort: 6, smartSubsample: true }).toFile(out);
  const m = await sharp(out).metadata();
  console.log(`${out}  ${m.width}x${m.height}  ${kB(src)} kB -> ${kB(out)} kB`);
}
