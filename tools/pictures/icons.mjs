// The site's icons, from the club's own glowing flower (data/art.ts), the emblem of the brandbook:
//   favicon.svg             the browser's tab, and Yandex, which asks for SVG first
//   favicon.ico             16, 32 and 48 px: Google, which reads no SVG, and older browsers
//   apple-touch-icon.png    an iPhone's home screen
//   icon/…                  an Android's home screen (site.webmanifest)
//   node tools/pictures/icons.mjs
import fs from 'node:fs';
import { openBrowser } from './browser.mjs';

const root = new URL('../../', import.meta.url);
const flower = JSON.parse(
  fs.readFileSync(new URL('src/data/art.ts', root), 'utf8').match(/export const flowerGlow = (\{.*\}) as const;/)[1],
);

// Each gradient with its own colours written in it: one may take another's (href), but not every program that draws an
// icon knows how.
const gradients = [...flower.defs.matchAll(/<(linearGradient|radialGradient)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/g)].map(
  (m) => ({ kind: m[1], id: /\bid="([^"]+)"/.exec(m[2])[1], at: m[2], stops: m[3] || '' }),
);
const defs = gradients
  .map((g) => {
    const from = /\s*\bhref="#([^"]+)"/.exec(g.at);
    if (!from) return `<${g.kind}${g.at}>${g.stops}</${g.kind}>`;
    const base = gradients.find((b) => b.id === from[1]);
    const inherited = [...base.at.matchAll(/\s([\w:-]+)="[^"]*"/g)]
      .filter((a) => a[1] !== 'id' && !new RegExp(`\\s${a[1]}=`).test(g.at))
      .map((a) => a[0])
      .join('');
    return `<${g.kind}${g.at.replace(from[0], '')}${inherited}>${base.stops}</${g.kind}>`;
  })
  .join('');
const petals = flower.lily.match(/<path d="([^"]+)"/)[1];

// The drawing in a square of 64 units: the flower's middle (83.2, 110.75 in the artwork's units; the flower is 48 by 141)
// at the square's middle. scale: the artwork's size; wide: how many times as wide; heavy, core: the weight of its light
// and of its white middle, for the small sizes; round: the square's corners.
const FROM = [83.2, 110.75],
  TO = [32, 32.3],
  GROUND = '#0b0b0c';
function svg({ scale, wide = 1, heavy = 0, core = 0, round = 0, size }) {
  const move = `translate(${(TO[0] - FROM[0] * scale * wide).toFixed(2)} ${(TO[1] - FROM[1] * scale).toFixed(2)}) scale(${+(scale * wide).toFixed(4)} ${scale})`;
  const light = heavy
    ? `<path d="${petals}" fill="none" stroke="url(#hf12)" stroke-width="${heavy}" stroke-linejoin="round"/>`
    : '';
  const middle = core
    ? `<path d="${petals}" fill="url(#hf15)" stroke="url(#hf15)" stroke-width="${core}" stroke-linejoin="round"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${size ? ` width="${size}" height="${size}"` : ''}>
<defs>${defs}${round ? `<clipPath id="r"><rect width="64" height="64" rx="${round}"/></clipPath>` : ''}</defs>
<g${round ? ' clip-path="url(#r)"' : ''}><rect width="64" height="64" fill="${GROUND}"/><g transform="${move}">${flower.aura}${light}${flower.lily}${middle}</g></g>
</svg>
`;
}

const browser = await openBrowser();
const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
async function png(size, how) {
  await page.setContent(`<body style="margin:0;background:transparent">${svg({ ...how, size })}</body>`);
  return page.screenshot({ clip: { x: 0, y: 0, width: size, height: size }, omitBackground: true });
}
/** An .ico: a short table, then the pictures one after another. */
function ico(sizes, pictures) {
  const table = Buffer.alloc(6 + 16 * sizes.length);
  table.writeUInt16LE(1, 2);
  table.writeUInt16LE(sizes.length, 4);
  let at = table.length;
  sizes.forEach((size, i) => {
    const o = 6 + 16 * i;
    table.writeUInt8(size, o);
    table.writeUInt8(size, o + 1);
    table.writeUInt16LE(1, o + 4);
    table.writeUInt16LE(32, o + 6);
    table.writeUInt32LE(pictures[i].length, o + 8);
    table.writeUInt32LE(at, o + 12);
    at += pictures[i].length;
  });
  return Buffer.concat([table, ...pictures]);
}
const write = (file, data) => {
  fs.writeFileSync(new URL(`public/${file}`, root), data);
  console.log(`public/${file}`);
};

const TAB = { scale: 0.42, wide: 1.5, heavy: 2.4, core: 2, round: 14 };
const SIZES = [16, 32, 48];
write('favicon.svg', svg(TAB));
const small = [];
for (const size of SIZES) small.push(await png(size, TAB));
write('favicon.ico', ico(SIZES, small));
write('apple-touch-icon.png', await png(180, { scale: 0.39 }));
write('icon/192.png', await png(192, { scale: 0.41, round: 14 }));
write('icon/512.png', await png(512, { scale: 0.41, round: 14 }));
write('icon/mask-512.png', await png(512, { scale: 0.33 }));
await browser.close();
