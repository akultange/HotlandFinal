// The artists' column, opened (scene.js): see its head for what it does.
export type Box = { left: number; top: number; width: number; height: number };
export function start(
  canvas: HTMLCanvasElement,
  opts: { artists: { src: string }[]; lit?: string; small?: boolean; still?: boolean },
): Promise<{
  set(s: { pos?: number; intro?: number; enter?: number; leave?: number; clear?: number; direct?: boolean }): void;
  run(on: boolean): void;
  resize(): void;
  render(now?: number): void;
  pick(x: number, y: number): number;
  front(): Box;
  dispose(): void;
}>;
