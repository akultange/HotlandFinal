/** The 18+ door as a place: see scene.js. run: comes alive, from the poster's own moment (for the key's flight: framed as
 *  the film's last frame, not leaning with the pointer, one frame drawn and held until open); open: the door opens,
 *  carrying on the film's movement where it hands over (resolves once the picture has gone); stop: takes it away. */
export type Drift = { zoom?: number; x?: number; y?: number };
export const ready: Promise<{
  run(o?: { cut?: boolean; lean?: boolean; hold?: boolean }): void;
  open(o?: { drift?: Drift; scale?: number; lag?: number; shown?: () => void }): Promise<void>;
  stop(): void;
}>;
