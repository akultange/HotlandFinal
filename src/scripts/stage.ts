// What a stage and the names beside it have in common («Ночь в четырёх актах», NightActs.astro; «Ваш праздник»,
// Parties.astro).

/** A name pressed, or reached with the keyboard, is chosen; the arrows, Home and End go from name to name. */
export function names(tabs: HTMLElement[], choose: (i: number) => void) {
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => choose(i));
    tab.addEventListener('focus', () => {
      if (tab.matches(':focus-visible')) choose(i);
    });
    tab.addEventListener('keydown', (e) => {
      const to = ({ ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 } as Record<string, number>)[e.key];
      if (to === undefined) return;
      e.preventDefault();
      tabs[(to + tabs.length) % tabs.length].focus();
    });
  });
}

/** A swipe across the stage: on (1) or back (-1). */
export function swipe(stage: HTMLElement, go: (way: 1 | -1) => void) {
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
  });
}
