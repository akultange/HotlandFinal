/** What the page's scripts share through window. */
interface Window {
  /** The smooth scrolling (scripts/motion.ts), once it runs. */
  __lenis?: import('lenis').default;
  /** Whether a graphics card draws here, asked once (scripts/gpu.ts). */
  __hlGL?: boolean;
  /** Just come from the same page in another language: where the visitor was on it (scripts/inline). */
  __hlLang?: { t: number; to: string; i: number; f: number };
  /** Writes a WhatsApp link's first words for the page it is on (scripts/site.ts). */
  __hlWa?: (link: HTMLAnchorElement) => void;
  /** The residents' room held still for its picture (tools/pictures/residents.mjs), at `dpr` pixels a point. */
  hlStill?: { dpr: number };
  /** Yandex Metrica, and the counter it was started with, once the visitor has agreed to it (scripts/consent.ts). */
  ym?: ((...args: unknown[]) => void) & { a?: unknown[]; l?: number };
  __hlYm?: number;
}

/** The visitor's connection, where the browser says (scripts/line.ts). */
interface Navigator {
  readonly connection?: { saveData?: boolean; effectiveType?: string; downlink?: number };
}
