/** The nearest element round what was clicked that matches the selector. */
export const around = <T extends HTMLElement = HTMLElement>(e: Event, selector: string) =>
  e.target instanceof Element ? e.target.closest<T>(selector) : null;
