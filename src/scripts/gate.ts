// The 18+ door (components/AgeGate.astro): the question, with the page held behind it, and the ways in.
//   With a graphics card: the key is pressed, she cracks as porcelain and the camera goes through her cracks to the club's
//   door, which is drawn, made out of the dark and opened: one shot, all of it one scene (scenes/door).
//   Without one: straight to a picture of the door, which parts in two; in a browser without WebGL 2, by way of a film of
//   the same flight.
//   Asked for less motion, or saving data: the concrete door simply opens.
import type { Door, Drift } from '../scenes/door/scene';
import type { Shatter } from '../scenes/door/shatter';
import { behindDoor, setUp } from './door';
import { hardwareGL } from './gpu';
import { idle } from './idle';
import { saving } from './line';

/** How the flight's film arrives at the door (AgeGate.astro, FLY). at: when, in seconds; push: how the page brings it
 *  nearer over its last second; drift: its own movement as it arrives; picture: the door as its last frame has it. */
type Way = { at: number; push: { rate: number; ramp: number }; drift: Drift; picture: string };

const root = document.documentElement;
const gate = document.getElementById('gate');
if (gate && !root.classList.contains('age-ok')) ask(gate);

function ask(gate: HTMLElement) {
  const is = (name: string) => root.classList.contains(name);
  const has = (name: string) => gate.classList.contains(name);
  /** The key's picture and films. */
  const key = gate.querySelector<HTMLElement>('[data-gk]')!;
  key.querySelectorAll('video').forEach((v) => {
    v.disablePictureInPicture = true;
  });
  /** The question is answered: the key has been pressed. */
  let pressed = false;
  /** Which cut of the films this screen gets: taller than wide, or not. */
  const upright = () => matchMedia('(max-aspect-ratio: 1/1)').matches;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const decoded = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => {});
  };

  /* ---------- The page behind the door ----------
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
  // the wall's stone, on a phone the first screen's heaviest picture, is not fetched along with the door
  loaded(() => setUp(() => root.classList.add('wall-go')));

  /* ---------- What stands ready before the key is pressed ---------- */
  let door: Door | null = null;
  let shatter: Shatter | null = null;
  let shattering: Promise<void> | null = null;
  /** Her pieces, made ready on the door's own renderer. */
  function readyShatter(now = false) {
    if (shattering || !door || !is('motion')) return;
    const img = key.querySelector<HTMLImageElement>('.gk-rest img')!,
      age = key.querySelector<HTMLElement>('.gk-age');
    const d = door;
    shattering = new Promise<void>((done) => {
      const go = () => {
        import('../scenes/door/shatter.js')
          .then((m) => m.prepare(d.renderer, { img, age }))
          .then((s) => {
            if (door === d && !has('out')) shatter = s;
            else s.dispose();
          })
          .catch((err) => console.error(err))
          .finally(done);
      };
      if (now) go();
      else idle(go, 1500, 0);
    });
  }

  /** The way in as a film, for where there is no scene: asked for once the key's film is playing, not along with it. */
  const fly = key.querySelector<HTMLVideoElement>('.gk-fly video')!;
  let cut: 'w' | 'p' = 'w';
  function askFlight() {
    if (fly.getAttribute('src') || saving() || !is('motion') || is('d3')) return;
    cut = upright() ? 'p' : 'w';
    fly.preload = 'auto';
    fly.src = fly.dataset[cut] || '';
    fly.load();
  }

  /** The key's film has played: its last frame stands, and the key calls. */
  const rest = () => {
    key.classList.add('is-rest');
    askFlight();
    readyShatter();
    behindDoor();
  };
  if (!is('motion')) rest();
  else {
    const film = key.querySelector<HTMLVideoElement>('.gk-film')!;
    film.src = (upright() ? film.dataset.p : film.dataset.w) || '';
    // the key calls as it comes to rest, a third of a second before the film's end, not after it
    const near = () => {
      if (key.classList.contains('is-rest')) return;
      if (film.duration && film.currentTime >= film.duration - 0.35) rest();
      else requestAnimationFrame(near);
    };
    film.addEventListener(
      'playing',
      () => {
        key.classList.add('is-playing');
        askFlight();
        behindDoor();
        requestAnimationFrame(near);
      },
      { once: true },
    );
    film.addEventListener('ended', rest, { once: true });
    film.addEventListener('error', rest, { once: true });
    film.play()?.catch(rest);
    setTimeout(() => {
      if (!key.classList.contains('is-playing')) rest();
    }, 4000);
  }

  if (is('d3')) {
    let canvas: HTMLCanvasElement | null = null;
    // no picture of the door has come: the flat door after all
    const flat = () => {
      root.classList.remove('d3', 'd3-on', 'd3-live');
      canvas?.remove();
      door?.stop();
      door = null;
    };
    setTimeout(() => {
      if (!has('d3-lit-in') && !has('d3-dark-in') && !is('d3-on') && !has('out')) flat();
    }, 6000);
    if (hardwareGL()) {
      const c = (canvas = document.createElement('canvas'));
      c.id = 'd3-scene';
      c.className = 'd3-scene';
      c.setAttribute('aria-hidden', 'true');
      gate.prepend(c);
      import('../scenes/door/scene.js')
        .then((m) => m.ready)
        .then((d) => {
          if (has('out') || is('age-ok') || !is('d3')) {
            d.stop();
            return;
          }
          door = d;
          readyShatter();
        })
        .catch((err) => {
          // no graphics card worth the name after all: the picture of the door parts in two instead
          console.warn(err);
          c.remove();
          canvas = null;
          if (has('d3-lit-x')) flat();
        });
    } else if (has('d3-lit-x')) flat();
    else gate.querySelector('.d3-lit')?.addEventListener('error', flat);
  }

  /* ---------- The key is pressed ----------
     The answer is kept for this visit (scripts/inline/head.ts asks again on the next), the page is given back, and the
     door opens. */
  gate.querySelector('[data-gate-yes]')?.addEventListener('click', () => {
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
    if (is('motion') && is('d3') && document.getElementById('d3-scene')) {
      gate.classList.add('keyed');
      if (door && shatter) flyThrough(door, shatter);
      else
        void (async () => {
          // the scene still coming, on a slow phone pressed early: up to two and a half seconds for it; without it, the
          // key's picture goes into the dark and the page is there
          const t0 = performance.now();
          while (!door && is('d3') && performance.now() - t0 < 2500) await wait(50);
          if (door) {
            readyShatter(true);
            await Promise.race([shattering, wait(900)]);
          }
          if (door && shatter) flyThrough(door, shatter);
          else {
            key.classList.add('gk-strip');
            away();
          }
        })();
      return;
    }
    // the strip the page keeps for its scrollbar comes back now, before anything measures the screen (gate.css)
    key.classList.add('gk-strip');
    if (is('motion') && fly.getAttribute('src')) {
      gate.classList.add('keyed');
      void film();
      return;
    }
    key.classList.add('gk-gone');
    enter();
  });

  /** One shot from the press: its first frame, drawn on the scene's canvas, takes the place of the key's picture in the
   *  same moment, so that nothing changes but the key's light going. */
  function flyThrough(d: Door, s: Shatter) {
    const canvas = document.getElementById('d3-scene')!;
    shatter = null;
    key.querySelector<HTMLVideoElement>('.gk-film')?.pause();
    // the scrollbar's strip comes back only as she bursts round the camera
    s.gone = () => key.classList.add('gk-strip');
    // the page's own work first, so that the flight's clock starts after it
    prime();
    requestAnimationFrame(() =>
      setTimeout(() => {
        const box = canvas.getBoundingClientRect(),
          shown = key.querySelector('.gk-rest img')!.getBoundingClientRect();
        const built = d.build({ overlay: s, box, shown });
        gate.classList.add('gk-door-3d');
        root.classList.add('d3-on');
        key.classList.add('gk-shards');
        // the camera at its stand, still coming in: the door opens, the way in carried on
        void built.then(() => {
          handover = {
            drift: { zoom: d.buildZoom },
            scale: 1,
            lag: () => 0,
            shown: () => key.classList.add('gk-gone'),
          };
          enter();
        });
      }),
    );
  }

  /** The page made ready under the picture as the key is pressed: its entrance's classes are set now, and what they start
   *  is held (.gate-hold) until the door opens. */
  let held: Animation[] | null = null;
  function prime() {
    if (held || is('gate-run')) return;
    root.classList.add('door-set', 'd3-live', 'gate-run', 'gate-hold', 'gate-out', 'gate-past');
    gate.classList.add('out');
    held = [];
    for (const a of document.getAnimations()) {
      const el = (a.effect as KeyframeEffect | null)?.target;
      if (!el || el.closest('.gate, .gk-under, .svg-defs')) continue;
      if (a.playState === 'running' || a.pending) {
        a.pause();
        held.push(a);
      }
    }
  }

  /** What the scene takes over from the flight: its movement, and what to do once the scene shows. */
  let handover: { drift: Drift; scale: number; lag: () => number; shown: () => void } | null = null;

  /** The way in as a film. It takes the key picture's place in the same frame (its first frame is the key film's last) and
   *  plays once: past her, out through the haze, to the door, arriving still moving. */
  async function film() {
    const box = key.querySelector<HTMLElement>('.gk-fly')!,
      film = fly;
    // its box: the key picture's, to begin with
    const g = key.getBoundingClientRect(),
      st = key.querySelector<HTMLElement>('.gk-stage')!.getBoundingClientRect();
    const x0 = st.left - g.left,
      y0 = st.top - g.top;
    Object.assign(box.style, { left: `${x0}px`, top: `${y0}px`, width: `${st.width}px`, height: `${st.height}px` });
    // it can play once it has its first frame and enough to go on
    if (film.readyState < 3) {
      // played and stopped at once, inside the press itself, so that a phone saving power lets it play later on
      film.play()?.catch(() => {});
      film.pause();
      const ok = await Promise.race([
        new Promise<boolean>((r) => {
          film.addEventListener('canplay', () => r(true), { once: true });
          film.addEventListener('error', () => r(false), { once: true });
        }),
        wait(1500).then(() => film.readyState >= 2),
      ]);
      if (!ok) return away();
    }
    // the door's box, as the scene frames it: the 16:9 door covering the screen
    const W = g.width,
      H = g.height;
    const s = cut === 'p' ? Math.max(W / 720, H / 1560) : Math.max(W / 1920, H / 1080);
    const bw = cut === 'p' ? 878 * s : 1920 * s,
      bh = cut === 'p' ? 1560 * s : 1080 * s;
    const to = `translate(${((W - bw) / 2 - x0).toFixed(2)}px, ${((H - bh) / 2 - y0).toFixed(2)}px) scale(${(bw / st.width).toFixed(5)})`;
    // when it arrives: its last filmed frame; 0.4 s of that frame carried on follow, for the hand-over
    const { at, push, drift, picture } = JSON.parse(film.dataset[cut === 'p' ? 'wayP' : 'wayW']!) as Way;
    let doorPicture: Promise<unknown> | null = null;
    if (film.currentTime) film.currentTime = 0;
    key.classList.add('gk-flying');
    film.addEventListener(
      'playing',
      () => {
        // Most of the way while the film turns round her, where its own movement is greatest. Its dark edges stay while the
        // box has the screen's edges still to reach, and go as it reaches them.
        box.animate([{ transform: 'none' }, { transform: to }], {
          duration: at * 1000,
          easing: 'cubic-bezier(.33, 0, .15, 1)',
          fill: 'forwards',
        });
        box
          .querySelector('.gk-fly-edge')
          ?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0, offset: 0.85 }], {
            duration: at * 1000,
            fill: 'forwards',
          });
        // the push over the film's last second, about the screen's middle (the door's box is centred on it), quickening to
        // its rate as the film arrives and going on at it under the scene's first moments
        const N = 24,
          span = push.ramp + 0.4;
        const frames = Array.from({ length: N + 1 }, (_, i) => {
          const t = (i / N) * span;
          const near =
            t <= push.ramp
              ? (push.rate * t * t * t) / (3 * push.ramp * push.ramp)
              : (push.rate * push.ramp) / 3 + push.rate * (t - push.ramp);
          return { transform: `scale(${Math.exp(near).toFixed(5)})` };
        });
        box.querySelector('.gk-fly-zoom')!.animate(frames, {
          delay: Math.max(0, at - push.ramp) * 1000,
          duration: span * 1000,
          easing: 'linear',
          fill: 'both',
        });
        // the door, made ready half a second before the film arrives
        setTimeout(
          () => {
            if (is('d3') && door && !has('out')) {
              door.run({ cut: true, lean: false, hold: true });
              root.classList.add('d3-on', 'd3-live');
              gate.classList.add('gk-door-3d');
            } else doorPicture = decoded(picture);
          },
          Math.max(0, at - 0.55) * 1000,
        );
      },
      { once: true },
    );
    try {
      await film.play();
    } catch {
      key.classList.remove('gk-flying');
      return away();
    }
    // its last filmed frame shown (a frame on, the next would have come), or its end, or (a film held up) a little after
    await new Promise<void>((arrived) => {
      const last = (t: number) => t >= at - 0.5 / 30;
      if ('requestVideoFrameCallback' in film) {
        const tick = (_: number, m: { mediaTime: number }) => {
          if (last(m.mediaTime)) requestAnimationFrame(() => arrived());
          else film.requestVideoFrameCallback(tick);
        };
        film.requestVideoFrameCallback(tick);
      } else {
        const poll = () => {
          if (last(fly.currentTime)) requestAnimationFrame(() => arrived());
          else requestAnimationFrame(poll);
        };
        requestAnimationFrame(poll);
      }
      film.addEventListener('ended', () => arrived(), { once: true });
      setTimeout(arrived, ((film.duration || 3.5) + 2.5) * 1000);
    });
    if (is('d3') && door && is('d3-on')) {
      // The scene takes over, with the film's own movement and the page's push on it (and how much nearer the push has
      // brought it), from as far on as the film has gone since it arrived, 0.4 s at most. The film goes in the frame that
      // first shows the scene moving.
      handover = {
        drift: { ...drift, zoom: (drift.zoom || 0) + push.rate },
        scale: Math.exp((push.rate * push.ramp) / 3),
        lag: () => Math.min(0.4, Math.max(0, film.currentTime - at)),
        shown: () => give(),
      };
      enter();
      return;
    }
    // no scene: the door's picture, parting in two, in place of the film's last frame (which is that picture)
    await Promise.race([doorPicture || decoded(picture), wait(400)]);
    try {
      localStorage.setItem('hl-door-seen', '1');
    } catch {
      /* the next visit begins as the first */
    }
    root.classList.add('door-set');
    gate.classList.add('d3-out', 'gk-split');
    door?.stop();
    door = null;
    part(picture);
    // quickly: the halves are already parting, and a slower change would show the name twice
    give(70);
  }

  /** The film gives way to the door, which is the same picture by now, in a sixth of a second. */
  function give(ms = 170) {
    const run = key.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'linear', fill: 'forwards' });
    const gone = () => key.classList.add('gk-gone');
    run.finished.then(gone, gone);
  }

  /** No flight (its film not there in time, or not allowed to play): the key's picture goes into the dark, and the door
   *  opens. */
  function away() {
    if (is('d3') && door) {
      door.run();
      root.classList.add('d3-on', 'd3-live');
      gate.classList.add('gk-door-3d');
    }
    const run = key.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
    const go = () => {
      key.classList.add('gk-gone');
      enter();
    };
    run.finished.then(go, go);
  }

  /* ---------- The door opens ---------- */
  /** The page begins: its entrance, and all that has waited for it (scripts/door.ts). */
  const begin = () => dispatchEvent(new Event('hotland:gate'));
  /** Runs once, when the door has gone, or `ms` later if the tab was put away and the frames stopped. */
  function once(fn: () => void, ms: number) {
    let over = false;
    const done = () => {
      if (over) return;
      over = true;
      clearTimeout(late);
      fn();
    };
    const late = setTimeout(done, ms);
    return done;
  }

  function enter() {
    if (is('d3')) {
      try {
        localStorage.setItem('hl-door-seen', '1');
      } catch {
        /* the next visit begins as the first */
      }
      root.classList.add('door-set');
      gate.classList.add('d3-out');
      const d = door;
      if (d && is('d3-on')) {
        // all that the answer changes on the page is changed at once, before the door moves: the page shows through the
        // doorway as the light clears
        root.classList.add('d3-live', 'gate-run', 'gate-out', 'gate-past');
        gate.classList.add('out');
        if (held) {
          root.classList.remove('gate-hold');
          for (const a of held) a.play();
          held = null;
        }
        begin();
        const done = once(() => {
          root.classList.add('age-ok');
          d.stop();
          door = null;
        }, 3000);
        const h = handover;
        handover = null;
        d.open(h ? { drift: h.drift, scale: h.scale, lag: h.lag(), shown: h.shown } : {}).then(done, done);
        return;
      }
      door?.stop();
      door = null;
      if (has('d3-lit-in') || has('d3-dark-in')) part();
      else {
        root.classList.add('gate-run', 'gate-past', 'age-ok');
        begin();
      }
      return;
    }
    if (!is('motion')) {
      root.classList.add('gate-run', 'gate-past', 'age-ok');
      begin();
      return;
    }
    const glow = parseFloat(getComputedStyle(gate.querySelector('.gate-flare')!).opacity) || 0;
    gate.classList.add('out');
    root.classList.add('gate-run', 'gate-out', 'gate-past');
    setTimeout(begin, 250);
    try {
      slide(glow);
    } catch (err) {
      root.classList.add('gate-run', 'gate-past', 'age-ok');
      console.error(err);
    }
  }

  /** The door's picture parts in two along the joint, each half carrying the light on its edge, a little nearer as it
   *  goes. */
  function part(picture?: string) {
    const pics = Array.from(gate.querySelectorAll<HTMLImageElement>('.d3-lit, .d3-dark')).reverse();
    const pic = pics.find((p) => p.currentSrc && parseFloat(getComputedStyle(p).opacity) > 0.5) || pics[0];
    const url = picture || pic?.currentSrc;
    const halves = ['l', 'r'].map((side) => {
      const el = document.createElement('div');
      el.className = `d3-half d3-half-${side}`;
      el.setAttribute('aria-hidden', 'true');
      if (url) el.style.backgroundImage = `url("${url}")`;
      gate.append(el);
      return el;
    });
    gate.classList.add('out');
    root.classList.add('d3-split', 'gate-run', 'gate-out', 'gate-past');
    begin();
    const keyed = has('keyed'),
      far = gate.clientWidth / 2 + 90;
    const runs = halves.map((el, i) =>
      el.animate(
        [
          { transform: 'translate3d(0,0,0) scale(1)' },
          { transform: `translate3d(${(i ? 1 : -1) * far}px,0,0) scale(1.07)` },
        ],
        {
          duration: 900,
          delay: keyed ? 0 : 120,
          easing: keyed ? 'cubic-bezier(.45, 0, .3, 1)' : 'cubic-bezier(.7, 0, .3, 1)',
          fill: 'both',
        },
      ),
    );
    const done = once(() => root.classList.add('age-ok'), 2000);
    Promise.all(runs.map((r) => r.finished)).then(done, done);
  }

  /** The concrete door's opening. One movement, p: how far each slab has gone from the line, eased as a heavy door
   *  moves; every piece goes with it. glow: how bright the light behind the joint is now. */
  function slide(glow: number) {
    const q = <T extends Element = HTMLElement>(sel: string) => gate.querySelector<T>(sel)!;
    const all = <T extends Element = HTMLElement>(sel: string) => Array.from(gate.querySelectorAll<T>(sel));
    const [flareL, flareR] = all('.gate-flare');
    const [nameL, nameR] = all('.gate-half');
    const W = gate.clientWidth;
    const shown = (el: Element) => parseFloat(getComputedStyle(el).opacity);
    const dimR = shown(nameR) || 1; // LAND stands a step dimmer on the wall: gate.css

    const START = 140,
      LASTS = 1300,
      STEPS = 56;
    const travel = W / 2 + 110;
    const heavy = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const P = Array.from({ length: STEPS + 1 }, (_, i) => travel * heavy(i / STEPS));
    const c01 = (v: number) => Math.min(1, Math.max(0, v));
    const ride = W * 0.14 + 50; // how far a light is carried before it has gone out
    const running: Animation[] = [];
    const run = (el: Element | null | undefined, frames: Keyframe[], timing: KeyframeAnimationOptions) => {
      if (el) running.push(el.animate(frames, { fill: 'both', ...timing }));
    };
    /** One piece through the movement: how far it has gone (x) and how much of it shows (o) at each sampled p. */
    const play = (el: Element | undefined, at: (p: number) => { x?: number; o?: number }) => {
      run(
        el,
        P.map((p) => {
          const { x, o } = at(p);
          const f: Keyframe = {};
          if (x !== undefined) f.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
          if (o !== undefined) f.opacity = o.toFixed(3);
          return f;
        }),
        { duration: LASTS, delay: START, easing: 'linear' },
      );
    };
    const dim = (p: number) => 1 - c01((p - 16) / ride);
    const sink = (p: number) => 1 - c01((p - W * 0.12) / (W * 0.3));
    play(q('.gate-slab-l'), (p) => ({ x: -p }));
    play(q('.gate-slab-r'), (p) => ({ x: p }));
    play(flareL, (p) => ({ x: -p }));
    play(flareR, (p) => ({ x: p }));
    all('.gate-shade').forEach((el) => play(el, (p) => ({ o: Math.min(1, p / 40) })));
    play(q('.gate-edge-l'), (p) => ({ x: -p, o: dim(p) }));
    play(q('.gate-edge-r'), (p) => ({ x: p, o: dim(p) }));
    play(nameL, (p) => ({ x: -p, o: sink(p) }));
    play(nameR, (p) => ({ x: p, o: dimR * sink(p) }));

    const out = 'cubic-bezier(.22, .61, .36, 1)';
    run(
      q('.gate-lights'),
      [
        { opacity: 0, transform: 'scaleY(.3)' },
        { opacity: 1, transform: 'scaleY(1)' },
      ],
      { duration: 320, easing: out },
    );
    for (const el of [q('.gate-sign'), ...all('.gate-heat')])
      run(el, [{ opacity: shown(el) }, { opacity: 0 }], { duration: 460, delay: 90, easing: 'ease-in' });
    const foot = q('.gate-foot');
    run(foot, [{ opacity: shown(foot) }, { opacity: 0 }], { duration: 240, easing: 'ease-in' });
    for (const el of [flareL, flareR])
      run(el, [{ opacity: glow, easing: out }, { opacity: 1, offset: 0.45, easing: 'ease-in-out' }, { opacity: 0 }], {
        duration: 660,
      });

    const done = once(() => root.classList.add('age-ok'), 3200);
    Promise.all(running.map((a) => a.finished)).then(done, done);
  }
}
