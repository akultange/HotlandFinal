// A crack spreads from the place where the wall was struck (Mark.astro; the drawings are public/img/ink/crack-*.svg). A drawing is cut into
// steps by their distance from the blow: every path carries the moment it appears (data-t="on" or "on off", from 0 to 1). The moments come
// in bursts with rests between them, so the wall gives in jerks: a hairline runs ahead, the fissure opens behind it, the branches follow,
// the hatching comes last. A step is one change of visibility: nothing moves, nothing is masked, and nothing runs once the crack is whole.
// With less motion it is simply whole.

/** How long the wall takes to break, ms. */
const TIME = 900;
/** It breaks as the place that was struck comes past the last part of the screen. */
const PAST = '0px 0px -14% 0px';
const still = matchMedia('(prefers-reduced-motion: reduce)');

const files = new Map<string, Promise<string>>();
/** A drawing, fetched once however many times it stands on the page. */
function drawing(url: string) {
  let file = files.get(url);
  if (!file) {
    file = fetch(url).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${r.status} ${url}`))));
    files.set(url, file);
  }
  return file;
}

async function crack(el: HTMLElement) {
  el.innerHTML = await drawing(el.dataset.crack!);
  const svg = el.querySelector('svg');
  if (!svg || still.matches) return;
  const steps = [...svg.querySelectorAll<SVGElement>('[data-t]')].map((path) => {
    const [on, off = Infinity] = path.dataset.t!.split(' ').map(Number);
    return { path, on, off };
  });
  const show = (t: number) => {
    for (const { path, on, off } of steps) path.style.visibility = on <= t && t < off ? 'visible' : 'hidden';
  };
  show(-1);
  // the blow: a point in the drawing (data-o="x y"). A line at its height, as wide as the crack (whose sides may be off the screen), tells
  // when it comes into view
  const [, y = 0] = (svg.dataset.o ?? '').split(' ').map(Number);
  const blow = document.createElement('i');
  blow.style.cssText = `position:absolute;inset-inline:0;top:${(y / Number(svg.getAttribute('height'))) * 100 || 0}%;height:1px`;
  el.append(blow);
  const eye = new IntersectionObserver(
    (seen) => {
      const { isIntersecting, boundingClientRect } = seen[seen.length - 1];
      if (!isIntersecting && boundingClientRect.top > 0) return;
      eye.disconnect();
      blow.remove();
      for (const t of new Set(steps.map((step) => step.on))) setTimeout(show, t * TIME, t);
    },
    { rootMargin: PAST },
  );
  eye.observe(blow);
}

/** Every crack under root: its drawing is fetched a screen before it is needed. */
export function growAll(root: ParentNode) {
  const near = new IntersectionObserver(
    (seen) => {
      for (const { isIntersecting, target } of seen) {
        if (!isIntersecting) continue;
        near.unobserve(target);
        crack(target as HTMLElement).catch(() => {}); // no drawing, no crack: the page does without
      }
    },
    { rootMargin: '100% 0px' },
  );
  root.querySelectorAll<HTMLElement>('[data-crack]').forEach((el) => near.observe(el));
}
