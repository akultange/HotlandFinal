// What the visitor's line can carry: by the browser's word, where it gives one (Chrome and the browsers built on it), and by
// what the page has seen of it itself.
const line = () => navigator.connection;

/** The visitor saves data: no films, nothing fetched ahead. */
export const saving = () => Boolean(line()?.saveData);
/** Saving, or on 2G or 3G: nothing is fetched ahead. */
export const frugal = () => saving() || /2g|3g/.test(line()?.effectiveType ?? '');
/** The same, or under 3 Mbit/s by the browser's own estimate, or under 2 as it goes, or a film has been held up on it: a 3D
 *  room is fetched only as it comes near, and the 18+ question does without its scene. */
export const slow = () => heldUp || frugal() || (line()?.downlink || Infinity) < 3 || pace() < 2;
/** A film could not play for want of data. */
export const holdsUp = () => {
  heldUp = true;
};
let heldUp = false;

/** The pace of what has come over the line so far, in Mbit/s. What came from the cache doesn't count, and with too little
 *  to go by there is no saying. */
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
  return bytes > 150_000 && busy ? (bytes * 8) / busy / 1000 : Infinity;
}
