// The colours of a real picture on a page of black, paper and red (../real.mjs): its black becomes the page's, its reds stay, its skin is a
// little cooler than life, and every other colour steps back towards grey.

/** Where the photographs' own black lies, and the page's: 0 to 1. */
const GROUND = 0.052;
const INK = 5 / 255;
/** How much of its colour a hue keeps: degrees round the wheel, and a share. */
const KEEPS = [
  [0, 1.06],
  [13, 1.02],
  [24, 0.86],
  [40, 0.72],
  [60, 0.45],
  [90, 0.28],
  [270, 0.28],
  [315, 0.55],
  [340, 0.98],
  [360, 1.06],
];
function keeps(hue) {
  let i = 1;
  while (KEEPS[i][0] < hue) i++;
  const [a, b] = [KEEPS[i - 1], KEEPS[i]];
  return a[1] + ((b[1] - a[1]) * (hue - a[0])) / (b[0] - a[0]);
}

/** One colour, its parts from 0 to 1. */
export function grade(r, g, b) {
  const c = [r, g, b].map((v) => {
    const x = Math.max(0, (v - GROUND) / (1 - GROUND));
    return x + (x * x * (3 - 2 * x) - x) * 0.22; // and a little more between its dark and its light
  });
  const most = Math.max(...c);
  const span = most - Math.min(...c);
  const light = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  let hue = 0;
  if (span > 0) {
    const [x, y, z] = c;
    hue = 60 * (most === x ? ((y - z) / span + 6) % 6 : most === y ? (z - x) / span + 2 : (x - y) / span + 4);
  }
  const k = span > 0 ? keeps(hue) : 1;
  return c.map((v) => INK + Math.min(1, Math.max(0, light + (v - light) * k)) * (1 - INK));
}

/** All of it as a cube of 32-bit floats, `n` a side, for a film (real.swift). */
export function cube(n = 33) {
  const all = new Float32Array(n ** 3 * 4);
  let i = 0;
  for (let b = 0; b < n; b++)
    for (let g = 0; g < n; g++)
      for (let r = 0; r < n; r++) {
        all.set([...grade(r / (n - 1), g / (n - 1), b / (n - 1)), 1], i);
        i += 4;
      }
  return Buffer.from(all.buffer);
}
