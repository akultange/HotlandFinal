// The pictures' light on the stone (2026-12-14, data/variants.ts 'pics'): each picture near the screen is handed to the
// wall here, its box and its colours (scripts/pictures.ts measures them, a film's as it plays), and the wall lights the
// stone round it (scripts/wallgl.ts), in the look on show:
//   1  their light (A, chosen; Gio: "lets try option A - but make it 10x better... do it on every image... make
//      everything click"): every picture lights the stone round it in its own colours, each part of its edge in the
//      colours of the picture near it, as a lit panel standing off the wall would; a room as wide as the page (a film
//      behind a page's first screen, the casting call's room) lights the stone above and below it, where it goes into
//      the stone
//   2  spotlit (D) and 3  set in stone (E): the two tried beside it, out of the switch, kept in the code
// A picture's light comes up as the picture comes to the middle of the screen, and goes down as it leaves (FLOOR); a
// computer's pointer over a picture lifts it a little.
// Shared by the two scripts, so that neither has to know the other.
import { box } from './place';

/** E's colours: a picture brought down to GRID × GRID of them (its edges' are its outer ring). */
export const GRID = 8;
/** A's colours: how many along each side of a picture, each the colour of the picture near that part of its edge. */
export const ZONES = 16;
/** A picture's row in the strip of colours: its four sides', clockwise from its top left corner (the top left to right,
 *  the right side down, the foot right to left, the left side up). */
export const ZW = 4 * ZONES;
/** How many pictures the wall holds the colours of at once (a row each, in one small picture on the graphics card): a
 *  page with more hands its rows on, the picture longest off the screen giving its row up. */
export const SLOTS = 64;
/** How many the wall lights at once: those nearest the screen. */
export const NEAR = 12;

export type Glow = {
  el: HTMLElement;
  /** Its row in the strip of colours, -1 while it has none. */
  slot: number;
  /** When it was last lit (a count of the wall's frames): the row of the one longest unlit is given up first. */
  used: number;
  /** 1 a picture inside the page; 2 a room as wide as the page: its light only above and below it, from where it
   *  stands whole (inside the fade it goes into the stone with: `inset`). */
  kind: number;
  /** A room's fade, top and foot, in CSS px: its light comes from inside them, through the stone they let show. */
  inset: [number, number];
  /** Its box is read from the page each time, not from where it lies in the page: it hangs in a part pinned to the
   *  screen, or slides across or comes towards you (the gallery's walk and its films). `host`: the part of the page it
   *  is in, whose own box says when it can be near. */
  live: boolean;
  host: HTMLElement;
  /** A live picture's corners, as the page shows them (top left, top right, foot right, foot left): four marks of no
   *  size in them (scripts/pictures.ts), placed by the browser wherever the picture's own turn in 3D puts it (the
   *  gallery's walk): its light comes from its edges as they are, never from the box round it. */
  corners?: HTMLElement[];
  /** Across the screen, measured as the window last changed (the page scrolls only up and down). */
  x: number;
  w: number;
  /** How much it shines now, 0 to 1 (it comes on with its picture, and goes dark with it, or with its room). */
  k: number;
  /** How much of it is there, 0 to 1 (its entrance): E's chamfer is cut as it comes. */
  o: number;
  /** 0 to 1: a computer's pointer is over it (its light swells by LIFT of itself). */
  lift: number;
  /** E's colours, GRID × GRID, as the picture shows them. */
  px: Uint8ClampedArray;
  /** A's: ZW of them, each about the square root of its light (the wall squares them back). */
  zones: Uint8ClampedArray;
  /** The light of the whole picture, as light (0 to 1 a colour). */
  whole: [number, number, number];
  /** Its colours have changed since the wall last took them. */
  dirty: boolean;
};

/** A picture as the wall takes it: its box on the screen (left, top, right, bottom, in CSS px; a room's from inside
 *  its fades) and its corners on it (q: top left, top right, foot right, foot left, x and y each: its box's, or a
 *  turned picture's own), its light, how much of it is there, its row of colours, its kind, the light of the whole. */
