// The preloader (components/Preloader.astro): it goes by itself, and leads into the page.
//   She holds the key for a moment and lets it go: the chain runs out from between her lips, catches it, and it swings (pendulum.ts). The
//   picture draws back meanwhile, until the key hangs whole. Under it her lipstick is drawn across, as far as the page is ready. When the
//   stroke is whole the key stops, its ring opens on the page, and the picture grows about the ring until one is through.
//   All of it is transforms, worked out ahead and handed to the browser whole, so the page's own work behind can't hold it up.
//   A press, a key or a turn of the wheel leads in at once.
// It stands once a visit, and not for a guest who has asked for less motion (inline/head.ts). The 18+ question comes after it (age.ts).
import { THROUGH, behindDoor, setUp, whenSet } from './door';
import { fetchFirst } from './first';
import { type Pose, ahead } from './pendulum';

const root = document.documentElement;
const loader = document.getElementById('loader');
if (loader && root.classList.contains('loading')) play(loader);

function play(loader: HTMLElement) {
  /** How long she holds the key; how long the stroke takes with the page ready; how long the page is waited for, at the most. */
  const HOLD = 520;
  const STROKE = 1750;
  const MOST = 7000;

  const find = <T extends Element = HTMLElement>(sel: string) => loader.querySelector<T>(sel)!;
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const picture = find('.gk');
  const face = find('.gk-face');
  const line = find('.gk-line');
  const low = find('.gk-low');
  const arm = find('.gk-arm');
  const hang = find('.gk-hang');
  const eye = find('.gk-eye');
  const art = find<HTMLImageElement>('.gk-art');
  const near = find<HTMLCanvasElement>('.gk-near');
  /** What listens while it stands. */
  const standing = new AbortController();
  /** On the way through the ring. */
  let going = false;

  const loaded = new Promise<void>((r) => {
    if (document.readyState === 'complete') r();
    else addEventListener('load', () => r(), { once: true });
  });
  /** The page is drawn behind it (preloader.css) once it is set up; the head's own picture is waited for too. */
  const ready = loaded.then(whenSet).then(async () => {
    root.classList.add('page-set');
    const head = document.querySelector<HTMLImageElement>('main .ptitle.has-art .ptitle-art img');
    await head?.decode().catch(() => {});
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  void arrive();

  async function arrive() {
    // opened in a tab behind the others, she waits to be seen
    if (document.hidden) await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true }));
    await Promise.all([...loader.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
    // the line is the picture's first; the page's own are asked for now
    root.classList.add('page-go');
    fetchFirst('page');
    const hurry = { signal: standing.signal, passive: true };
    loader.addEventListener('pointerdown', through, hurry);
    addEventListener('wheel', through, hurry);
    addEventListener('keydown', (e) => e.key !== 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey && through(), hurry);
    const drawn = lipstick(0.8, STROKE);
    await wait(HOLD);
    if (going) return;
    letGo();
    behindDoor();
    await drawn;
    if (going) return;
    void lipstick(0.95, MOST, 'cubic-bezier(0.1, 0.6, 0.3, 1)'); // slower and slower, while the page is still on its way
    await Promise.race([ready, wait(MOST)]);
    if (going) return;
    await lipstick(1, 300);
    through();
  }

  /* ---------- Her lipstick ----------
     The strip that shows it moves to the right and the stroke in it as far to the left: it stands still, and is drawn. */
  const strip = find('.gk-lip-in');
  const stroke = find('.gk-lip-in > i');
  let strokes: Animation[] = [];
  let from = 0;
  let to = 0;
  async function lipstick(next: number, duration: number, easing = 'cubic-bezier(0.35, 0, 0.6, 1)') {
    from += (to - from) * (strokes[0]?.effect?.getComputedTiming().progress ?? 0);
    to = next;
    strokes.forEach((run) => run.cancel());
    const time = { duration, easing, fill: 'both' } as const;
    const at = (part: number) => `translateX(${((part - 1) * 100).toFixed(2)}%)`;
    const back = (part: number) => `translateX(${((1 - part) * 100).toFixed(2)}%)`;
    strokes = [
      strip.animate({ transform: [at(from), at(to)] }, time),
      stroke.animate({ transform: [back(from), back(to)] }, time),
    ];
    await strokes[0].finished.catch(() => {});
  }

  /* ---------- The key on its chain ----------
     Its next six seconds at a time, a film of three parts: how high it is, the chain's lean, the key's own. */
  const RATE = 60;
  const STILL: Pose = { y: 0, vy: 0, a: 0, va: 0, b: 0, vb: 0 };
  let poses: Pose[] = [];
  let film: Animation[] = [];
  /** A point of the drawing, in pixels. */
  const unit = () => parseFloat(getComputedStyle(line).width) / 800;

  /** The next film: from now, or from the moment on the page's clock at which the one before it leaves off. */
  function roll(next: Pose[], since?: number) {
    const u = unit();
    const time = { duration: ((next.length - 1) / RATE) * 1000, fill: 'both' } as const;
    const before = film;
    poses = next;
    film = [
      low.animate({ transform: next.map((p) => `translateY(${(p.y * u).toFixed(2)}px)`) }, time),
      arm.animate({ transform: next.map((p) => `rotate(${p.a.toFixed(3)}deg)`) }, time),
      hang.animate({ transform: next.map((p) => `rotate(${p.b.toFixed(3)}deg)`) }, time),
    ];
    if (since !== undefined) for (const part of film) part.startTime = since;
    before.forEach((part) => part.cancel());
    film[0].onfinish = () => goOn(poses.length - 1);
  }
  /** From the film's pose at `i`: where it is now, if not told. */
  function goOn(at?: number) {
    if (going || !film.length) return;
    const i = at ?? Math.floor((Number(film[0].currentTime) / 1000) * RATE);
    const since = film[0].startTime;
    roll(
      ahead(poses[Math.min(i, poses.length - 1)], 6, RATE),
      since === null ? undefined : Number(since) + (i / RATE) * 1000,
    );
  }
  addEventListener('resize', () => goOn(), { signal: standing.signal });

  /** She lets it go. */
  function letGo() {
    const close = unit();
    picture.classList.add('is-down');
    const u = unit();
    const drop = Number(getComputedStyle(picture).getPropertyValue('--drop'));
    // it slips a little first, and holds; then it falls
    const slip = Array.from({ length: 14 }, (_, i) => ({ ...STILL, y: 14 * Math.min(1, i / 5) ** 0.6 - drop }));
    const fall = [...slip, ...ahead({ ...STILL, y: 14 - drop }, 6, RATE)];
    const caught = (fall.findIndex((p) => p.y >= 0) / RATE) * 1000;
    roll(fall);
    find('.gk-view').animate(
      { transform: [`scale(${close / u})`, 'scale(1)'] },
      { duration: 860, delay: 340, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'backwards' },
    );
    // the jerk goes through her face
    face.animate(
      [
        { transform: 'translateY(0)' },
        { transform: `translateY(${6 * u}px)`, offset: 0.3 },
        { transform: 'translateY(0)' },
      ],
      { duration: 280, delay: caught },
    );
  }

  /* ---------- Through the ring ---------- */
  /** The page begins: its entrance, and all that has waited for it (door.ts). */
  function begin() {
    root.classList.add('page-set', 'page-on', 'page-new');
    dispatchEvent(new Event('hotland:open'));
  }
  function end() {
    root.classList.remove('loading');
    for (const run of loader.getAnimations({ subtree: true })) run.cancel();
    near.width = 0;
  }

  /** The ring once more, on a canvas: drawn once at the size it has near the lens, where the picture itself would be soft. */
  function drawNear() {
    if (near.dataset.drawn) return;
    near.dataset.drawn = '';
    const side = Math.min(innerWidth, innerHeight) < 600 ? 1536 : 2048;
    const k = side / 300;
    near.width = near.height = side;
    near.getContext('2d')?.drawImage(art, -4 * k, -48 * k, 304 * k, 712 * k);
  }
  setUp(drawNear);

  function through() {
    if (going) return;
    going = true;
    standing.abort();
    for (const run of loader.getAnimations({ subtree: true })) run.pause();
    const box = loader.getBoundingClientRect();
    const ring = eye.getBoundingClientRect();
    const r = line.getBoundingClientRect().width / 800;
    const x = ring.left + ring.width / 2 - box.left;
    const y = ring.top + ring.height / 2 - box.top;
    for (const [name, px] of Object.entries({ '--x': x, '--y': y, '--r': r }))
      loader.style.setProperty(name, `${px}px`);
    // hurried on while the ring is still before her face: that opens too
    const her = face.getBoundingClientRect();
    face.style.setProperty('--ring-x', String((x + box.left - her.left) / r));
    face.style.setProperty('--ring-y', String((y + box.top - her.top) / r));
    face.classList.toggle('is-cut', y < her.bottom + 107 * r);
    loader.classList.add('out');
    drawNear();
    // until the opening has passed the screen's far corner
    const far = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) / (78 * r);
    const time = { duration: THROUGH, fill: 'both' } as const;
    const steps = Array.from({ length: 61 }, (_, i) => far ** ((i / 60) ** 1.7));
    const flight = picture.animate({ transform: steps.map((s) => `scale(${s.toFixed(4)})`) }, time);
    // what lies beyond the ring: the first screen's scene (Hero.astro), or the head of any other page (PageTitle.astro)
    const scene = document.querySelector<HTMLElement>('[data-hero-scene]');
    const beyond = scene ?? document.querySelector<HTMLElement>('main .ptitle.has-art');
    if (beyond) approach(beyond, x + box.left, y + box.top, 78 * r, steps, time.duration);
    const three = Math.min(0.9, (Math.log(3) / Math.log(far)) ** (1 / 1.7));
    near.animate([{ opacity: 0 }, { opacity: 0, offset: three }, { opacity: 1, offset: three }, { opacity: 1 }], time);
    // the page begins once the flight is under way, so that its work comes after the first step
    requestAnimationFrame(() => setTimeout(begin));
    flight.finished.then(end, end);
    setTimeout(end, THROUGH + 750);
  }

  /** What lies beyond the ring is far off, and comes nearer more slowly. As the ring opens on it (at x, y, so wide from its middle) it is small,
   *  with its picture in the middle: on the first screen the man and the club's red door. It has its place and its size, near enough, by the
   *  time the opening reaches the first of its edges. */
  function approach(it: HTMLElement, x: number, y: number, wide: number, steps: number[], duration: number) {
    const { left, top, width, height } = it.getBoundingClientRect();
    const middle = (of: DOMRect) => [
      of.left + of.width / 2 - left - width / 2,
      of.top + of.height / 2 - top - height / 2,
    ];
    // all from its own middle
    const ringX = x - left - width / 2;
    const ringY = y - top - height / 2;
    const art = it.querySelector('.ptitle-art');
    const [firstX, firstY] = art ? middle(art.getBoundingClientRect()) : [0.06 * width, -0.27 * height];
    const reach = Math.min(width / 2 - Math.abs(ringX), height / 2 - Math.abs(ringY)) / wide;
    // the page has been opened further down
    if (reach < 2) return;
    const small = 0.22;
    const size = (s: number) => {
      const k = small * s ** (Math.log(1.5 / small) / Math.log(reach));
      return k / (1 + k ** 4) ** 0.25;
    };
    const last = size(steps[steps.length - 1]);
    const poses = steps.map((s) => {
      const k = size(s) / last;
      const along = Math.max(0, (k - small) / (1 - small)) ** 2.2;
      const tx = ringX - k * (firstX + (ringX - firstX) * along);
      const ty = ringY - k * (firstY + (ringY - firstY) * along);
      return `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${k.toFixed(4)})`;
    });
    it.animate({ transform: poses }, { duration });
  }
}
