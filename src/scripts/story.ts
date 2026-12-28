// An artist's story, full screen (components/ArtistStory.astro, styles/artist-story.css). It opens out of the place between the halves of her
// column, her portrait moving from there to its own large one, and closes back into it. The keys, the arrows of the keyboard and a swipe turn
// to the next artist, and on an upright screen a tap does: on its left third back, elsewhere on. Esc, the cross, a pull down and, on a wide
// screen, a click on the black beside her close it.
import { modal } from './dialog';

export type Person = { name: string; role: string; lines: [string, string] };
type Section = {
  /** Her portrait in the section. */
  picture: (i: number) => HTMLImageElement;
  /** The place between the halves of the column, on the screen. */
  place: () => DOMRect;
  /** The column is set to stand on her. */
  turn: (i: number) => void;
};

const WIPE = 'cubic-bezier(.6,0,.2,1)';

/** A name, and the black copy that lies behind it (data-name: styles/residents.css). */
export function inscribe(el: HTMLElement, name: string) {
  el.textContent = name;
  el.parentElement!.dataset.name = name;
}

/** Returns open(i, by): the story of artist i, opened by a button, which has the focus again once it closes. */
export function story(dlg: HTMLDialogElement, people: Person[], section: Section) {
  const get = (s: string) => dlg.querySelector<HTMLElement>(`[data-story-${s}]`)!;
  const stage = get('stage');
  const words = get('words');
  const moving = document.documentElement.classList.contains('motion');
  const upright = matchMedia('(orientation: portrait)');
  dlg.addEventListener('cancel', home); // Esc: before the window's own way out begins
  const win = modal(dlg, { lock: 'story-lock', out: 'story-out' });
  const N = people.length;
  let at = 0;
  let asked = 0;
  let opener: HTMLElement | null = null;

  /** Her portrait, large: a copy of the section's own, with its face in the same place (styles/artist-story.css). */
  function sheet(i: number) {
    const el = document.createElement('div');
    el.className = 'story-sheet';
    const one = section.picture(i).closest('figure')!.cloneNode(true) as HTMLElement;
    one.classList.replace('res-one', 'story-one');
    const img = one.querySelector('img')!;
    img.loading = 'eager';
    img.sizes = upright.matches ? '166vw' : '68vw';
    el.append(one);
    return el;
  }
  function say(i: number) {
    const { name, role, lines } = people[i];
    dlg.setAttribute('aria-label', name);
    get('role').textContent = role;
    inscribe(get('name'), name);
    get('lines').replaceChildren(lines[0], document.createElement('br'), lines[1]);
  }

  /** The way between her place in the column and her place here, for her portrait. */
  function fly(back: boolean) {
    const one = stage.querySelector<HTMLElement>('.story-one');
    if (!moving || !one) return;
    const here = one.querySelector('img')!.getBoundingClientRect();
    const there = section.picture(at).getBoundingClientRect();
    if (!here.width || !there.width) return;
    const small = {
      transform: `translate(${there.left - here.left}px, ${there.top - here.top}px) scale(${there.width / here.width})`,
    };
    const large = { transform: 'none' };
    one.animate(back ? [large, small] : [small, large], { duration: back ? 360 : 520, easing: WIPE, fill: 'forwards' });
  }
  /** Where the window opens from and closes into: styles/artist-story.css. */
  function from() {
    const { top, right, bottom, left } = section.place();
    const { clientWidth: w, clientHeight: h } = document.documentElement;
    dlg.style.setProperty('--from', `${top}px ${w - right}px ${h - bottom}px ${left}px`);
  }

  function open(i: number, by: HTMLElement) {
    opener = by;
    at = i;
    from();
    say(i);
    stage.replaceChildren(sheet(i));
    win.open();
    dlg.focus({ preventScroll: true });
    fly(false);
    ahead();
  }
  /** Her column stands on her, and she goes back between its halves. */
  function home() {
    if (dlg.classList.contains('story-out')) return;
    asked++;
    section.turn(at);
    from();
    stage.replaceChildren(stage.lastElementChild!);
    fly(true);
  }
  function shut() {
    home();
    win.close();
  }
  dlg.addEventListener('close', () => {
    stage.replaceChildren();
    opener?.focus({ preventScroll: true });
  });

  /** The two beside her are asked for ahead. */
  function ahead() {
    for (const by of [1, -1]) sheet((at + by + N) % N);
  }
  /** The next one (1) or the one before (-1), wiped over her from the side she comes from. */
  async function go(by: 1 | -1) {
    at = (at + by + N) % N;
    const mine = ++asked;
    const next = sheet(at);
    await Promise.race([
      next
        .querySelector('img')!
        .decode()
        .catch(() => {}),
      new Promise((r) => setTimeout(r, 700)),
    ]);
    if (mine !== asked || !dlg.open) return;
    const under = [...stage.children];
    const clear = () => under.forEach((el) => el.remove());
    stage.append(next);
    say(at);
    if (moving) {
      const wipe = { duration: 420, easing: WIPE };
      const hidden = by > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      next.animate([{ clipPath: hidden }, { clipPath: 'inset(0)' }], wipe).finished.then(clear, clear);
      for (const line of words.children)
        line.animate([{ clipPath: 'inset(-20% 100% -20% -5%)' }, { clipPath: 'inset(-20% -5%)' }], wipe);
    } else clear();
    ahead();
  }

  get('close').addEventListener('click', shut);
  dlg.querySelectorAll<HTMLElement>('[data-story-way]').forEach((key) => {
    key.addEventListener('click', () => void go(key.dataset.storyWay === '1' ? 1 : -1));
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    e.stopPropagation();
    void go(e.key === 'ArrowRight' ? 1 : -1);
  });

  let x = 0;
  let y = 0;
  stage.addEventListener('pointerdown', (e) => {
    x = e.clientX;
    y = e.clientY;
  });
  stage.addEventListener('pointerup', (e) => {
    if (e.button) return;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) void go(dx < 0 ? 1 : -1);
    else if (dy > 90 && dy > Math.abs(dx) * 1.4) shut();
    else if (Math.hypot(dx, dy) > 10) return;
    else if (upright.matches) void go(e.clientX < innerWidth / 3 ? -1 : 1);
    else if (!(e.target instanceof HTMLImageElement)) shut();
  });
  return open;
}
