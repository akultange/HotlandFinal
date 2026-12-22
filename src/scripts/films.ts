// The films in the pages. One that stands on the page itself (data-autoplay) plays while it is on the screen. A photograph
// with a film of the same shot (data-loop) comes alive under the pointer; on a touch screen, where there is none, the
// photograph most in view does.
import { saving } from './line';
import { player, silent } from './play';

const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const over = (frame: HTMLElement) => frame.querySelector<HTMLVideoElement>('video.loop');
/** The film over a photograph, made when it is first needed. */
function filmOf(frame: HTMLElement) {
  let film = over(frame);
  if (!film) {
    film = silent(frame.dataset.loop!, 'loop');
    frame.append(film);
  }
  return film;
}
function stop(frame: HTMLElement) {
  frame.classList.remove('looping');
  over(frame)?.pause();
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  onThePage();
  if (mouse) underThePointer();
  else if (!saving()) mostInView();
}

function onThePage() {
  const seen = new Set<HTMLVideoElement>();
  const play = player(() =>
    seen.forEach((film) => {
      if (film.paused) play(film);
    }),
  );
  const watch = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const film = target as HTMLVideoElement;
        if (isIntersecting) {
          seen.add(film);
          play(film);
        } else {
          seen.delete(film);
          film.pause();
        }
      }
    },
    { threshold: 0.3 },
  );
  document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((film) => watch.observe(film));
}

function underThePointer() {
  document.querySelectorAll<HTMLElement>('[data-loop]').forEach((frame) => {
    const host = frame.closest<HTMLElement>('a, .fig') ?? frame;
    host.addEventListener('pointerenter', () => {
      filmOf(frame)
        .play()
        .then(
          () => frame.classList.add('looping'),
          () => {},
        );
    });
    host.addEventListener('pointerleave', () => stop(frame));
  });
}

function mostInView() {
  const DOCK = 90; // the call and booking bar along the foot of the screen
  const frames = [...document.querySelectorAll<HTMLElement>('[data-loop]')];
  let current: HTMLElement | null = null;
  const play = player(() => {
    if (current) start(current);
  });

  function start(frame: HTMLElement) {
    const film = filmOf(frame);
    play(film, () => {
      if (current === frame) frame.classList.add('looping');
    });
    // the next one is fetched once this one has all it needs
    const next = frames[frames.indexOf(frame) + 1];
    if (!next) return;
    if (film.readyState >= 4) filmOf(next);
    else
      film.addEventListener(
        'canplaythrough',
        () => {
          if (current === frame) filmOf(next);
        },
        { once: true },
      );
  }

  // a film two screens away is let go of. They are watched by their parts of the page: a card along a sideways row is
  // out of sight while its row is in view
  const far = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        if (!isIntersecting) frames.filter((f) => f !== current && target.contains(f)).forEach(drop);
    },
    { rootMargin: '200% 0px' },
  );
  new Set(frames.map((frame) => frame.closest('section') ?? frame)).forEach((part) => far.observe(part));
  function drop(frame: HTMLElement) {
    const film = over(frame);
    if (!film) return;
    stop(frame);
    film.removeAttribute('src');
    film.load();
    film.remove();
  }

  // how much of each photograph is on the screen above the dock, 0 to 1, along both axes (one taller or wider than the
  // screen counts as whole when it fills it)
  const share = new Map<HTMLElement, number>();
  function pick() {
    const x = innerWidth / 2,
      y = (innerHeight - DOCK) / 2;
    let best: HTMLElement | null = null,
      least = Infinity;
    for (const [frame, seen] of share) {
      if (seen < 0.34) continue;
      const box = frame.getBoundingClientRect();
      const away = Math.hypot(box.left + box.width / 2 - x, box.top + box.height / 2 - y);
      if (away < least) {
        least = away;
        best = frame;
      }
    }
    if (best === current) return;
    if (current) stop(current);
    current = best;
    if (current) start(current);
  }
  const watch = new IntersectionObserver(
    (entries) => {
      for (const {
        target,
        isIntersecting,
        rootBounds: screen,
        boundingClientRect: box,
        intersectionRect: seen,
      } of entries) {
        if (isIntersecting && screen)
          share.set(
            target as HTMLElement,
            (seen.width / Math.min(box.width, screen.width)) * (seen.height / Math.min(box.height, screen.height)),
          );
        else share.delete(target as HTMLElement);
      }
      pick();
    },
    { threshold: Array.from({ length: 21 }, (_, k) => k / 20), rootMargin: `0px 0px -${DOCK}px 0px` },
  );
  frames.forEach((frame) => watch.observe(frame));
}
