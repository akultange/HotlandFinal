// The wall's stone, cut from the brandbook's own concrete so that it can travel.
//   node tools/wall/stone.mjs
// The brandbook's concrete (public/img/brand/concrete.webp) is one picture, lit: bright in the middle, its corners
// going dark. Held still behind the page that was right; a wall that moves as the page scrolls needs the stone and
// the light apart: the stone as an endless strip, evenly lit, and the light laid over it by the page (styles/wall.css:
// the same glow from above, the same dark corners, and the lamp that swings).
// So: the picture's own fall of light is taken out (each point divided by the light around it), and the strip is
// two lengths of the same stone, the second turned half round so nothing repeats in sight, joined where they meet
// by a cross-fade that keeps the grain's strength (a plain fade would leave a smooth band).
// Writes public/img/wall/stone.webp (the strip, 1920 wide) and stone-m.webp (for a phone).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const root = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const require = createRequire(path.join(root, 'package.json'));
const sharp = require('sharp');
const pub = (...p) => path.join(root, 'public', ...p);

const SRC = pub('img', 'brand', 'concrete.webp');
const { data, info } = await sharp(SRC).greyscale().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
// the light around each point: the picture itself, blurred wide
const lightBuf = await sharp(SRC).greyscale().blur(90).raw().toBuffer();
// the stone's own tone where the picture is brightest (the middle): what the evened stone settles on
let mid = 0, n = 0;
for (let y = Math.round(H * 0.3); y < H * 0.6; y++) for (let x = Math.round(W * 0.3); x < W * 0.7; x++) { mid += lightBuf[y * W + x]; n++; }
mid /= n;
// evened: stone = picture / light * mid. In the dark corners the picture holds little but its grain, and dividing
// would make that grain coarse, so the gain is held (never more than 2.1 times) and the rest made up by a lift.
const flat = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) {
  const L = Math.max(1, lightBuf[i]);
  const gain = Math.min(2.1, mid / L);
  flat[i] = mid + (data[i] - L) * gain;
}
// only the middle of the picture is used across (its far edges are the darkest and the coarsest once evened), scaled
// back to the full width; the whole height
const X0 = Math.round(W * 0.06), X1 = Math.round(W * 0.94), CW = X1 - X0;
const Y0 = Math.round(H * 0.05), Y1 = Math.round(H * 0.95), CH = Y1 - Y0;
const A = new Float32Array(CW * CH), B = new Float32Array(CW * CH);
for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
  const v = flat[(Y0 + y) * W + X0 + x];
  A[y * CW + x] = v;
  B[(CH - 1 - y) * CW + (CW - 1 - x)] = v; // the same stone turned half round
}
// the strip: A then B, each shortened by the band they share with the next (A's end fades into B's start, B's end
// into A's start), so the strip also meets itself
const BAND = 220, T = CH - BAND, SH = 2 * T;
const out = new Float32Array(CW * SH);
const join = (cur, nxt, y, x) => {
  // within the band at the end of `cur`, the start of `nxt` comes in; the grain's strength is kept
  const k = (y - (T - 0)) / BAND; // 0..1 across the band (y from T to CH)
  const a = Math.cos(k * Math.PI / 2), b = Math.sin(k * Math.PI / 2);
  return mid + ((cur[y * CW + x] - mid) * a + (nxt[(y - T) * CW + x] - mid) * b);
};
for (let y = 0; y < T; y++) for (let x = 0; x < CW; x++) {
  // the first BAND rows of each length are where the one before it fades out: written by the join below
  out[y * CW + x] = y < BAND ? 0 : A[y * CW + x];
  out[(T + y) * CW + x] = y < BAND ? 0 : B[y * CW + x];
}
for (let y = T; y < CH; y++) for (let x = 0; x < CW; x++) {
  out[y * CW + x] = join(A, B, y, x);                    // A's end into B's start: rows T .. T+BAND
  out[((y + T) % SH) * CW + x] = join(B, A, y, x);       // B's end into A's start: rows 0 .. BAND
}
const bytes = Buffer.alloc(CW * SH);
for (let i = 0; i < CW * SH; i++) bytes[i] = Math.max(0, Math.min(255, Math.round(out[i])));
const strip = sharp(bytes, { raw: { width: CW, height: SH, channels: 1 } });
const full = await strip.clone().resize({ width: 1920 }).webp({ quality: 70, effort: 6 }).toBuffer({ resolveWithObject: true });
fs.writeFileSync(pub('img', 'wall', 'stone.webp'), full.data);
const small = await strip.clone().resize({ width: 1100 }).webp({ quality: 68, effort: 6 }).toBuffer({ resolveWithObject: true });
fs.writeFileSync(pub('img', 'wall', 'stone-m.webp'), small.data);
console.log('mid tone', mid.toFixed(1), '| stone.webp', full.info.width, 'x', full.info.height, Math.round(full.data.length / 1024), 'KB', '| ratio', (full.info.height / full.info.width).toFixed(4),
  '| stone-m.webp', small.info.width, 'x', small.info.height, Math.round(small.data.length / 1024), 'KB');
