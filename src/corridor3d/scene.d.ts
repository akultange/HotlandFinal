// The corridor (scene.js): see its head for what it does.
export function start(
  canvas: HTMLCanvasElement,
  opts?: {
    small?: boolean;
    /** Resolves at a calm moment for the next step, a longer one before a heavy step (scripts/place.ts calm());
     *  without it, a task later. */
    calm?: (heavy?: boolean) => Promise<void>;
  },
): Promise<{
  /** Where the guest is along the corridor, 0..1. */
  set(v: number): void;
  run(on: boolean): void;
  resize(): void;
  dispose(): void;
}>;

/** The maps start() fetches first, for the door's seconds (scripts/warm.ts). */
export const maps: (small: boolean) => string[];
