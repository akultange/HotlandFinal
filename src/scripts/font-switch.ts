// Preview only: the type on trial (components/FontSwitch.astro, data/variants.ts 'font', styles/type.css). A choice is
// kept for this browser and the page opens again right where you are, the way the language switch does it (scripts/
// site.ts notes the place, Base.astro opens the page there before it is drawn, without the entrances replaying): the
// headings were split into lines in the face they were first drawn in, and the 3D rooms measured their words, so the
// page is drawn again in the new face rather than swapped under them.
if (import.meta.env.DEV || import.meta.env.PUBLIC_NOINDEX === '1') {
  const root = document.documentElement;
  const sync = () =>
    document.querySelectorAll<HTMLButtonElement>('[data-fx-set]').forEach((b) => b.setAttribute('aria-pressed', String(root.getAttribute('data-v-font') === b.dataset.fxSet)));
  document.addEventListener('click', (e) => {
    const b = (e.target as Element | null)?.closest?.('[data-fx-set]') as HTMLButtonElement | null;
    if (!b) return;
    const opt = b.dataset.fxSet!;
    if (root.getAttribute('data-v-font') === opt) return;
    try {
      localStorage.setItem('hl-v-font', opt);
    } catch {
      /* private mode: the address below still carries it */
    }
    // where you are: the part of the page at the top of the screen and how far into it (as scripts/site.ts notes it)
    try {
      const main = document.getElementById('main');
      const ft = document.querySelector<HTMLElement>('footer.ft');
      const blocks = [...(main ? Array.from(main.children) : []), ...(ft ? [ft] : [])].filter((el): el is HTMLElement => el instanceof HTMLElement && el.offsetHeight > 0);
      let at = { i: -1, f: 0 };
      if (scrollY > 2) {
        for (let i = 0; i < blocks.length; i++) {
          const r = blocks[i].getBoundingClientRect();
          if (r.bottom > 0) { at = { i, f: Math.max(0, -r.top / Math.max(1, r.height)) }; break; }
        }
      }
      sessionStorage.setItem('hl-lang', JSON.stringify({ t: Date.now(), to: location.pathname, ...at }));
    } catch {
      /* no storage: the page opens at its top */
    }
    // (the button lights at once; the page itself changes face only as it opens again, never half-swapped)
    document.querySelectorAll<HTMLButtonElement>('[data-fx-set]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const url = new URL(location.href);
    url.searchParams.set('font', opt);
    url.hash = '';
    location.replace(url.href);
  });
  sync();
}
