// What runs in the browser for film.mjs: a film is opened and stood on one frame after another, to be looked at or to be drawn. Pictures go
// back as text (base64).
import { Press } from './press.js';
import { RATE, trackOf } from './track.js';

const film = Object.assign(document.createElement('video'), { muted: true, preload: 'auto' });
const happens = (event) => new Promise((yes) => film.addEventListener(event, yes, { once: true }));
const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
const text = (canvas, ...kind) => canvas.toDataURL(...kind).split(',')[1];

/** Opens the film: how long it is, in seconds. */
export async function open() {
  const failed = happens('error').then(() => {
    throw new Error(`Chrome cannot open this film: ${film.error.message}`);
  });
  film.src = '/film';
  await Promise.race([happens('loadeddata'), failed]);
  return film.duration;
}

/** Stands it on a frame, in its middle, so that no rounding takes the one beside it. */
async function stand(frame) {
  const there = happens('seeked');
  film.currentTime = (frame + 0.5) / RATE;
  await there;
}

let small;
/** A frame as it is, at most 1280 across, for the program that finds faces and people. */
export async function look(frame) {
  await stand(frame);
  const k = Math.min(1, 1280 / film.videoWidth);
  small ??= canvasOf(Math.round(film.videoWidth * k), Math.round(film.videoHeight * k));
  small.getContext('2d').drawImage(film, 0, 0, small.width, small.height);
  return text(small, 'image/jpeg', 0.93);
}

/** The film's light and faces: `found`, what that program has found in each of these frames. */
export const track = (frames, found) => trackOf(film, frames, found, stand);

let press;
/** Makes ready to draw: as the settings and the track say, 1600 pixels across, an upright film 1000. */
export function prepare(settings, track) {
  const width = film.videoWidth < film.videoHeight ? 1000 : 1600;
  const canvas = canvasOf(width, Math.round((width * film.videoHeight) / film.videoWidth / 2) * 2);
  press = new Press(canvas, film, { settings, track });
}
/** A frame, drawn. */
export async function draw(frame) {
  await stand(frame);
  press.draw();
  return text(press.g.canvas);
}
