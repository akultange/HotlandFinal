// The 18+ question's drawing put together from its layers (components/AgeGate.astro, public/img/key), for the icons and the link's
// picture. In the drawing's own points: her face from 0 down, the line the key hangs on at 800 across, the key 960 down as she holds it.
import { readFileSync } from 'node:fs';
import { KEY, MOUTH } from '../../src/data/key.ts';

export const INK = '#050505';
export const PAPER = '#f2efea';
export const RED = '#e3160b';

/** A layer in its place: its own names for its parts, so that two can stand in one picture. */
function layer(name, x, y, width, height) {
  let svg = readFileSync(new URL(`../../public${KEY[name]}`, import.meta.url), 'utf8');
  for (const [, id] of [...svg.matchAll(/\bid="([^"]+)"/g)])
    svg = svg
      .replace(`id="${id}"`, `id="${name}-${id}"`)
      .replaceAll(`"#${id}"`, `"#${name}-${id}"`)
      .replaceAll(`url(#${id})`, `url(#${name}-${id})`);
  return svg.replace(/ width="[\d.]+" height="[\d.]+"/, ` x="${x}" y="${y}" width="${width}" height="${height}"`);
}
/** The red of her lips, in quarters of a point. */
export const LIPS = readFileSync(new URL(`../../public${KEY.face}`, import.meta.url), 'utf8').match(
  /<clipPath id="l"><path d="([^"]+)"/,
)[1];

/** Her face, and the key let down on so many points of its chain. */
export const face = () => layer('face', 128, 0, 1376, 848);
export const key = (down) =>
  `<clipPath id="out"><path d="M400 300h800v1700H400z"/></clipPath>
<g clip-path="url(#out)">${layer('chain', 758, down - 400, 84, 700)}${layer('key', 636, 248 + down, 304, 712)}</g>
<path fill="${INK}" d="${MOUTH}"/>`;

export const picture = (box, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box.join(' ')}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="${INK}"/>${body}</svg>`,
  );
