// A line drawing's insides as markup (2026-12-10, the speed audit): what components/LineArt.astro writes inside its
// <svg>, as one string, for the drawings kept out of the page (LineArt's `later`): src/pages/img/lineart/[name].svg.ts
// serves each one as a file of its own, and scripts/later.ts puts it in when it is wanted. The same parts in the same
// order as LineArt.astro: its gradients and masks, the shade, each contour and detail on its band of black, the light,
// then the lines themselves. `id` takes the place of {id} in its gradients' names, so two drawings never share one.
import { lineArt, type LineArtName } from './lineart';

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function lineArtInner(name: LineArtName, id: string): string {
  const art = lineArt[name];
  const own = (s: string) => s.replaceAll('{id}', id);
  const weights = [[1, art.lines.contour], [2, art.lines.detail], [3, art.lines.hint]] as const;
  const path = (w: number, d: string, length: number, style?: string) =>
    `<path class="la-s la-${w}" d="${attr(d)}" pathLength="${length}"${style ? ` style="${attr(own(style))}"` : ''}></path>`;
  let s = '';
  if (art.defs) s += `<defs>${own(art.defs)}</defs>`;
  if (art.shade) s += `<g class="la-shade">${own(art.shade)}</g>`;
  s += `<g class="la-case">${weights.slice(0, 2).map(([w, lines]) => lines.filter((l) => !l[2]).map(([d, length]) => path(w, d, length)).join('')).join('')}</g>`;
  if (art.light) s += `<g class="la-light">${own(art.light)}</g>`;
  s += weights.map(([w, lines]) => lines.map(([d, length, style]) => path(w, d, length, style)).join('')).join('');
  return s;
}

/** Where a drawing kept out of the page is served (the build stamps the address with its contents' fingerprint). */
export const laterUrl = (name: LineArtName) => `/img/lineart/${name}.svg`;
