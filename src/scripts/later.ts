// Line drawings kept out of the page (components/LineArt.astro, `later`; 2026-12-10, the speed audit: the closing
// card's guest and the booking window's five rooms were 164 KB of every page's HTML, sent before its first paint).
// The empty drawing holds its place (its box comes from its viewBox); its lines come from a file of their own
// (src/pages/img/lineart/[name].svg.ts) as it comes near, or ahead of time for a window's drawings (RoomArt.astro),
// and are put in. A drawing that draws itself in waits for them (LineArt.astro, RoomArt.astro).

const got = new Map<string, Promise<string>>();
const text = (url: string) => {
  let p = got.get(url);
  if (!p) {
    p = fetch(url, { priority: 'low' } as RequestInit).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.text();
    });
    // (a fetch that failed may be tried again)
    p.catch(() => got.delete(url));
    got.set(url, p);
  }
  return p;
};

const filling = new WeakMap<SVGSVGElement, Promise<void>>();
let made = 0;

/** Puts the drawing's lines in, once. Resolves when they are there (or when they could not be had: the drawing then
 *  stays empty, as a picture that failed to load would). */
export function fill(svg: SVGSVGElement): Promise<void> {
  const url = svg.dataset.later;
  if (!url) return Promise.resolve();
  let p = filling.get(svg);
  if (!p) {
    p = text(url).then((t) => {
      if (!svg.dataset.later) return;
      // (its gradients and masks get names of their own on this page)
      const id = `lz${(made++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const top = new DOMParser().parseFromString(t.replaceAll('{id}', id), 'image/svg+xml').documentElement;
      if (top.localName !== 'svg') throw new Error(`${url}: not a drawing`);
      svg.append(...Array.from(top.childNodes));
      delete svg.dataset.later;
      svg.dispatchEvent(new Event('la:filled'));
    }).catch((err) => {
      filling.delete(svg);
      console.warn('lineart', err);
    });
    filling.set(svg, p);
  }
  return p;
}

/** Each such drawing in `root` is filled as it comes within a screen and a half of being seen. */
export function near(root: ParentNode = document) {
  const shells = Array.from(root.querySelectorAll<SVGSVGElement>('svg[data-later]'));
  if (!shells.length) return;
  if (!('IntersectionObserver' in window)) return void shells.forEach(fill);
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      fill(e.target as SVGSVGElement);
    }
  }, { rootMargin: '150% 0px' });
  shells.forEach((s) => io.observe(s));
}

/** These drawings fetched ahead, at an idle moment (a window's, so they are there when it opens). */
export function ahead(urls: string[]) {
  const go = () => urls.forEach((u) => text(u).catch(() => {}));
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 1500);
}
