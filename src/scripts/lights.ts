// The pictures' light on the stone, on trial (2026-12-14, data/variants.ts 'pics'): each picture near the screen is
// handed to the wall here, its box and the colours at its edges (scripts/pictures.ts measures them, a film's as it
// plays), and the wall lights the stone round it (scripts/wallgl.ts), in one of three looks:
//   1  their light (A): each picture lights the stone round it in its own colours
//   2  spotlit (D): a spot hung over each picture lights the stone round it from above, the picture's shadow under it
//   3  set in stone (E): each picture lies in the stone, a chamfer cut round it, its light held in the chamfer
// A picture's light comes up as the picture comes to the middle of the screen, and goes down as it leaves (FLOOR).
// Shared by the two scripts, so that neither has to know the other.
import { box } from './place';

/** How many colours a picture gives along each side (its edges' colours are its outer ring of them). */
export const GRID = 8;
/** How many pictures a page may hand the wall (their colours lie side by side in one strip on the graphics card). */
export const SLOTS = 32;
/** How many the wall lights at once: those nearest the screen. */
export const NEAR = 6;

export type Glow = {
  el: HTMLElement;
  /** Its place in the strip of colours. */
  slot: number;
  /** Across the screen, measured as the window last changed (the page scrolls only up and down). */
  x: number;
  w: number;
  /** How much it shines now, 0 to 1 (it comes on with its picture, and goes dark with it, or with its room). */
  k: number;
  /** How much of it is there, 0 to 1 (its entrance): E's chamfer is cut as it comes. */
  o: number;
  /** Its colours, GRID × GRID, as the picture shows them; `dirty` until the wall has them. */
  px: Uint8ClampedArray;
  /** The light of the whole picture, as light (0 to 1 a colour): its bright parts count most. */
  whole: [number, number, number];
  dirty: boolean;
};

/** A picture as the wall takes it: its box on the wall (left, top, right, bottom, in its CSS px), its light, how much of
 *  it is there, its slot, the light of the whole of it. */
export type Near = { b: [number, number, number, number]; k: number; o: number; slot: number; whole: [number, number, number] };

const ease = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export const glows = {
  list: [] as Glow[],
  /** The look on show: 0 none, 1 their light, 2 spotlit, 3 set in stone. */
  look: 0,
  /** A picture's light away from the screen's middle, as a share of its light there. */
  floor: 1,
  /** The pictures to light with the page scrolled to y, nearest the screen first. */
  at(y: number, W: number, H: number): Near[] {
    const out: (Near & { d: number })[] = [];
    for (const g of glows.list) {
      if ((g.k <= 0.002 && g.o <= 0.002) || g.w <= 0) continue;
      const r = box(g.el, y);
      const reach = Math.max(120, 0.6 * Math.min(g.w, r.height));
      if (r.bottom < -reach || r.top > H + reach) continue;
      const d = r.bottom < 0 ? -r.bottom : r.top > H ? r.top - H : 0;
      // (all its light with its middle near the screen's, down to FLOOR of it as it goes off)
      const t = Math.abs(r.top + r.height / 2 - H / 2) / (H / 2 + r.height / 2);
      const k = g.k * (glows.floor + (1 - glows.floor) * (1 - ease(0.2, 1, t)));
      out.push({ b: [g.x, r.top, g.x + g.w, r.bottom], k, o: g.o, slot: g.slot, whole: g.whole, d });
    }
    void W;
    return out.sort((a, b) => a.d - b.d).slice(0, NEAR);
  },
};
// (in development, for looking at from outside: window.__glows)
if (import.meta.env.DEV) (globalThis as unknown as { __glows: typeof glows }).__glows = glows;
