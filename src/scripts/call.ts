// A computer can't place a call (Luka, 2026-12-15: "people cant call from notebook and pcs"): a number is a tap to call
// only where the screen is touched, on a phone or a tablet; under a mouse it is text to read, and to select and copy.
export const canCall = () => matchMedia('(hover: none), (pointer: coarse)').matches;
