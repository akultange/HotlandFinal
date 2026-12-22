// THE DOOR'S SECONDS. Now, while the question stands: first the hero's film, fetched whole (Hero.astro); then, room
// by room in the page's order, each 3D room's code and the pictures it will ask for first. The pictures go into the
// browser's cache only: nothing is decoded and nothing is set up behind the door, so the page holds no more memory
// than before. Each room adds its part when its own script runs (warmLater).

import { frugal } from './line';

type Job = {
  /** where the room stands on the page (its top, in px): the queue goes down the page */
  at: number;
  /** the room's code: imported (set up nothing; it only defines what the room will build) */
  mod?: () => Promise<unknown>;
  /** the pictures it will ask for first; may be worked out from its module once it is in */
  urls?: (mod: unknown) => string[];
};

const jobs: Job[] = [];
let running = false;
const done = new Set<string>();

/** For a room: what to bring in behind the door, in its turn. */
export function warmLater(job: Job) {
  jobs.push(job);
}

const frame = () => new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 30)));

/** One picture into the cache, read to its end and let go (the browser keeps it for the room). */
async function cache(url: string, open: () => boolean) {
  if (!url || done.has(url) || open()) return;
  done.add(url);
  try {
    const res = await fetch(url, { priority: 'low' } as RequestInit);
    const r = res.body?.getReader();
    if (r) for (;;) { const { done: end } = await r.read(); if (end) break; }
  } catch { /* the room will ask for it itself */ }
}

/** The rooms' code and first pictures, down the page, while `open()` stays false (the door not yet answered). */
export async function warmRooms(open: () => boolean) {
  if (running || frugal()) return;
  running = true;
  const order = [...jobs].sort((a, b) => a.at - b.at);
  for (const job of order) {
    if (open()) break;
    let mod: unknown = null;
    if (job.mod) {
      await frame();
      if (open()) break;
      try { mod = await job.mod(); } catch { /* it will fail again, and say so, when the room asks */ }
    }
    for (const url of job.urls?.(mod) ?? []) {
      if (open()) break;
      await cache(url, open);
    }
  }
  running = false;
}
