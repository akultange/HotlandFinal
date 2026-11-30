// The house rules' objects as the site loads them (HouseObjects.astro): lift.swift's cut-outs as WebP with their
// ground transparent, at most 1000 px on their long side.
//   node tools/house/objects.mjs <lift-dir> brand-envelope brand-stamp brand-badge brand-tag
import sharp from 'sharp';
const [dir, ...names] = process.argv.slice(2);
for (const name of names) {
  const file = `public/media/${name}-lift.webp`;
  const info = await sharp(`${dir}/${name}-lift.png`).resize(1000, 1000, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(file);
  console.log(file, info.width, info.height, Math.round(info.size / 1024) + ' KB');
}
