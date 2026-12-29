// The bar card's three words (Меню). Stands right after the card, so the page never shows its three lists before two of them are put
// away; without scripts all three stand one under another.
const card = document.currentScript?.previousElementSibling;
if (card instanceof HTMLElement && card.classList.contains('menu')) tabs(card);

function tabs(card: HTMLElement) {
  const words = [...card.querySelectorAll<HTMLElement>('[role="tab"]')];
  const lists = words.map((word) => document.getElementById(word.getAttribute('aria-controls')!)!);
  const films = [...card.querySelectorAll<HTMLElement>('.menu-film figure')]; // in the words' order
  const choose = (chosen: HTMLElement) =>
    words.forEach((word, i) => {
      const on = word === chosen;
      word.setAttribute('aria-selected', String(on));
      word.tabIndex = on ? 0 : -1;
      lists[i].hidden = !on;
      films[i].classList.toggle('on', on);
    });
  card.classList.add('tabbed');
  choose(words.find((word) => `#${word.getAttribute('aria-controls')}` === location.hash) ?? words[0]);

  words.forEach((word, i) => {
    word.addEventListener('click', () => {
      choose(word);
      // read past its beginning, the new list opens from its first line
      const top = card.querySelector('.menu-card')!.getBoundingClientRect().top;
      if (top < 0) scrollTo({ top: scrollY + top, behavior: 'instant' });
    });
    word.addEventListener('keydown', (e) => {
      const last = words.length - 1;
      const to = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      choose(words[to]);
      words[to].focus();
    });
  });
}
