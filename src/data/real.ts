// The photographs behind the drawings (tools/ink/real.mjs, which writes real.json). On the home page a drawing is what a picture begins as:
// it stands while the photograph is on its way, and then turns into it (scripts/alive.ts).
import type { L } from './i18n';
import known from './real.json';

export interface Real {
  /** The photograph, and its film where it was filmed too. */
  src: string;
  film?: string;
  /** Of a film drawn after it, the beginning: the page begins with that. */
  begins?: string;
  /** Where the drawing lies in it: x, y, width, height, in shares of it. */
  drawn: [number, number, number, number];
  /** The red the change begins from, in shares of it. */
  lips: [number, number];
}

/** The photograph a drawing was made from, by the drawing's name or file. */
export const realOf = (drawing: string) =>
  (known as unknown as Record<string, Real | undefined>)[drawing.replace(/^.*\/|\.\w+$/g, '')];

const DRAWN = /^(?:рисунок (?:тушью|пером)|an? (?:ink|pen) drawing|(?:水墨|钢笔)画)\s*[:.：。]\s*/i;
/** What a drawing shows, said without saying that it is a drawing: for the photograph. */
export function said(alt: L): L {
  const plain = (words: string) => {
    const left = words.replace(DRAWN, '');
    return left.charAt(0).toUpperCase() + left.slice(1);
  };
  return Object.fromEntries(Object.entries(alt).map(([lang, words]) => [lang, words && plain(words)])) as unknown as L;
}
