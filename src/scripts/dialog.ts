// The windows over a page: the booking (Book.astro), the question or the call back (Ask.astro), the application
// (Apply.astro). They open and close in one way, and their forms say in one way what is still missing.
const root = document.documentElement;

type Look = {
  /** Its class on <html> while it is open: the page behind it holds still. */
  lock: string;
  /** Its own class while it leaves. */
  out: string;
  /** A tap on the dark round the card closes it. */
  dark?: boolean;
  /** It has to be answered: Esc and the phone's own way back leave it standing. */
  must?: boolean;
};

/** A window's opening and closing. It leaves in a short fade and only then closes, so that the page is never cut to;
 *  Esc closes it as its cross does. */
export function modal(dlg: HTMLDialogElement, { lock, out, dark = false, must = false }: Look) {
  function open() {
    root.classList.add(lock);
    dlg.showModal();
  }
  function close() {
    if (!dlg.open || dlg.classList.contains(out)) return;
    answered = true;
    let closed = false;
    const end = (e?: Event) => {
      if (closed || (e && e.target !== dlg)) return; // something inside it has ended, not the window's own fade
      closed = true;
      dlg.removeEventListener('animationend', end);
      dlg.classList.remove(out);
      dlg.close();
    };
    dlg.addEventListener('animationend', end); // the window's own, or that of the dark round it
    dlg.classList.add(out);
    setTimeout(end, 400); // for a browser that never says the fade has ended
  }
  let answered = false;
  dlg.addEventListener('close', () => {
    // a browser lets a visitor insist, and closes it all the same
    if (must && !answered) {
      dlg.showModal();
      dlg.focus();
    } else root.classList.remove(lock);
  });
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (!must) close();
  });
  if (dark) {
    // a tap that began there: not a drag that began on the card's words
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
/** `own`: what is said when only this field is wrong, though something is written in it. */
type Check = [field: Field, right: () => boolean, own?: string];
// what the server asks for too: public/api/index.php
export const written = (field: Field): Check => [field, () => Boolean(field.value.trim())];
export const dialled = (field: Field, short: string): Check => [
  field,
  () => field.value.replace(/\D/g, '').length >= 6,
  short,
];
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
      const bad = checks.filter(([field, right]) => fields.includes(field) && !right());
      for (const field of fields)
        mark(
          field,
          bad.some(([b]) => b === field),
        );
      if (!bad.length) return false;
      const [[first, , own]] = bad;
      say((bad.length === 1 && first.value.trim() && own) || words);
      first.focus();
      return true;
    },
  };
}
