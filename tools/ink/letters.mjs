// A line of the titles' face (Sofia Sans Extra Condensed, public/fonts) as outlines, for a drawing that can't bring a font along: the name on
// the link's picture (tools/pictures/preview.mjs).
//   node tools/ink/letters.mjs 'HOTLAND' 108    prints the line's path, so many points to the em
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { create } from 'fontkitten'; // it comes with Astro

const file = JSON.parse(readFileSync(new URL('../../src/data/fonts.json', import.meta.url), 'utf8'))['ink-title-lat'];
const font = create(readFileSync(new URL(`../../public${file}`, import.meta.url)));
const TABLES = ['fvar', 'gvar', 'avar', 'HVAR', 'head', 'maxp', 'hhea', 'hmtx'];
for (const table of TABLES) void font[table];

/** A weight of the face. The reader leaves the outlines of a WOFF2 at their lightest: here the font's own changes are put to them. */
function heavier(weight) {
  const varied = font.getVariation({ wght: weight });
  for (const name of [...TABLES, 'stream', 'directory'])
    Object.defineProperty(varied, name, { value: font[name], configurable: true });
  return (char) => {
    const glyph = font.glyphForCodePoint(char.codePointAt(0));
    const width = glyph.advanceWidth;
    const { points } = font._transformedGlyphs[glyph.id];
    const at = (x) => Object.assign(points[0].copy(), { x, y: 0, endContour: true });
    // after its own points come the four that say how wide it is
    const all = [...points.map((p) => p.copy()), at(0), at(width), at(0), at(0)];
    varied._variationProcessor.transformPoints(glyph.id, all);
    const [from, to] = all.splice(-4);
    return {
      points: all.map((p) => ({ x: p.x - from.x, y: p.y, on: p.onCurve, last: p.endContour })),
      width: to.x - from.x,
    };
  };
}

/** One closed outline of a glyph: straight where two points on the line follow each other, a curve round each point off it. */
function outline(run) {
  const n = run.length;
  const at = (i) => run[(i + n) % n];
  const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  let start = run.findIndex((p) => p.on);
  const first = start < 0 ? middle(at(0), at(-1)) : at(start);
  if (start < 0) start = -1;
  const steps = [['M', first]];
  for (let i = 1; i <= n; i++) {
    const p = at(start + i);
    const next = at(start + i + 1);
    if (!p.on) {
      steps.push(['Q', p, next.on ? next : middle(p, next)]);
      if (next.on) i++;
    } else if (i < n) steps.push(['L', p]);
  }
  return steps;
}

/** The line round its own middle: its path, how wide and how high it is. `size`: points to the em; `track`: the room after a letter, in em. */
export function letters(text, size, { weight = 900, track = 0 } = {}) {
  const glyph = heavier(weight);
  const steps = [];
  let x = 0;
  for (const char of text) {
    const { points, width } = glyph(char);
    let run = [];
    for (const p of points) {
      run.push({ ...p, x: p.x + x });
      if (!p.last) continue;
      steps.push(...outline(run), ['Z']);
      run = [];
    }
    x += width + track * 1000;
  }
  const all = steps.flatMap(([, ...points]) => points);
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [left, right, foot, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = size / 1000;
  const f = (v) => String(Math.round(v * k * 10) / 10);
  const place = (p) => `${f(p.x - (left + right) / 2)} ${f((foot + top) / 2 - p.y)}`;
  return {
    d: steps.map(([c, ...points]) => c + points.map(place).join(' ')).join(''),
    w: (right - left) * k,
    h: (top - foot) * k,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(letters(process.argv[2] ?? '', Number(process.argv[3] ?? 100)).d);
