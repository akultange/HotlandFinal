// The 18+ question (components/AgeGate.astro): a card over the page, asked once the preloader has gone, and until it is answered. «Yes» is kept
// in a cookie (age-kept.ts) and gives the page over; «no» turns the card to a goodbye, from which there is only the way back to the question.
import { keep } from './age-kept';
import { modal } from './dialog';
import { THROUGH, onceOpen } from './door';

const root = document.documentElement;
const card = document.getElementById('gate') as HTMLDialogElement | null;
if (card && !root.classList.contains('age-ok')) ask(card);

function ask(card: HTMLDialogElement) {
  const find = <T extends HTMLElement>(sel: string) => card.querySelector<T>(sel)!;
  const { open, close } = modal(card, { lock: 'age-lock', out: 'ask-out', must: true });
  const question = find('[data-gate-ask]');
  const bye = find('[data-gate-bye]');
  const yes = find<HTMLButtonElement>('[data-gate-yes]');
  const back = find<HTMLButtonElement>('[data-gate-back]');

  // the page holds still from its first moment; the card is put down on it when it has been seen
  root.classList.add('age-lock');
  const show = () => {
    open();
    card.focus(); // the card itself: a key pressed too many to hurry the preloader answers nothing
  };
  onceOpen(() => setTimeout(show, root.classList.contains('page-new') ? THROUGH + 800 : 0));

  yes.addEventListener('click', () => {
    keep();
    root.classList.add('age-ok');
    close();
    dispatchEvent(new Event('hotland:age'));
  });

  const turn = (gone: boolean) => {
    question.inert = gone;
    bye.inert = !gone;
    card.setAttribute('aria-labelledby', gone ? 'gate-bye' : 'gate-title');
    card.setAttribute('aria-describedby', gone ? 'gate-later' : 'gate-text');
    (gone ? back : yes).focus();
  };
  find('[data-gate-no]').addEventListener('click', () => turn(true));
  back.addEventListener('click', () => turn(false));
}
