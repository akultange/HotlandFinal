// What the visitor's line can carry: by the browser's word, where it gives one (Chrome and the browsers built on it), and by what has come
// over it so far. The speed the browser names (downlink) is left out: until it has measured a line, Chrome says 1.5 to 2.7 Mbit/s of any.
const line = () => navigator.connection;

/** The visitor saves data: no films, nothing fetched ahead. */
export const saving = () => Boolean(line()?.saveData);
/** A line for light things: the first screen's film comes in its light cut. */
export const slow = () => saving() || /2g/.test(line()?.effectiveType ?? '') || pace() < 3.5;

/* The first screen comes first: on the home page, that is the club's film (Hero.astro). What lies under it is fetched ahead only after that. */
let serve = () => {};
/** The first screen has what it needs, or the guest has scrolled on. */
export const served = document.querySelector('.hero') ? new Promise<void>((ok) => (serve = ok)) : Promise.resolve();
export const nowServed = () => serve();
addEventListener('scroll', nowServed, { once: true, passive: true });

/** The pace of what has come over the line so far, in Mbit/s: how much, over the time it took to arrive. What came from the cache doesn't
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
