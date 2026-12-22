// The site's films: silent, looping, playing only while they can be seen.

/** A film to lay over its photograph. (Muted in its markup too: Safari on the iPhone looks there.) */
export function silent(src: string, name = '') {
  const film = document.createElement('video');
  if (name) film.className = name;
  film.muted = true;
  film.defaultMuted = true;
  film.loop = true;
  film.playsInline = true;
  film.preload = 'auto';
  film.setAttribute('aria-hidden', 'true');
  film.src = src;
  return film;
}

/** Starts films for one part of the page. An iPhone saving power starts a film only from a touch: when it has refused
 *  one, `again` is called at the next touch, to start whatever should be playing by then. */
export function player(again: () => void) {
  let refused = false;
  addEventListener(
    'touchend',
    () => {
      if (refused) again();
    },
    { passive: true },
  );
  return (film: HTMLVideoElement, playing?: () => void) => {
    film.play().then(
      () => {
        refused = false;
        playing?.();
      },
      (err: DOMException) => {
        if (err.name === 'NotAllowedError') refused = true;
      },
    );
  };
}
