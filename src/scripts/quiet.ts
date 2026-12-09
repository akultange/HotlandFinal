/* ---------- Quiet moments ----------
   Some starts are heavy and can't be cut up: a 3D scene fetched, set up and its shaders compiled. On Luka's computer
   (2026-12-09, Windows with a GTX 1060: "the lag starts exactly from here whenever that afisha cards loads") the
   corridor's 3D, started three screens ahead of the corridor, held the page for about a second, its module some 70 ms
   and its shaders 630, just as the Афиша's posters came in under the scroll. So such starts wait for a quiet moment:
   the page still for a while (no scroll, wheel, touch or key), no film playing under the pointer, the browser idle.
   One at a time, each followed by another quiet moment before the next. A part that is nearly on screen doesn't wait:
   its own nearer watch starts it at once. */
type Task = () => unknown;
const queue: Task[] = [];
/** how long the page must have been still, in ms */
const STILL = 650;
let last = performance.now();
let running = false;
let timer = 0;
const stir = () => { last = performance.now(); };
for (const t of ['scroll', 'wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown'] as const) {
  addEventListener(t, stir, { passive: true, capture: true });
}
// (a poster's film playing under the pointer: a stall would stop it in its tracks)
const busy = () => !document.hidden && !!document.querySelector('.looping');
const idle = (f: () => void) => {
  if ('requestIdleCallback' in window) requestIdleCallback(() => f(), { timeout: 1500 });
  else setTimeout(f, 60);
};

function pump() {
  if (running || !queue.length) return;
  clearTimeout(timer);
  const wait = STILL - (performance.now() - last);
  if (wait > 0 || busy()) {
    timer = window.setTimeout(pump, Math.max(150, wait));
    return;
  }
  idle(() => {
    if (running || !queue.length) return;
    if (performance.now() - last < STILL || busy()) { pump(); return; }
    const task = queue.shift()!;
    running = true;
    Promise.resolve()
      .then(task)
      .catch(() => {})
      .finally(() => { running = false; stir(); pump(); });
  });
}

/** Run `task` (it may return a promise: the next waits for it) at the next quiet moment. */
export function whenQuiet(task: Task) {
  queue.push(task);
  pump();
}
