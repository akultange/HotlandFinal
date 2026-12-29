/** The home page's first screen, drawn in code (scene.js): the street in the rain, the man, the club's door. */
export type Scene = {
  /** Drawn and ready to begin; it is black until then. */
  ready: Promise<unknown>;
  /** The opening: lightning, the neon catching, the rain; then it runs by itself. `lit`: without the opening. */
  enter(lit?: boolean): Promise<unknown>;
  play(): void;
  pause(): void;
  /** The step towards the door: 0 at the top of the page, 1 once the first screen has left it. */
  setProgress(p: number): void;
  /** Its layers, for the walk through the door (walk.js). */
  layers(now?: boolean): unknown;
  destroy(): void;
};
/** `still`: only the picture, without motion. `seed`: the same chance every time. */
export function mount(place: HTMLElement, options?: { still?: boolean; seed?: number }): Scene;
