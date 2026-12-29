// A cast and its picture (components/Cast.astro). With a mouse, resting on a name is enough; a finger or a key presses it. On a
// phone the picture is swiped, too. A press on the picture cuts to its second one, where there is one.
import { names, swipe } from './stage';

document.querySelectorAll<HTMLElement>('[data-cast]').forEach((cast) => {
  const list = Array.from(cast.querySelectorAll<HTMLButtonElement>('.cast-name')),
    shots = Array.from(cast.querySelectorAll<HTMLElement>('.cast-shot')),
    stage = cast.querySelector<HTMLElement>('.cast-shots')!;
  let on = 0;
  const show = (i: number) => {
    on = (i + list.length) % list.length;
    list.forEach((name, k) => {
      name.classList.toggle('on', k === on);
      name.setAttribute('aria-pressed', String(k === on));
    });
    shots.forEach((shot, k) => {
      shot.classList.toggle('on', k === on);
      if (k !== on) shot.classList.remove('is-other');
    });
  };
  names(list, show);
  list.forEach((name, i) =>
    name.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') show(i);
    }),
  );
  swipe(
    stage,
    (way) => show(on + way),
    (at) => {
      if (at instanceof Element && !at.closest('a'))
        shots[on].classList.toggle(
          'is-other',
          Boolean(shots[on].querySelector('.cast-other')) && !shots[on].classList.contains('is-other'),
        );
    },
  );
  // the other pictures are fetched once the first is on the screen, so that a cut never waits
  new IntersectionObserver(([{ isIntersecting }], watch) => {
    if (!isIntersecting) return;
    watch.disconnect();
    stage.querySelectorAll('img').forEach((img) => {
      img.loading = 'eager';
    });
  }).observe(stage);
});
