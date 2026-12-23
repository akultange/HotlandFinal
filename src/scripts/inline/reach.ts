// The club's mail is not in the page's code, where robots collect it: the build writes it apart (tools/guard.ts), and here
// it is put back for people. data-k: a link's address, given to it as it is reached for; data-km: a mail in the text.
const plain = (coded: string | null) => {
  try {
    return atob(coded || '');
  } catch {
    return '';
  }
};

for (const el of document.querySelectorAll<HTMLElement>('[data-km]')) {
  el.textContent = plain(el.getAttribute('data-km'));
  el.removeAttribute('data-km');
  el.setAttribute('data-mail', '');
}

const reach = (e: Event) => {
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-k]') : null;
  const to = link && plain(link.getAttribute('data-k'));
  if (!link || !to) return;
  link.removeAttribute('data-k');
  link.href = to;
};
for (const type of ['pointerover', 'pointerdown', 'touchstart', 'focusin', 'click', 'auxclick', 'contextmenu'])
  document.addEventListener(type, reach, { capture: true, passive: true });
