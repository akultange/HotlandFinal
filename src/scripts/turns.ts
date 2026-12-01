// Two 3D rooms on the screen at once (2026-12-01, Luka: "everything must be faster, smoother"). Where the gallery's
// lantern and the artists' column meet on the home page, both drew every frame, and each frame took twice as long.
// Now the room that takes more of the screen draws every frame and the other one every third: it still moves, and
// the page keeps its pace. (Each room's own visibility still decides whether it draws at all.)
type Room = { el: Element; share: number; lead: boolean; set: (lead: boolean) => void };
const rooms: Room[] = [];
let io: IntersectionObserver | null = null;

function decide() {
  let best: Room | null = null;
  for (const r of rooms) if (r.share > 0 && (!best || r.share > best.share)) best = r;
  for (const r of rooms) {
    const lead = !best || r === best;
    if (lead !== r.lead) { r.lead = lead; r.set(lead); }
  }
}

/** `set(true)` while `el`'s room takes more of the screen than any other room (or no room is on it), `set(false)`
 *  while another one does. */
export function takeTurns(el: Element, set: (lead: boolean) => void) {
  rooms.push({ el, share: 0, lead: true, set });
  io ??= new IntersectionObserver((es) => {
    for (const e of es) {
      const r = rooms.find((x) => x.el === e.target);
      if (r) r.share = e.isIntersecting ? e.intersectionRect.height / Math.max(1, e.rootBounds?.height || innerHeight) : 0;
    }
    decide();
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  io.observe(el);
}
