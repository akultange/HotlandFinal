// The bar card's tabs (Меню). Stands right after the card, so the page never shows its three lists before two of them are put away;
// without scripts all three stand one under another.
const card = document.currentScript?.previousElementSibling;
if (card instanceof HTMLElement && card.classList.contains('bm')) tabs(card);

function tabs(card: HTMLElement) {
  const root = document.documentElement;
  const tabs = [...card.querySelectorAll<HTMLElement>('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')!)!);
  const bar = card.querySelector<HTMLElement>('.bm-tabs')!;
  const list = card.querySelector<HTMLElement>('.bm-card')!;
  const stage = card.querySelector<HTMLElement>('.bm-stage')!;
  const arts = [...stage.querySelectorAll<HTMLElement>('.bm-art')]; // a drawing for each tab, in the tabs' order

  let at = 0;
  const choose = (to: number) => {
    // the drawing is wiped in from the side its word stands on: it is put there first, at once, then drawn over the last one
    const next = arts[to];
    next.style.transition = 'none';
    stage.classList.toggle('is-back', to < at);
    void next.offsetWidth;
    next.style.transition = '';
    at = to;
    stage.dataset.on = panels[to].id;
    tabs.forEach((t, i) => {
      t.setAttribute('aria-selected', String(i === to));
      t.tabIndex = i === to ? 0 : -1;
      panels[i].hidden = i !== to;
      arts[i].classList.toggle('on', i === to);
    });
  };
  /** A link to one of the lists (/menu/#kitchen) opens it. */
  const named = () => panels.findIndex((p) => `#${p.id}` === location.hash);
  card.classList.add('tabbed');
  choose(Math.max(0, named()));
  addEventListener('hashchange', () => {
    if (named() >= 0) choose(named());
  });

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
      choose(i);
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
      choose(to);
      tabs[to].focus();
    });
  });

  // Once the tabs are pinned (the mark standing where they start has gone up under the header) they follow the header as it tucks
  // away and comes back: menu.css, .is-stuck.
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
