// The end of the body, before the page is first drawn: just come from the same page in another language, it opens at the
// place the visitor was at (inline/head.ts, language).
import { parts } from '../parts';

const from = window.__hlLang;

function place(at: { i: number; f: number }) {
  const box = parts()[at.i]?.getBoundingClientRect();
  if (box) scrollTo({ top: Math.round(box.top + scrollY + at.f * box.height), behavior: 'instant' });
}

if (from && from.i >= 0) {
  place(from);
  // again once the fonts and pictures have settled the heights, unless the visitor has moved on
  let moved = false;
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
    addEventListener(
      type,
      () => {
        moved = true;
      },
      { once: true, passive: true },
    );
  const again = () => {
    if (!moved) place(from);
  };
  document.fonts.ready.then(again);
  addEventListener('load', again, { once: true });
}
