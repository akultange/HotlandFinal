// What the visitor's line can carry: by the browser's word, where it gives one (Chrome and the browsers built on it), and by
// what has come over it so far. The speed the browser names (downlink) is left out: until it has measured a line, Chrome says
// 1.5 to 2.7 Mbit/s of any.
const line = () => navigator.connection;

/** The visitor saves data: no films, nothing fetched ahead. */
export const saving = () => Boolean(line()?.saveData);
/** Saving, or far from everything, as on 2G and 3G: nothing is fetched ahead. */
export const frugal = () => saving() || /2g|3g/.test(line()?.effectiveType ?? '');
/** Saving, or on 2G, or a film has been held up, or what has come so far came at under `mbit` Mbit/s. */
export const under = (mbit: number) => heldUp || saving() || /2g/.test(line()?.effectiveType ?? '') || pace() < mbit;
/** A line for light things only: the 18+ question does without her film and its scene, the first screen's film comes in its
 *  light cut, and a 3D room is fetched only as it comes near. */
export const slow = () => under(3.5);
/** A film could not play for want of data. */
export const holdsUp = () => {
  heldUp = true;
};
let heldUp = false;

/** The pace of what has come over the line so far, in Mbit/s: how much, over the time it took to arrive. It reads a slow line
 *  up to twice too high, as a server may send one file after another, and no line too low. What came from the cache doesn't
 *  count, and with too little to go by there is no saying. */
function pace() {
  const came = [
    ...(performance.getEntriesByType('navigation') as PerformanceResourceTiming[]),
    ...(performance.getEntriesByType('resource') as PerformanceResourceTiming[]),
  ]
    .filter((file) => file.transferSize > 1000 && file.responseEnd)
    .sort((a, b) => a.responseStart - b.responseStart);
  let bytes = 0,
    busy = 0,
    until = 0;
  for (const { transferSize, responseStart, responseEnd } of came) {
    bytes += transferSize;
    busy += Math.max(0, responseEnd - Math.max(until, responseStart));
    until = Math.max(until, responseEnd);
  }
  return bytes > 120_000 && busy ? (bytes * 8) / busy / 1000 : Infinity;
}
