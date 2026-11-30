// The artists' column (scene.js): see its head for what it does.
export function start(
  canvas: HTMLCanvasElement,
  opts: { artists: { src: string; hot?: string; frame: unknown }[]; lit?: string; small?: boolean; still?: boolean },
): Promise<{
  set(s: { turn?: number; intro?: number; enter?: number; leave?: number; drift?: number }): void;
  run(on: boolean): void;
  resize(): void;
  render(now?: number): void;
  pick(x: number, y: number): boolean;
  front(): { left: number; top: number; width: number; height: number };
  hover(on: boolean): void;
  dispose(): void;
}>;
