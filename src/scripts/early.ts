// Asking for a picture before the page comes to need it (inline/head.ts).
export function fetchEarly(href: string) {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = href;
  link.setAttribute('fetchpriority', 'high');
  document.head.append(link);
}

/** The page's own first pictures, as its head names them (layouts/Base.astro). */
export function early(): { href: string; media?: string }[] {
  return JSON.parse(document.getElementById('first')?.textContent || '[]') as { href: string; media?: string }[];
}
