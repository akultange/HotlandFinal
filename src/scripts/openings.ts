// A row of openings in the wall, one of them wide (styles/openings.css; Residents.astro, Zones.astro).

/** Lets a visitor open them. The mouse opens as it comes to rest on a slit, not on its way across; a finger, or a key, opens
 *  with a press. `again`: a press on the one that is open. Returns the way to open one from outside. */
export function openings(row: HTMLElement, again?: (i: number) => void) {
  const cells = Array.from(row.querySelectorAll<HTMLElement>('[data-op-cell]')),
    keys = cells.map((cell) => cell.querySelector<HTMLButtonElement>('[data-op-key]')!);
  let on = Math.max(
    0,
    cells.findIndex((cell) => cell.classList.contains('on')),
  );
  const open = (i: number) => {
    if (i === on) return;
    on = i;
    cells.forEach((cell, k) => {
      cell.classList.toggle('on', k === on);
      keys[k].setAttribute('aria-expanded', String(k === on));
    });
  };
  let rest = 0;
  keys.forEach((key, i) => {
    key.addEventListener('pointerenter', (e) => {
      clearTimeout(rest);
      if (e.pointerType === 'mouse') rest = window.setTimeout(() => open(i), 90);
    });
    key.addEventListener('pointerleave', () => clearTimeout(rest));
    key.addEventListener('click', () => {
      clearTimeout(rest);
      if (i === on) again?.(i);
      else open(i);
    });
  });
  return open;
}
