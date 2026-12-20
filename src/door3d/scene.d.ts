/** The 18+ door as a place: see scene.js. run: comes alive, from the poster's own moment (for the key's flight: framed as
 *  the film's last frame, not leaning with the pointer, one frame drawn and held until open); open: the door opens,
 *  carrying on the film's movement where it hands over (resolves once the picture has gone); stop: takes it away;
 *  renderer: its own, lent to the key's flight. */
export type Drift = { zoom?: number; x?: number; y?: number };
export const ready: Promise<{
  /** its renderer (the key's flight, drawn before the door comes alive: shatter.js; its exposure brings the door up) */
  renderer: import('three').WebGLRenderer;
  run(o?: { cut?: boolean; lean?: boolean; hold?: boolean }): void;
  /** shot 3 of the key's flight: the door built in the black, then standing lit (resolves); open() carries on */
  build(): Promise<void>;
  /** the camera's speed in, as the build ends, as a share of its distance a second (open's drift.zoom) */
  buildZoom: number;
  open(o?: { drift?: Drift; scale?: number; lag?: number; shown?: () => void }): Promise<void>;
  stop(): void;
}>;
