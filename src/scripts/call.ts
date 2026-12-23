// The club's number stands in the page as data that is not a number (data/phone.ts), so that robots don't collect it; here
// it is put on its links, a[data-tel]. data-tel-text: the number is the link's words too. data-tel-line: what stays
// hidden until its number is there.

/** A computer can't place a call: a number is a tap to call only where the screen is touched, on a phone or a tablet;
 *  under a mouse it is text to read, and to select and copy. */
const canCall = matchMedia('(hover: none), (pointer: coarse)').matches;

for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-tel]')) {
  const number = atob(link.dataset.tel ?? '');
  if (!number) continue;
  const words = link.hasAttribute('data-tel-text');
  if (words) link.textContent = number;
  if (!words || canCall) {
    link.href = `tel:${number.replace(/[^\d+]/g, '')}`;
    const label = link.getAttribute('aria-label');
    if (words && label) link.setAttribute('aria-label', `${label}: ${number}`);
  } else {
    link.removeAttribute('href');
    link.removeAttribute('aria-label');
  }
  link.hidden = false;
  link.closest<HTMLElement>('[data-tel-line]')?.removeAttribute('hidden');
}
