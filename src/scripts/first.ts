type Picture = { href: string; media?: string };

/** Fetches pictures ahead of the rest, as layouts/Base.astro lists them (#first): the preloader's own (`loader`), or those of the page's first
 *  screen (`page`). */
export function fetchFirst(whose: 'loader' | 'page') {
  const list = document.getElementById('first')?.textContent;
  if (!list) return;
  for (const { href, media } of (JSON.parse(list) as Record<typeof whose, Picture[]>)[whose]) {
    if (media && !matchMedia(media).matches) continue;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = href;
    link.setAttribute('fetchpriority', 'high');
    document.head.append(link);
  }
}
