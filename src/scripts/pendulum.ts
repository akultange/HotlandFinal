// How the club's key drops on its chain, is caught and swings (preloader.ts), step by step: in points of the drawing, degrees and seconds.
export type Pose = {
  /** How far it is from where it hangs: above it (less than 0) while it drops and as it bounces. */
  y: number;
  vy: number;
  /** The chain's lean to one side. */
  a: number;
  va: number;
  /** The key's own lean, on the link that holds it. */
  b: number;
  vb: number;
};

const FALL = 3900;
/** The chain drawn tight: how hard it pulls back, and how much of the blow it takes. */
const PULL = 8100;
const TAKE = 66;
/** There and back in 2.6 seconds; the key by itself in 0.72. */
const SWING = (2 * Math.PI) / 2.6;
const WAG = (2 * Math.PI) / 0.72;
/** The swing it never loses, in degrees. */
export const CALM = 1.2;

function step(p: Pose, dt: number) {
  if (p.y || p.vy) {
    const slack = p.y < 0;
    p.vy += (FALL - (slack ? 0 : PULL * p.y + TAKE * p.vy)) * dt;
    p.y += p.vy * dt;
    if (slack && p.y >= 0) {
      // the chain's end: a jerk, and it sets the chain and the key swinging
      p.va += p.vy / 230;
      p.vb -= p.vy / 24;
    }
    if (p.y > 0 && p.y < 2 && Math.abs(p.vy) < 40) p.y = p.vy = 0;
  }
  const wide = Math.max(CALM / 2, Math.hypot(p.a, p.va / SWING));
  p.va -= (SWING * SWING * p.a + 0.45 * (1 - CALM / wide) * p.va) * dt;
  p.a += p.va * dt;
  p.vb -= (WAG * WAG * p.b + 1.5 * p.vb) * dt;
  p.b += p.vb * dt;
}

/** What follows from a pose for so many seconds, `rate` poses to each; the first is the pose itself. */
export function ahead(from: Pose, seconds: number, rate: number): Pose[] {
  const p = { ...from };
  const poses = [{ ...p }];
  for (let i = 0; i < seconds * rate; i++) {
    for (let k = 0; k < 8; k++) step(p, 1 / rate / 8);
    poses.push({ ...p });
  }
  return poses;
}
