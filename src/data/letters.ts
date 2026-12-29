// How wide a line of the heavy letters is before the browser lays it out: a word painted across the wall, a name across a
// picture, always fills its room and never runs past it. The widths come from the typeface's own file (tools/type/cut.py).
import widths from './letters.json';

const WIDTH: Record<string, number> = widths;
/** The spacing of the heavy letters (styles/type.css, --tight). */
export const TIGHT = -0.028;

/** The width of a line in em. A Chinese sign fills its square; an unknown one counts as a wide capital. */
export const wide = (line: string, track = TIGHT): number =>
  [...line.replace(/\u00a0/g, ' ')].reduce(
    (sum, sign) => sum + (WIDTH[sign] ?? (/[\p{Script=Han}\u3000-\u303f\uff00-\uff60]/u.test(sign) ? 1 : 0.7)) + track,
    -track,
  );

/** The widest of several lines. */
export const widest = (lines: string[]): number => Math.max(1, ...lines.map((line) => wide(line)));
