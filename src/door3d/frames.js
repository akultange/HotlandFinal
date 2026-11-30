// The door's posters: pictures of the scene (./scene.js), one per shape of window, shown while the scene loads and
// until it takes their place (AgeGate.astro; tools/door3d/posters.mjs renders them into public/img/door/). A poster
// fills the window as a cover picture does: centred, what overflows cut off. The scene frames itself the same way,
// so the moment it takes over shows nothing.
// upTo: the widest window (its width over its height) a poster serves. Each limit lies halfway between two posters'
// shapes (geometrically), so no window is cut by more than about a quarter either way.
export const FRAMES = [
  { id: 'p', w: 720, h: 1560, upTo: 0.588 },   // phones, upright
  { id: 't', w: 960, h: 1280, upTo: 1 },       // tablets, upright
  { id: 's', w: 1440, h: 1080, upTo: 1.54 },   // tablets turned, small windows
  { id: 'w', w: 1920, h: 1080, upTo: 1.98 },   // screens
  { id: 'u', w: 2200, h: 1000, upTo: Infinity }, // a browser full width on a screen, wider screens
];

/** The poster for a window of this shape (width / height). */
export const frameFor = (aspect) => FRAMES.find((f) => aspect <= f.upTo) || FRAMES[FRAMES.length - 1];

/** Where a poster lives: lit (the lamp on), dark (only the sign burning: how the first visit begins). */
export const posterUrl = (id, kind) => `/img/door/door-${id}-${kind}.webp`;
