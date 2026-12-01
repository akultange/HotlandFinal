/* A row of cards to swipe on a phone (styles/rail.css). The card nearest the row's start is the one in front
   (.is-front: lit, its words shown); the meter under the row says how far along it you are; a tap on a card at the
   edge brings it to the front (and follows nothing inside it). When the row comes to rest, `settle` is told which
   card is in front (a film to play, a drawing to draw in). The first time the row is well in sight and nobody has
   touched it, it leans toward the next card and back (rail.css, .is-hint), so it is seen that there is more.
   Under the row, its marks (`dots`): one short hairline for each card, the one in front long and white, so it is
   seen how many there are and where you are; a tap on a mark brings its card (the pictures on black show nothing at
   the screen's edge, so the marks are what says there is more).
     rail(row, { dots, meter, settle })   row: the scrolling element ([data-rail]); its cards are [data-rail-card] */
export type Rail = { go: (i: number, smooth?: boolean) => void; front: () => number; inSight: () => boolean };

export function rail(
  row: HTMLElement,
  opts: { dots?: HTMLElement | null; meter?: HTMLElement | null; settle?: (i: number, inSight: boolean) => void } = {},
): Rail {
  const cards = Array.from(row.querySelectorAll<HTMLElement>('[data-rail-card]'));
  const meter = opts.meter ?? null;
  // the marks, one for each card, named for it
  const dots = opts.dots && cards.length > 1 ? cards.map((c, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rail-dot';
    b.setAttribute('aria-label', c.querySelector('.rail-name')?.textContent?.replace(/\s+/g, ' ').trim() || String(k + 1));
    b.addEventListener('click', () => { touch(); go(k); });
    opts.dots!.append(b);
    return b;
  }) : [];
  let front = -1;
  let queued = 0;
  let rest = 0;
  let seen = false;
  let touched = false;
  const touch = () => { touched = true; row.classList.remove('is-hint'); };

  const step = () => (cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1) || 1;
  const measure = () => {
    queued = 0;
    const max = row.scrollWidth - row.clientWidth;
    // (at the very end the last card is in front, however short the row's last step)
    const i = max > 0 && row.scrollLeft >= max - 2 ? cards.length - 1 : Math.round(row.scrollLeft / step());
    const now = Math.max(0, Math.min(cards.length - 1, i));
    if (meter) {
      const share = Math.min(1, row.clientWidth / Math.max(1, row.scrollWidth));
      const p = max > 0 ? row.scrollLeft / max : 0;
      meter.style.setProperty('--w', `${(share * 100).toFixed(2)}%`);
      meter.style.setProperty('--x', `${(share < 1 ? ((1 - share) / share) * p * 100 : 0).toFixed(2)}%`);
    }
    if (now !== front) {
      front = now;
      dots.forEach((d, k) => { d.classList.toggle('is-on', k === now); d.setAttribute('aria-current', String(k === now)); });
      cards.forEach((c, k) => {
        c.classList.toggle('is-front', k === now);
        // (the card at the edge is a way to bring it forward: its own links wait until it is in front)
        c.querySelectorAll<HTMLElement>('a, button').forEach((el) => { el.tabIndex = k === now ? 0 : -1; });
      });
    }
  };
  const settled = () => opts.settle?.(front, seen);
  const ask = () => { if (!queued) queued = requestAnimationFrame(measure); };

  row.addEventListener('scroll', () => {
    ask();
    clearTimeout(rest);
    rest = window.setTimeout(() => { measure(); settled(); }, 140);
  }, { passive: true });
  row.addEventListener('pointerdown', touch, { passive: true });
  row.addEventListener('wheel', touch, { passive: true });

  // (the first card rests at the row's start, so card i rests i steps along)
  const go = (i: number, smooth = true) => {
    const k = Math.max(0, Math.min(cards.length - 1, i));
    row.scrollTo({ left: k * step(), behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  };
  // a tap on a card at the edge brings it forward, and opens nothing of its own
  cards.forEach((c, k) => c.addEventListener('click', (e) => {
    if (k === front) return;
    e.preventDefault();
    e.stopPropagation();
    go(k);
  }, true));
  // the keyboard: the arrows move a card at a time while the row has the focus
  row.addEventListener('keydown', (e) => {
    const to = ({ ArrowRight: front + 1, ArrowLeft: front - 1, Home: 0, End: cards.length - 1 } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    touch();
    go(to);
  });

  if ('IntersectionObserver' in window) {
    let hinted = false;
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !hinted && !touched && cards.length > 1 && e.intersectionRatio > 0.6) {
        hinted = true;
        row.classList.add('is-hint');
        row.addEventListener('animationend', () => row.classList.remove('is-hint'), { once: true });
      }
      settled();
    }, { threshold: [0, 0.6] }).observe(row);
  } else seen = true;
  if ('ResizeObserver' in window) new ResizeObserver(() => ask()).observe(row);
  measure();

  return { go, front: () => front, inSight: () => seen };
}
