/** The 18+ door as a place: see scene.js. run: comes alive, from the poster's own moment (for the key's flight: framed as
 *  the film's last frame, not leaning with the pointer, one frame drawn and held until open); open: the door opens,
 *  carrying on the film's movement where it hands over (resolves once the picture has gone); stop: takes it away;
 *  renderer: its own, lent to the key's flight. */
export type Drift = { zoom?: number; x?: number; y?: number };
export const ready: Promise<{
  /** its renderer (the key's flight, drawn before the door comes alive: shatter.js; its exposure brings the door up) */
  renderer: import('three').WebGLRenderer;
  run(o?: { cut?: boolean; lean?: boolean; hold?: boolean }): void;
  /** the key's flight, one shot from the press: the picture breaking over the scene (overlay, shatter.js; box: the
   *  canvas on the screen; shown: the key's picture), the door drawn and made out from its joint; resolves with the
   *  camera at its stand, still coming in; open() carries on */
  build(o?: { overlay?: { end: number; start(box: DOMRect, shown: DOMRect): void; frame(t: number, k: number): void; dispose(): void }; box?: DOMRect; shown?: DOMRect }): Promise<void>;
  /** the camera's pace in, as the flight hands over, as a share of its distance a second (open's drift.zoom) */
  buildZoom: number;
  open(o?: { drift?: Drift; scale?: number; lag?: number; shown?: () => void }): Promise<void>;
  stop(): void;
}>;
