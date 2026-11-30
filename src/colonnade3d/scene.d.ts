// The artists' colonnade (scene.js): see its head for what it does.
type Eyes = { x: number; y: number; face: number };
export type Box = { left: number; top: number; width: number; height: number; behind?: boolean };
export function start(
  canvas: HTMLCanvasElement,
  opts: { artists: { src: string; hot?: string; eyes?: [Eyes, Eyes?] }[]; lit?: string; small?: boolean; still?: boolean },
): Promise<{
  set(s: { pos?: number; intro?: number; enter?: number; leave?: number; clear?: number }): void;
  run(on: boolean): void;
  resize(): void;
  render(now?: number): void;
  pick(x: number, y: number): number;
  box(i: number): Box | null;
  shown(): number;
  hover(i: number): void;
  dispose(): void;
}>;
