// Smaller copies of the site's pictures, so that a phone doesn't fetch a computer's picture. A component asks here for
// a picture's srcset; the build makes the copies it names from the original (tools/build/assets.mjs; in `astro dev`, on
// request), so a new picture in public/media needs nothing by hand.
import path from 'node:path';
import sharp from 'sharp';

/** The widths a picture is copied at (those under its own). */
const WIDTHS = [320, 480, 640, 960, 1280];

const known = new Map<string, Promise<{ width: number; height: number } | null>>();
/** A picture's own size, read from the file in public/. */
export function dims(src: string) {
  if (!known.has(src)) {
    known.set(
      src,
      sharp(path.join(process.cwd(), 'public', src))
        .metadata()
        .then(
          (m) => (m.width && m.height ? { width: m.width, height: m.height } : null),
          () => null,
        ),
    );
  }
  return known.get(src)!;
}

const set = (widths: number[], own: number, url: (w: number) => string, original: string) => {
  const smaller = widths.filter((w) => w < own * 0.9);
  return smaller.length ? [...smaller.map((w) => `${url(w)} ${w}w`), `${original} ${own}w`].join(', ') : undefined;
};

/** srcset and sizes for a picture in public/media. `sizes` says how wide it shows; a lazy picture lets the
 *  browser measure that itself where it can ("auto"), the rest is for those that can't. */
export async function photo(
  src: string | undefined,
  sizes: string,
  lazy = true,
): Promise<{ srcset?: string; sizes?: string }> {
  const m = src?.match(/^\/media\/([^/]+\.(?:webp|jpe?g|png))$/);
  if (!src || !m) return {};
  const d = await dims(src);
  const srcset = d && set(WIDTHS, d.width, (w) => `/media/w/${w}/${m[1]}`, src);
  return srcset ? { srcset, sizes: lazy ? `auto, ${sizes}` : sizes } : {};
}

/** The same for a picture that fills a box and is cut by it (object-fit: cover): where the box is the taller of the two, the picture is drawn
 *  wider than the box, and its copy has to be as wide as that. A box: when it is so (a media condition), its width and its height (CSS lengths). */
export async function filling(src: string, ...boxes: [when: string, width: string, height: string][]) {
  const d = await dims(src);
  const shape = d ? (d.width / d.height).toFixed(3) : '1';
  const sizes = boxes.map(([when, w, h]) => `${when} max(${w}, ${shape} * (${h}))`.trim());
  return photo(src, sizes.join(', '), false);
}
