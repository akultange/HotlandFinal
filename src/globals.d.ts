/** The page's own address (data/site.ts, by way of astro.config.ts). */
declare const __HOME__: string;
/** False in a copy for review, which has no server to send the form to. */
declare const __SERVER__: boolean;

interface Document {
  /** A page the browser gets ready ahead of a tap (Chrome). */
  readonly prerendering?: boolean;
}

interface Window {
  /** Yandex Metrica's queue, once the visitor has agreed to it (consent.ts), and its counter's number. */
  ym?: ((...call: unknown[]) => void) & { a?: unknown[][]; l?: number };
  ymCounter?: number;
}
