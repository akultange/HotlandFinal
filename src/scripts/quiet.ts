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
                         scroll, wheel, touch or key), no film playing under the pointer, the browser idle. On a
                         touch screen: as soon as the page is not being flung (TOUCH, below).
   whenCalm(task, want)  for a part that is nearly on screen: as soon as the page is not being flung. These go
                         before the quiet ones.
   Either way only if it is still wanted when its turn comes (`want`: the part is still that near): a part flung
   past is not started, and asks again when the page comes back to it.

   Nothing starts in a page's first moments (before it has loaded; the door's opening, the hero's entrance). After
   each start the page is given a breath before the next. */
type Task = () => unknown;
type Item = { task: Task; want?: () => boolean; calm: boolean; gap?: () => number };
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
/** A touch screen scrolls on its own thread: a start holds the page's scripts for a moment but not the scroll, so on
    a phone a far part need not wait for the page to stand still, only for it not to be flung. (Standing still is
    asked of a computer, where the wheel's scroll stops dead for as long as the start takes: the lag Luka saw. Since
    2026-12-09: a phone's visitor who never rested 650 ms on the way down met every room as its flat stand-in.) */
const TOUCH = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;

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
// Nothing in a page's first moments: not before it has loaded. Behind the 18+ door the same holds and no more: the
// one room nearest the top is set up while the visitor reads the door, so it is there when they come to it. (For a few
// hours on 2026-12-09 nothing at all started behind the door, as a guard against Safari's reloads on Luka's phone,
// which were the page's layers and not this: a first visit then met every room as its flat stand-in and saw it
// change to the 3D seconds later; Luka, "on first load this 3D doesn't load fast enough".) The door's opening and
// the hero's entrance stay clear of any start: nothing new for 2.6 s after the answer.
if (document.readyState !== 'complete') {
  rest = Infinity;
  const loaded = () => { if (rest === Infinity) { rest = performance.now() + 500; pump(); } };
  addEventListener('load', loaded, { once: true });
  // (should the load never be told, a film stalled: not for ever)
  setTimeout(loaded, 6000);
}
if (doorUp()) addEventListener('hotland:gate', () => { rest = performance.now() + 2600; pump(); }, { once: true });
/** how many rooms have been set up behind the shut door: one, the nearest, and no more (each start holds the page a
    moment, and the visitor is looking at the door and about to press it) */
let behindDoor = 0;
/** How far a part is from the screen, in px (0 when any of it is on the screen): the nearest waiting part goes first. */
export const gap = (el: Element) => () => {
  const r = el.getBoundingClientRect();
  return r.top > innerHeight ? r.top - innerHeight : r.bottom < 0 ? -r.bottom : 0;
};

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
  // behind the shut 18+ door: one room (a part that says how far off it is), the nearest, at a quiet moment; the
  // answer pumps again for all the rest
  const shut = doorUp();
  if (shut && (behindDoor > 0 || !queue.some((q) => q.gap))) return;
  // a part nearly on screen: as soon as the page is not flung, if it is still wanted
  const i = shut ? -1 : queue.findIndex((q) => q.calm);
  if (i >= 0) {
    if (flung()) { again(SETTLE - (now - fast) + 20); return; }
    const [item] = queue.splice(i, 1);
    if (item.want && !item.want()) { pump(); return; }
    run(item);
    return;
  }
  // a part some screens off: at a quiet moment (on a touch screen, once the door is open: as soon as the page is
  // not flung)
  const loose = TOUCH && !shut;
  const wait = STILL - (now - last);
  if (loose ? flung() : wait > 0 || busy()) { again(loose ? SETTLE - (now - fast) + 20 : Math.max(150, wait)); return; }
  idle(() => {
    if (running || !queue.length) return;
    if (doorUp() !== shut || (!shut && queue.some((q) => q.calm)) || performance.now() < rest || (loose ? flung() : performance.now() - last < STILL || busy())) { pump(); return; }
    // the nearest first (a part that does not say how far it is counts as here: in the order they asked)
    const far = queue.filter((q) => (shut ? !!q.gap : !q.calm));
    if (!far.length) return;
    let item = far[0], least = item.gap ? item.gap() : -1;
    for (const q of far.slice(1)) { const g = q.gap ? q.gap() : -1; if (g < least) { item = q; least = g; } }
    queue.splice(queue.indexOf(item), 1);
    if (item.want && !item.want()) { pump(); return; }
    if (shut) behindDoor++;
    run(item);
  });
}

/** Run `task` (it may return a promise: the next waits for it) at the next quiet moment; if `want` then says no
    (the part is no longer that near), it is dropped, and its part asks again when the page comes back to it. */
export function whenQuiet(task: Task, want?: () => boolean, gap?: () => number) {
  if (queue.some((q) => !q.calm && q.task === task)) return;
  queue.push({ task, want, calm: false, gap });
  pump();
}

/** Run `task` as soon as the page is not being flung, before anything waiting for a quiet moment; dropped the same
    way if `want` then says no. */
export function whenCalm(task: Task, want?: () => boolean, gap?: () => number) {
  if (queue.some((q) => q.calm && q.task === task)) return;
  queue.push({ task, want, calm: true, gap });
  pump();
}