export type Near = {
  b: [number, number, number, number];
  q: number[];
  k: number;
  o: number;
  slot: number;
  kind: number;
  whole: [number, number, number];
};

/** How much a pointer over a picture lifts its light. */
const LIFT = 0.35;

const ease = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

const owners: (Glow | null)[] = new Array(SLOTS).fill(null);
let frame = 0;
/** A row for g: its own, a free one, or the one longest unlit. */
function slotFor(g: Glow) {
  if (g.slot >= 0 && owners[g.slot] === g) return;
  let pick = 0, oldest = Infinity;
  for (let s = 0; s < SLOTS; s++) {
    const o = owners[s];
    if (!o) { pick = s; break; }
    if (o.used < oldest) { oldest = o.used; pick = s; }
  }
  const was = owners[pick];
  if (was) was.slot = -1;
  owners[pick] = g;
  g.slot = pick;
  g.dirty = true;
}

export const glows = {
  list: [] as Glow[],
  /** The look on show: 0 none, 1 their light, 2 spotlit, 3 set in stone. */
  look: 0,
  /** A picture's light away from the screen's middle, as a share of its light there. */
  floor: 1,
  /** Whether any of them is `live` (the wall then draws once the rest of the page has moved, that frame). */
  live: false,
  /** A new list: every row free. */
  reset() {
    glows.list.length = 0;
    owners.fill(null);
    glows.live = false;
  },
  /** The pictures to light with the page scrolled to y, nearest the screen first. */
  at(y: number, W: number, H: number): Near[] {
    frame++;
    const out: (Near & { d: number; g: Glow })[] = [];
    for (const g of glows.list) {
      if (g.k <= 0.002 && g.o <= 0.002) continue;
      let l: number, t: number, r: number, b: number;
      let quad: number[] | null = null;
      if (g.live) {
        const hb = box(g.host, y);
        if (hb.bottom < -H || hb.top > 2 * H) continue;
        const q = g.el.getBoundingClientRect();
        if (q.width < 1 || q.height < 1) continue;
        l = q.left; t = q.top; r = q.right; b = q.bottom;
        if (g.corners) {
          quad = [];
          for (const c of g.corners) { const p = c.getBoundingClientRect(); quad.push(p.left, p.top); }
        }
      } else {
        if (g.w <= 0) continue;
        const q = box(g.el, y);
        l = g.x; r = g.x + g.w; t = q.top; b = q.bottom;
      }
      // (as far as its light carries: wallgl.ts, LOOKS.light, its wash)
      const reach = Math.max(260, 1.8 * Math.min(r - l, b - t));
      if (b < -reach || t > H + reach || r < -reach || l > W + reach) continue;
      const dx = l > W ? l - W : r < 0 ? -r : 0, dy = t > H ? t - H : b < 0 ? -b : 0;
      // (all its light with its middle near the screen's, down to FLOOR of it as it goes off)
      const h = b - t;
      const u = Math.abs(t + h / 2 - H / 2) / (H / 2 + h / 2);
      const k = g.k * (1 + LIFT * g.lift) * (glows.floor + (1 - glows.floor) * (1 - ease(0.15, 0.95, u)));
      // (a room's light from inside its fades)
      const it = Math.min(g.inset[0], h * 0.45), ib = Math.min(g.inset[1], h * 0.45);
      const bt = t + it, bb = b - ib;
      out.push({ b: [l, bt, r, bb], q: quad ?? [l, bt, r, bt, r, bb, l, bb], k, o: g.o, slot: -1, kind: g.kind, whole: g.whole, d: Math.hypot(dx, dy), g });
    }
    const near = out.sort((a, b) => a.d - b.d).slice(0, NEAR);
    for (const n of near) { n.g.used = frame; slotFor(n.g); n.slot = n.g.slot; }
    return near;
  },
};
// (in development, for looking at from outside: window.__glows)
if (import.meta.env.DEV) (globalThis as unknown as { __glows: typeof glows }).__glows = glows;
