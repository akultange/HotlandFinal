// The film the home page opens with (components/Hero.astro).
//   It plays while the first screen is in view and the 18+ question is answered; a visitor can pause it, and with less motion asked
//   for it stands until it is told to play. While a first visitor is at the question, the film is fetched whole and then played from
//   memory. The upright cut goes to a phone held upright, the wide one anywhere else; a slow line gets each in a light copy.
import { PHONE } from '../data/screens';
import { lineFree, setUp } from './door';
import { idle } from './idle';
import { frugal, saving, slow } from './line';
import { player } from './play';

const root = document.documentElement;
const hero = document.querySelector<HTMLElement>('[data-hero]');
if (hero) open(hero);

function open(hero: HTMLElement) {
  const film = hero.querySelector('video')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const door = document.getElementById('gate');
  const answered = () => !door || root.classList.contains('age-ok') || root.classList.contains('gate-run');
  /** Whether the door stood on this page as it opened. */
  const doorHere = Boolean(door) && !root.classList.contains('age-ok');

  /* ---------- Which film ---------- */
  const phone = matchMedia(PHONE);
  let light: boolean | undefined;
  const address = () => {
    const d = film.dataset;
    light ??= slow(); // decided once: what has begun to come is not asked for again in another cut
    return (light ? (phone.matches ? d.lightPhone : d.light) : phone.matches ? d.srcPhone : d.src)!;
  };

  /* ---------- Fetched at the door ---------- */
  let ahead: { film?: string; gave?: boolean; stop: AbortController } | null = null;
  async function fetchAhead() {
    if (!doorHere) return;
    await lineFree;
    if (answered() || reduce || frugal() || film.getAttribute('src')) return;
    if (slow()) {
      // on a slow line it gathers in the player itself, and plays as soon as there is enough of it
      if (saving()) return;
      film.src = address();
      film.preload = 'auto';
      return;
    }
    const mine = (ahead = { stop: new AbortController() } as NonNullable<typeof ahead>);
    try {
      const file = await fetch(address(), { signal: mine.stop.signal });
      if (!file.ok) throw new Error(`film ${file.status}`);
      mine.film = URL.createObjectURL(await file.blob());
    } catch {
      mine.gave = true;
    }
    run();
  }

  /* ---------- Playing ---------- */
  let inView = true,
    choice: 'play' | 'pause' | undefined;
  const wants = () => answered() && inView && (choice === 'play' || (!reduce && choice !== 'pause'));
  const start = player(() => run());
  let waiting = 0;
  function run() {
    if (!wants()) return film.pause();
    if (!film.paused) return;
    if (!film.getAttribute('src')) {
      // most of it may be here already: it is given a moment to come whole
      if (ahead && !ahead.film && !ahead.gave) {
        waiting ||= window.setTimeout(() => {
          ahead!.gave = true;
          ahead!.stop.abort();
          run();
        }, 900);
        return;
      }
      film.src = ahead?.film ?? address();
    }
    film.preload = 'auto';
    start(film);
  }
  new IntersectionObserver(([{ isIntersecting }]) => {
    inView = isIntersecting;
    run();
  }).observe(hero);
  addEventListener('hotland:gate', () => setTimeout(run, 0));
  if (document.readyState === 'complete') idle(() => void fetchAhead(), 600);
  else addEventListener('load', () => idle(() => void fetchAhead(), 600), { once: true });
  run();

  const pause = hero.querySelector<HTMLButtonElement>('.hero-pause')!;
  const say = () => {
    pause.classList.toggle('is-paused', film.paused);
    pause.textContent = film.paused ? pause.dataset.play! : pause.dataset.pause!;
  };
  film.addEventListener('play', say);
  film.addEventListener('pause', () => inView && say());
  pause.addEventListener('click', () => {
    choice = film.paused ? 'play' : 'pause';
    run();
  });

  /* ---------- The lines come and go with their shots ---------- */
  const lines = Array.from(hero.querySelectorAll<HTMLElement>('.hero-line'), (line) => ({
    line,
    from: Number(line.dataset.from),
    to: Number(line.dataset.to),
  }));
  let was = '';
  const cut = () => {
    const now = film.currentTime;
    const on = lines.map(({ from, to }) => now >= from && now < to);
    if (String(on) !== was) lines.forEach(({ line }, i) => line.classList.toggle('on', on[i]));
    was = String(on);
  };
  const byFrame: boolean = 'requestVideoFrameCallback' in film;
  if (byFrame) {
    const frame = () => {
      cut();
      film.requestVideoFrameCallback(frame);
    };
    film.requestVideoFrameCallback(frame);
  } else {
    const each = () => {
      cut();
      if (!film.paused) requestAnimationFrame(each);
    };
    film.addEventListener('play', each);
  }

  /* ---------- The name in the header waits until this one has gone ---------- */
  setUp(() =>
    new IntersectionObserver(([{ isIntersecting }]) => root.classList.toggle('cover-on', isIntersecting)).observe(
      hero.querySelector('.hero-name svg')!,
    ),
  );
}
