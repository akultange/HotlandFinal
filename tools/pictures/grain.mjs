// The grain over every page (styles/wall.css): a tile of white points, each at one of sixteen strengths, 3.5% of white on average.
// Its slow, wide patches are taken out, so it lies even and its repeat is never seen; and it is as fine as the screen: a point of
// it to a point of the screen (--grain-size).
//   node tools/pictures/grain.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';

const SIZE = 240, // divides by every common screen's density: 1, 1.25, 1.5, 2, 2.5, 3, 4
  MEAN = 8.95, // of 255: what lifts the wall, #0c0c0c, to #141414, as browsers round it
  SPREAD = 3.05,
  PATCH = 2.2; // anything wider than about so many points is taken out

let seed = 20;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const points = Float64Array.from({ length: SIZE * SIZE }, () => {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
});

/** The same, softened along one side; the tile goes on past its edges. */
const soften = (from, across) => {
  const reach = Math.ceil(PATCH * 3.5),
    weight = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * PATCH ** 2)));
  const all = weight.reduce((a, b) => a + b);
  return from.map((_, i) => {
    const x = i % SIZE,
      y = (i / SIZE) | 0;
    return (
      weight.reduce((sum, w, k) => {
        const d = k - reach + SIZE;
        return sum + w * from[across ? y * SIZE + ((x + d) % SIZE) : ((y + d) % SIZE) * SIZE + x];
      }, 0) / all
    );
  });
};
const patches = soften(soften(points, true), false);
const fine = points.map((v, i) => v - patches[i]);
const spread = Math.sqrt(fine.reduce((a, v) => a + v * v, 0) / fine.length);

// The strengths: rounded, and so placed that their mean comes out exact.
let middle = MEAN,
  strength;
for (let i = 0; i < 40; i++) {
  strength = fine.map((v) => Math.min(15, Math.max(0, Math.round(middle + (SPREAD * v) / spread))));
  middle += MEAN - strength.reduce((a, b) => a + b) / strength.length;
}

// A picture of sixteen colours, all of them white, four bits to a point.
const table = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  let crc = 0xffffffff;
  for (const b of body) crc = table[(crc ^ b) & 255] ^ (crc >>> 8);
  const head = Buffer.alloc(4),
    tail = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  tail.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([head, body, tail]);
};
const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header.set([4, 3, 0, 0, 0], 8);
const rows = Buffer.alloc(SIZE * (1 + SIZE / 2));
strength.forEach((v, i) => {
  const x = i % SIZE,
    at = ((i / SIZE) | 0) * (1 + SIZE / 2) + 1 + (x >> 1);
  rows[at] |= x & 1 ? v : v << 4;
});
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', header),
  chunk('PLTE', Buffer.alloc(48, 255)),
  chunk('tRNS', Buffer.from(Array.from({ length: 16 }, (_, i) => i))),
  chunk('IDAT', zlib.deflateSync(rows, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(new URL('../../public/img/wall/grain.png', import.meta.url), png);
console.log(`public/img/wall/grain.png: ${SIZE} x ${SIZE}, ${(png.length / 1024).toFixed(1)} kB`);
