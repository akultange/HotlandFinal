// Where the club is, in one line: Novy Arbat as it is seen from the Garden Ring. On its odd side stand four towers, each
// curved like an open book: 11, 15, 19 and, nearest, 21, the club's own address. They are modelled here in metres and
// drawn in perspective, with the eye at the height of the roof of the long base they share: so they all rise from one
// straight line (components/Skyline.astro).

type Seen = [x: number, y: number];

/* ---------- The street, in metres: x along it, y toward it, z up ---------- */
const HEIGHT = 100,
  HALF = 46, // half a front, along the street
  HOLLOW = 17, // how far its fold stands behind its ends
  ROUND = 7, // the fold is not sharp
  DEPTH = 15, // from the front to the back
  APART = 178, // from one tower to the next
  BASE = 9; // the roof of the base, and the eye
const EYE = { x: 158, y: 214, z: BASE },
  TURN = (36 * Math.PI) / 180;

/** A front in plan: hollow, with a round fold; at runs from -1, its far end, to 1. */
const front = (at: number): Seen => {
  const x = at * HALF;
  return [x, Math.hypot(ROUND, (HOLLOW / HALF) * 1.12 * x) - ROUND];
};
const project = (x: number, y: number, z: number): Seen => {
  const dx = x - EYE.x,
    dy = y - EYE.y;
  const far = -(dx * Math.sin(TURN) + dy * Math.cos(TURN));
  return [(dx * Math.cos(TURN) - dy * Math.sin(TURN)) / far, (EYE.z - z) / far];
};

/* ---------- On paper: the drawing is WIDE units wide, its ground line at the foot ---------- */
const WIDE = 1000;
const left = project(-3 * APART - HALF, front(-1)[1], 0)[0],
  right = project(HALF, front(1)[1] - DEPTH, 0)[0];
const unit = WIDE / (right - left);
const top = -project(HALF, front(1)[1], HEIGHT)[1] * unit;
const paper = ([x, y]: Seen): Seen => [(x - left) * unit, top + y * unit];
const at = (x: number, y: number, z: number) => paper(project(x, y, z));

const n = (v: number) => String(Math.round(v * 10) / 10);
const p = ([x, y]: Seen) => `${n(x)} ${n(y)}`;
/** A smooth line through the points. */
const smooth = (points: Seen[]) =>
  points
    .slice(1)
    .map((end, i) => {
      const from = points[i],
        before = points[i - 1] ?? from,
        after = points[i + 2] ?? end;
      const a: Seen = [from[0] + (end[0] - before[0]) / 6, from[1] + (end[1] - before[1]) / 6];
      const b: Seen = [end[0] - (after[0] - from[0]) / 6, end[1] - (after[1] - from[1]) / 6];
      return `C${p(a)} ${p(b)} ${p(end)}`;
    })
    .join('');

function tower(house: number, place: number, floors: number, points: number) {
  const X = -place * APART;
  const [cx, cy] = front(1);
  const [ox, oy] = front(0.96);
  const length = Math.hypot(cx - ox, cy - oy);
  // the near corner, and the wall behind it, square to the front
  const corner = (z: number) => at(X + cx, cy, z),
    back = (z: number) => at(X + cx + ((cy - oy) / length) * DEPTH, cy - ((cx - ox) / length) * DEPTH, z);
  // of a far tower the near wing is seen from its end: it hides the rest of the front
  let end = 1;
  const edge = corner(HEIGHT)[0];
  while (end > 0 && at(X + front(end - 0.01)[0], front(end - 0.01)[1], HEIGHT)[0] > edge) end -= 0.01;
  const hidden = end < 1;
  if (hidden) while (at(X + front(end)[0], front(end)[1], HEIGHT)[0] > edge) end -= 0.002;
  const row = (z: number, from = -1, to = end, count = points) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const [x, y] = front(from + ((to - from) * i) / count);
      return at(X + x, y, z);
    });

  const roof = row(HEIGHT);
  const ground = (x: number) => p([x, top]);
  const line = (z: number) => {
    const r = row(z);
    return `M${p(r[0])}${smooth(r)}`;
  };
  const storey = (HEIGHT - BASE) / floors;
  const levels = Array.from({ length: floors - 1 }, (_, i) => BASE + storey * (i + 1));
  const fold = at(X, 0, HEIGHT);
  const long = (points: Seen[]) =>
    points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);
  const over: Seen[] = [[roof[0][0], top], ...roof, corner(HEIGHT), back(HEIGHT), [back(HEIGHT)[0], top]];
  // some windows are lit; which ones is always the same
  let seed = house * 7919;
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const windows = Array.from({ length: Math.round(floors * 0.9) }, () => {
    const z = BASE + storey * (Math.floor(chance() * (floors - 1)) + 0.5);
    const from = -0.97 + chance() * (end + 0.86),
      wide = 0.05 + chance() * 0.09;
    const [a, b] = row(z, from, Math.min(from + wide, end - 0.02), 1);
    return `M${p(a)}L${p(b)}`;
  });

  return {
    house,
    /** Its outline, as a part of the one line: up from the ground, over the roof, down to the ground. */
    outline: `L${ground(roof[0][0])}L${p(roof[0])}${smooth(roof)}${hidden ? `L${p(corner(HEIGHT))}` : ''}L${p(back(HEIGHT))}L${ground(back(BASE)[0])}`,
    /** The floors: every second one, and those between them, which a small drawing leaves out. */
    floors: levels
      .filter((_, i) => i % 2)
      .map(line)
      .join(''),
    between: levels
      .filter((_, i) => !(i % 2))
      .map(line)
      .join(''),
    side: levels
      .filter((_, i) => i % 2)
      .map((z) => `M${p(corner(z))}L${p(back(z))}`)
      .join(''),
    corner: `M${p(corner(HEIGHT))}L${ground(corner(BASE)[0])}`,
    windows: windows.join(''),
    fold,
    from: roof[0][0],
    to: back(HEIGHT)[0],
    /** How long the way over it is, and how long up to its fold. */
    way: long(over),
    toFold: long([[roof[0][0], top], ...row(HEIGHT, -1, 0)]),
  };
}

const far = tower(11, 3, 14, 4),
  farther = tower(15, 2, 16, 4),
  near = tower(19, 1, 20, 5),
  ours = tower(21, 0, 26, 6);
/** From the farthest to the nearest: each may hide a little of the one before it. */
export const towers = [far, farther, near, ours];

export const paperSize = { width: WIDE, height: Math.ceil(top * 10) / 10 };

/** How far the line goes on outside the drawing, at either side. */
export const AROUND = 420;
/** The one line: along the ground, over the four towers, and on. */
export const line = `M${p([-AROUND, top])}${towers.map((t) => t.outline).join('')}L${p([WIDE + AROUND, top])}`;

// when the line has come to a tower's end, and to the fold where the light stands, as shares of its whole way
let gone = AROUND;
const passed = towers.map((t, i) => {
  gone += i ? t.from - towers[i - 1].to : t.from;
  const fold = gone + t.toFold;
  gone += t.way;
  return { fold, end: gone };
});
const all = gone + WIDE + AROUND - ours.to;
export const passes = passed.map(({ end }) => end / all);

/** The fold of the club's own tower, where the light stands: its place as shares of the drawing; how far the light
 *  reaches along the floors; and when the line passes it. */
export const light = {
  x: ours.fold[0] / WIDE,
  y: ours.fold[1] / top,
  reach: (ours.to - ours.from) * 0.8,
  pass: passed[3].fold / all,
};
