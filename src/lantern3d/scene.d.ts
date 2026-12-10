// The gallery's lantern (scene.js): see its head for what it does.
export function start(
  canvas: HTMLCanvasElement,
  opts: {
    photos: { src: string }[]; small?: boolean; still?: boolean; onHover?: (i: number) => void;
    /** Resolves at a calm moment for the next step, a longer one before a heavy step (scripts/place.ts calm());
     *  without it, a task later. */
    calm?: (heavy?: boolean) => Promise<void>;
  },
): Promise<{
  set(s: { turn?: number; p?: number; vel?: number; enter?: number; leave?: number; mx?: number; my?: number }): void;
  run(on: boolean): void;
  resize(): void;
  render(now?: number): void;
  pick(x: number, y: number): number;
  point(x: number | null, y?: number): void;
  dispose(): void;
}>;

/** The maps start() fetches first, for the door's seconds (scripts/warm.ts). */
export const maps: (small: boolean) => string[];
