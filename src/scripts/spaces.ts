/* Интерьер and Караоке (InteriorPage.astro, KaraokePage.astro; styles/spaces.css).
   - The night as it is now ([data-sp-live]): what comes next in the club by Moscow's clock, or how long the room is open
     yet, from the club's own hours; said again each minute.
   - Entrances ([data-rise]): a part's heading, then its words, then its pictures, rising into place as the part comes
     into view (the first screen as soon as the page is free: after the 18+ question where it shows).
   - The walk (Интерьер, [data-route]): the red line of light down the wall, lit as far as the screen's lower third as
     the page goes down; each room ([data-st]) lit once the line has reached it, dark again above it when going back up.
     Elsewhere ([data-st] outside a walk: Караоке) a part is lit as it comes into view.
   - The song (Караоке, [data-song]): the screen held while the words light, word by word (Chinese phrase by phrase), each
     filling from its left as the page goes down, a point of light over the one being sung.
   - The keyed films ([data-film-cut]): a picture's film with its black keyed out plays while on screen, where the
     browser shows a film's transparency.
   With less motion asked for (html without .motion) everything stands lit and in place. If anything here fails, the
   same. */
import { seeThrough } from './seethrough';
import { crack } from './crack';

const msk = () => new Date(Date.now() + 3 * 3600e3); // Moscow is UTC+3 all year
const mins = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** What the line says now: the night's state by Moscow's clock and the club's hours (Monday first). */
function liveLine(el: HTMLElement) {
  const hours: { open: string; close: string }[] = JSON.parse(el.dataset.hours || '[]');
  const [s1, s2] = JSON.parse(el.dataset.shows || '[]') as string[];
  const say: Record<string, string> = JSON.parse(el.dataset.say || '{}');
  if (hours.length !== 7 || !say.closed) return;
  const d = msk();
  const day = (d.getUTCDay() + 6) % 7;
  const m = d.getUTCHours() * 60 + d.getUTCMinutes();
  const prev = hours[(day + 6) % 7];
  const tonight = hours[day];
  // in the night that began yesterday (before its morning close), in tonight's, or between the two
  let night: { open: string; close: string } | null = null;
  let t = m; // minutes since the night's evening began counting at midnight before it
  if (mins(prev.close) < mins(prev.open) && m < mins(prev.close)) { night = prev; t = m + 1440; }
  else if (m >= mins(tonight.open)) night = tonight;
  const now = hhmm(m);
  const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  let text: string;
  if (!night) text = fill(say.closed, { now, open: tonight.open });
  else {
    const close = mins(night.close) + (mins(night.close) < mins(night.open) ? 1440 : 0);
    if (el.dataset.spLive === 'close') {
      const left = Math.max(0, close - t);
      const h = Math.floor(left / 60), mm = left % 60;
      const parts = [h ? fill(say.h, { h: String(h) }) : '', mm || !h ? fill(say.m, { m: String(mm) }) : ''].filter(Boolean);
      text = fill(say.open, { now, close: night.close, left: parts.join('\u00a0') });
    } else {
      const a = s1 ? mins(s1) + (mins(s1) < mins(night.open) ? 1440 : 0) : Infinity;
      const b = s2 ? mins(s2) + (mins(s2) < mins(night.open) ? 1440 : 0) : Infinity;
      text = t < a ? fill(say.doors, { now, s1 }) : t < b ? fill(say.between, { now, s2 }) : fill(say.late, { now, close: night.close });
    }
  }
  const span = el.querySelector('span');
  if (span && span.textContent !== text) span.textContent = text;
  el.classList.add('is-now');
}

function lives(root: HTMLElement) {
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-sp-live]'));
  if (!els.length) return;
  const all = () => els.forEach(liveLine);
  all();
  setInterval(all, 30e3);
}

/** After the 18+ question, or at once where it was answered before or doesn't show. */
function afterGate(fn: () => void) {
  const html = document.documentElement;
  const gate = document.getElementById('gate');
  if (!gate || html.classList.contains('age-ok') || gate.classList.contains('out')) fn();
  else addEventListener('hotland:gate', fn, { once: true });
}

/** Entrances: each part's [data-rise] in their order on the page, one after another as the part comes into view. */
function rises(root: HTMLElement) {
  const parts = Array.from(root.querySelectorAll<HTMLElement>('[data-sp-hero], [data-st], .spk-song, .sp-close'));
  const loose = Array.from(root.querySelectorAll<HTMLElement>('[data-rise]')).filter((el) => !parts.some((p) => p.contains(el)));
  parts.forEach((p) => p.querySelectorAll<HTMLElement>('[data-rise]').forEach((el, i) => el.style.setProperty('--i', String(Math.min(i, 6)))));
  const up = (p: Element) => p.querySelectorAll<HTMLElement>('[data-rise]').forEach((el) => el.classList.add('is-up'));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    if ((e.target as HTMLElement).matches('[data-rise]')) e.target.classList.add('is-up');
    else up(e.target);
  }), { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
  afterGate(() => {
    parts.forEach((p) => io.observe(p));
    loose.forEach((el) => io.observe(el));
  });
}

