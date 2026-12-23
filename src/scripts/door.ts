// The 18+ door, for the page's other scripts: whether it still stands, what to do once it opens, and the work that can be
// done behind it (gate.ts opens it).
import { idle } from './idle';

const root = document.documentElement;
let open = !document.getElementById('gate') || root.classList.contains('age-ok');
addEventListener(
  'hotland:gate',
  () => {
    open = true;
    while (parts.length) next();
  },
  { once: true },
);

/** Whether the question is still asked. */
export const doorShut = () => !open;

/** Once the door opens; at once where the question was answered before, or is not asked. */
export function onceOpen(fn: () => void) {
  if (open) fn();
  else addEventListener('hotland:gate', fn, { once: true });
}

/* ---------- Behind the door ----------
   Setting a page up keeps a slow phone busy for a second or two. While the door stands nobody sees the page, so the work
   waits until the door's own film is playing (gate.ts calls behindDoor), and is then done a piece at a time, each
   in an idle moment of its own. Whatever is left as the door opens is done at once, before the page is seen. */
const parts: (() => void)[] = [];
let started = false,
  busy = false;

function next() {
  const part = parts.shift();
  try {
    part?.();
  } catch (err) {
    console.error(err);
  }
}
const step = () => {
  next();
  busy = false;
  begin();
};
function begin() {
  if (busy || !parts.length) return;
  busy = true;
  idle(step, 500);
}

/** A piece of the page's set-up: at once where there is no door in front of it, else in its turn. */
export function setUp(part: () => void) {
  if (open) {
    part();
    return;
  }
  parts.push(part);
  if (started) begin();
}

/** The door's film is on the screen: the pieces begin. */
export function behindDoor() {
  started = true;
  begin();
}

/* ---------- The line ----------
   While the door stands it carries first what the door itself needs (its film, its scene), then the page's own films. */
let free: () => void;
/** The door has all it needs, or does without. */
export const lineFree = new Promise<void>((r) => {
  free = r;
});
export const freeLine = () => free();
if (open) freeLine();
