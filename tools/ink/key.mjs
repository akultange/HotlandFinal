// The preloader's picture in layers (components/Preloader.astro), traced from its two drawings: her face with the key gone, the key as
// she holds it, and a length of its chain. All three are measured in the drawings' own points, 1600 across.
//   node tools/ink/key.mjs        writes public/img/key/face.svg, key.svg and chain.svg
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { curves, outlines, paper, path } from './trace.mjs';

const INK = '#050505';
const PAPER = '#f2efea';
const RED = '#e3160b';
const at = (name) => fileURLToPath(new URL(name, import.meta.url));
const f = (n) => String(Math.round(n * 10) / 10);
const save = (name, [x, y, w, h], body) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
  writeFileSync(at(`../../public/img/key/${name}`), svg);
  console.log(`${name} ${(svg.length / 1024).toFixed(1)} KB`);
};
const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** A stroke of the pen from a to b, `w` wide where it starts and drawn out to a point, bowed to one side. */
const stroke = (x0, y0, x1, y1, w, bow = 0) => {
  const long = Math.hypot(x1 - x0, y1 - y0);
  const mx = (x0 + x1) / 2 - ((y1 - y0) / long) * bow;
  const my = (y0 + y1) / 2 + ((x1 - x0) / long) * bow;
  return `M${f(x0 - w / 2)} ${f(y0)}Q${f(mx - w * 0.36)} ${f(my)} ${f(x1)} ${f(y1)}Q${f(mx + w * 0.36)} ${f(my)} ${f(x0 + w / 2)} ${f(y0)}Z`;
};
const ink = (d) => `<path fill="${INK}" d="${d}"/>`;
const white = (d) => `<path fill="${PAPER}" d="${d}"/>`;

