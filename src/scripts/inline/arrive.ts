// The end of the body, before the page is first drawn: just come from the same page in another language, it opens at the
// place the visitor was at (inline/head.ts, language).
const from = window.__hlLang;

/** The page's parts, top to bottom: the same ones in every language, of other heights. */
const parts = () => [...(document.getElementById('main')?.children ?? []), document.querySelector('footer.ft')]
  .filter((el): el is HTMLElement => el instanceof HTMLElement && el.offsetHeight > 0);

function place(at: { i: number; f: number }) {
  const box = parts()[at.i]?.getBoundingClientRect();
  if (box) scrollTo({ top: Math.round(box.top + scrollY + at.f * box.height), behavior: 'instant' });
}

if (from && from.i >= 0) {
  place(from);
  // again once the fonts and pictures have settled the heights, unless the visitor has moved on
  let moved = false;
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, () => { moved = true; }, { once: true, passive: true });
  const again = () => { if (!moved) place(from); };
  document.fonts?.ready.then(again);
  addEventListener('load', again, { once: true });
}