/** The walk: the line lit to the screen's lower third, each room lit once the line reaches it. */
function route(root: HTMLElement) {
  const walk = root.querySelector<HTMLElement>('[data-route]');
  if (!walk) return;
  const line = walk.querySelector<HTMLElement>('.spi-line');
  const rooms = Array.from(walk.querySelectorAll<HTMLElement>('[data-st]'));
  const marks = rooms.map((r) => r.querySelector<HTMLElement>('.spi-mark') || r);
  // the line as the stone's crack (scripts/crack.ts), laid out for the walk's height; with less motion asked for it
  // stands open its whole length
  const ck = line ? crack(line, marks.filter((m) => m.classList.contains('spi-mark'))) : null;
  const still = !document.documentElement.classList.contains('motion');
  let laid = false, raf = 0, lay = 0;
  let open = false;
  const draw = () => {
    raf = 0;
    if (!open || !line) return;
    const vh = innerHeight;
    const head = vh * 0.62;
    const box = line.getBoundingClientRect();
    const lit = Math.max(0, Math.min(box.height, head - box.top));
    line.style.setProperty('--lit', (box.height ? lit / box.height : 0).toFixed(4));
    marks.forEach((m, i) => rooms[i].classList.toggle('is-lit', m.getBoundingClientRect().top < head));
    if (laid) ck?.draw(still ? Infinity : lit);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const relay = () => { lay = 0; laid = !!ck?.layout(); ask(); };
  const askLay = () => { if (!lay) lay = requestAnimationFrame(relay); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  afterGate(() => {
    open = true; relay();
    // (again when the walk's height changes: the faces arriving, the window resized)
    if (ck && 'ResizeObserver' in window) new ResizeObserver(askLay).observe(walk);
    document.fonts?.ready.then(askLay);
  });
}

/** Lit as it comes into view: a part outside the walk (Караоке's prints). */
function lights(root: HTMLElement) {
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-st]')).filter((el) => !el.closest('[data-route]'));
  if (!els.length) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-lit'); io.unobserve(e.target); }
  }), { threshold: 0.3 });
  afterGate(() => els.forEach((el) => io.observe(el)));
}

/** The song: the words lit one after another as the page goes down through the held screen. */
function song(root: HTMLElement) {
  const sec = root.querySelector<HTMLElement>('[data-song]');
  if (!sec) return;
  const words = Array.from(sec.querySelectorAll<HTMLElement>('.w'));
  const ball = sec.querySelector<HTMLElement>('.spk-ball');
  const box = sec.querySelector<HTMLElement>('.spk-song-in');
  const stage = sec.querySelector<HTMLElement>('.spk-song-stage');
  if (!words.length || !box) return;
  // each word's share of the song, by its length (a long word takes longer to sing)
  const len = words.map((w) => Math.max(2, (w.dataset.w || '').length));
  const total = len.reduce((a, b) => a + b, 0);
  const starts = len.reduce<number[]>((a, _, i) => (a.push(i ? a[i - 1] + len[i - 1] / total : 0), a), []);
  let raf = 0;
  const draw = () => {
    raf = 0;
    const r = sec.getBoundingClientRect();
    const run = r.height - innerHeight;
    // (held, on a computer: the song begins as its screen settles and ends a little before the screen lets go. Not
    // held, on a phone since the review call of 15 December: its words light as they pass up the screen, from four
    // fifths of the way down until the last line is two fifths down)
    const held = stage ? getComputedStyle(stage).position === 'sticky' : true;
    let p: number;
    if (held) p = run > 0 ? Math.max(0, Math.min(1, (-r.top) / (run * 0.86))) : 1;
    else {
      const t = box.getBoundingClientRect();
      p = Math.max(0, Math.min(1, (innerHeight * 0.8 - t.top) / (innerHeight * 0.4 + t.height)));
    }
    let cur = -1;
    words.forEach((w, i) => {
      const f = Math.max(0, Math.min(1, (p - starts[i]) / (len[i] / total)));
      w.style.setProperty('--f', `${(f * 100).toFixed(1)}%`);
      if (f > 0 && f < 1) cur = i;
      else if (f >= 1 && i === words.length - 1 && p < 1) cur = i;
    });
    if (ball) {
      if (cur < 0) { ball.classList.remove('is-on'); return; }
      const w = words[cur];
      const f = parseFloat(w.style.getPropertyValue('--f')) / 100;
      const b = box.getBoundingClientRect();
      const wr = w.getBoundingClientRect();
      ball.style.setProperty('--bx', `${(wr.left - b.left + f * wr.width).toFixed(1)}px`);
      ball.style.setProperty('--by', `${(wr.top - b.top - Math.min(26, wr.height * 0.22)).toFixed(1)}px`);
      ball.classList.add('is-on');
    }
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  afterGate(ask);
}

// The keyed films (data-film-cut: VP9 with alpha, tools/brand/cutposter.py; 2026-12-14). Where the browser shows a
// film's transparency, a picture's film plays while the picture is on screen, the photograph going as the film comes
// (.looping), so the figure is never seen twice; elsewhere, and for less motion, the keyed photograph stays, still.
function cutFilms(root: HTMLElement) {
  const films = [...root.querySelectorAll<HTMLVideoElement>('video[data-film-cut]')];
  if (!films.length) return;
  if (!seeThrough || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    films.forEach((v) => v.remove());
    return;
  }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    const frame = e.target as HTMLElement;
    const v = frame.querySelector<HTMLVideoElement>('video[data-film-cut]');
    if (!v) return;
    if (e.isIntersecting) {
      if (!v.getAttribute('src')) v.src = v.dataset.filmCut!;
      v.play().then(() => frame.classList.add('looping')).catch(() => {});
    } else {
      frame.classList.remove('looping');
      v.pause();
    }
  }), { threshold: 0.3 });
  films.forEach((v) => io.observe(v.parentElement!));
}

export function spaces() {
  const root = document.querySelector<HTMLElement>('[data-sp]');
  if (!root) return;
  try { lives(root); } catch (err) { console.error(err); }
  try { cutFilms(root); } catch (err) { console.error(err); }
  const html = document.documentElement;
  if (!html.classList.contains('motion') || matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('is-still'); return; }
  try {
    rises(root);
    route(root);
    lights(root);
    song(root);
    root.classList.add('is-live');
  } catch (err) {
    root.classList.add('is-still');
    console.error(err);
  }
}
