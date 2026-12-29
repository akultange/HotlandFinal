// Asking for a picture before the page comes to need it (inline/head.ts).
export function fetchEarly(href: string) {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = href;
  link.setAttribute('fetchpriority', 'high');
  document.head.append(link);
}

/** What to fetch early, as the page's head says it (layouts/Base.astro). */
export type Early = {
  /** The page's own first pictures. */
  page: { href: string; media?: string }[];
};
export function early(): Early | null {
  const data = document.getElementById('first')?.textContent;
  return data ? (JSON.parse(data) as Early) : null;
}
