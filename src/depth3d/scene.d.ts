// The artists stepping out of their portraits (scene.js): see its head for what it does.
export type Box = { left: number; top: number; width: number; height: number };
export function start(
  canvas: HTMLCanvasElement,
  opts: { artists: { src: string; mask?: string }[]; lit?: string; small?: boolean; still?: boolean },
): Promise<{
  set(s: { pos?: number; orbit?: number; intro?: number; enter?: number; leave?: number; clear?: number; mx?: number; my?: number }): void;
  run(on: boolean): void;
  resize(): void;
  render(now?: number): void;
  pick(x: number, y: number): number;
  box(): Box;
  dispose(): void;
}>;
