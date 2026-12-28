// The site's icons, in its three inks, from the 18+ question's drawing. A browser's tab has room for one thing: her lips, flat red on the
// page's black. A phone's home screen has the drawing itself, the lips and the key.
//   favicon.svg             the browser's tab, and Yandex, which asks for SVG first
//   favicon.ico             16, 32 and 48 px: Google, which reads no SVG, and older browsers
//   apple-touch-icon.png    an iPhone's home screen
//   icon/…                  an Android's home screen (site.webmanifest)
//   node tools/pictures/icons.mjs
import fs from 'node:fs';
import sharp from 'sharp';
import { INK, LIPS, RED, face, key, picture } from './lips.mjs';

// The dark between her lips, and her upper lip's dip, both drawn heavier than on her face so that they hold at 16 px. In the drawing's
// quarters of a point, as her lips are.
const DARK =
  'M1960 1380Q2024 1164 2172 1136Q2372 1204 2532 1180Q2812 1056 3152 996Q3432 976 3712 1056Q3932 1084 4072 1020Q4312 960 4504 1240Q4392 1404 4112 1424Q3912 1388 3672 1360Q3392 1404 3192 1424Q2952 1330 2732 1314Q2512 1352 2272 1408Z';
const DIP = 'M2912 320V442C3032 456 3112 614 3202 614C3292 614 3392 444 3536 438V320Z';
const TAB = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${INK}" d="M0 0h64v64H0z"/><g transform="translate(-45.06 0.81) scale(0.02383 0.02526)"><path fill="${RED}" d="${LIPS}"/><path fill="${INK}" d="${DARK}${DIP}"/></g></svg>
`;
const tab = Buffer.from(TAB);
/** Lips, chin and the whole key, with the room round them that a phone's round corners and an Android's circle take. */
const home = picture([275, 0, 1060, 1060], face() + key(60));

const png = (svg, size) =>
  sharp(svg, { density: 900 })
    .resize(size, size)
    .png({ compressionLevel: 9, palette: size > 100, colours: 64 })
    .toBuffer();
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
  fs.writeFileSync(new URL(`../../public/${file}`, import.meta.url), data);
  console.log(`public/${file}  ${(data.length / 1024).toFixed(1)} KB`);
};

const SIZES = [16, 32, 48];
write('favicon.svg', TAB);
write('favicon.ico', ico(SIZES, await Promise.all(SIZES.map((size) => png(tab, size)))));
write('apple-touch-icon.png', await png(home, 180));
write('icon/192.png', await png(home, 192));
write('icon/512.png', await png(home, 512));
write('icon/mask-512.png', await png(home, 512));
