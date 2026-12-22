// The site's icons, from the club's own artwork: its glowing flower (its file "Flower Glow", as data/art.ts holds it),
// the same emblem as the header's (Flower.astro), so the tab, the phone and the page carry one mark.
//
//   public/favicon.svg              the browser's tab, and Yandex (it asks for SVG first)
//   public/favicon.ico              16, 32 and 48px: Google (it reads no SVG), older browsers, whoever asks for the
//                                   address by habit
//   public/apple-touch-icon.png     180px, an iPhone's home screen
//   public/icon/192.png, 512.png    an Android phone's home screen, and
//   public/icon/mask-512.png        the same with the air Android needs to cut its own shape (site.webmanifest)
//
// There are two drawings. On a phone's home screen the flower is the club's own, untouched. In a tab it is 16px, where
// the lily's blades are thinner than a pixel and only a red smudge was left: there it is drawn wider and its blades
// heavier, in the same colours, so it still reads as the flower.
//
//   node tools/icon/icon.mjs      (needs Playwright and a Chrome for the pictures: npm i -D playwright, or point
//                                  PLAYWRIGHT_FROM at a folder that has it; CHROME at the browser)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.resolve(here, '../../public');
const ts = fs.readFileSync(path.resolve(here, '../../src/data/art.ts'), 'utf8');
const F = JSON.parse(ts.match(/export const flowerGlow = (\{.*\}) as const;/)[1]);
// The gradients, each with its own colours written in it: in the page one may take another's (href), but not every
// program that draws an icon knows how.
const grads = [...F.defs.matchAll(/<(linearGradient|radialGradient)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/g)].map((m) => ({ kind: m[1], id: /\bid="([^"]+)"/.exec(m[2])[1], at: m[2], stops: m[3] || '' }));
const defs = grads.map((g) => {
  const from = /\s*\bhref="#([^"]+)"/.exec(g.at);
  if (!from) return `<${g.kind}${g.at}>${g.stops}</${g.kind}>`;
  const base = grads.find((b) => b.id === from[1]);
  const keep = [...base.at.matchAll(/\s([\w:-]+)="[^"]*"/g)].filter((a) => a[1] !== 'id' && !new RegExp(`\\s${a[1]}=`).test(g.at)).map((a) => a[0]).join('');
  return `<${g.kind}${g.at.replace(from[0], '')}${keep}>${base.stops}</${g.kind}>`;
}).join('');
const blade = F.lily.match(/<path d="([^"]+)"/)[1];
// The drawing in a 64-unit square: the lily's middle (83.2, 110.75 in the artwork's units; the lily is 48 by 141)
// at the square's middle, the artwork at `scale` of its size, `wide` times as wide, its outline `heavy` units heavier.
const AT = [83.2, 110.75], MID = [32, 32.3], GROUND = '#0b0b0c';
const svg = ({ scale, wide = 1, heavy = 0, core = 0, round = 0, size }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${size ? ` width="${size}" height="${size}"` : ''}>
<!-- the club's flower: written by tools/icon/icon.mjs from src/data/art.ts -->
<defs>${defs}${round ? `<clipPath id="r"><rect width="64" height="64" rx="${round}"/></clipPath>` : ''}</defs>
<g${round ? ' clip-path="url(#r)"' : ''}><rect width="64" height="64" fill="${GROUND}"/><g transform="translate(${(MID[0] - AT[0] * scale * wide).toFixed(2)} ${(MID[1] - AT[1] * scale).toFixed(2)}) scale(${+(scale * wide).toFixed(4)} ${scale})">${F.aura}${heavy ? `<path d="${blade}" fill="none" stroke="url(#hf12)" stroke-width="${heavy}" stroke-linejoin="round"/>` : ''}${F.lily}${core ? `<path d="${blade}" fill="url(#hf15)" stroke="url(#hf15)" stroke-width="${core}" stroke-linejoin="round"/>` : ''}</g></g>
</svg>
`;
const tab = { scale: 0.42, wide: 1.5, heavy: 2.4, core: 2, round: 14 };
fs.writeFileSync(path.join(pub, 'favicon.svg'), svg(tab));

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await (await browser.newContext({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 })).newPage();
const png = async (size, how) => {
  await page.setContent(`<body style="margin:0;background:transparent">${svg({ ...how, size })}</body>`);
  return page.screenshot({ clip: { x: 0, y: 0, width: size, height: size }, omitBackground: true });
};
const write = (f, b) => { fs.mkdirSync(path.dirname(path.join(pub, f)), { recursive: true }); fs.writeFileSync(path.join(pub, f), b); console.log('written', f, b.length); };
// (an .ico is a short table and the PNGs one after another)
const sizes = [16, 32, 48], shots = [];
for (const s of sizes) shots.push(await png(s, tab));
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((s, i) => { const o = 6 + 16 * i; head.writeUInt8(s, o); head.writeUInt8(s, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(shots[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += shots[i].length; });
write('favicon.ico', Buffer.concat([head, ...shots]));
write('apple-touch-icon.png', await png(180, { scale: 0.39 }));
write('icon/192.png', await png(192, { scale: 0.41, round: 14 }));
write('icon/512.png', await png(512, { scale: 0.41, round: 14 }));
write('icon/mask-512.png', await png(512, { scale: 0.33 }));
await browser.close();
