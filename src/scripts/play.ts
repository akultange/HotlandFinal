// The site's films: silent, looping, playing only while they can be seen.

/** A film to lay over its picture. (Muted in its markup too: Safari on the iPhone looks there.) */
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
 *  one, `again` is called at the next touch, to start whatever should be playing by then. What it is given back starts one: `playing` is
 *  called once it plays, `refused` where it may not. */
export function player(again: () => void) {
  let waiting = false;
  addEventListener(
    'touchend',
    () => {
      if (waiting) again();
    },
    { passive: true },
  );
  return (film: HTMLVideoElement, playing?: () => void, refused?: () => void) => {
    film.play().then(
      () => {
        waiting = false;
        playing?.();
      },
      (err: DOMException) => {
        if (err.name !== 'NotAllowedError') return;
        waiting = true;
        refused?.();
      },
    );
  };
}
