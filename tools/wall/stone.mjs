// The wall's stone, cut from the brandbook's own concrete so that it can travel.
//   node tools/wall/stone.mjs
// The brandbook's concrete (public/img/brand/concrete.webp) is one picture, lit: bright in the middle, its corners
// going dark. Held still behind the page that was right; a wall that moves as the page scrolls needs the stone and
// the light apart: the stone as an endless strip, evenly lit, and the light laid over it by the page (styles/wall.css:
// the same glow from above, the same dark corners, and the lamp that swings).
// So: the picture's own fall of light is taken out (each point divided by the light around it), and the strip is
// two lengths of the same stone, the second turned half round so nothing repeats in sight, joined where they meet
// by a cross-fade that keeps the grain's strength (a plain fade would leave a smooth band).
// Writes public/img/wall/stone@2x.avif (the strip 2880 wide), stone.avif and stone.webp (1920), stone-m.webp (1100).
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
// The stone is black, lit as a black stone is lit (2026-12-05, Gio: "almost black concrete, not a grey one, it feels
// more premium", then "darker more, black concrete like this", the art director's graphite basalt). Black is not a
// darker grey: the basalt is black where its hollows are and graphite where the light catches a ridge. Taking the
// strip's tone down alone (to about 24, the first try that day) left a grey veil without one black in it. So the
// grain is read as relief, the picture's light and dark taken as high and low, and lit by a lamp from above and a
// little to the left: a face turned to the lamp catches it, a face turned away goes black. Under that, the stone's
// own colour is a near black (BODY), its grain only a little of its strength (GRAIN). The relief is the picture at
// four sizes (RELIEF: [blur, share]), each counted at its own strength: the grain alone makes a wall of even bumps,
// a plaster, so the broad sizes lay faces under it as the basalt has, some turned to the light and some away, the
// fine grain on them. STRENGTH is how far it lights and darkens; the light falls off as a lamp's does (GAMMA: the
// hollows go black faster than the faces brighten); and the few bright specks the picture has are held under KNEE,
// so nothing glitters. (Saved at quality 84: this dark, a lower quality smooths the relief away.)
// High contrast since 2026-12-08 (Gio: "concrete bg: high contrast, dark, almost black, but still high contrast, not
// grey like we have now"). Lit in broad faces, the black of 12-05 was mostly middle tones, soft light spread wide,
// and a wall of soft middle tones reads as grey stone however dark it is. Now the light is caught by the grain alone,
// by the edges of its pits and stones (RELIEF: the fine sizes only), and falls off steeply (GAMMA 2.8): the ground
// goes truly black and the grain stands out of it in crisp points of light. The broad faces no longer light the wall
// themselves; they only make the grain's light stronger or weaker across it (BROAD, MOD), so the wall still has its
// lie without one grey patch. KNEE (with KNEE_SLOPE above it) keeps the brightest points from glittering.
// Darker and calmer since 2026-12-14 (Gio: "too much, it fucks up the contrast ... dividers are not visible ... make it
// darker"): the light at less than half (LEVEL, below: .3 where it was .75), the brightest points held lower (KNEE 30
// where it was 42), the broad swells under the stones kept at three quarters of their height (SWELL, below) and their
// long streaks of light no longer laid over the wall (MOD 0 where it was .3). The same numbers light the wall on the
// graphics card (scripts/wallgl.ts, LIT), so the two are the same wall where the lamp hangs on a page's first screen.
const BODY = 8, GRAIN = 0.15, STRENGTH = 0.72, GAMMA = 2.8, KNEE = 30, KNEE_SLOPE = 0.28;
const RELIEF = [[1, 0.25], [1.6, 0.3], [2.5, 0.15], [5, 0.2], [12, 0.1]], BROAD = [[30, 0.5], [60, 0.5]], MOD = 0;
const LX = -0.45, LY = -0.89; // towards the lamp, in the picture (y runs down): above, a little to the left
// a blur, across held at the edges, along the strip wrapping round (the strip meets itself)
const blur = (src, sigma) => {
  const r = Math.ceil(sigma * 3), k = new Float32Array(2 * r + 1);
  let s = 0; for (let i = -r; i <= r; i++) s += (k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma)));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(CW * SH), dst = new Float32Array(CW * SH);
  for (let y = 0; y < SH; y++) for (let x = 0; x < CW; x++) { let a = 0; for (let i = -r; i <= r; i++) a += src[y * CW + Math.min(CW - 1, Math.max(0, x + i))] * k[i + r]; tmp[y * CW + x] = a; }
  for (let y = 0; y < SH; y++) for (let x = 0; x < CW; x++) { let a = 0; for (let i = -r; i <= r; i++) a += tmp[((y + i + SH) % SH) * CW + x] * k[i + r]; dst[y * CW + x] = a; }
  return dst;
};
// how much each point faces the lamp: the slope of the relief towards it, each size at its own strength (a broad
// blur's slopes are far gentler than the grain's), summed by share, then brought to a strength of one
const facingOf = (sizes) => {
  const f = new Float32Array(CW * SH);
  for (const [sigma, share] of sizes) {
    const h = blur(out, sigma), one = new Float32Array(CW * SH);
    for (let y = 0; y < SH; y++) for (let x = 0; x < CW; x++) {
      const dx = (h[y * CW + Math.min(CW - 1, x + 1)] - h[y * CW + Math.max(0, x - 1)]) / 2;
      const dy = (h[((y + 1) % SH) * CW + x] - h[((y - 1 + SH) % SH) * CW + x]) / 2;
      one[y * CW + x] = -(dx * LX + dy * LY);
    }
    let q = 0; for (let i = 0; i < CW * SH; i++) q += one[i] * one[i];
    const k = share / Math.sqrt(q / (CW * SH));
    for (let i = 0; i < CW * SH; i++) f[i] += one[i] * k;
  }
  let ss = 0; for (let i = 0; i < CW * SH; i++) ss += f[i] * f[i];
  const k = 1 / Math.sqrt(ss / (CW * SH));
  for (let i = 0; i < CW * SH; i++) f[i] *= k;
  return f;
};
// Lit at the screen's own pixel since 2026-12-08 (Gio: the wall is "what I wanted, but it looks bad quality, like it
// needs upscaling"). Until then the strip was lit at the picture's own size, 1690 pixels across, and then stretched:
// to 1920 in the file, then by the screen, one and a half times again on a Retina screen and three times on a phone,
// and every point of light went soft at its edge. Now only the relief is read at the picture's size (above); it is
// brought up to the size it will be seen at (cubic, smooth: the relief is soft, it loses nothing), and lit there, so
// the light's steep fall (GAMMA, KNEE) draws its edges at the screen's own pixel: the same points of light, sharp. On
// top, a sand finer than the photograph holds (SAND: a relief of its own at one and two of those pixels, lit from the
// same lamp, MICRO its strength): it shows only where the light falls (the light's power curve makes it so), and a lit
// face is grained, not smooth. Each width is drawn on its own, at its own pixel (the sand too). And the whole wall a
// quarter darker (LEVEL; the same day: "the background a bit darker, the words don't read"): the black stays black, the
// points of light come down, and a word laid over a lit patch of stone still has its contrast.
// (Trials: node tools/wall/stone.mjs '{"micro":.5,"level":.8,"out":"/tmp","files":[["t.avif",2880,45]]}')
const OPT = JSON.parse(process.argv[2] || '{}');
const MICRO = OPT.micro ?? 0.4, SAND = OPT.sand ?? [[0.6, 0.6], [1.1, 0.4]], LEVEL = OPT.level ?? 0.3;
// THE RELIEF (2026-12-14): what the light falls on, worked out once, for the lit pictures below and for the wall the
// graphics card lights as the page scrolls (scripts/wallgl.ts: see the end of this file). Its sizes (RELIEF) summed as
// heights, each at its share of the slope, the sum's slope one in strength whichever way the light comes from; then
// parted in two at SPLIT: the grain and the stones (hi), and the broad swells under them (lo), kept at SWELL of their
// height. How much each point faces the lamp is its slope towards it.
const SPLIT = OPT.split ?? 10, SWELL = OPT.swell ?? 0.75;
const slopeRms = (h) => {
  let q = 0;
  for (let y = 0; y < SH; y++) for (let x = 0; x < CW; x++) {
    const dx = (h[y * CW + Math.min(CW - 1, x + 1)] - h[y * CW + Math.max(0, x - 1)]) / 2;
    const dy = (h[((y + 1) % SH) * CW + x] - h[((y - 1 + SH) % SH) * CW + x]) / 2;
    q += dx * dx + dy * dy;
  }
  return Math.sqrt(q / (2 * CW * SH));
};
const reliefHi = new Float32Array(CW * SH);
for (const [sigma, share] of RELIEF) {
  const h = blur(out, sigma), k = share / slopeRms(h);
  for (let i = 0; i < CW * SH; i++) reliefHi[i] += h[i] * k;
}
{
  const k = 1 / slopeRms(reliefHi);
  let m = 0; for (let i = 0; i < CW * SH; i++) m += reliefHi[i]; m /= CW * SH;
  for (let i = 0; i < CW * SH; i++) reliefHi[i] = (reliefHi[i] - m) * k;
}
const reliefLo = blur(reliefHi, SPLIT);
for (let i = 0; i < CW * SH; i++) { reliefHi[i] -= reliefLo[i]; reliefLo[i] *= SWELL; }
const facing = new Float32Array(CW * SH);
for (let y = 0; y < SH; y++) for (let x = 0; x < CW; x++) {
  const at = (yy, xx) => reliefHi[yy * CW + xx] + reliefLo[yy * CW + xx];
  const dx = (at(y, Math.min(CW - 1, x + 1)) - at(y, Math.max(0, x - 1))) / 2;
  const dy = (at((y + 1) % SH, x) - at((y - 1 + SH) % SH, x)) / 2;
  facing[y * CW + x] = -(dx * LX + dy * LY);
}
const broad = MOD ? facingOf(BROAD) : null;
// cubic (Catmull-Rom) resampling, across held at the edges, along wrapping round (the strip meets itself)
const cubic = (t) => { t = Math.abs(t); return t < 1 ? 1.5 * t ** 3 - 2.5 * t * t + 1 : t < 2 ? -0.5 * t ** 3 + 2.5 * t * t - 4 * t + 2 : 0; };
const resample = (src, w, h) => {
  const tmp = new Float32Array(w * SH), dst = new Float32Array(w * h);
  const xi = new Int32Array(w * 4), xw = new Float32Array(w * 4);
  for (let x = 0; x < w; x++) { const u = (x + 0.5) * CW / w - 0.5, i0 = Math.floor(u); for (let k = 0; k < 4; k++) { xi[x * 4 + k] = Math.min(CW - 1, Math.max(0, i0 - 1 + k)); xw[x * 4 + k] = cubic(u - (i0 - 1 + k)); } }
  for (let y = 0; y < SH; y++) for (let x = 0; x < w; x++) { let a = 0; for (let k = 0; k < 4; k++) a += src[y * CW + xi[x * 4 + k]] * xw[x * 4 + k]; tmp[y * w + x] = a; }
  for (let y = 0; y < h; y++) {
    const u = (y + 0.5) * SH / h - 0.5, i0 = Math.floor(u), ys = [], ws = [];
    for (let k = 0; k < 4; k++) { ys.push((((i0 - 1 + k) % SH) + SH) % SH * w); ws.push(cubic(u - (i0 - 1 + k))); }
    for (let x = 0; x < w; x++) dst[y * w + x] = tmp[ys[0] + x] * ws[0] + tmp[ys[1] + x] * ws[1] + tmp[ys[2] + x] * ws[2] + tmp[ys[3] + x] * ws[3];
  }
  return dst;
};
// the sand: white noise softened at each size, its slope towards the lamp, each at its share, brought to a strength of one
let seed = 20261208;
const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
const sand = (w, h) => {
  const f = new Float32Array(w * h), n = new Float32Array(w * h), tmp = new Float32Array(w * h), g = new Float32Array(w * h);
  for (const [sigma, share] of SAND) {
    const r = Math.ceil(sigma * 3), k = new Float32Array(2 * r + 1);
    let s = 0; for (let i = -r; i <= r; i++) s += (k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma)));
    for (let i = 0; i < k.length; i++) k[i] /= s;
    for (let i = 0; i < w * h; i++) n[i] = gauss();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0; for (let i = -r; i <= r; i++) a += n[y * w + Math.min(w - 1, Math.max(0, x + i))] * k[i + r]; tmp[y * w + x] = a; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0; for (let i = -r; i <= r; i++) a += tmp[((y + i + h) % h) * w + x] * k[i + r]; n[y * w + x] = a; }
    let q = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (n[y * w + Math.min(w - 1, x + 1)] - n[y * w + Math.max(0, x - 1)]) / 2;
      const dy = (n[((y + 1) % h) * w + x] - n[((y - 1 + h) % h) * w + x]) / 2;
      q += (g[y * w + x] = -(dx * LX + dy * LY)) ** 2;
    }
    const m = share / Math.sqrt(q / (w * h));
    for (let i = 0; i < w * h; i++) f[i] += g[i] * m;
  }
  let ss = 0; for (let i = 0; i < w * h; i++) ss += f[i] * f[i];
  const m = 1 / Math.sqrt(ss / (w * h)); for (let i = 0; i < w * h; i++) f[i] *= m;
  return f;
};
const render = (w) => {
  const h = Math.round(SH * w / CW);
  const C = resample(out, w, h), F = resample(facing, w, h), Bd = broad ? resample(broad, w, h) : null, S = MICRO ? sand(w, h) : null;
  const bytes = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) {
    const colour = Math.max(0, BODY + (C[i] - mid) * GRAIN);
    let v = LEVEL * colour * Math.pow(Math.max(0, 1 + STRENGTH * (F[i] + (S ? MICRO * S[i] : 0))), GAMMA) * (Bd ? Math.min(2.2, Math.max(0.25, 1 + MOD * Bd[i])) : 1);
    if (v > KNEE) v = KNEE + (v - KNEE) * KNEE_SLOPE;
    bytes[i] = Math.max(0, Math.min(255, Math.round(v)));
  }
  return sharp(bytes, { raw: { width: w, height: h, channels: 1 } });
};
const dir = OPT.out ? path.resolve(OPT.out) : pub('img', 'wall');
const save = async (name, img, q) => {
  const r = await (name.endsWith('.png') ? img.png() : name.endsWith('.avif') ? img.avif({ quality: q, effort: 6, chromaSubsampling: '4:2:0' }) : img.webp({ quality: q, effort: 6 })).toBuffer({ resolveWithObject: true });
  fs.writeFileSync(path.join(dir, name), r.data);
  return `${name} ${r.info.width} x ${r.info.height} ${Math.round(r.data.length / 1024)} KB (ratio ${(r.info.height / r.info.width).toFixed(4)})`;
};
// The files (styles/wall.css picks among them): for a screen of two pixels to the page's one or more (every phone, a
// Retina screen) the strip 2880 wide, as AVIF (a third lighter than WebP for the same grain: quality 45 keeps 98 % of
// it, measured); for one pixel to one, 1920 wide, as AVIF and as WebP (WebP is also what a browser gets that cannot
// choose by type); and the old phone strip, 1100 wide, made from the 1920 one, for a phone that cannot choose at all.
// A phone sees only the middle of the strip (it is never narrower than 1200 page pixels, and a phone is at most 480 of
// them across), so a phone gets only that: the 2x strip's own pixels, its middle two fifths across, its whole length
// (stone-p.avif; wall.css lays it in the middle of the strip at two fifths of its width). The fifth item is that share.
// (2026-12-08, Luka of the 2x strip every phone fetched: "optimise it so it's fast on phones as well")
const report = [];
const drawn = new Map(); // (each width drawn once, whatever it is saved as)
for (const [name, w, q, from = w, keep = 1] of OPT.files ?? [['stone@2x.avif', 2880, 45], ['stone.avif', 1920, 45], ['stone.webp', 1920, 72], ['stone-m.webp', 1100, 72, 1920], ['stone-p.avif', 2880, 45, 2880, 0.4]]) {
  if (!drawn.has(from)) drawn.set(from, render(from));
  let img = drawn.get(from).clone();
  if (from !== w) img = sharp(await img.resize({ width: w }).raw().toBuffer(), { raw: { width: w, height: Math.round(SH * w / CW), channels: 1 } });
  if (keep < 1) {
    const cw = Math.round(w * keep), left = Math.round((w - cw) / 2);
    img = img.extract({ left, top: 0, width: cw, height: Math.round(SH * w / CW) });
  }
  report.push(await save(name, img, q));
}
console.log('mid tone', mid.toFixed(1), '|', report.join(' | '));

