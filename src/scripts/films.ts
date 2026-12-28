// The drawings that move (data/films.ts): over a picture with a film of the same shot ([data-film]) the film is laid, hatched in like every
// picture, and it plays while it can be seen. There is none for less motion, nor for a visitor who saves data: the drawing stands still.
import { onceOpen } from './door';
import { saving } from './line';
import { player, silent } from './play';

const pictures = document.querySelectorAll<HTMLElement>('[data-film]');

if (pictures.length && !saving() && document.documentElement.classList.contains('motion')) {
  const seen = new Set<HTMLElement>();
  const start = player(() => seen.forEach(play));
  const play = (picture: HTMLElement) => {
    let film = picture.querySelector('video');
    if (!film) {
      film = silent(picture.dataset.film!);
      const it = film;
      it.addEventListener(
        'playing',
        () => {
          it.classList.add('is-live', 'is-inking');
          it.addEventListener('animationend', () => it.classList.remove('is-inking'), { once: true });
        },
        { once: true },
      );
      const still = picture.querySelector('img')!;
      if (still.style.objectPosition) it.style.objectPosition = still.style.objectPosition;
      still.after(it);
    }
    start(film);
  };
  const watch = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const picture = target as HTMLElement;
        if (isIntersecting) {
          seen.add(picture);
          play(picture);
        } else {
          seen.delete(picture);
          picture.querySelector('video')?.pause();
        }
      }
    },
    { threshold: 0.25 },
  );
  onceOpen(() => pictures.forEach((picture) => watch.observe(picture)));
}
