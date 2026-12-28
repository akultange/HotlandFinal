// Chance that comes out the same every time: the wall of a page always breaks in the same way.

/** Numbers between 0 and 1, one after another. */
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** The number of a place. */
export const hash = (x: number, y: number, s: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** A value that wanders between 0 and 1 over the wall. */
export const drift = (x: number, y: number, s: number) => {
  const x0 = Math.floor(x),
    y0 = Math.floor(y),
    u = x - x0,
    v = y - y0,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  const p = hash(x0, y0, s) * (1 - a) + hash(x0 + 1, y0, s) * a;
  const q = hash(x0, y0 + 1, s) * (1 - a) + hash(x0 + 1, y0 + 1, s) * a;
  return p * (1 - b) + q * b;
};
