// The words of a button ride the light (styles in global.css, after the buttons). 2026-12-01, Luka of a button's
// hover: "if we curve the text in that button and in similar buttons, it will be more creative and interactive";
// chosen from three: not the word held bent (a gimmick on a club this quiet, and hard to read in the small Label),
// but a wave that follows the line of light. When the pointer comes to a button (or the keyboard does), the needle
// strikes at its middle and grows out along its foot; each letter is lifted in a shallow arch as the light passes
// under it, from the middle outwards, tilting with the swell, and is set down again: about two thirds of a second,
// and the word is flat and still once more, the light staying on.
// Each word is cut into its letters once (their text stays the button's own: a script reading or rewriting it finds
// the same words); a reader hears the button's name whole (aria-label), never letter by letter. Not with less
// motion asked for, nor on a button whose words a script swaps while it sends (a form's own submit button).
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');

const graphemes = (s: string): string[] => {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(s), (g) => g.segment) : Array.from(s);
};

/** Cut a button's own words (its text, not a hidden addition or an icon) into letters that can move. */
function cut(el: HTMLElement) {
  if (el.dataset.wv !== undefined || el.hasAttribute('data-sending') || el.matches('[type="submit"]')) return;
  const words = Array.from(el.childNodes).filter((n): n is Text => n.nodeType === 3 && !!n.textContent?.trim());
  if (!words.length) return;
  el.dataset.wv = '';
  if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
    el.setAttribute('aria-label', (el.textContent || '').replace(/\s+/g, ' ').trim());
  }
  for (const node of words) {
    const wv = document.createElement('span');
    wv.className = 'wv';
    wv.setAttribute('aria-hidden', 'true');
    for (const ch of graphemes(node.textContent || '')) {
      if (/^\s+$/.test(ch)) { wv.append(ch); continue; }
      const c = document.createElement('span');
      c.className = 'wv-c';
      c.textContent = ch;
      wv.append(c);
    }
    node.replaceWith(wv);
  }
}

// The light's front: the needle is a fifth wider than the button and grows from its middle over .9s on the lamp's
// curve (global.css: transform .9s var(--grow) .04s, an exponential ease-out), so it reaches a point u of its
// half-length (0 at the middle, 1 at its end) at about .04 + .9 * -log2(1 - u) / 10 seconds.
const reach = (u: number) => 40 + 900 * (-Math.log2(1 - Math.min(Math.max(u, 0), 0.95)) / 10);
const RIDE = 460; // one letter's arch (global.css, wv-ride)

function wave(el: HTMLElement | null) {
  if (!el || el.dataset.wv === undefined || el.classList.contains('wv-on')) return;
  if (still.matches || !root.classList.contains('motion')) return;
  const box = el.getBoundingClientRect();
  if (!box.width) return;
  const mid = box.left + box.width / 2, half = box.width * 0.6;
  let last = 0;
  el.querySelectorAll<HTMLElement>('.wv-c').forEach((c) => {
    const r = c.getBoundingClientRect();
    const x = r.left + r.width / 2 - mid;
    const d = Math.round(reach(Math.abs(x) / half));
    c.style.setProperty('--wv-d', `${d}ms`);
    c.style.setProperty('--wv-s', String(Math.abs(x) < r.width * 0.5 ? 0 : Math.sign(x)));
    last = Math.max(last, d);
  });
  el.classList.add('wv-on');
  window.setTimeout(() => el.classList.remove('wv-on'), last + RIDE + 40);
}

if (!still.matches) {
  const buttons = Array.from(document.querySelectorAll<HTMLElement>('.btn, .lnk'));
  buttons.forEach(cut);
  buttons.forEach((el) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') wave(el); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) wave(el); });
  });
  // a room's row lights its link when the pointer comes to the row (zones.css), so the words ride then too
  document.querySelectorAll<HTMLElement>('.zone').forEach((row) => {
    row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') wave(row.querySelector<HTMLElement>('.zone-go')); });
  });
}
