/** A place on the screen, in CSS px from the canvas's corner. */
export type Box = { left: number; top: number; width: number; height: number };

/** The residents' room: see scene.js. */
export type Room = {
  /** Where the visitor is: pos, along the row; enter, leave, how far into the room and out of it; intro, the first
   *  portrait's entrance; clear, how much of the width the words take; direct: at once, without easing. */
  set(s: { pos?: number; intro?: number; enter?: number; leave?: number; clear?: number; direct?: boolean }): void;
  /** Draws while on. */
  run(on: boolean): void;
  resize(): void;
  /** The portrait at a point of the canvas (0 to 1 across and down); -1 for none. */
  pick(x: number, y: number): number;
  /** Where the front portrait stands. */
  front(): Box;
  dispose(): void;
};
export function start(
  canvas: HTMLCanvasElement,
  opts: {
    artists: { src: string }[];
    lit?: string;
    small?: boolean;
    still?: boolean;
    /** Resolves at a calm moment for the next step, a longer one before a heavy step (scripts/place.ts, calm). */
    calm?: (heavy?: boolean) => Promise<void>;
  },
): Promise<Room>;

/** The maps start() fetches first, for the door's seconds (scripts/warm.ts). */
export const maps: (small: boolean) => string[];
