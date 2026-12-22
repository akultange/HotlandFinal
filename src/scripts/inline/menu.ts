// The bar card's tabs (Меню). Stands right after the card, so the page never shows its three lists before two of them are
// put away; without scripts all three stand one under another.
const card = document.currentScript?.previousElementSibling;
if (card instanceof HTMLElement && card.classList.contains('bm')) tabs(card);

function tabs(card: HTMLElement) {
  const root = document.documentElement;
  const tabs = [...card.querySelectorAll<HTMLElement>('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')!)!);
  const arts = [...card.querySelectorAll<SVGSVGElement>('.bm-art')]; // a drawing for each tab, in the tabs' order
  const bar = card.querySelector<HTMLElement>('.bm-tabs')!;
  const list = card.querySelector<HTMLElement>('.bm-panels')!;
  const ink = card.querySelector<HTMLElement>('.tabs-ink')!;

  // The chosen tab's drawing draws itself again, the pen first and the light last, as every drawing does the first time
  // it comes into view (scripts/drawin.ts).
  const timers = new WeakMap<SVGSVGElement, number>();
  const redraw = (svg: SVGSVGElement) => {
    if (!root.classList.contains('motion') || !svg.classList.contains('la-done')) return;
    const box = svg.viewBox.baseVal,
      r = svg.getBoundingClientRect();
    if (!r.width) return;
    clearTimeout(timers.get(svg));
    svg.classList.remove('la-done');
    svg.style.setProperty('--la-u', (1 / Math.min(r.width / box.width, r.height / box.height)).toFixed(4));
    timers.set(
      svg,
      window.setTimeout(() => svg.classList.add('la-done'), 2300),
    );
  };

  /** The line of light goes under the chosen tab. */
  const underline = () => {
    const t = tabs.find((x) => x.getAttribute('aria-selected') === 'true')!;
    ink.style.setProperty('--x', `${t.offsetLeft}px`);
    ink.style.setProperty('--w', `${t.offsetWidth}px`);
  };
  const choose = (tab: HTMLElement) => {
    tabs.forEach((t, i) => {
      const on = t === tab,
        news = on && t.getAttribute('aria-selected') !== 'true';
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
      arts[i].classList.toggle('on', on);
      if (news) redraw(arts[i]);
    });
    underline();
  };
  card.classList.add('tabbed');
  choose(tabs.find((t) => `#${t.getAttribute('aria-controls')}` === location.hash) ?? tabs[0]);
  addEventListener('resize', underline);
  document.fonts.ready.then(underline);

  /** The header's height (--hdr): the pinned tabs stand under it. */
  const headerHeight = () => {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--hdr)';
    document.body.append(probe);
    const h = probe.offsetHeight;
    probe.remove();
    return h;
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      choose(tab);
      // read past its beginning, the new list opens from its first item, just under the pinned tabs
      if (getComputedStyle(bar).position !== 'sticky') return;
      const under = headerHeight() + bar.offsetHeight + (parseFloat(getComputedStyle(list).marginTop) || 24);
      const top = list.getBoundingClientRect().top;
      if (top >= under - 1) return;
      root.classList.remove('hdr-hide'); // the header is back as the page goes up
      scrollTo({ top: Math.max(0, Math.round(scrollY + top - under)), behavior: 'smooth' });
    });
    tab.addEventListener('keydown', (e) => {
      const last = tabs.length - 1;
      const to = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      choose(tabs[to]);
      tabs[to].focus();
    });
  });

  // Once the tabs are pinned (the mark standing where they start has gone up under the header) they carry a matte band
  // behind them: menu.css, .is-stuck.
  const mark = card.querySelector('.bm-pin')!;
  let watch: IntersectionObserver | undefined;
  const watchMark = () => {
    const h = headerHeight() + 1;
    watch?.disconnect();
    watch = new IntersectionObserver(
      ([e]) => bar.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top < h),
      { rootMargin: `-${h}px 0px 0px 0px` },
    );
    watch.observe(mark);
  };
  watchMark();
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== width) {
      width = innerWidth;
      watchMark();
    }
  });
}
