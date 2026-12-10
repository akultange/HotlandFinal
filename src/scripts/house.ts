import { follow, pageY } from './place';
/* ---------- The house lights (global.css, «The house lights») ----------
   The page's dark rooms never meet the concrete in a line (2026-12-01, Gio, of a room's foot fading into the wall:
   "we hate this kind of going from section to section, do something else"). Each room says it is one (data-room:
   the hero's film, the gallery's lantern, the artists' column, the dressing room, the gallery page's walk, the
   footer's night). Behind the page, over the wall, this lays:
     its dark    where the room stands, reaching out over the wall above and below it and dying away there, so the
                 light on the concrete falls off toward a room as light does toward a doorway (--sp: how far)
     the house   the whole wall going down to the rooms' black as they take the screen, as the house lights go down
                 for the show, and coming up again as they leave (--down: 0 lit to 1 dark)
   So a room's edge is always black on black, and between rooms the concrete comes up in its own light.
   The darks lie on the page itself (a strip of the page's own length, .house-rooms) and go with it, so nothing is
   written for them as the page moves; the house's darkness is the one thing that follows the page, never the clock,
   written from the frame's own scroll (scripts/place.ts) and only when it changes. (Until 2026-12-10 each room's
   dark was a layer of its own in the fixed house, moved by script on every scrolled frame: eleven on the home page.
   Luka took them onto the page on 2026-12-09, from the test on his iPhone 17 Pro, where that alone was enough to
   stop Safari 26 killing the home page on a hard flick; taken back here on 2026-12-10.) A room is left out
   while it says so (--room: off, as the gallery page's photographs do when they lie flat on the wall). Without the
   script the rooms keep their own soft edges (each room's mask) and the wall stays lit. */

const house = document.querySelector<HTMLElement>('[data-house]');
const rooms = Array.from(document.querySelectorAll<HTMLElement>('[data-room]'));

if (house && rooms.length) {
  document.documentElement.classList.add('house-on');
  const strip = document.createElement('div');
  strip.className = 'house-rooms';
  strip.setAttribute('aria-hidden', 'true');
  house.after(strip);
  const shades = rooms.map(() => {
    const s = document.createElement('i');
    s.className = 'house-room';
    s.hidden = true;
    return strip.appendChild(s);
  });
  const top: number[] = [];
  const end: number[] = [];
  let vh = 1;
  let down = '';

  const draw = (y: number) => {
    let cover = 0;
    for (let i = 0; i < rooms.length; i++) {
      if (!(end[i] > top[i])) continue;
      cover += Math.max(0, Math.min(end[i], y + vh) - Math.max(top[i], y)) / vh;
    }
    // down from a tenth of the screen in rooms to a little over half: by the time a room's edge is near the middle
    // of the screen, the wall round it is the room's own black
    const t = Math.min(1, Math.max(0, (cover - 0.1) / 0.45));
    const d = (t * t * (3 - 2 * t)).toFixed(3);
    if (d !== down) { down = d; house.style.setProperty('--down', d); }
  };
  follow(draw);
  const measure = () => {
    vh = innerHeight || 1;
    const sp = Math.round(Math.min(320, Math.max(160, vh * 0.3)));
    strip.style.setProperty('--sp', `${sp}px`);
    const y = scrollY;
    // (the strip is as long as the page, and must not make it longer: the page's own length is read without it)
    strip.style.height = '0px';
    const length = document.documentElement.scrollHeight;
    rooms.forEach((r, i) => {
      const b = r.getBoundingClientRect();
      const on = b.height > 0 && getComputedStyle(r).getPropertyValue('--room').trim() !== 'off';
      top[i] = b.top + y;
      end[i] = on ? b.bottom + y : top[i];
      shades[i].hidden = !on;
      if (on) {
        shades[i].style.top = `${(top[i] - sp).toFixed(1)}px`;
        shades[i].style.height = `${Math.round(b.height + 2 * sp)}px`;
      }
    });
    strip.style.height = `${length}px`;
    draw(pageY());
  };
  let pending = false;
  const remeasure = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; measure(); });
  };

  measure();
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  // (rooms move when anything above them changes height: pictures arriving, a take switched, the 3D taking its room)
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
}
