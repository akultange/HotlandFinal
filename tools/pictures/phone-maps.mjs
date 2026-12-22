// A phone's copies of the 3D scenes' maps, half their width: a phone draws each scene at about 1.3 to 2 times a screen of
// 390 points, so the full maps' finest level is never read there. A quarter of the pixels to fetch, decode and hold, and
// the same picture. Run it again when a map changes.
//   node tools/pictures/phone-maps.mjs
import sharp from 'sharp';

const MAPS = [
  // the 18+ door: its slab, the wall, the floor (the residents' room uses the last two as well)
  ['src/scenes/door/assets/slab', 384],
  ['src/scenes/door/assets/wall', 512],
  ['src/scenes/door/assets/floor', 512],
  // the residents' pillar
  ['src/scenes/residents/assets/pillar', 608],
];
// colour, relief (its channels kept sharper), occlusion and roughness; the floor has the one map
const KINDS = { c: 88, n: 92, o: 88, m: 88 };

for (const [map, width] of MAPS) {
  for (const [kind, quality] of Object.entries(KINDS)) {
    if ((kind === 'm') !== map.endsWith('floor')) continue;
    const out = `${map}-${kind}.phone.webp`;
    const { height, size } = await sharp(`${map}-${kind}.webp`)
      .resize({ width, kernel: 'lanczos3' })
      .webp({ quality, effort: 6, smartSubsample: true })
      .toFile(out);
    console.log(`${out}  ${width} x ${height}, ${Math.round(size / 1024)} KB`);
  }
}
