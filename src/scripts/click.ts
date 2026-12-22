/** A plain click or tap: not one that asks for a new tab or window, nor one that something has answered already. */
export const plain = (e: MouseEvent) =>
  !e.defaultPrevented && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** The nearest element round what was clicked that matches the selector. */
export const around = <T extends HTMLElement = HTMLElement>(e: Event, selector: string) =>
  e.target instanceof Element ? e.target.closest<T>(selector) : null;