/* ---------- Her face ----------
   The second drawing, with what its chain covers painted in: the lower lip, the shadow under it, and a whole chin, hatched along its
   edge from one side to the other. */
{
  const W = 1600;
  const H = 848;
  let s = '';
  // the mouth, and two hairs on the lip
  s += ink('M794 300H814V336H794Z') + white('M833 366H843V436H833Z');
  // the lower lip
  s += ink('M775 330L833 330L831 425L837 446L838 494L775 494Z');
  s += white(
    'M774 338.5C784 341 793 343.4 803 343.6C813 343.6 822 341.6 834 337.6L833 366L832 425L838 448L839.5 470L836 480.5L832 486L828.5 478L823.5 487L819.5 478L814.5 488L810.5 479L805.5 488.5L801.5 479L796.5 488.5L792.5 479L787.5 487.5L783.5 478L778 486L774 470Z',
  );
  for (const a of [
    [785.5, 337, 777.5, 411, 5.2, 2],
    [793.6, 338, 786.6, 399, 5.2, 1.6],
    [801.8, 339, 795, 384, 5.2, 1.4],
    [810, 339, 803.6, 373, 5.2, 1.2],
    [818.4, 338, 811.6, 364, 5, 1],
    [826.8, 336, 819.6, 358, 5, 1],
    [783.6, 492, 789.4, 436, 5.4, -1.4],
    [792.4, 492, 798.4, 449, 5.4, -1.4],
    [801.4, 493, 807.6, 456, 5.6, -1.2],
    [810.4, 493, 817, 453, 5.6, -1.2],
    [819.4, 492, 826.4, 447, 5.4, -1.2],
    [828.6, 491, 835.4, 440, 5, -1.2],
  ])
    s += ink(stroke(...a));
  // the shadow under it, and the chin's top
  s += ink('M776 487H838V556H776Z') + ink('M775 546H831L830 604H775Z');
  s += white(
    'M772 550.2C786 549.8 800 551 812 553.6L831 559.5L832 604L892 604L902 720L913 766L904 779L893 794L881.5 812C866 818 849 823.5 832 827.5C806 833.5 780 838 750 840.5C722 842.6 700 842.4 679 839L690 825.5L700 814.6L722 792.6L742 772.6L752 755L757 738L764 700L770 604Z',
  );
  for (const a of [
    [790.5, 546, 780.6, 566, 5.4, 0.8],
    [799.8, 547, 790.4, 570, 5.4, 0.8],
    [809, 549, 800, 574, 5.4, 0.8],
    [818, 551, 809.4, 577, 5.4, 0.8],
    [827, 554, 818.6, 580, 5.2, 0.8],
  ])
    s += ink(stroke(...a));
  // its edge
  s += ink(
    'M660 850L679 839.4C700 842.4 722 842.6 750 840.5C780 838 806 833.5 832 827.5C849 823.5 866 818 881.5 812L900 830V850H660Z',
  );
  const edge = (x) => (x < 750 ? 841.6 - ((x - 730) / 60) ** 2 * 2.5 : 840.5 - ((x - 750) / 132) ** 1.7 * 28);
  const rnd = random(41);
  for (let i = 0; i < 21; i++) {
    const t = i / 20;
    const x = 679.5 + 192 * t + (rnd() - 0.5) * 1.2;
    const y = edge(x) + 3;
    const long = [0.96, 1.16, 0.8][i % 3] + (rnd() - 0.5) * 0.18;
    s += ink(stroke(x, y, x + (50 - 13 * t) * long, y - (70 - 14 * t) * long, 9.4 - 2.6 * t * t, 1.2 * rnd() - 3));
  }
  const box = { left: 0, top: 0, width: W, height: H };
  const over = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`);
  const painted = await sharp(await sharp(at('key-last.webp')).extract(box).toColourspace('srgb').png().toBuffer())
    .composite([{ input: over }])
    .png()
    .toBuffer();
  const K = 4;
  const d = path(
    outlines(await paper(painted, { x: 0, y: 0, w: W, h: H }), 9).map((l) => curves(l, 0.5)),
    K,
  );
  // her lips, by their corners and the points between
  const lips = [
    [488.9, 331.9],
    [513.6, 289.4],
    [543.2, 246.9],
    [577.8, 202.5],
    [612.3, 166.9],
    [651.9, 137.3],
    [691.4, 118.5],
    [730.9, 111.6],
    [770.4, 120.5],
    [800, 128.4],
    [834.6, 120.5],
    [874.1, 110.6],
    [913.6, 114.6],
    [958, 137.3],
    [1002.5, 164],
    [1042, 193.6],
    [1076.5, 231.1],
    [1106.2, 270.6],
    [1129.9, 316],
    [1131.9, 332.8],
    [1106.2, 366.4],
    [1076.5, 397],
    [1037, 426.7],
    [997.5, 451.4],
    [948.1, 471.1],
    [908.6, 484],
    [859.3, 498.8],
    [809.9, 506.2],
    [755.6, 506.2],
    [711.1, 496.8],
    [661.7, 484],
    [620.2, 469],
    [580.4, 444.5],
    [548.1, 410.9],
    [518.5, 383.2],
    [493.8, 351.6],
  ];
  const n = lips.length;
  const sharpAt = (i) => i % n === 0 || i % n === 19;
  const lip = lips.map((b, i) => {
    const a = lips[(i + n - 1) % n];
    const c = lips[(i + 1) % n];
    const e = lips[(i + 2) % n];
    const one = sharpAt(i) ? [0, 1].map((k) => b[k] + (c[k] - b[k]) / 3) : [0, 1].map((k) => b[k] + (c[k] - a[k]) / 6);
    const two = sharpAt(i + 1)
      ? [0, 1].map((k) => c[k] - (c[k] - b[k]) / 3)
      : [0, 1].map((k) => c[k] - (e[k] - b[k]) / 6);
    return [b, one, two, c];
  });
  save(
    'face.svg',
    [128 * K, 0, 1376 * K, H * K],
    `<clipPath id="l"><path d="${path([lip], K)}"/></clipPath><g fill="${PAPER}"><path id="f" d="${d}"/></g><use xlink:href="#f" fill="${RED}" clip-path="url(#l)"/>`,
  );
}

/* ---------- The key ----------
   From the first drawing, as she holds it, in a line of black that keeps it clear of her face; the link that holds it goes through its
   ring. Its shadow falls down and to the right: on black it is not seen. */
{
  const K = 5;
  const box = { x: 600, y: 260, w: 400, h: 710 };
  const all = await paper(at('key-first.webp'), box);
  /** the shapes nearest to these points, alone, with the half-tones round them */
  const only = (...points) => {
    const { v, x: X, y: Y, w, h } = all;
    const kept = new Uint8Array(w * h);
    for (const [px, py] of points) {
      let from = -1;
      for (let r = 0; from < 0 && r < 6; r++)
        for (let dy = -r; from < 0 && dy <= r; dy++)
          for (let dx = -r; from < 0 && dx <= r; dx++) {
            const p = (py - Y + dy) * w + px - X + dx;
            if (v[p] > 0.5) from = p;
          }
      for (const todo = [from]; todo.length;) {
        const p = todo.pop();
        if (p < 0 || kept[p] || v[p] <= 0.5) continue;
        kept[p] = 1;
        const x = p % w;
        if (x) todo.push(p - 1);
        if (x < w - 1) todo.push(p + 1);
        todo.push(p - w);
        if (p + w < kept.length) todo.push(p + w);
      }
    }
    const near = (p) => [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1].some((o) => kept[p + o]);
    return { ...all, v: v.map((a, p) => (kept[p] ? a : near(p) ? Math.min(a, 0.499) : 0)) };
  };
  const traced = (...points) =>
    path(
      outlines(only(...points), 5).map((l) => curves(l, 0.42, 1)),
      K,
    );
  const key = traced([668, 430], [790, 602], [790, 620], [780, 700], [815, 680], [749, 880]);
  const lined = (d, w, k = 1) =>
    `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${w * k}" stroke-linejoin="round"/><path d="${d}" fill="${PAPER}"/>`;

  // its shadow: beside the shaft on her chin, in one sweep with a few long strokes along it; under the ring on her lip; at the ring's side
  const solid =
    'M806 556L874 556C858 592 846 642 842.6 700C840.4 742 842 790 848 826L806 846ZM700 420C700 376 742 338 792 338C842 338 878 372 884 414C868 384 838 366 806 365C764 364 730 384 718 430C712 452 712 470 714 486C704 468 700 446 700 420Z';
  let shade = '';
  for (const a of [
    [885, 540, 850.6, 716, 7.6, 10],
    [896, 536, 858.4, 694, 7.4, 8],
    [907, 531, 868, 672, 7, 6],
    [918, 526, 880, 648, 6.4, 4.4],
    [856, 830, 849.6, 738, 7, -2],
    [866, 828, 857.6, 752, 6.6, -2],
    [876, 824, 866.4, 770, 6, -1.6],
  ])
    shade += stroke(...a);
  const rnd = random(19);
  for (let i = 0; i < 17; i++) {
    const x = 728 + i * 8.8;
    const y = 366 + ((x - 806) / 88) ** 2 * 26 - 4;
    const long = [1, 0.7, 1.24][i % 3] * (1 - Math.abs(x - 776) / 150) + rnd() * 0.12;
    shade += stroke(x, y, x - 8 * long, y + 32 * long, 7.4, 1);
  }
  const ringShade = `<path d="M884 356C914 384 926 424 921 462C914 512 878 552 830 566" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/>`;

  // the link: its far side behind the ring, its near side before it
  const far =
    'M795 261C805.6 263 812.4 275 814.2 294L815 313L803.6 313C803.4 296 800.4 282 792.6 272.6ZM804.4 341L815 341C815 362 812.8 381 806.8 392.6C803.6 397.6 798.6 397.6 796 394.6C802.2 384.6 804.6 364 804.4 341Z';
  const nearSide =
    'M782 270C776 290 774.6 328 778 358C780.4 379 786.6 392 796 397C800.6 399 804.6 398 806 395C798.4 390 794 379 792.2 360C789.6 330 789.6 298 793.6 277C793.4 268.6 786 263.6 782 270Z';
  save(
    'key.svg',
    [636, 248, 304, 712],
    `${ink(solid)}${ink(shade)}${ringShade}${lined(far, 15)}<g transform="scale(${1 / K})">${lined(key, 17, K)}</g>${lined(nearSide, 15)}<path d="M783.4 300Q786.4 334 787.6 372Q782.4 336 783.4 300Z" fill="${INK}"/>`,
  );
}

