// The drawings that move: for a picture in public/media, the film of it in the same ink. A film is a drawing brought to life
// (tools/ink/move.mjs) or a filmed shot drawn picture by picture (tools/ink/film.mjs). Whatever part of the site shows the picture (Spread,
// Vista, PageTitle, SpaceArt, the gallery), its film is laid over it and plays while it is on the screen (scripts/films.ts).
const FILMS: Record<string, string> = {
  'ink-doors.webp': 'ink-doors.mp4',
  'ink-mic.webp': 'ink-mic.mp4',
  'ink-hookah.webp': 'ink-hookah.mp4',
  'ink-morning.webp': 'ink-morning.mp4',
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
