// The way in, for the page's other scripts. Two things can stand before a page, one after the other: the preloader (preloader.ts), once a
// visit, and the 18+ question over the page (age.ts), once a year. Here is what waits for either, and the work done behind the first.
import { idle } from './idle';

const root = document.documentElement;
/** How long the way through the key's ring takes, in ms: from the moment the page begins to the moment it stands there alone. */
export const THROUGH = 1050;

let open = !root.classList.contains('loading');
let answered = !document.getElementById('gate') || root.classList.contains('age-ok');
const waiting: (() => void)[] = [];
const letIn = () => {
  if (open && answered) while (waiting.length) waiting.shift()!();
};
addEventListener(
  'hotland:open',
  () => {
    open = true;
    while (parts.length) next();
    letIn();
  },
  { once: true },
);
addEventListener(
  'hotland:age',
  () => {
    answered = true;
    letIn();
  },
  { once: true },
);

/** Whether the preloader still stands before the page. */
export const loading = () => !open;

/** Once the page is seen; at once where no preloader stands before it. */
export function onceOpen(fn: () => void) {
  if (open) fn();
  else addEventListener('hotland:open', fn, { once: true });
}

/** Whether the guest is in: the page is seen, and the 18+ question answered. */
export const isIn = () => open && answered;

/** Once the guest is in: for what scrolls the page, or comes over it as the question does. */
export function onceIn(fn: () => void) {
  if (isIn()) fn();
  else waiting.push(fn);
}

// Until then the page is out of reach: the keyboard and screen readers stay with the question.
if (!isIn()) {
  const page = [...document.body.children].filter(
    (el): el is HTMLElement => el instanceof HTMLElement && !el.matches('script, #loader, #gate'),
  );
  for (const el of page) el.inert = true;
  onceIn(() => {
    for (const el of page) el.inert = false;
  });
}

/* ---------- Behind the preloader ----------
   Setting a page up keeps a slow phone busy for a second or two. While the preloader stands nobody sees the page, so the work waits until
   the key has been let go (preloader.ts calls behindDoor), and is then done a piece at a time, each in an idle moment of its own.
   Whatever is left as the page opens is done at once, before it is seen. */
type Part = () => unknown;
const parts: Part[] = [];
/** What the pieces are still fetching for the first screen. */
const works: unknown[] = [];
let started = false,
  busy = false;

function next() {
  const part = parts.shift();
  try {
    works.push(part?.());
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

/** A piece of the page's set-up: at once where no preloader stands before it, else in its turn. What it returns, if that is a promise, is
 *  waited for before the page is shown. */
export function setUp(part: Part) {
  if (open) {
    part();
    return;
  }
  parts.push(part);
  if (started) begin();
}

/** The key has been let go: the pieces begin. */
export function behindDoor() {
  started = true;
  begin();
}

/** Once every piece is set up, and what it fetches is here. */
export async function whenSet() {
  while (parts.length || busy) await new Promise((r) => setTimeout(r, 40));
  await Promise.allSettled(works);
}
