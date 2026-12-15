// The three languages' flags, small, for the language switch (components/LangFlag.astro; the club's notes 1.5, H03):
// Russia's, the United States' for English (Luka, 2026-12-13) and China's, drawn here so they read the same on every
// system (Windows draws no flag emoji). Kept out of the component: drawings as strings in an .astro file's frontmatter
// confused its compiler (2026-12-13).
// (a five-pointed star's points round cx, cy at radius r, turned by rot degrees: China's flag)
const star = (cx: number, cy: number, r: number, rot = 0) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = ((rot - 90 + i * 36) * Math.PI) / 180;
    const d = i % 2 ? r * 0.382 : r;
    return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
const usStars = Array.from({ length: 9 }, (_, row) => {
  const n = row % 2 ? 5 : 6, x0 = row % 2 ? 12.67 : 6.33;
  return Array.from({ length: n }, (_, k) => `<circle cx="${(x0 + k * 12.67).toFixed(2)}" cy="${(5.38 * (row + 1)).toFixed(2)}" r="1.9"/>`).join('');
}).join('');
export const FLAGS: Record<string, string> = {
  ru: '<svg class="lgf-flag" viewBox="0 0 9 6" aria-hidden="true" focusable="false"><rect width="9" height="6" fill="#fff"/><rect y="2" width="9" height="2" fill="#0039A6"/><rect y="4" width="9" height="2" fill="#D52B1E"/></svg>',
  en: `<svg class="lgf-flag" viewBox="0 0 190 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect width="190" height="100" fill="#B22234"/>${[1, 3, 5, 7, 9, 11].map((i) => `<rect y="${(i * 7.6923).toFixed(3)}" width="190" height="7.6923" fill="#fff"/>`).join('')}<rect width="76" height="53.846" fill="#3C3B6E"/><g fill="#fff">${usStars}</g></svg>`,
  zh: `<svg class="lgf-flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false"><rect width="30" height="20" fill="#EE1C25"/><g fill="#FFDE00"><polygon points="${star(5, 5, 3)}"/><polygon points="${star(10, 2, 1, 23)}"/><polygon points="${star(12, 4, 1, 46)}"/><polygon points="${star(12, 7, 1, 70)}"/><polygon points="${star(10, 9, 1, 21)}"/></g></svg>`,
};
