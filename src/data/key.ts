// The 18+ question's pictures (public/img/key; components/AgeGate.astro): the girl with the club's key at her lips (first), and
// the key hanging on its chain (last). w: 20:9, in two sizes; p: 2:3, for a screen taller than 3:4.
const cuts = (name: string) => ({
  src: `/img/key/${name}-w.webp`,
  w: `/img/key/${name}-w.webp 2400w, /img/key/${name}-w2.webp 3840w`,
  p: `/img/key/${name}-p.webp`,
});
export const KEY = {
  first: cuts('first'),
  last: cuts('last'),
  /** How wide the 20:9 one stands: it is as tall as the screen. */
  sizes: '222.2vh',
  wide: '(min-aspect-ratio: 3/4)',
  tall: '(max-aspect-ratio: 3/4)',
  /** The film in which the key falls, from the first picture to the last. */
  film: '/img/key/drop.mp4',
};
