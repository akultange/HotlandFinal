// The artists' cut-outs as the site loads them (take v5, src/depth3d): from cutout.swift's masks, one grey picture per
// portrait, public/media/<name>-mask.webp, white where she is (as Vision drew it), at two thirds of the photograph's
// size (plenty for an edge that is feathered anyway). Grey on purpose: a lossy WebP keeps grey clean, but two masks
// packed into its colours bled into each other in bands. The scene makes the blurred one itself.
//   node tools/artists3d/masks.mjs <masks-dir> model-08-red-coat …
import sharp from 'sharp';
const [dir, ...names] = process.argv.slice(2);
for (const name of names) {
  const meta = await sharp(`public/media/${name}.webp`).metadata();
  const width = Math.round(meta.width * 0.66), height = Math.round(meta.height * 0.66);
  const file = `public/media/${name}-mask.webp`;
  const info = await sharp(`${dir}/${name}-mask.png`).resize(width, height).extractChannel(0).toColourspace('b-w').webp({ quality: 90, effort: 6 }).toFile(file);
  console.log(file, width, height, Math.round(info.size / 1024) + ' KB');
}
