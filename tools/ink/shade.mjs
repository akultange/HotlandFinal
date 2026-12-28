// The hatched edges that take a picture into black (panels.css, .shade): strokes of the pen, wide where the black is and drawn out to a
// point in the picture, each a little longer or shorter than the next, on the slant the drawings are hatched on.
//   node tools/ink/shade.mjs        writes public/img/ink/shade.svg (towards the foot, a tile repeated sideways) and shade-l.svg
//                                   (towards the left side, a tile repeated down)
import { writeFileSync } from 'node:fs';

const LEAN = 0.364; // how far a stroke runs sideways for each unit it climbs
const f = (n) => String(Math.round(n * 10) / 10);
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const save = (name, w, h, d) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path fill="#050505" d="${d}"/></svg>`;
  writeFileSync(new URL(`../../public/img/ink/${name}`, import.meta.url), svg);
  console.log(`${name} ${(svg.length / 1024).toFixed(1)} KB`);
};

/* ---------- towards the foot ---------- */
{
  const W = 144;
  const H = 200;
  const N = 16;
  const rnd = random(11);
  const step = W / N;
  let d = '';
  for (let i = 0; i < N; i++) {
    const x0 = i * step;
    const top = (i % 2 ? 0.34 : 0.08) * H + rnd() * 0.3 * H;
    const bow = (rnd() - 0.5) * 2.2;
    // a stroke leans across several tiles: drawn once for each it passes through
    const run = (H - top) * LEAN;
    for (let k = -Math.ceil((run + step) / W); k <= 1; k++) {
      const x = x0 + k * W;
      const tip = x + run + step / 2;
      if ((tip < -4 && x + step < -4) || x > W + 4) continue;
      const mid = (top + H) / 2;
      const mx = x + (H - mid) * LEAN;
      // a hair wider than its place at the foot, so that the strokes close into black
      d += `M${f(x - 0.6)} ${H}Q${f(mx + bow)} ${f(mid)} ${f(tip)} ${f(top)}Q${f(mx + step * 0.62 + bow)} ${f(mid)} ${f(x + step + 0.6)} ${H}Z`;
    }
  }
  save('shade.svg', W, H, d);
}

/* ---------- towards the left side ---------- */
{
  const W = 200;
  const N = 18;
  const step = 27; // from one stroke to the next, down the side
  const H = N * step;
  const rnd = random(23);
  let d = '';
  for (let i = 0; i < N; i++) {
    const y0 = i * step;
    const tipX = W * ((i % 2 ? 0.42 : 0.7) + rnd() * 0.28);
    const bow = (rnd() - 0.5) * 3;
    const climb = tipX / LEAN;
    for (let k = 0; k <= Math.ceil((climb + step) / H); k++) {
      const y = y0 + k * H;
      const tipY = y - climb + step / 2;
      if (tipY > H + 4 || y + step < -4) continue;
      const mx = tipX * 0.5;
      const my = y - climb * 0.5;
      d += `M-1 ${f(y - 1.4)}Q${f(mx + bow)} ${f(my)} ${f(tipX)} ${f(tipY)}Q${f(mx + bow)} ${f(my + step * 0.66)} -1 ${f(y + step + 1.4)}Z`;
    }
  }
  save('shade-l.svg', W, H, d);
}
