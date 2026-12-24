// The first screen's opening (styles/doors.css, «The first time»). The club's street is drawn large, over what the club is,
// and from there goes to its place as the doors open: once that has been read and the pictures are there, or at once for
// whoever touches the page.
const root = document.documentElement;
const screen = document.querySelector<HTMLElement>('.choice');
const small = screen?.querySelector<HTMLElement>('.sky');
const title = screen?.querySelector<HTMLElement>('.choice-title');
if (root.classList.contains('first') && !root.classList.contains('open') && screen && small && title) {
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // a street of its own for it, drawn at that size: one that is only shown larger is blurred in Safari
  const street = small.cloneNode(true) as HTMLElement;
  street.querySelector('defs')?.remove();
  street.classList.add('sky-large', 'draws');

  // the street and the title as one block, a little above the screen's middle
  const place = small.getBoundingClientRect(),
    bar = document.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0;
  const under = 46 + title.offsetHeight; // the houses' numbers, and the title
  const across = innerWidth >= innerHeight ? innerWidth * 0.52 : innerWidth - 2 * 26,
    down = ((innerHeight - bar) * 0.86 - under) * (place.width / place.height);
  const width = Math.round(Math.max(place.width, Math.min(across, down)));
  const height = (width * place.height) / place.width;
  const left = Math.round((root.clientWidth - width) / 2),
    top = Math.round(bar + (innerHeight - bar - height - under) * 0.44);
  const set = (el: HTMLElement, values: Record<string, string | number>) =>
    Object.entries(values).forEach(([name, value]) => el.style.setProperty(name, String(value)));
  set(street, {
    '--w': width,
    left: `${left}px`,
    top: `${top}px`,
    '--x': `${place.left - left}px`,
    '--y': `${place.bottom - (top + height)}px`,
    '--small': (place.width / width).toFixed(4),
  });
  set(title, { '--title': `${top + height + 46}px` });
  screen.append(street);
  root.classList.add('told');

  const pictures = [...document.querySelectorAll<HTMLImageElement>('.door .pic')];
  const ready = Promise.allSettled(pictures.map((p) => p.decode()));
  const touched = new Promise((r) => {
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove'])
      addEventListener(type, r, { once: true, passive: true });
  });
  // the street is drawn and all is written in 2.4 s, and the rest is for reading it; pictures that are late get 1.5 s more
  const shown = 4350;
  Promise.race([touched, Promise.all([wait(shown), Promise.race([ready, wait(shown + 1500)])])])
    .then(() => {
      street.classList.remove('draws');
      root.classList.add('open');
      setTimeout(() => root.classList.remove('told'), 600); // by now the doors are open enough to be chosen from
      return wait(60).then(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)));
    })
    .then(() => {
      root.classList.remove('first', 'open');
      street.remove();
    });
}
