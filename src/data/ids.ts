const pages = new WeakMap<object, Map<string, number>>();

/** How many of this thing the page has so far, for ids that stay the same from build to build. `page`:
 *  Astro.request. */
export function nth(page: object, name: string): number {
  let counts = pages.get(page);
  if (!counts) pages.set(page, (counts = new Map()));
  const n = (counts.get(name) ?? 0) + 1;
  counts.set(name, n);
  return n;
}
