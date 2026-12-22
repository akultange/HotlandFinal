// The door's seconds. While the question stands, once the hero's film is in (Hero.astro), the 3D rooms' code and the
// pictures they will ask for first are fetched, room by room down the page. They go into the browser's cache only:
// nothing is decoded and nothing is set up, so the page holds no more memory than before.
import { doorShut } from './door';
import { frugal } from './line';

type Job = {
  /** Where the room stands on the page (its top, in px): the queue goes down the page. */
  at: number;
  /** The room's code: imported, it only defines what the room will build. */
  mod?: () => Promise<unknown>;
  /** The pictures it will ask for first; may be worked out from its module once it is in. */
  urls?: (mod: unknown) => string[];
};

const jobs: Job[] = [];
const done = new Set<string>();
let begun = false, busy = false;

const quiet = () => new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 30)));

/** One picture into the cache: read to its end and let go. */
async function cache(url: string) {
  if (!url || done.has(url)) return;
  done.add(url);
  try {
    const reader = (await fetch(url, { priority: 'low' })).body?.getReader();
    while (reader && !(await reader.read()).done);
  } catch { /* the room will ask for it itself */ }
}

/** For a room: what to bring in behind the door, in its turn. */
export function warmLater(job: Job) {
  jobs.push(job);
  if (begun) void warmRooms();
}

/** The rooms' code and first pictures, down the page, for as long as the door stands. */
export async function warmRooms() {
  begun = true;
  if (busy || frugal()) return;
  busy = true;
  while (jobs.length && doorShut()) {
    const job = jobs.sort((a, b) => a.at - b.at).shift()!;
    await quiet();
    // a module that fails now will fail again, and say so, when the room asks for it
    const mod = doorShut() ? await job.mod?.().catch(() => null) : null;
    for (const url of job.urls?.(mod) ?? []) if (doorShut()) await cache(url);
  }
  busy = false;
}
