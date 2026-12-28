// The way the wall breaks (src/scripts/break/path.ts), found for a page made up here.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { before, test } from 'node:test';
import { build } from 'esbuild';

let findBreak, PIECE;
before(async () => {
  const entry = fileURLToPath(new URL('../src/scripts/break/path.ts', import.meta.url));
  const made = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm' });
  ({ findBreak, PIECE } = await import(`data:text/javascript,${encodeURIComponent(made.outputFiles[0].text)}`));
});

/** A page of sections, each a heading, a paragraph and a picture; on a phone the words take its whole width. */
function page(w, wide) {
  const words = [{ l: 0, t: 0, r: w, b: 60 }],
    covers = [];
  let y = 140;
  for (let i = 0; i < 5; i++) {
    const right = wide ? w - 16 : w * 0.45;
    words.push({ l: 16, t: y, r: right * 0.7, b: y + 60 }, { l: 16, t: y + 90, r: right, b: y + 190 });
    covers.push({ l: wide ? 16 : w * 0.52, t: y + (wide ? 220 : 0), r: w - 16, b: y + (wide ? 520 : 460) });
    y += wide ? 700 : 620;
  }
  return { w, h: y + 500, vh: 800, words, covers, rising: [], from: [w / 2, 80], to: [w * 0.46, y + 380], seed: 7 };
}
const pages = { 'a computer': { ...page(1440, false), size: 1 }, 'a phone': { ...page(390, true), size: 0.72 } };

for (const [name, plan] of Object.entries(pages))
  test(`the wall breaks from the logo to the name, round every word: ${name}`, () => {
    const { pieces, first, last } = findBreak(plan);
    assert.equal(pieces.length % PIECE, 0);
    // the long break's pieces, in order: those that know how far they are from the name
    const long = [];
    for (let i = 0; i < pieces.length; i += PIECE) {
      const [x0, y0, x1, y1, , , , , left] = pieces.subarray(i, i + PIECE);
      if (left >= 0) long.push([x0, y0, x1, y1]);
      for (const t of [0, 0.5, 1]) {
        const x = x0 + (x1 - x0) * t,
          y = y0 + (y1 - y0) * t;
        // it starts in the header's own edge, under the logo's light
        const hit = plan.words.slice(1).find((b) => x > b.l && x < b.r && y > b.t && y < b.b);
        assert.ok(!hit, `at ${x.toFixed()}, ${y.toFixed()} it crosses the words at ${hit?.l}, ${hit?.t}`);
      }
    }
    const near = (a, b) => assert.ok(Math.abs(a - b) < 1, `${a} is not ${b}`);
    near(long[0][0], plan.from[0]);
    near(long[0][1], plan.from[1]);
    near(long.at(-1)[2], plan.to[0]);
    near(long.at(-1)[3], plan.to[1]);
    long.slice(1).forEach(([x, y], i) => {
      near(x, long[i][2]);
      near(y, long[i][3]);
    });
    assert.ok(first <= last && last <= plan.h - plan.vh, 'it is all there by the end of the page');
  });

test('nothing is drawn under a picture still to come up', () => {
  const plan = pages['a computer'];
  const inside = ({ pieces }) => {
    let n = 0;
    for (let i = 0; i < pieces.length; i += PIECE) {
      const x = (pieces[i] + pieces[i + 2]) / 2,
        y = (pieces[i + 1] + pieces[i + 3]) / 2;
      if (plan.covers.some((b) => x > b.l + 24 && x < b.r - 24 && y > b.t + 24 && y < b.b - 24)) n++;
    }
    return n;
  };
  assert.ok(inside(findBreak(plan)) > 0, 'the break never comes to a picture: the test says nothing');
  assert.equal(inside(findBreak({ ...plan, rising: plan.covers })), 0);
});

test('a page always breaks in the same way', () => {
  const plan = pages['a computer'];
  assert.deepEqual(findBreak(plan).pieces, findBreak(plan).pieces);
});
