// The 3D scenes' pace (2026-12-10, the speed audit, desktop: "web version sometimes feels buggy and heavy, I can even
// hear on my MSI how it goes turbo mode"). The rooms drew on the screen's refreshes: every one while anything moved,
// every other one at rest, as the haze and grain drift. On a 60 Hz screen that is 60 and 30 frames a second; on a
// laptop's 165 Hz screen, 165 and 82 for every room, and the door as many as the card could finish: the graphics card
// at work all the time someone was only reading. Now each scene asks for frames by the clock, the same on any screen:
//   pacer()  about `fps` frames a second, in step with the screen's refresh (a whole number of refreshes apart)
//   cardGuard()  a frame only once the card has finished the one before (the door's fence, now the rooms' too: drawn at
//            the screen's pace, frames piled up on a fast screen and the browser held the page still for up to a
//            quarter of a second while the card caught up)
// What a scene asks: about 75 a second while it moves (82 on a 165 Hz screen, 72 on 144, 60 on 120 and 60 Hz), 28 at
// rest (the films' own rate: 27.5 on 165 Hz, 30 on 60 Hz, as before there), the door 60 (55 on 165 Hz).

/** Whether a frame is due at `now` (the frame's own time, as requestAnimationFrame gives it) for about `fps` frames a
 *  second: due once a frame's span has passed since the last one drawn, less half a refresh, so frames fall a whole
 *  number of refreshes apart and keep an even step. */
export function pacer() {
  let last = -1e9, prev = 0, refresh = 1000 / 60;
  return (now: number, fps: number): boolean => {
    const d = now - prev;
    // (the screen's refresh, from the time between frames, smoothed; a long gap is a pause, not the screen)
    if (prev && d > 2 && d < 50) refresh += (d - refresh) * 0.1;
    prev = now;
    if (now - last < 1000 / fps - refresh / 2) return false;
    last = now;
    return true;
  };
}

/** A frame drawn only once the graphics card has finished the one before: a fence after each frame, looked at without
 *  waiting for it. ready() before drawing (false: skip this refresh), sent() after. */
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
