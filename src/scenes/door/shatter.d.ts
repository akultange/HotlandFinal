import type { WebGLRenderer } from 'three';

/** The key's picture breaking as porcelain: see shatter.js. */
export type Shatter = {
  /** Seconds after the press when nothing is left to draw. */
  end: number;
  /** Called once she is gone from the screen. */
  gone: (() => void) | null;
  /** Ready for the first frame: the picture as the page shows it. */
  start(box: DOMRect, shown: DOMRect): void;
  /** One frame, t seconds after the press, k of the way to the picture's plane. */
  frame(t: number, k: number): void;
  /** The renderer given back as it was. */
  dispose(): void;
};
/** Her pieces made ready, to be drawn over the door's scene by its renderer. */
export function prepare(
  renderer: WebGLRenderer,
  o: { img: HTMLImageElement; age: HTMLElement | null },
): Promise<Shatter>;
