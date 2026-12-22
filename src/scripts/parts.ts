/** The page's parts, top to bottom: the same ones in every language, of other heights. */
export const parts = () =>
  [...(document.getElementById('main')?.children ?? []), document.querySelector('footer.ft')].filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el.offsetHeight > 0,
  );
