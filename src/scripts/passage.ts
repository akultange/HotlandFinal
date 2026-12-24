// From the first screen to a job's page and back, where the browser can carry a picture from one page to the next (view
// transitions between documents; styles/passage.css). The browser moves the box the picture stands in; what stands in the
// box is moved here. The page that is left writes down how its picture lay in its box, and the page that comes starts its
// own from there: one picture, and only the door round it opens.
const root = document.documentElement;
const KEPT = 'passage';

/** How a job's picture lies in its box: its corner, and how wide it is drawn. */
interface Lie {
  role: string;
  x: number;
  y: number;
  wide: number;
}
const roleOf = (box: HTMLElement) => box.closest<HTMLElement>('[data-role]')!.dataset.role!;
const lie = (box: HTMLElement): Lie => {
  const at = box.getBoundingClientRect(),
    picture = box.querySelector('.pic')!.getBoundingClientRect();
  return { role: roleOf(box), x: picture.left - at.left, y: picture.top - at.top, wide: picture.width };
};

const own = () => document.querySelector<HTMLElement>('.job-pic');
/** What moves of a door: all of it, or the picture alone where the name stands over it (styles/passage.css). */
const doors = (which = '') => {
  const picture = matchMedia('(min-aspect-ratio: 1/1)').matches ? ' .door-box' : '';
  return [...document.querySelectorAll<HTMLElement>(`.door${which}${picture}`)];
};
const door = (role: string) => doors(`[data-role="${role}"]`)[0];
const seen = (el: HTMLElement) => {
  const { top, bottom } = el.getBoundingClientRect();
  return bottom > 0 && top < innerHeight;
};

/** On a job's page one picture is carried at a time: the page's own, or a door's at its foot. */
function carry(box: HTMLElement | null) {
  const page = own();
  if (!page) return;
  for (const el of [page, ...doors()]) el.style.viewTransitionName = el === box ? `role-${roleOf(el)}` : 'none';
}

addEventListener('pageswap', (e) => {
  const url = e.viewTransition && e.activation?.entry?.url;
  if (!url) return;
  // the door that was chosen, where it is in sight; or the page's own picture
  const next = door(new URL(url).pathname.split('/').at(-2)!);
  const box = next && seen(next) ? next : own();
  carry(box);
  try {
    if (box) sessionStorage.setItem(KEPT, JSON.stringify(lie(box)));
    else sessionStorage.removeItem(KEPT);
  } catch {
    /* storage closed to the page: the box alone is moved */
  }
});

addEventListener('pagereveal', (e) => {
  const passage = e.viewTransition;
  if (!passage) return;
  // a page gone back to and loaded afresh is still on its way to where it was read: it simply opens there
  if (own() && root.classList.contains('again')) {
    passage.ready.catch(() => {});
    return passage.skipTransition();
  }
  root.classList.add('came');
  let from: Lie | null = null;
  try {
    from = JSON.parse(sessionStorage.getItem(KEPT) || 'null');
  } catch {
    /* as above */
  }
  const page = own();
  const back = from && door(from.role);
  const box = page && roleOf(page) === from?.role ? page : back && (!page || seen(back)) ? back : null;
  carry(box ?? page);
  if (!from || !box) return;
  box.style.setProperty('view-transition-class', 'door carried');
  const to = lie(box);
  // two boxes with one picture in them, the page's own and the door: all the way from one to the other each lies as the
  // other does, so that the eye sees one
  const opens = box === page;
  const [large, small] = opens ? [to, from] : [from, to];
  const k = small.wide / large.wide;
  const move = (x: number, y: number, scale: number) => `translate(${x}px, ${y}px) scale(${scale})`;
  const shut = move(small.x - large.x * k, small.y - large.y * k, k);
  const open = move(large.x - small.x / k, large.y - small.y / k, 1 / k);
  passage.ready.then(
    () => {
      const part = (name: string) => `::view-transition-${name}(role-${to.role})`;
      // at the box's own pace, as the stylesheet gives it
      const { animationDuration, animationTimingFunction: easing } = getComputedStyle(root, part('group'));
      const run = (name: string, frames: PropertyIndexedKeyframes) =>
        root.animate(frames, {
          duration: parseFloat(animationDuration) * 1000,
          easing,
          fill: 'both',
          pseudoElement: part(name),
        });
      const played = [
        run(opens ? 'new' : 'old', { transform: opens ? [shut, 'none'] : ['none', shut] }),
        run(opens ? 'old' : 'new', { transform: opens ? ['none', open] : [open, 'none'] }),
      ];
      passage.finished.finally(() => {
        for (const animation of played) animation.cancel();
        box.style.removeProperty('view-transition-class');
      });
    },
    () => {
      /* the browser gave the passage up: the page is simply there */
    },
  );
});
