// The key alone (2026-12-18): the entrance's pictures for the version without her (AgeGate.astro, data/variants.ts
// 'entry'), made from the two stills Higgsfield's Nano Banana 3 drew from the key film's last frames with her taken out
// (tools/key/flight.md, 8): the same yard, gate and key, the key where it was, its chain going up out of the picture.
//   node tools/key/alone.mjs <wide.png> <upright.png>
// writes, in public/img/key:
//   key-alone-w.webp (1920 x 1080), key-alone-w-2k.webp (the drawing's own 2720 x 1530), and -p the same upright
//   key-alone-dark-w/p.webp (and -2k): the same picture with its lights down, only what burns red left (the gate's line, its
//     glow and its reflection, the sparks) on the door's own black (#070606): the entrance comes up out of it, and the
//     key's flight goes back into it (the camera turns to the door in the dark)
//   key-alone-under-w/p.webp: the picture carried on under its foot (gate.css .gk-foot, .gk-under), as under.py does
//     for her pictures: its last rows drawn on, smoothed and darkening into the door's black as they go
import sharp from 'sharp';

const [wide, upright] = process.argv.slice(2);
if (!wide || !upright) { console.error('usage: node tools/key/alone.mjs <wide.png> <upright.png>'); process.exit(1); }
const OUT = 'public/img/key';
const BLACK = [7, 6, 6];
const webp = (img, q = 82) => img.webp({ quality: q, effort: 6, smartSubsample: true });

async function raw(src, w, h) {
  const { data, info } = await sharp(src).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// the lights down: how red each pixel is (its red over its brightest other channel) keeps it; everything else goes to
// the door's black
function dark({ data, w, h }) {
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const k = smooth(14, 60, r - Math.max(g, b));
    for (let c = 0; c < 3; c++) out[i + c] = Math.round(BLACK[c] + (data[i + c] - BLACK[c]) * k);
  }
  return sharp(out, { raw: { width: w, height: h, channels: 3 } });
}

// the foot carried on: the last rows' average drawn on down, blurred more and darkening as it goes (under.py's recipe,
// its blur and darkening, with the last rows' own average in place of OpenCV's inpainting)
async function under({ data, w, h }, band) {
  const ctx = 24, row = new Float32Array(w * 3);
  for (let y = h - ctx; y < h; y++) for (let x = 0; x < w * 3; x++) row[x] += data[(y * w) * 3 + x] / ctx;
  const ext = Buffer.alloc(w * band * 3);
  for (let y = 0; y < band; y++) ext.set(Uint8Array.from(row, (v) => Math.round(v)), y * w * 3);
  const base = sharp(ext, { raw: { width: w, height: band, channels: 3 } });
  const soft = await base.clone().blur(12).raw().toBuffer();
  const wideB = await base.clone().blur(40).raw().toBuffer();
  const out = Buffer.alloc(ext.length);
  for (let y = 0; y < band; y++) {
    const t = y / (band - 1), a = Math.min(1, t / 0.25), b = Math.min(1, Math.max(0, (t - 0.15) / 0.6)), d = Math.pow(t, 1.2) * 0.9;
    for (let x = 0; x < w * 3; x++) {
      const i = y * w * 3 + x;
      const v = ext[i] * (1 - a) + (soft[i] * (1 - b) + wideB[i] * b) * a;
      out[i] = Math.round(v * (1 - d) + BLACK[x % 3] * d);
    }
  }
  return sharp(out, { raw: { width: w, height: band, channels: 3 } });
}

for (const [cut, src, W, H, band] of [['w', wide, 1920, 1080, 240], ['p', upright, 1080, 1920, 600]]) {
  const meta = await sharp(src).metadata();
  await webp(sharp(src).removeAlpha(), 80).toFile(`${OUT}/key-alone-${cut}-2k.webp`);
  await webp(sharp(src).removeAlpha().resize(W, H, { fit: 'fill', kernel: 'lanczos3' })).toFile(`${OUT}/key-alone-${cut}.webp`);
  const px = await raw(src, W, H);
  await webp(dark(px), 80).toFile(`${OUT}/key-alone-dark-${cut}.webp`);
  await webp(dark(await raw(src, meta.width, meta.height)), 80).toFile(`${OUT}/key-alone-dark-${cut}-2k.webp`);
  await webp(await under(px, band)).toFile(`${OUT}/key-alone-under-${cut}.webp`);
  console.log(`key-alone-${cut}: from ${meta.width} x ${meta.height}`);
}
