import type { Scene } from './scene';
/** The way in: from the drawn street, through the drawn door, into the club (walk.js). */
export type Walk = {
  /** Plays over `place` and ends on `still`, filling it. `onStart`: the scene is no longer needed. False when it could not be played. */
  go(place: HTMLElement, still: HTMLImageElement, options?: { ms?: number; onStart?: () => void }): Promise<boolean>;
  drop(): void;
};
export function prepare(scene: Scene, dpr: number): Promise<Walk | null>;
