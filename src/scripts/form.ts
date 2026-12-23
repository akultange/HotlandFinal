// The application (components/Apply.astro): what is missing is said under the field it is about and the cursor put there,
// and the form's words stay in it until they are really on their way.
import { ready, send } from './send';
import { track } from './track';

const section = document.getElementById('apply');
const form = section?.querySelector('form');
if (section && form) apply(section, form);

function apply(section: HTMLElement, form: HTMLFormElement) {
  const say = JSON.parse(form.dataset.say!) as Record<'needName' | 'needPhone' | 'needConsent' | 'sending', string>;
  const [name, phone, consent] = ['name', 'phone', 'consent'].map((n) =>
    form.querySelector<HTMLInputElement>(`[name="${n}"]`)!,
  );
  const button = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const foot = form.querySelector<HTMLElement>('[data-foot]')!;
  const ends = section.querySelectorAll<HTMLElement>('[data-end]');

  form.addEventListener('focusin', ready, { once: true });

  // ---------- What is missing ----------
  const checks: [field: HTMLInputElement, right: () => boolean, words: string][] = [
    [name, () => Boolean(name.value.trim()), say.needName],
    [phone, () => phone.value.replace(/\D/g, '').length >= 6, say.needPhone],
    [consent, () => consent.checked, say.needConsent],
  ];
  const mark = (f: HTMLInputElement, bad: boolean) => {
    f.closest('[data-field]')?.classList.toggle('bad', bad);
    if (bad) {
      f.setAttribute('aria-invalid', 'true');
      f.setAttribute('aria-describedby', foot.id);
    } else {
      f.removeAttribute('aria-invalid');
      f.removeAttribute('aria-describedby');
    }
  };
  // what was marked and is right now is marked no more
  form.addEventListener('input', () => {
    for (const [f, right] of checks) if (f.hasAttribute('aria-invalid') && right()) mark(f, false);
    if (!form.querySelector('[aria-invalid]')) foot.textContent = '';
  });

  function show(end: 'sent' | 'failed' | '') {
    for (const el of ends) el.hidden = el.dataset.end !== end;
    form.hidden = end !== '';
    section.classList.toggle('ended', end === 'sent');
    if (!end) return;
    const el = [...ends].find((x) => x.dataset.end === end)!;
    el.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'center' });
  }

  // ---------- Sending ----------
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    for (const [f, right] of checks) mark(f, !right());
    const wrong = checks.find(([, right]) => !right());
    if (wrong) {
      const [first, , words] = wrong;
      // said right under what it is about
      const place = first.closest<HTMLElement>('[data-field]')!;
      if (place.matches('label')) place.after(foot);
      else place.append(foot);
      foot.textContent = words;
      first.focus();
      return;
    }
    if (!__SERVER__) {
      section.querySelector<HTMLElement>('[data-copy]')!.hidden = false;
      return show('sent');
    }
    const words = new FormData(form);
    const said = (k: string) => String(words.get(k) || '').trim();
    const usual = button.textContent;
    button.disabled = true;
    button.textContent = say.sending;
    const sent = await send({
      role: form.dataset.role!,
      name: said('name'),
      phone: said('phone'),
      way: said('way'),
      about: [words.getAll('kind').join(', '), said('about')].filter(Boolean).join('. '),
      website: said('website'),
      consent: consent.checked,
    });
    button.disabled = false;
    button.textContent = usual;
    track(sent ? 'apply_sent' : 'apply_failed');
    show(sent ? 'sent' : 'failed');
  });
  section.querySelector('[data-again]')?.addEventListener('click', () => {
    show('');
    form.requestSubmit();
  });
}
