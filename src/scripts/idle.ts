/** Runs `fn` in the browser's next idle moment, `most` ms from now at the latest; where the browser doesn't say when it
 *  is idle (Safari), `wait` ms from now. */
export function idle(fn: (moment?: IdleDeadline) => void, most: number, wait = 60) {
  if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: most });
  else setTimeout(fn, wait);
}
