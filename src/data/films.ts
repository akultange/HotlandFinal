// The drawings that move: for a picture in public/media, the film of the same shot, drawn in the same ink (tools/ink/film.mjs). Whatever
// part of the site shows the picture (Photo, Spread, Vista, PageTitle), its film is laid over it and plays while it is on the screen
// (scripts/films.ts).
const FILMS: Record<string, string> = {};

/** The film of a picture, by the picture's address; undefined for one that stands still. */
export const filmOf = (src: string) => {
  const film = FILMS[src.slice(src.lastIndexOf('/') + 1)];
  return film && `/media/${film}`;
};