/* ---------- The chain ----------
   Two links of the second drawing, one seen wide and one narrow, over and over: four pairs of them up from the link that holds the
   key. */
{
  const K = 5;
  const box = { x: 760, y: 780, w: 100, h: 340 };
  const all = await paper(at('key-last.webp'), box);
  const part = ([x0, x1, y0, y1]) => ({
    ...all,
    v: all.v.map((a, p) => {
      const x = (p % box.w) + box.x;
      const y = Math.floor(p / box.w) + box.y;
      return x >= x0 && x < x1 && y >= y0 && y < y1 ? a : 0;
    }),
  });
  const sides = [
    [776, 801, 860, 978],
    [815, 832, 870, 964],
    [800, 822, 944, 1056],
    [784, 802, 968, 1041],
  ].map((b) => outlines(part(b)));
  let d = '';
  for (let i = 0; i < 4; i++)
    for (const side of sides)
      d += path(
        side.map((l) =>
          curves(
            l.map(([x, y]) => [x - 7, y - 765 - 170 * i]),
            0.42,
            2,
          ),
        ),
        K,
      );
  const line = `d="${d}" fill="${INK}" stroke="${INK}" stroke-linejoin="round"`;
  save(
    'chain.svg',
    [758, -400, 84, 700],
    `<g transform="scale(${1 / K})"><path ${line} stroke-width="${15 * K}" transform="translate(${6 * K} ${4 * K})"/><path ${line} stroke-width="${17 * K}"/><path d="${d}" fill="${PAPER}"/></g>`,
  );
}
