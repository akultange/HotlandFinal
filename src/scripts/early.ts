// Asking for a file before the page comes to need it (inline/head.ts, gate.ts).
export function fetchEarly(href: string, kind: 'picture' | 'texture' | 'script', priority: 'high' | 'low' = 'low') {
  const link = document.createElement('link');
  link.rel = kind === 'script' ? 'modulepreload' : 'preload';
  if (kind !== 'script') link.as = 'image';
  if (kind === 'texture') link.crossOrigin = 'anonymous';
  link.href = href;
  link.setAttribute('fetchpriority', priority);
  document.head.append(link);
}

/** What to fetch early, as the page's head says it (layouts/Base.astro). */
export type Early = {
  /** The page's own first pictures. */
  page: { href: string; media?: string }[];
  /** The files of the 18+ door's scene; in development a word in their place: the scene asks for them itself. */
  door?: { full: string[]; small: string[] } | string;
};
export function early(): Early | null {
  const data = document.getElementById('first')?.textContent;
  return data ? (JSON.parse(data) as Early) : null;
}