// THE RELIEF'S FILES (2026-12-14, Gio: the wall is "too much, it fucks up the contrast, dividers are not visible ...
// just have it 1 viewport fixed, no scroll, make it darker, but have light / shadow effect on scroll so it's not too
// static"). The wall stands still now and the light moves over it instead: scripts/wallgl.ts lights the relief above on
// the graphics card, at each of the screen's pixels, from a lamp that swings as the page scrolls, so the grain's lit
// faces and its shadows turn with it. One byte a point, 128 + ENC × height (wallgl.ts reads them back with the same
// numbers): the grain and the stones at the picture's own size (relief.avif); the swells under them, about three times
// the grain's height at their tallest and far gentler (one byte could hold both only by losing the grain's finest
// steps), and smooth, so at a quarter of the size (LOW) and at their own scale (ENC_LO: relief-lo.avif). A phone's
// copies are their middle two fifths across, as stone-p.avif is.
// (Trials: node tools/wall/stone.mjs '{"files":[],"out":"/tmp","relief":[["relief.avif",60]]}')
const ENC = OPT.enc ?? 9, ENC_LO = OPT.encLo ?? 3, LOW = 4;
if (OPT.relief !== false) {
  const encode = (src, w, h, enc) => {
    const bytes = Buffer.alloc(w * h);
    let clipped = 0;
    for (let i = 0; i < w * h; i++) {
      const v = Math.round(128 + enc * src[i]);
      if (v < 0 || v > 255) clipped++;
      bytes[i] = Math.max(0, Math.min(255, v));
    }
    return { bytes, clipped: (100 * clipped / (w * h)).toFixed(3) + '%' };
  };
  // (the swells at a quarter of the size: each point the mean of its four by four)
  const LW = Math.ceil(CW / LOW), LH = Math.ceil(SH / LOW), lo = new Float32Array(LW * LH);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    let a = 0, n = 0;
    for (let yy = y * LOW; yy < Math.min(SH, y * LOW + LOW); yy++) for (let xx = x * LOW; xx < Math.min(CW, x * LOW + LOW); xx++) { a += reliefLo[yy * CW + xx]; n++; }
    lo[y * LW + x] = a / n;
  }
  const hiB = encode(reliefHi, CW, SH, ENC), loB = encode(lo, LW, LH, ENC_LO);
  let loMax = 0; for (const v of lo) loMax = Math.max(loMax, Math.abs(v));
  const made = [];
  for (const [name, q, keep = 1] of Array.isArray(OPT.relief) ? OPT.relief : [['relief.avif', 60], ['relief-p.avif', 60, 0.4], ['relief-lo.avif', 80], ['relief-lo-p.avif', 80, 0.4]]) {
    const isLo = name.includes('-lo'), w = isLo ? LW : CW, h = isLo ? LH : SH;
    let img = sharp((isLo ? loB : hiB).bytes, { raw: { width: w, height: h, channels: 1 } });
    if (keep < 1) {
      const cw = Math.round(w * keep), left = Math.round((w - cw) / 2);
      img = img.extract({ left, top: 0, width: cw, height: h });
    }
    made.push(await save(name, img, q));
  }
  console.log(`relief: ENC ${ENC} clipped ${hiB.clipped}, ENC_LO ${ENC_LO} clipped ${loB.clipped} (swells to ±${loMax.toFixed(1)} of ±${(127 / ENC_LO).toFixed(1)}) |`, made.join(' | '));
}
