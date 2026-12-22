import type { WebGLRenderer } from 'three';
import type { Shatter } from './shatter';

/** The movement a film hands over: how fast it came nearer (a share of the distance a second) and moved across. */
export type Drift = { zoom?: number; x?: number; y?: number };

/** The 18+ door in three dimensions: see scene.js. */
export type Door = {
  /** Its renderer, lent to the key's flight (shatter.js). */
  renderer: WebGLRenderer;
  /** Comes alive from its picture's own moment. cut: framed as the flight's film ends; lean: follows the pointer; hold:
   *  one frame, held until open. */
  run(o?: { cut?: boolean; lean?: boolean; hold?: boolean }): void;
  /** The key's flight, one shot from the press: the picture breaks over the scene (overlay; box: the canvas on the
   *  screen; shown: the key's picture there), the door is drawn and made out from its joint. Resolves with the camera at
   *  its stand, still coming in. */
  build(o?: { overlay?: Shatter; box?: DOMRect; shown?: DOMRect }): Promise<void>;
  /** The camera's pace as the flight ends, for open's drift.zoom. */
  buildZoom: number;
  /** The door opens, carrying on the movement handed to it; `shown` is called as the scene first shows. Resolves once
   *  there is nothing but the page. */
  open(o?: { drift?: Drift; scale?: number; lag?: number; shown?: () => void }): Promise<void>;
  stop(): void;
};
/** The scene, built and warm; rejects where nothing is drawn, or too slowly to be worth it. */
export const ready: Promise<Door>;
