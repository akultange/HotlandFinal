/** The door's posters: see frames.js. */
export const FRAMES: { id: string; w: number; h: number; upTo: number }[];
export function frameFor(aspect: number): { id: string; w: number; h: number; upTo: number };
export function posterUrl(id: string, kind: 'lit' | 'dark'): string;
