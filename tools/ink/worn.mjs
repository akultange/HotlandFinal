// The wear in the titles' ink (type.css, --worn): a mask, whole where the ink has held, with a few scuffs on the pen's slant and lost
// flecks. One tile that repeats both ways without a seam.
//   node tools/ink/worn.mjs        writes public/img/ink/worn.webp
import sharp from 'sharp';

const W = 1600;
const H = 800;
const LEAN = 0.364;
let seed = 77;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const f = (n) => n.toFixed(1);
let d = '';
/** One shape, drawn again wherever it crosses the tile's edge. */
const tiled = (x, y, reach, draw) => {
  for (const dx of [-W, 0, W])
    for (const dy of [-H, 0, H]) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx > -reach && cx < W + reach && cy > -reach && cy < H + reach) d += draw(cx, cy);
    }
};
/** A scuff: a sliver, pointed at both ends. */
const scuff = (x, y, len, w) =>
  tiled(x, y, len + 20, (cx, cy) => {
    const dx = (len * LEAN) / 2;
    const dy = len / 2;
    return `M${f(cx - dx)} ${f(cy + dy)}Q${f(cx - w)} ${f(cy)} ${f(cx + dx)} ${f(cy - dy)}Q${f(cx + w)} ${f(cy)} ${f(cx - dx)} ${f(cy + dy)}Z`;
  });
// where something has rubbed along: a sheaf of scuffs close together
for (let i = 0; i < 15; i++) {
  const x = rnd() * W;
  const y = rnd() * H;
  const n = 3 + Math.floor(rnd() * 6);
  for (let k = 0; k < n; k++)
    scuff(x + (rnd() - 0.5) * 46, y + (rnd() - 0.5) * 70, 60 + rnd() * 150, 0.8 + rnd() * 2.2);
}
// single ones, fine and long
for (let i = 0; i < 34; i++) scuff(rnd() * W, rnd() * H, 90 + rnd() * 260, 0.5 + rnd() * 1.1);
// flecks
for (let i = 0; i < 260; i++) {
  const r = 0.5 + rnd() ** 3 * 3.4;
  tiled(
    rnd() * W,
    rnd() * H,
    8,
    (cx, cy) =>
      `M${f(cx - r)} ${f(cy)}l${f(r * (0.6 + rnd()))} ${f(-r)} ${f(r)} ${f(r * rnd())} ${f(-r * 0.7)} ${f(r)}Z`,
  );
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path d="M0 0H${W}V${H}H0Z" fill="#fff"/><path fill="#000" d="${d}"/></svg>`;
// the drawing's white is what stays: its lightness becomes the mask's opacity
const { data, info } = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer({ resolveWithObject: true });
const rgba = Buffer.alloc(info.width * info.height * 4, 255);
for (let i = 0; i < info.width * info.height; i++) rgba[i * 4 + 3] = data[i * info.channels];
const out = new URL('../../public/img/ink/worn.webp', import.meta.url).pathname;
const { size } = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
  .webp({ quality: 1, alphaQuality: 60, effort: 6 })
  .toFile(decodeURIComponent(out));
console.log(`worn.webp ${(size / 1024).toFixed(1)} KB`);
