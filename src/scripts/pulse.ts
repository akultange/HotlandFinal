// One pulse of a word under the pointer (the review call of 15 December, Darya and Levonika: «не маятник, а одну
// пульсацию», signed off 2026-12-16): the light strikes the word's middle, its letters are pushed out from it and settle
// back, once; a breath of light on them (--hp, 0 to 1 and back: nav.css for the menu's words, buttons.css for the
// buttons). It plays to its end, even if the pointer moves on, so a sweep along the bar runs as a wave through the
// words. The menu's words come letter by letter from the page (Header.astro); a button's own words are set letter by
// letter here (2026-12-16, Luka: "why this buttons doesnt have same hover text pulse effects as we have in header").
const KEYS: Keyframe[] = [
  { '--hp': 0, easing: 'cubic-bezier(.2, .8, .3, 1)' },
  { '--hp': 1, offset: 0.22, easing: 'cubic-bezier(.4, 0, .2, 1)' },
  { '--hp': 0 },
];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const runs = new WeakMap<HTMLElement, Animation>();

const beat = (el: HTMLElement) => {
  const run = runs.get(el);
  if (still.matches || (run && run.playState === 'running')) return;
  runs.set(el, el.animate(KEYS, { duration: 720 }));
};
const bind = (el: HTMLElement) => {
  el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') beat(el); });
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) beat(el); });
};

/** A button's own words, letter by letter, each with its place from the words' middle (--d). Only its text: what else is
 *  in it (an arrow, a word for screen readers) stays as it is. Plain inline letters, so the button reads and is read as
 *  before, and a script that puts other words in it (a form's «Отправляем…») simply puts them back as words. */
const split = (el: HTMLElement): boolean => {
  const texts = [...el.childNodes].filter((n): n is Text => n.nodeType === Node.TEXT_NODE);
  const chars = texts.flatMap((n) => [...(n.textContent || '')]);
  const first = chars.findIndex((c) => !/\s/.test(c));
  if (first < 0) return false;
  let last = chars.length - 1;
  while (/\s/.test(chars[last])) last--;
  const mid = (first + last) / 2;
  let i = 0;
  for (const n of texts) {
    // (one box for the words: a button lays its children out as a row with a gap between them, and its letters must
    // stay one line of words, their spaces with them)
    const frag = document.createElement('span');
    frag.className = 'pl-w';
    let run = '';
    for (const ch of [...(n.textContent || '')]) {
      if (/\s/.test(ch)) run += ch;
      else {
        if (run) { frag.append(run); run = ''; }
        const s = document.createElement('span');
        s.className = 'pl-ch';
        s.style.setProperty('--d', (i - mid).toFixed(1));
        s.textContent = ch;
        frag.append(s);
      }
      i++;
    }
    if (run) frag.append(run);
    if (frag.textContent!.trim()) n.replaceWith(frag);
  }
  return true;
};

export const pulses = () => {
  // (without registered properties --hp would jump, not move: no pulse then)
  if (!('CSSPropertyRule' in window)) return;
  document.querySelectorAll<HTMLElement>('.hdr-links a:not(.on)').forEach(bind);
  document.querySelectorAll<HTMLElement>('.btn:not(.hdr-tel):not([data-pl])').forEach((b) => {
    b.dataset.pl = '';
    if (split(b)) bind(b);
  });
};
