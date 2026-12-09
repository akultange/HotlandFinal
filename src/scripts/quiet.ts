/* ---------- Quiet moments ----------
   Some starts are heavy and can't be cut up: a 3D scene fetched, set up, its pictures sent to the graphics card and
   its shaders compiled. On Luka's computer (2026-12-09, Windows with a GTX 1060: "the lag starts exactly from here
   whenever that afisha cards loads") the corridor's 3D, started three screens ahead of the corridor, held the page
   for about a second, its module some 70 ms and its shaders 630, just as the Афиша's posters came in under the scroll.
   And on his iPhone the same day ("if I scroll too fast it force reloads"): a hard flick down the home page passed
   the gallery's, the artists' and the corridor's 3D within a second, and each was started as it came near: three
   graphics contexts, some seventy pictures (about 150 MB of them) and seventy shaders at once, with the films and
   the pictures of everything else flying by. Safari gave up and loaded the page again.

   So such starts are never made in the middle of things. They come through here, one at a time, in two ways:

   whenQuiet(task, want) for a part still some screens off: at a quiet moment, the page still for a while (no
                         scroll, wheel, touch or key), no film playing under the pointer, the browser idle.
   whenCalm(task, want)  for a part that is nearly on screen: as soon as the page is not being flung. These go
                         before the quiet ones.
   Either way only if it is still wanted when its turn comes (`want`: the part is still that near): a part flung
   past is not started, and asks again when the page comes back to it.

   Nothing starts behind the 18+ door, nor in a page's first moments (the hero's entrance, the door's opening). After
   each start the page is given a breath before the next. */
type Task = () => unknown;
type Item = { task: Task; want?: () => boolean; calm: boolean };
const queue: Item[] = [];
/** how long the page must have been still for a far part, in ms */
const STILL = 650;
/** a page moving faster than this, in screens a second, is being flung */
const FLUNG = 1.2;
/** how long after the last such move the page counts as calm again, in ms (long enough to span the gaps between
    scroll events on a phone that is struggling, which is when holding back matters most) */
const SETTLE = 400;
/** the breath after a start, in ms */
const BREATH = 320;

const root = document.documentElement;
let last = performance.now();     // the last scroll, wheel, touch or key
let fast = -1e9;                  // when the page was last seen flung
let rush = -1e9;                  // when it was last seen flying
let rest = 0;                     // nothing starts before this moment
let running = false;
let timer = 0;
const stir = () => { last = performance.now(); };
for (const t of ['scroll', 'wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown'] as const) {
  addEventListener(t, stir, { passive: true, capture: true });
}
// The page's speed, over the last tenth of a second or so of scroll events (two events alone can lie: after a slow
// frame the next comes at once, and the page seems to have leapt).
const trail: [number, number][] = [];
addEventListener('scroll', () => {
  const now = performance.now();
  const y = scrollY;
  while (trail.length && now - trail[0][0] > 250) trail.shift();
  trail.push([now, y]);
  const dt = now - trail[0][0];
  if (dt < 60) return;
  const v = Math.abs(y - trail[0][1]) / Math.max(1, innerHeight) / (dt / 1000);
  if (v > FLUNG) fast = now;
  if (v > 2.5) rush = now;
}, { passive: true, capture: true });
/** Is the page being flung just now? */
export const flung = () => performance.now() - fast < SETTLE;
/** Is it flying (a hard flick: two and a half screens a second or more)? What it passes is not seen. */
export const flying = () => performance.now() - rush < 300;

// a page's first moments: the 18+ door standing (then its opening and the hero's entrance behind it), or the load
const doorUp = () => root.classList.contains('has-gate') && !root.classList.contains('age-ok') && !root.classList.contains('gate-out');
if (doorUp()) {
  rest = Infinity;
  addEventListener('hotland:gate', () => { rest = performance.now() + 2600; pump(); }, { once: true });
} else if (document.readyState !== 'complete') {
  rest = Infinity;
  addEventListener('load', () => { rest = performance.now() + 500; pump(); }, { once: true });
  // (should the load never be told, a film stalled: not for ever)
  setTimeout(() => { if (rest === Infinity) { rest = performance.now(); pump(); } }, 6000);
}

// (a poster's film playing under the pointer: a stall would stop it in its tracks)
const busy = () => !document.hidden && !!document.querySelector('.looping');
const idle = (f: () => void) => {
  if ('requestIdleCallback' in window) requestIdleCallback(() => f(), { timeout: 1500 });
  else setTimeout(f, 60);
};

function run(item: Item) {
  running = true;
  Promise.resolve()
    .then(item.task)
    .catch(() => {})
    .finally(() => {
      stir();
      rest = Math.max(rest, performance.now() + BREATH);
      running = false;
      pump();
    });
}

function pump() {
  if (running || !queue.length) return;
  clearTimeout(timer);
  const now = performance.now();
  const again = (ms: number) => { timer = window.setTimeout(pump, Math.max(60, Math.min(ms, 1000))); };
  if (now < rest) { again(rest - now); return; }
  // a part nearly on screen: as soon as the page is not flung, if it is still wanted
  const i = queue.findIndex((q) => q.calm);
  if (i >= 0) {
    if (flung()) { again(SETTLE - (now - fast) + 20); return; }
    const [item] = queue.splice(i, 1);
    if (item.want && !item.want()) { pump(); return; }
    run(item);
    return;
  }
  // a part some screens off: at a quiet moment
  const wait = STILL - (now - last);
  if (wait > 0 || busy()) { again(Math.max(150, wait)); return; }
  idle(() => {
    if (running || !queue.length) return;
    if (queue.some((q) => q.calm) || performance.now() < rest || performance.now() - last < STILL || busy()) { pump(); return; }
    const item = queue.shift()!;
    if (item.want && !item.want()) { pump(); return; }
    run(item);
  });
}

/** Run `task` (it may return a promise: the next waits for it) at the next quiet moment; if `want` then says no
    (the part is no longer that near), it is dropped, and its part asks again when the page comes back to it. */
export function whenQuiet(task: Task, want?: () => boolean) {
  if (queue.some((q) => !q.calm && q.task === task)) return;
  queue.push({ task, want, calm: false });
  pump();
}

/** Run `task` as soon as the page is not being flung, before anything waiting for a quiet moment; dropped the same
    way if `want` then says no. */
export function whenCalm(task: Task, want?: () => boolean) {
  if (queue.some((q) => q.calm && q.task === task)) return;
  queue.push({ task, want, calm: true });
  pump();
}
