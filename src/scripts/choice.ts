// The first screen's opening (styles/doors.css, «The first time»). The club's street is drawn, what the club is comes with
// it, and then the doors open: once that has been seen and the pictures are there, or at once for whoever touches the page.
const root = document.documentElement;
const screen = document.querySelector<HTMLElement>('.choice');
const small = screen?.querySelector<HTMLElement>('.sky');
const title = screen?.querySelector<HTMLElement>('.choice-title');
if (root.classList.contains('first') && !root.classList.contains('open') && screen && small && title) {
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // a wide screen has room for the street as large as it is: it is drawn where it stands, and the words stay. On an upright
  // one it is drawn large in the middle, over the title, and goes up to its place as the doors open; until then there has to
  // be time to read
  const wide = matchMedia('(min-aspect-ratio: 1/1)').matches;
  const street = wide ? small : large(screen, small, title);
  const shown = wide ? 2300 : 4350;
  street.classList.add('draws');
  root.classList.add('told');

  const pictures = [...document.querySelectorAll<HTMLImageElement>('.door .pic')];
  const ready = Promise.allSettled(pictures.map((p) => p.decode()));
  const touched = new Promise((r) => {
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove'])
      addEventListener(type, () => r('touched'), { once: true, passive: true });
  });
  // pictures that are late get a second and a half more
  Promise.race([touched, Promise.all([wait(shown), Promise.race([ready, wait(shown + 1500)])])])
    .then((how) => {
      if (how === 'touched' || !wide) street.classList.remove('draws');
      root.classList.add('open');
      setTimeout(() => root.classList.remove('told'), 600); // by now the doors are open enough to be chosen from
      return wait(60).then(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)));
    })
    .then(() => {
      root.classList.remove('first', 'open');
      if (wide) street.classList.remove('draws');
      else street.remove();
    });
}

// somebody in the towers is always up: now and then a light goes out, and another comes on
const windows = [...(small?.querySelectorAll('.sky-lit path') ?? [])];
if (root.classList.contains('motion') && windows[0]?.checkVisibility?.()) {
  for (const w of windows) w.classList.toggle('out', Math.random() < 0.3);
  setInterval(() => {
    if (!document.hidden) windows[Math.floor(Math.random() * windows.length)].classList.toggle('out');
  }, 1300);
}

/** A street of its own for the upright screen, drawn at that size: one that is only shown larger is blurred in Safari. */
function large(screen: HTMLElement, small: HTMLElement, title: HTMLElement) {
  const street = small.cloneNode(true) as HTMLElement;
  street.querySelector('defs')?.remove();
  street.classList.add('sky-large');

  // the street and the title as one block, a little above the screen's middle
  const place = small.getBoundingClientRect(),
    bar = document.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0;
  const under = 46 + title.offsetHeight; // the houses' numbers, and the title
  const across = innerWidth - 2 * 26,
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
  return street;
}
