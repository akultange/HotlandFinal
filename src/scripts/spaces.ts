// Караоке's line about the night as it is now (SpaceLive.astro): how long the karaoke is open yet, or when it opens, and the small clock
// beside the words, both by Moscow's time.
const msk = () => new Date(Date.now() + 3 * 3600e3); // Moscow is UTC+3 all year
const mins = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fill = (words: string, v: Record<string, string>) => words.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

/** Says the line anew, by the club's hours (Monday first), and sets the hands. */
function tell(el: HTMLElement) {
  const hours: { open: string; close: string }[] = JSON.parse(el.dataset.hours!);
  const say: Record<string, string> = JSON.parse(el.dataset.say!);
  const now = msk();
  const day = (now.getUTCDay() + 6) % 7;
  const m = now.getUTCHours() * 60 + now.getUTCMinutes();
  const last = hours[(day + 6) % 7],
    tonight = hours[day];
  // in the night that began yesterday (before its morning close), in tonight's, or between the two
  const night =
    mins(last.close) < mins(last.open) && m < mins(last.close) ? last : m >= mins(tonight.open) ? tonight : null;
  let text = fill(say.closed, { now: hhmm(m), open: tonight.open });
  if (night) {
    const left = (mins(night.close) - m + 1440) % 1440,
      h = Math.floor(left / 60),
      rest = left % 60;
    const parts = [h ? fill(say.h, { h: String(h) }) : '', rest || !h ? fill(say.m, { m: String(rest) }) : ''].filter(
      Boolean,
    );
    text = fill(say.open, { now: hhmm(m), close: night.close, left: parts.join('\u00a0') });
  }
  const span = el.querySelector('span')!;
  if (span.textContent !== text) span.textContent = text;
  const clock = el.querySelector<SVGElement>('.sp-clock');
  clock?.style.setProperty('--h', `${(m % 720) / 2}deg`);
  clock?.style.setProperty('--m', `${(m % 60) * 6}deg`);
}

export function live() {
  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-sp-live]'));
  if (!all.length) return;
  const say = () => all.forEach(tell);
  say();
  setInterval(say, 30e3);
}
