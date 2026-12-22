// The club's WhatsApp number and mail are not in the pages' code, where robots collect them: the build writes them apart
// (tools/build/guard.mjs), and here they are put back for people. data-k: a link's address, given to it as it is
// reached for; data-km: a mail in the text (data-kb: it may break after the @).
const plain = (coded: string | null) => {
  try {
    return atob(coded || '');
  } catch {
    return '';
  }
};

for (const el of document.querySelectorAll<HTMLElement>('[data-km]')) {
  const mail = plain(el.getAttribute('data-km')),
    at = mail.indexOf('@') + 1;
  if (!at) continue;
  el.textContent = mail;
  if (el.hasAttribute('data-kb')) el.insertBefore(document.createElement('wbr'), (el.firstChild as Text).splitText(at));
  el.removeAttribute('data-km');
}

const reach = (e: Event) => {
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-k]') : null;
  if (!link) return;
  const to = plain(link.getAttribute('data-k'));
  link.removeAttribute('data-k');
  if (!to || link.getAttribute('href') !== '#') return;
  link.href = to;
  window.__hlWa?.(link);
};
for (const type of ['pointerover', 'pointerdown', 'touchstart', 'focusin', 'click', 'auxclick', 'contextmenu'])
  document.addEventListener(type, reach, { capture: true, passive: true });
