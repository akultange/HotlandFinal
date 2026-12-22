// The 3D scenes' pace: no more pictures a second than a scene needs, whatever the screen's refresh rate (a laptop's
// 165 Hz screen would have it draw 165), and no new one before the graphics card has finished the last.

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

/** A frame drawn only once the graphics card has finished the one before: a fence after each frame, looked at
 *  without waiting for it. ready() before drawing (false: skip this refresh), sent() after. */
export function cardGuard(gl: WebGL2RenderingContext) {
  let fence: WebGLSync | null = null;
  return {
    ready(): boolean {
      if (!fence) return true;
      if (gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.UNSIGNALED) return false;
      gl.deleteSync(fence);
      fence = null;
      return true;
    },
    sent() {
      if (fence) gl.deleteSync(fence);
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    },
    dispose() {
      if (fence) gl.deleteSync(fence);
      fence = null;
    },
  };
}
