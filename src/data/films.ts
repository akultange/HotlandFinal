// The drawings that move: for a picture in public/media, the film of the same shot, drawn in the same ink (tools/ink/film.mjs). Whatever
// part of the site shows the picture (Spread, Vista, PageTitle, the gallery), its film is laid over it and plays while it is on the screen
// (scripts/films.ts).
const FILMS: Record<string, string> = {
  'ink-film-doors.webp': 'ink-film-doors.mp4',
  'ink-film-mic.webp': 'ink-film-mic.mp4',
  'ink-film-hookah.webp': 'ink-film-hookah.mp4',
  'ink-film-morning.webp': 'ink-film-morning.mp4',
  'ink-pty-birthday.webp': 'ink-pty-birthday.mp4',
  'ink-pty-bachelor.webp': 'ink-pty-bachelor.mp4',
  'ink-pty-corporate.webp': 'ink-pty-corporate.mp4',
  'ink-pty-club.webp': 'ink-pty-club.mp4',
};

/** The film of a picture, by the picture's address; undefined for one that stands still. */
export const filmOf = (src: string) => {
  const film = FILMS[src.slice(src.lastIndexOf('/') + 1)];
  return film && `/media/${film}`;
};
