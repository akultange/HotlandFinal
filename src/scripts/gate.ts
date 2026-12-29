// The 18+ question (components/AgeGate.astro), with the page held behind it, and the way in once the key is pressed.
//   She lets the key go from her lips: her film, half a second to its chain's end and two more until it hangs still and calls.
//   Pressed: the club's light comes on in the key's ring, and the camera goes through the ring straight into the page. A second,
//   the same for everyone, and it waits for nothing.
//   Asked for less motion: the key hangs there from the start, and her picture gives way to the page.
import { behindDoor, freeLine, setUp } from './door';
import { hardwareGL } from './gpu';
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
  /** The camera is on its way in: what of her film comes now comes too late. */
  let taken = false;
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
  // the line is hers first: the page's pictures and the wall's stone are asked for in their turn (gate.css, wall.css)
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
    if (over || taken) return;
    film.pause();
    rest();
    await hang();
    pass();
    await wait(300);
    film.removeAttribute('src');
    film.load();
  }
  /** The line can't bring the film in time. */
  const late = () => {
    if (over || taken) return;
    holdsUp();
    void still();
  };

  function play() {
    film.src = film.dataset.src!;
    const whole = () => film.buffered.length > 0 && film.buffered.end(film.buffered.length - 1) > film.duration - 0.1;
    let at = 0,
      since = 0;
    const watch = (now: number) => {
      if (over || taken) return;
      if (film.currentTime !== at || !since) {
        at = film.currentTime;
        since = now;
      }
      if (whole()) pass();
      if (at >= DOWN) rest();
      if (now - since > 500 && !document.hidden && !whole()) late();
      // all of it here, and yet it stands still: a device too busy to play it, given longer
      else if (now - since > 2500 && !document.hidden) void still();
      else requestAnimationFrame(watch);
    };
    film.addEventListener(
      'playing',
      () => {
        if (over || taken) return;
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
        void hang();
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

  /** Her film is here, or done without: the line is the page's (scripts/door.ts). How fast it came, the best measure of the line
   *  there is (scripts/line.ts), is known a moment after it. */
  let passed = false;
  function pass() {
    if (passed) return;
    passed = true;
    setTimeout(freeLine, 150);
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
    if (is('motion')) enter();
    else give();
  });

  function enter() {
    gate.classList.add('keyed');
    // pressed while it falls or swings, the key is brought to where it hangs in her last picture (gate.css, .keyed .gk-last)
    const stands = key.classList.contains('is-still')
      ? Promise.resolve()
      : Promise.race([hang(), wait(400)])
          .then(() => wait(140))
          .then(() => film.pause());
    rest();
    taken = true;
    void throughRing(stands);
  }

  /** The page made ready under her picture: its entrance's classes are set now, and what they start is held (.gate-hold)
   *  until it is to be seen. */
  let held: Animation[] = [];
  function prime() {
    root.classList.add('door-set', 'gate-run', 'gate-hold', 'gate-out', 'gate-past');
    gate.classList.add('out');
    for (const a of document.getAnimations()) {
      const el = (a.effect as KeyframeEffect | null)?.target;
      if (!el || el.closest('.gate, .gk-under, .svg-defs')) continue;
      if (a.playState === 'running' || a.pending) {
        a.pause();
        held.push(a);
      }
    }
  }
  /** The page begins: its entrance, and all that has waited for it (scripts/door.ts). */
  function begin() {
    root.classList.remove('gate-hold');
    for (const a of held) a.play();
    held = [];
    dispatchEvent(new Event('hotland:gate'));
  }
  /** The question is over, once `last` has come to its end, or `ms` later if the tab was put away and the frames stopped. */
  function end(last: Promise<unknown>, ms: number) {
    let over = false;
    const done = () => {
      if (over) return;
      over = true;
      root.classList.add('age-ok');
    };
    setTimeout(done, ms);
    last.then(done, done);
  }

  /** The way in (gate.css): the light comes on in the key's ring, and the camera goes through the ring. The page shows in
   *  its opening, cut out of her picture; without a graphics card, where such a cut costs half the frames, the opening stays
   *  full of light until the page is there. */
  async function throughRing(stands: Promise<unknown>) {
    key.classList.add('is-lit', 'gk-strip');
    // the key stands, and the light is on the screen, before the page's own work begins
    await Promise.all([drawn(), stands]);
    if (!last.naturalWidth) return give(); // no ring to go through
    prime();
    await drawn();
    const cut = hardwareGL();
    const box = gate.getBoundingClientRect(),
      ring = find('.gk-lit').getBoundingClientRect(),
      light = find('.gk-light');
    const x = ring.left + ring.width / 2 - box.left,
      y = ring.top + ring.height / 2 - box.top,
      unit = ring.width / 200; // a point of the lit ring's picture, which shows 200 of them
    for (const [name, px] of Object.entries({ '--rx': x, '--ry': y, '--ru': unit }))
      gate.style.setProperty(name, `${px}px`);
    gate.classList.add('is-open');
    key.classList.add('gk-through');
    key.classList.toggle('gk-cut', cut);
    begin();
    // the page's first frames are its heaviest (its film's colours are read for the stone): they pass while the ring glows, and the
    // camera sets off after them
    await drawn();
    await drawn();
    // near enough for the opening, 43 points from its middle to its nearer side, to have passed the screen's far corner
    const far = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
    const near = far / (42 * unit),
      steps = 36,
      time = { duration: 1050, fill: 'both' } as const;
    const nearer = Array.from({ length: steps + 1 }, (_, i) => ({
      transform: `scale(${(near ** ((i / steps) ** 1.7)).toFixed(4)})`,
    }));
    // too near to be seen sharp, the ring and the link that hangs in it melt away
    const melting = [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }];
    const flight = key.animate(nearer, time);
    key.animate(melting, time);
    find('.gk-dusk').animate([{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 0.8 }], time);
    light.animate(nearer, time);
    light.animate(
      cut ? [{ opacity: 1 }, { opacity: 1, offset: 0.1 }, { opacity: 0, offset: 0.62 }, { opacity: 0 }] : melting,
      time,
    );
    end(flight.finished, 1800);
  }

  /** Her picture gives way to the page: for those who asked for less motion. */
  function give() {
    root.classList.add('door-set', 'gate-run', 'gate-past');
    begin();
    const run = gate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'linear', fill: 'forwards' });
    end(run.finished, 800);
  }
}
