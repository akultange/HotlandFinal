// The 3D door's pace: no more pictures a second than it needs, whatever the screen's refresh rate (a laptop's 165 Hz screen
// would have it draw 165).

/** Whether a frame is due at `now` (the frame's own time, as requestAnimationFrame gives it) for about `fps`
 *  frames a second. */
export function pacer() {
  let last = -1e9,
    prev = 0,
    refresh = 1000 / 60;
  return (now: number, fps: number): boolean => {
    const d = now - prev;
    // the screen's refresh, from the time between frames, smoothed; a long gap is a pause, not the screen
    if (prev && d > 2 && d < 50) refresh += (d - refresh) * 0.1;
    prev = now;
    if (now - last < 1000 / fps - refresh / 2) return false;
    last = now;
    return true;
  };
}
