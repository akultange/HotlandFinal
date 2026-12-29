// The home page's pictures: each begins as a drawing and turns into the photograph it was drawn from (scripts/alive.ts, data/real.ts). Until
// then the drawing stands for it, and her stroke is drawn as the photograph comes over the line. Where the photograph was filmed too, its
// film then takes over from it, and plays while it can be seen; not for a visitor who saves data, nor on a slow line.
// For less motion, and without this file, the photograph simply lies over its drawing once it is here.
import { back, borrow, lies, unpacked, warm, type Point, type Rect, type Shown } from './alive';
import { onceIn } from './door';
import { saving, served, slow } from './line';
import { player, silent } from './play';

type Real = { drawn: Rect; lips: Point; film?: string };
const pause = (ms: number) => new Promise((go) => setTimeout(go, ms));
const painted = () => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));

/** The drawing in a place turns into the real picture that lies over it: its two pictures, or those it is given, films that run side by side
 *  among them. Resolves once the real one stands there. */
export async function comeTrue(
  place: HTMLElement,
  { drawn, lips }: Real,
  ms: number,
  [ink, real]: Iterable<Shown> = place.querySelectorAll<HTMLImageElement>(':scope > img'),
) {
  const there = () => place.classList.add('is-real');
  const press = await borrow();
  if (press) {
    try {
      const pictures = await Promise.all(
        [ink, real].map((one) => (one instanceof HTMLVideoElement ? one : unpacked(one))),
      );
      const { width, height } = getComputedStyle(place);
      const turn = { ink: pictures[0], real: pictures[1], from: lies(ink), to: lies(real), drawn, lips, ms };
      await press.turn(parseFloat(width), parseFloat(height), turn, () => place.append(press.canvas));
    } catch (err) {
      console.warn(err);
    }
    there();
    await painted(); // the canvas goes once the page's own picture is under it
    back(press);
  } else {
    real.classList.add('is-inking');
    real.addEventListener('animationend', () => real.classList.remove('is-inking'), { once: true });
    there();
  }
}

/* ---------- Their films ---------- */
/** Plays the films of some places while they can be seen, each over its photograph once that stands there: its first picture is the
 *  photograph, so that nothing is seen of the change but that she moves. */
export function films() {
  const seen = new Set<HTMLElement>();
  const start = player(() => seen.forEach(play));
  function play(place: HTMLElement) {
    if (!seen.has(place) || !place.classList.contains('is-real') || saving() || slow()) return;
    let film = place.querySelector('video');
    if (!film) {
      const { film: src } = JSON.parse(place.dataset.real!) as Real;
      if (!src) return; // it was photographed, and not filmed
      film = silent(src, 'real');
      const it = film;
      const live = () => it.classList.add('is-live');
      if ('requestVideoFrameCallback' in it) it.requestVideoFrameCallback(live);
      else (it as HTMLVideoElement).addEventListener('playing', live, { once: true });
      place.querySelector('img.real')!.after(it);
    }
    start(film);
  }
  return {
    play,
    /** A place has come into view, or gone out of it. */
    see(place: HTMLElement, now: boolean) {
      if (now) {
        seen.add(place);
        play(place);
      } else {
        seen.delete(place);
        place.querySelector('video')?.pause();
      }
    },
  };
}

/* ---------- The posters ---------- */
const posters = [...document.querySelectorAll<HTMLElement>('.poster[data-real]')];
if (posters.length && document.documentElement.classList.contains('motion')) {
  const begun = new Set<HTMLElement>();
  const reel = films();

  /** The drawing has been hatched in: it stands a moment, while her stroke is drawn under the name as the photograph comes; and turns. */
  async function begin(card: HTMLElement, turn: number) {
    begun.add(card);
    const real = card.querySelector<HTMLImageElement>('img.real')!;
    real.loading = 'eager';
    const came = real.decode().then(
      () => true,
      () => false,
    );
    while (!card.classList.contains('is-in') || card.classList.contains('is-inking')) await pause(60);
    await pause(turn * 260);
    card.classList.add('is-coming');
    await Promise.all([came, pause(520)]);
    if (!(await came)) return card.classList.remove('is-coming'); // it did not come: the drawing stays
    card.classList.add('is-come');
    await pause(260);
    setTimeout(() => card.classList.remove('is-coming', 'is-come'), 700);
    await comeTrue(card, JSON.parse(card.dataset.real!), 1750);
    reel.play(card);
  }

  /** The drawings first; then, once the first screen has what it needs, the photographs. On a slow line each comes while its drawing is seen. */
  async function ahead() {
    const drawings = posters.map((card) => card.querySelector('img')!);
    for (const img of drawings) img.loading = 'eager';
    await Promise.allSettled([served, ...drawings.map((img) => img.decode())]);
    warm(posters.length);
    if (slow()) return;
    for (const card of posters) card.querySelector<HTMLImageElement>('img.real')!.loading = 'eager';
  }

  const watch = new IntersectionObserver(
    (entries) => {
      for (const e of entries) reel.see(e.target as HTMLElement, e.isIntersecting);
      const now = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
      now.sort((a, b) => posters.indexOf(a) - posters.indexOf(b));
      let turn = 0;
      for (const card of now) if (!begun.has(card)) void begin(card, turn++);
    },
    { threshold: 0.4 },
  );
  new IntersectionObserver(
    ([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      void ahead();
    },
    { rootMargin: '80% 0px' },
  ).observe(posters[0]);
  onceIn(() => posters.forEach((card) => watch.observe(card)));
}
