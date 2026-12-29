// The wall breaks as the page is read (Wall.astro). Where it breaks is found once for a page and a window (path.ts, in a worker);
// how far it has come follows the scroll, in jumps, as things break, and never goes back. Without a graphics card the wall stays
// whole; for a visitor who asked for less motion it is broken from the start and holds still.
import { onceOpen, setUp } from '../door';
import { hardwareGL } from '../gpu';
import { idle } from '../idle';
import { follow, pageY } from '../place';
import { pen, type Pen } from './draw';
import { dim, ends, lamps, standing } from './page';
import { findBreak, type Break, type Plan } from './path';

/** How much of the page the canvas holds, in windows: it is set down again further on before its edge is seen. */
const HOLD = 1.5;
/** At most so many points on the graphics card. */
const MOST = 5e6;
/** How much of the red comes through where the break has cooled; and once it has come to the name, all along it. */
const EMBER = 0.5,
  LIT = 0.68;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Finds a break and hands it over; asked again before it has, it hands over the last one asked for. */
function finder(found: (br: Break) => void) {
  let worker: Worker | null = null,
    waiting: Plan[] = [];
  const here = () => {
    worker = null;
    const last = waiting.pop();
    waiting = [];
    if (last) found(findBreak(last));
  };
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onerror = here;
    worker.onmessage = ({ data }: MessageEvent<Break>) => {
      waiting.shift();
      if (!waiting.length) found(data);
    };
  } catch {
    // no workers here: found on the page's own thread
  }
  return (plan: Plan) => {
    waiting.push(plan);
    if (worker) worker.postMessage(plan);
    else here();
  };
}

function wall(host: HTMLElement) {
  const root = document.documentElement;
  const name = document.querySelector<HTMLElement>('.ftg-name');
  // the page's length is its own, without the room a phone's bar takes under it as it comes and goes
  const parts = document.querySelectorAll('main, .ft');
  const length = () => Math.round((parts[parts.length - 1]?.getBoundingClientRect().bottom ?? 0) + scrollY);
  const canvas = document.createElement('canvas');
  canvas.className = 'wall-break';
  const ink: Pen | null = pen(canvas, () => {
    // the graphics card took its context back: the wall is whole again
    lost = true;
    br = null;
    canvas.remove();
    root.classList.remove('breaks');
  });
  if (!ink) return;

  let br: Break | null = null,
    lost = false;
  let vh = 0, // the window's height, the canvas's, and where that stands on the page
    tall = 0,
    top = -1;
  // how far the break has come, in the page's scroll, how far the reader has, and the jump it is in
  let at = NaN,
    want = -Infinity,
    jump: { from: number; to: number; t0: number; ms: number } | null = null;
  let hold = 0; // what has to gather before the next jump
  let warm = 0, // the red where it has just gone: up with a jump, then cooling
    lit = 0; // and at the name, once the break is there
  let open = false,
    last = 0,
    moved = 0,
    frame = 0;

  /** The canvas over the part of the page that is seen; whether it had to be moved. */
  const seat = (y: number) => {
    const spare = tall - vh;
    if (top >= 0 && y >= top + spare * 0.1 && y <= top + spare * 0.9) return false;
    const next = Math.max(0, Math.min(Math.round(y - spare / 2), host.clientHeight - tall));
    if (next === top) return false;
    top = next;
    canvas.style.transform = `translateY(${top}px)`;
    return true;
  };
  const draw = () => {
    if (!br || !open) return;
    seat(pageY());
    ink.draw(at, top, EMBER + (LIT - EMBER) * lit, warm);
  };
  const tick = (t: number) => {
    frame = 0;
    if (!br) return;
    const dt = Math.min(60, t - last);
    last = t;
    const left = want - at;
    if (!jump && left > (t - moved > 130 ? 0.5 : hold)) {
      jump = { from: at, to: want, t0: t, ms: 80 + Math.min(900, left * 0.9) };
      hold = 12 + 60 * Math.random();
    }
    if (jump) {
      jump.to = Math.max(jump.to, want);
      const k = Math.min(1, (t - jump.t0) / jump.ms);
      at = jump.from + (jump.to - jump.from) * (1 - (1 - k) ** 3);
      warm = Math.min(1, warm + dt / 80);
      if (k >= 1) jump = null;
    } else warm = Math.max(0, warm - dt / 1200);
    const there = at >= br.last - 1;
    if (there) lit = Math.min(1, lit + dt / 900);
    if (there && lit > 0.35) name?.classList.add('is-lit');
    draw();
    if (jump || warm > 0 || want - at > 0.5 || (there && lit < 1)) go();
  };
  const go = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const read = (y: number) => {
    if (!br || !open) return;
    if (y > want) {
      want = y;
      moved = performance.now();
      if (!frame) last = moved;
      go();
    }
    if (!frame && seat(y)) draw();
  };

  /** Found for the page as it is now: its first time, and whenever its width or its length has changed. */
  const plan = () => {
    const e = ends();
    if (!e) return;
    const w = host.clientWidth;
    // the same page always breaks in the same way
    let seed = 7;
    for (const c of location.pathname) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) | 0;
    const [size, big] = w < 900 ? [0.72, 1.25] : [1, 1.5];
    find({ w, h: length(), vh: innerHeight, ...standing(), ...e, size, big, seed });
  };
  const find = finder((found) => {
    if (lost) return;
    br = found;
    const w = host.clientWidth;
    vh = innerHeight;
    tall = Math.min(host.clientHeight, Math.round(vh * HOLD));
    ink.load(br, lamps(), dim());
    ink.size(w, tall, Math.min(3, devicePixelRatio, Math.sqrt(MOST / (w * tall))));
    canvas.style.height = `${tall}px`;
    if (!canvas.isConnected) host.append(canvas);
    top = -1;
    if (Number.isNaN(at)) at = br.first - 1;
    root.classList.add('breaks');
    if (open) begin();
  });
  const begin = () => {
    open = true;
    if (!br) return;
    if (still) {
      at = want = br.last + 1e4;
      lit = 1;
      name?.classList.add('is-lit');
      draw();
    } else read(Math.max(0, pageY()));
  };

  document.fonts.ready.then(() =>
    setUp(() =>
      idle(
        () => {
          plan();
          onceOpen(() => setTimeout(begin, 250));
          let size = `${host.clientWidth} ${length()}`,
            again = 0;
          const watch = new ResizeObserver(() => {
            const now = `${host.clientWidth} ${length()}`;
            if (now === size) return;
            size = now;
            clearTimeout(again);
            again = window.setTimeout(plan, 260);
          });
          parts.forEach((part) => watch.observe(part));
          follow(read);
        },
        1500,
        200,
      ),
    ),
  );
}

const host = document.querySelector<HTMLElement>('[data-wall]');
if (host && hardwareGL()) {
  try {
    wall(host);
  } catch (err) {
    console.warn('the wall', err);
  }
}
