// What a picture and the names beside it have in common (Cast.astro, Parties.astro).

/** A name pressed, or reached with the keyboard, is chosen; the arrows, Home and End go from name to name. */
export function names(list: HTMLElement[], choose: (i: number) => void) {
  list.forEach((name, i) => {
    name.addEventListener('click', () => choose(i));
    name.addEventListener('focus', () => {
      if (name.matches(':focus-visible')) choose(i);
    });
    name.addEventListener('keydown', (e) => {
      const to = (
        {
          ArrowDown: i + 1,
          ArrowRight: i + 1,
          ArrowUp: i - 1,
          ArrowLeft: i - 1,
          Home: 0,
          End: list.length - 1,
        } as Record<string, number>
      )[e.key];
      if (to === undefined) return;
      e.preventDefault();
      list[(to + list.length) % list.length].focus();
    });
  });
}

/** A swipe across the picture: on (1) or back (-1). A press that is no swipe: `tap`. */
export function swipe(stage: HTMLElement, go: (way: 1 | -1) => void, tap?: (at: EventTarget | null) => void) {
  let x = 0,
    y = 0;
  stage.addEventListener('pointerdown', (e) => {
    x = e.clientX;
    y = e.clientY;
  });
  stage.addEventListener('pointerup', (e) => {
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 8) tap?.(e.target);
  });
}
