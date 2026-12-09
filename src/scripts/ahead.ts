/* ---------- Fetched ahead ----------
   A 3D room sends pictures to the graphics card when it is set up: the gallery's eighteen frames, the artists'
   seven portraits and the stone of their column, the corridor's walls. On a first visit none of them is in the
   browser's cache yet, so the room that was ready in a third of a second on a second visit took seconds on the
   first, and the visitor reached it while its flat stand-in was still up (2026-12-09, Luka, in a private window:
   "on first load this 3D doesn't load fast enough, in second loads it's fine").

   So what a room will ask for is fetched ahead, into the cache and nowhere else: nothing is decoded, drawn or sent
   to the graphics card here, and the room is still set up when scripts/quiet.ts lets it be. Two at a time, at the
   browser's lowest priority, only once the page itself has loaded:
     ahead(urls)              as soon as that is so, the 18+ door shut or not (the room nearest the top: it is set
                              up behind the door, while the visitor reads it)
     ahead(urls, 'answered')  only once the door has been answered (the rooms farther down: a visitor who turns
                              back at the door has not paid for them)
   Not for a visitor who has asked their browser to save data, nor on a connection the browser calls 2G. */
const root = document.documentElement;
const todo: string[] = [];
const seen = new Set<string>();
const MOST = 2;
let going = 0;

const net = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
const sparing = !!net?.saveData || /(^|-)2g$/.test(net?.effectiveType ?? '');

function next() {
  while (going < MOST && todo.length) {
    const url = todo.shift()!;
    going++;
    // (read to its end: a body left unread is not kept)
    fetch(url, { priority: 'low' } as RequestInit)
      .then((r) => r.arrayBuffer())
      .catch(() => {})
      .finally(() => { going--; next(); });
  }
}

const loaded = new Promise<void>((res) => {
  if (document.readyState === 'complete') res();
  else addEventListener('load', () => res(), { once: true });
});
const doorUp = () => root.classList.contains('has-gate') && !root.classList.contains('age-ok') && !root.classList.contains('gate-out');
const answered = new Promise<void>((res) => {
  if (!doorUp()) res();
  else addEventListener('hotland:gate', () => res(), { once: true });
});

/** Have these files in the browser's cache before the part that needs them asks. */
export function ahead(urls: string[], when: 'loaded' | 'answered' = 'loaded') {
  if (sparing || !('fetch' in window)) return;
  Promise.all([loaded, when === 'answered' ? answered : null]).then(() => {
    // (a moment after, so whatever the load or the answer itself set going is out first)
    setTimeout(() => {
      for (const u of urls) if (u && !seen.has(u)) { seen.add(u); todo.push(u); }
      next();
    }, when === 'answered' ? 400 : 250);
  });
}
