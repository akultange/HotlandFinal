/** A <details> that opens over the page: a tap anywhere else closes it again, and so does Esc. */
export function popover(d: HTMLDetailsElement) {
  document.addEventListener('click', (e) => {
    if (d.open && !d.contains(e.target as Node)) d.open = false;
  });
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !d.open) return;
    d.open = false;
    d.querySelector('summary')?.focus();
  });
}
