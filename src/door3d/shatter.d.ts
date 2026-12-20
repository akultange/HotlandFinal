/** The key's flight, shot 2 of the club's new loader: see shatter.js. prepare: the shards made ready, drawn over the
 *  door's scene by its renderer (box: the door's canvas on the screen, whose middle the camera goes through); start:
 *  ready for the first frame, the key's last frame as the page shows it (shown: the key's picture there); frame: one
 *  frame t seconds after the press, k of the way to the picture's plane; end: when nothing is left to draw; dispose:
 *  the renderer given back as it was. */
export function prepare(renderer: import('three').WebGLRenderer, o: { img: HTMLImageElement; age: HTMLElement | null; box?: DOMRect }): Promise<{
  end: number;
  start(box: DOMRect, shown: DOMRect): void;
  frame(t: number, k: number): void;
  dispose(): void;
}>;
