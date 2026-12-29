// The windows over a page: the booking (Book.astro), the question or the call back (Ask.astro), the application
// (Apply.astro). They open and close in one way, and their forms say in one way what is still missing.
const root = document.documentElement;

type Look = {
  /** Its class on <html> while it is open: the page behind it holds still. */
  lock: string;
  /** A tap on the dark beside the panel closes it. */
  dark?: boolean;
};

/** A window's opening and closing; Esc closes it as its cross does. */
export function modal(dlg: HTMLDialogElement, { lock, dark = false }: Look) {
  function open() {
    root.classList.add(lock);
    dlg.showModal();
  }
  function close() {
    dlg.close();
  }
  dlg.addEventListener('close', () => root.classList.remove(lock));
  if (dark) {
    // a tap that began there: not a drag that began on the panel's words
    let pressed: EventTarget | null = null;
    dlg.addEventListener('pointerdown', (e) => {
      pressed = e.target;
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg && pressed === dlg) close();
    });
  }
  return { open, close };
}

type Field = HTMLInputElement | HTMLTextAreaElement;
type Check = [field: Field, right: () => boolean];
// what the server asks for too: public/api/index.php
export const written = (field: Field): Check => [field, () => Boolean(field.value.trim())];
export const dialled = (field: Field): Check => [field, () => field.value.replace(/\D/g, '').length >= 6];
export const agreed = (box: HTMLInputElement): Check => [box, () => box.checked];

/** What is still missing in a form, said in its line at the window's foot. */
export function checker(form: HTMLFormElement, foot: HTMLElement, checks: Check[]) {
  const say = (words = '') => {
    foot.textContent = words;
    foot.hidden = !words;
  };
  function mark(field: Field, bad: boolean) {
    field.closest('.field, .consent')?.classList.toggle('is-bad', bad);
    if (bad) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', foot.id);
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  }
  // put right, a field is no longer marked
  form.addEventListener('input', () => {
    for (const [field, right] of checks) if (field.hasAttribute('aria-invalid') && right()) mark(field, false);
    if (!form.querySelector('[aria-invalid]')) say();
  });
  return {
    /** Nothing marked, nothing said. */
    clear() {
      for (const [field] of checks) mark(field, false);
      say();
    },
    /** Whether any of these is wrong: if so they are marked, `words` are said, and the cursor stands in the first. */
    wrong(fields: Field[], words: string) {
      const bad = checks.filter(([field, right]) => fields.includes(field) && !right()).map(([field]) => field);
      for (const field of fields) mark(field, bad.includes(field));
      if (!bad.length) return false;
      say(words);
      bad[0].focus();
      return true;
    },
  };
}
