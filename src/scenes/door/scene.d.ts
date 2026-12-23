import type { WebGLRenderer } from 'three';
import type { Shatter } from './shatter';

/** The 18+ door in three dimensions: see scene.js. */
export type Door = {
  /** Its renderer, lent to the key's flight (shatter.js). */
  renderer: WebGLRenderer;
  /** The key's flight, one shot from the press: her picture breaks over the scene (overlay; box: the canvas on the
   *  screen; shown: her picture there), the door is drawn and made out from its joint. Resolves with the camera at its
   *  stand, still coming in. */
  build(o: { overlay: Shatter; box: DOMRect; shown: DOMRect }): Promise<void>;
  /** The door opens, the camera going on in; `shown` is called as this first shows. Resolves once there is nothing but the
   *  page. */
  open(shown: () => void): Promise<void>;
  stop(): void;
};
/** Whether its files are here, and when they are: what is left is its setting up. */
export const here: boolean;
export const files: Promise<void>;
/** The scene, built and warm; rejects where nothing is drawn, or too slowly to be worth it. */
export const ready: Promise<Door>;
