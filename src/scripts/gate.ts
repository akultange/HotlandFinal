// The 18+ question (components/AgeGate.astro), with the page held behind it, and the way in once the key is pressed.
//   She lets the key go from her lips: her film, half a second to its chain's end and two more until it hangs still and calls.
//   Pressed, it opens the door that her picture is: a slit of red light stands where the key hangs, from the ceiling to the floor,
//   and the two halves go apart on the page, its film already running.
//   Nothing holds it up: on a slow line her last picture stands in for her film. Asked for less motion: the key hangs there from the
//   start, and the door is gone at once.
import { behindDoor, freeLine, setUp } from './door';
import { holdsUp, saving, slow } from './line';

const root = document.documentElement;
const gate = document.getElementById('gate');
if (gate && !root.classList.contains('age-ok')) ask(gate);

function ask(gate: HTMLElement) {
  const is = (name: string) => root.classList.contains(name);
  const find = <T extends HTMLElement = HTMLElement>(sel: string) => gate.querySelector<T>(sel)!;
  /** Her picture, with the key. */
  const key = find('[data-gk]');
  const film = find<HTMLVideoElement>('.gk-film');
  const first = find<HTMLImageElement>('.gk-first img');
  const last = find<HTMLImageElement>('.gk-last img');
  film.disablePictureInPicture = true;
  /** The question is answered: the key has been pressed. */
  let pressed = false;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  /** The next frame, drawn. */
  const drawn = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r)));
  /** A picture, here and ready to be drawn; one that can't come holds nothing up. */
  const here = (img: HTMLImageElement) => img.decode().catch(() => {});

  /* ---------- The page behind the question ----------
     Hidden at first (gate.css). Once drawn, it is out of reach (inert): the keyboard and screen readers stay in the
     question. */
  const behind = Array.from(document.body.children).filter(
    (el): el is HTMLElement => el !== gate && el instanceof HTMLElement && !el.matches('script, .svg-defs'),
  );
  const draw = () => {
    if (pressed) return;
    behind.forEach((el) => {
      el.inert = true;
    });
    root.classList.add('door-set');
  };
  const loaded = (fn: () => void) => {
    if (document.readyState === 'complete') fn();
    else addEventListener('load', fn, { once: true });
  };
  if (!gate.contains(document.activeElement)) gate.focus({ preventScroll: true });
  if (!is('motion') || is('door-still')) draw();
  else loaded(() => setTimeout(() => setUp(draw), 800));
  // the line is hers first: the page's pictures are asked for in their turn (gate.css)
  loaded(() => setUp(() => root.classList.add('page-go')));

  /* ---------- Her film ----------
     Over the line in this order: her first picture, the film, her last picture. The film plays once, and the key can be pressed
     at any moment of it. Where it can't play, or not without stopping, the last picture stands in for it, and the line is left
     to the page. */
  /** By then the key is at its chain's end, seconds into the film. */
  const DOWN = 0.5;
  let settled = false;
  /** The film has played, or is done without. */
  let over = false;
  void arrive();

  async function arrive() {
    // opened in a tab behind the others, she waits to be seen
    if (document.hidden) await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true }));
    void wait(2500).then(() => first.complete || late());
    await here(first);
    if (over || pressed) return;
    if (!is('motion') || saving()) void still();
    else if (slow()) late();
    else play();
  }

  /** The key is at its place: its words come, and it can wait. */
  function rest() {
    if (settled) return;
    settled = true;
    key.classList.add('is-rest');
    behindDoor();
  }

  /** The last picture, in the film's place as soon as it is here. */
  async function hang() {
    over = true;
    key.classList.add('is-here');
    await here(last);
    key.classList.add('is-still');
  }
  /** Without the film, or without the rest of it. */
  async function still() {
    if (over) return;
    film.pause();
    rest();
    await hang();
    freeLine();
    await wait(300);
    film.removeAttribute('src');
    film.load();
  }
  /** The line can't bring the film in time. */
  const late = () => {
    if (over) return;
    holdsUp();
    void still();
  };

  function play() {
    film.src = film.dataset.src!;
    const whole = () => film.buffered.length > 0 && film.buffered.end(film.buffered.length - 1) > film.duration - 0.1;
    let at = 0,
      since = 0;
    const watch = (now: number) => {
      if (over) return;
      if (film.currentTime !== at || !since) {
        at = film.currentTime;
        since = now;
      }
      if (whole()) freeLine();
      if (at >= DOWN) rest();
      if (now - since > 500 && !document.hidden && !whole()) late();
      // all of it here, and yet it stands still: a device too busy to play it, given longer
      else if (now - since > 2500 && !document.hidden) void still();
      else requestAnimationFrame(watch);
    };
    film.addEventListener(
      'playing',
      () => {
        if (over) return;
        key.classList.add('is-playing', 'is-here');
        behindDoor();
        requestAnimationFrame(watch);
      },
      { once: true },
    );
    film.addEventListener(
      'ended',
      () => {
        rest();
        void hang().then(freeLine);
      },
      { once: true },
    );
    film.addEventListener('error', () => void still(), { once: true });
    film.play()?.catch(() => void still());
    void begun();
    async function begun() {
      do await wait(1500);
      while (document.hidden);
      if (!key.classList.contains('is-playing')) late();
    }
  }

  /* ---------- The key is pressed ----------
     The answer is kept for this visit (scripts/inline/head.ts asks again on the next), and the page is given back. */
  find('[data-gate-yes]').addEventListener('click', () => {
    if (pressed) return;
    pressed = true;
    behind.forEach((el) => {
      el.inert = false;
    });
    try {
      sessionStorage.setItem('age_ok', String(Date.now()));
    } catch {
      /* it will be asked again */
    }
    if (is('motion')) void enter();
    else {
      give();
      root.classList.add('age-ok');
    }
  });

  /** The page begins: what has waited for the door (scripts/door.ts). */
  function give() {
    root.classList.add('door-set', 'gate-run');
    dispatchEvent(new Event('hotland:gate'));
  }

  async function enter() {
    gate.classList.add('keyed');
    // pressed while it falls or swings, the key is brought to where it hangs in her last picture
    const stands = key.classList.contains('is-still')
      ? Promise.resolve()
      : Promise.race([hang(), wait(400)]).then(() => film.pause());
    rest();
    freeLine();
    // the light is on the screen before the page's own work begins, and stands for a beat before the door gives
    const beat = wait(260);
    await drawn();
    root.classList.add('door-set');
    const other = key.cloneNode(true) as HTMLElement;
    other.querySelectorAll('video, button, p, h2').forEach((el) => el.remove());
    other.removeAttribute('data-gk');
    other.classList.add('gk-other');
    other.setAttribute('aria-hidden', 'true');
    gate.append(other);
    await Promise.all([stands, beat, ...Array.from(other.querySelectorAll('img'), here)]);
    gate.classList.add('is-open');
    give();
    await drawn();
    const time = { duration: 520, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'forwards' } as const;
    const gone = [key, other].map(
      (half, i) => half.animate({ transform: ['none', `translateX(${i ? 51 : -51}%)`] }, time).finished,
    );
    // gone, or taken for gone if the tab was put away and the frames stopped
    await Promise.race([Promise.all(gone), wait(1500)]).catch(() => {});
    root.classList.add('age-ok');
    other.remove();
  }
}
