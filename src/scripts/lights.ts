// The pictures' light on the stone: each picture near the screen is handed to the wall here, its box and its colours
// (scripts/pictures.ts measures them, a film's as it plays), and the wall lights the stone round it in its own colours
// (scripts/wallgl.ts).
import { box } from './place';

/** How many colours along each side of a picture, each the colour of the picture near that part of its edge. */
export const ZONES = 16;
/** A picture's row in the strip of colours: its four sides', clockwise from its top left corner (the top left to
 *  right, the right side down, the foot right to left, the left side up). */
export const ZW = 4 * ZONES;
/** How many pictures the wall holds the colours of at once (a row each, in one small picture on the graphics
 *  card): a page with more hands its rows on, the picture longest off the screen giving its row up. */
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
  /** Its box is read from the page each time, not from where it lies in the page: it hangs in a part pinned to
   *  the screen, or slides across or comes towards you (the gallery's walk and its films). */
  live: boolean;
  host: HTMLElement;
  /** A live picture's corners, as the page shows them (top left, top right, foot right, foot left): four marks of
   *  no size in them (scripts/pictures.ts), placed by the browser wherever the picture's own turn in 3D puts it
   *  (the gallery's walk). */
  corners?: HTMLElement[];
  /** Across the screen, measured as the window last changed (the page scrolls only up and down). */
  x: number;
  w: number;
  /** How much it shines now, 0 to 1 (it comes on with its picture, and goes dark with it, or with its room). */
  k: number;
  /** How much of it is there, 0 to 1 (its entrance). */
  o: number;
  /** 0 to 1: a computer's pointer is over it (its light swells by LIFT of itself). */
  lift: number;
  /** ZW colours, each about the square root of its light (the wall squares them back). */
  zones: Uint8ClampedArray;
  /** The light of the whole picture, as light (0 to 1 a colour). */
  whole: [number, number, number];
  dirty: boolean;
};

type Near = {
  q: number[];
  k: number;
  slot: number;
  kind: number;
  whole: [number, number, number];
};

/** How much a pointer over a picture lifts its light. */
const LIFT = 0.35;
/** A picture's light away from the screen's middle, as a share of its light there. */
const FLOOR = 0.4;

const ease = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

const owners: (Glow | null)[] = new Array(SLOTS).fill(null);
let frame = 0;
/** A row for g: its own, a free one, or the one longest unlit. */
function slotFor(g: Glow) {
  if (g.slot >= 0 && owners[g.slot] === g) return;
  let pick = 0,
    oldest = Infinity;
  for (let s = 0; s < SLOTS; s++) {
    const o = owners[s];
    if (!o) {
      pick = s;
      break;
    }
    if (o.used < oldest) {
      oldest = o.used;
      pick = s;
    }
  }
  const was = owners[pick];
  if (was) was.slot = -1;
  owners[pick] = g;
  g.slot = pick;
  g.dirty = true;
}

export const glows = {
  list: [] as Glow[],
  /** The pictures have been found and light the wall. */
  on: false,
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
        l = q.left;
        t = q.top;
        r = q.right;
        b = q.bottom;
        if (g.corners) {
          quad = [];
          for (const c of g.corners) {
            const p = c.getBoundingClientRect();
            quad.push(p.left, p.top);
          }
        }
      } else {
        if (g.w <= 0) continue;
        const q = box(g.el, y);
        l = g.x;
        r = g.x + g.w;
        t = q.top;
        b = q.bottom;
      }
      // as far as its light carries: wallgl.ts, GLOW, its wash
      const reach = Math.max(260, 1.8 * Math.min(r - l, b - t));
      if (b < -reach || t > H + reach || r < -reach || l > W + reach) continue;
      const dx = l > W ? l - W : r < 0 ? -r : 0,
        dy = t > H ? t - H : b < 0 ? -b : 0;
      // all its light with its middle near the screen's, down to FLOOR of it as it goes off
      const h = b - t;
      const u = Math.abs(t + h / 2 - H / 2) / (H / 2 + h / 2);
      const k = g.k * (1 + LIFT * g.lift) * (FLOOR + (1 - FLOOR) * (1 - ease(0.15, 0.95, u)));
      // a room's light from inside its fades
      const it = Math.min(g.inset[0], h * 0.45),
        ib = Math.min(g.inset[1], h * 0.45);
      const bt = t + it,
        bb = b - ib;
      out.push({
        q: quad ?? [l, bt, r, bt, r, bb, l, bb],
        k,
        slot: -1,
        kind: g.kind,
        whole: g.whole,
        d: Math.hypot(dx, dy),
        g,
      });
    }
    const near = out.sort((a, b) => a.d - b.d).slice(0, NEAR);
    for (const n of near) {
      n.g.used = frame;
      slotFor(n.g);
      n.slot = n.g.slot;
    }
    return near;
  },
};
// in development, for looking at from outside: window.__glows
