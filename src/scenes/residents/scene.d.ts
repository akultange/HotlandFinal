// The artists' column, opened (scene.js): see its head for what it does.
export type Box = { left: number; top: number; width: number; height: number };
export function start(
  canvas: HTMLCanvasElement,
  opts: {
    artists: { src: string }[]; lit?: string; small?: boolean; still?: boolean;
    /** Resolves at a calm moment for the next step, a longer one before a heavy step (scripts/place.ts calm());
     *  without it, a task later. */
    calm?: (heavy?: boolean) => Promise<void>;
  },
): Promise<{
  set(s: { pos?: number; intro?: number; enter?: number; leave?: number; clear?: number; direct?: boolean }): void;
  run(on: boolean): void;
  resize(): void;
  render(now?: number): void;
  pick(x: number, y: number): number;
  front(): Box;
  dispose(): void;
}>;

/** The maps start() fetches first, for the door's seconds (scripts/warm.ts). */
export const maps: (small: boolean) => string[];
