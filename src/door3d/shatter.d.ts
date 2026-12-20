/** The key's flight, shot 2 of the club's new loader: see shatter.js. prepare: the pieces made ready, drawn by the
 *  door scene's renderer; start: the first frame, the key's last frame as the page shows it (box: the scene's canvas on
 *  the screen; shown: the key's picture there); play: on into the black, then the door's turn; dispose: the renderer
 *  given back as it was. */
export const BLACK_AT: number;
export const END: number;
export function prepare(renderer: import('three').WebGLRenderer, o: { img: HTMLImageElement; age: HTMLElement | null }): Promise<{
  start(box: DOMRect, shown: DOMRect): void;
  play(o?: { onBlack?: () => void; onEnd?: () => void }): void;
  dispose(): void;
}>;
