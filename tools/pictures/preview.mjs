// The picture a messenger or a social network shows when the site's address is sent: public/og/hotland.jpg, 1200 x 630.
//   node tools/pictures/preview.mjs
// The 18+ question's drawing over the club's name in the titles' face: the key on its chain comes down between HOT and AND, and stands for
// the L. Telegram and VK show the whole picture, WhatsApp may cut a square from its middle, and in both the name stays whole.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { letters } from '../ink/letters.mjs';
import { PAPER, face, key, picture } from './lips.mjs';

const [W, H] = [1200, 630];
/** A point of the drawing, in the picture's pixels. */
const U = 0.53;
/** The capitals: how high they stand, and on what line. */
const HIGH = 118;
const LINE = 588;
/** The key, in the drawing's points: its stem's left side, the end of its bit, and how low it reaches. */
const [STEM, BIT, FOOT] = [768, 872, 946];
/** The room between the key and the letters beside it. */
const ROOM = 18;

const em = (HIGH / letters('H', 1000).h) * 1000;
const [hot, and] = ['HOT', 'AND'].map((part) => letters(part, em, { track: 0.02 }));
const wide = hot.w + ROOM + (BIT - STEM) * U + ROOM + and.w;
const left = (W - wide) / 2;
const stem = left + hot.w + ROOM;
const at = (x, part) => `<path fill="${PAPER}" transform="translate(${x} ${LINE - HIGH / 2})" d="${part.d}"/>`;
const place = (body) => `<g transform="translate(${stem - STEM * U} 0) scale(${U})">${body}</g>`;

const out = fileURLToPath(new URL('../../public/og/hotland.jpg', import.meta.url));
const { size } = await sharp(
  picture(
    [0, 0, W, H],
    place(face()) + at(left + hot.w / 2, hot) + at(left + wide - and.w / 2, and) + place(key(LINE / U - FOOT)),
  ),
  { density: 144 },
)
  .resize(W, H)
  .jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true })
  .toFile(out);
console.log(
  `public/og/hotland.jpg  ${Math.round(size / 1024)} KB, the name from ${Math.round(left)} to ${Math.round(left + wide)}`,
);
