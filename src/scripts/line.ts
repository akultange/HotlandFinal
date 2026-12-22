// What the visitor's connection asks for, where the browser says (Chrome and the browsers built on it; Safari and Firefox
// don't: there these are all false).
const line = () => navigator.connection;

/** The visitor saves data: no films, nothing fetched ahead. */
export const saving = () => Boolean(line()?.saveData);
/** Saving, or on 2G or 3G: nothing is fetched ahead. */
export const frugal = () => saving() || /2g|3g/.test(line()?.effectiveType ?? '');
/** The same, or under 3 Mbit/s by the browser's own estimate: a 3D room is fetched only as it comes near. */
export const slow = () => frugal() || ((line()?.downlink || Infinity) < 3);
