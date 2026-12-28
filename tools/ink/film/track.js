// The track of a film: its light and its faces from moment to moment, worked out once, before the film is drawn, and kept (tracks/). The press
// judges every frame by it, so that the light doesn't jump from one drawing to the next, and a face keeps its own.
//
// It is a list of keys, one for every second frame, and one on either side of a cut:
//   t      the moment, in seconds
//   cut    1 where another shot begins
//   b      what counts as light in the picture
//   r      how much its red is strengthened
//   f      the faces, their places and sizes in shares of the picture's width:
//     o    the oval of the face: its middle, half its width and height, its turn
//     h, g what counts as light on it, and its contrast
//     e    the eyes: an oval as above, and what counts as light there
//     l, i the outlines of the lips and of the opening between them: x, y, x, y ...
//     r    how red the skin is, and the lips
//     t    how much of the teeth is seen, 0 to 1
import { LOOK, Press, distance, middle, outline } from './press.js';

/** So many frames a second are read of a film, whatever it has itself. */
export const RATE = 24;
/** The light is measured in so many places across the picture. */
const ACROSS = 256;
/** How different the light of two frames must be, in the mean, for a cut to lie between them. */
const CUT = 0.06;

const round = (x) => Math.round(x * 1e4) / 1e4;
const mix = (x, y, k) => x + (y - x) * k;
const between = (x, low, high) => Math.min(high, Math.max(low, x));
const smooth = (low, high, x) => {
  const k = between((x - low) / (high - low), 0, 1);
  return k * k * (3 - 2 * k);
};
const sorted = (numbers) => numbers.sort((a, b) => a - b);
/** The number of a sorted list under which a share of it lies. */
const under = (numbers, share) => {
  const last = numbers.length - 1;
  return last < 0 ? 0 : numbers[between(Math.round(share * last), 0, last)];
};

/** The outline of a whole face: its jaw, and over the brows the forehead, which nobody has marked. */
function wholeFace({ contour: jaw, leftEyebrow, rightEyebrow }) {
  const [right, left, chin] = [jaw[0], jaw.at(-1), jaw[Math.floor(jaw.length / 2)]];
  const brow = middle([...leftEyebrow, ...rightEyebrow]);
  const up = ([x, y], k) => [x + (brow[0] - chin[0]) * k, y + (brow[1] - chin[1]) * k];
  const temple = ([x, y]) => up([x * 0.75 + brow[0] * 0.25, y * 0.4 + brow[1] * 0.6], 0.46 * 0.72);
  return [...jaw, up(left, 0.12), temple(left), up(brow, 0.46), temple(right), up(right, 0.12)];
}
/** An outline, so many times larger. */
const grown = (points, k) => {
  const [x, y] = middle(points);
  return points.map((p) => [x + (p[0] - x) * k, y + (p[1] - y) * k]);
};
/** The oval round an outline: its middle, half its width and height, its turn. */
function oval(points) {
  const [x, y] = middle(points);
  const off = points.map((p) => [p[0] - x, p[1] - y]);
  const sum = (of) => off.reduce((all, p) => all + of(p), 0);
  const turn = 0.5 * Math.atan2(2 * sum(([a, b]) => a * b), sum(([a]) => a * a) - sum(([, b]) => b * b));
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const wide = Math.max(...off.map(([a, b]) => Math.abs(a * cos + b * sin)));
  const high = Math.max(...off.map(([a, b]) => Math.abs(-a * sin + b * cos)));
  return [x, y, wide, high, turn];
}
/** How far out in an oval, made so many times larger, a place lies: 0 in the middle, 1 at the edge, more outside. */
const within = ([x, y, wide, high, turn], size = 1) => {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return (px, py) => {
    const [a, b] = [px - x, py - y];
    return ((a * cos + b * sin) / (wide * size)) ** 2 + ((-a * sin + b * cos) / (high * size)) ** 2;
  };
};

/** How much of the teeth is seen: the share of the opening between the lips that is about as light as the skin, and no redder. The face is
 *  measured in pixels of a picture `across` wide. */
function teethOf(film, pen, { box: [x, y, w, h], innerLips }, across) {
  if (innerLips.length < 4) return 0;
  const k = film.videoWidth / across;
  /** A part of the frame, W by H: how light and how red each of its pixels is. */
  const part = (x0, y0, wide, high, W, H) => {
    Object.assign(pen.canvas, { width: W, height: H });
    pen.drawImage(film, x0 * k, y0 * k, wide * k, high * k, 0, 0, W, H);
    const { data } = pen.getImageData(0, 0, W, H);
    return Array.from({ length: W * H }, (_, i) => {
      const [r, g, b] = [data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255];
      return { light: 0.3 * r + 0.59 * g + 0.11 * b, red: (r - Math.max(g, b * 0.9)) / (r + 0.03) };
    });
  };
  const cheeks = part(x + w * 0.2, y + h * 0.25, w * 0.6, h * 0.5, 64, 64);
  const light = under(sorted(cheeks.map((pixel) => pixel.light)), 0.6);
  const red = under(sorted(cheeks.map((pixel) => pixel.red)), 0.5);

  const [xs, ys] = [0, 1].map((i) => innerLips.map((p) => p[i]));
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - left, Math.max(...ys) - top];
  if (wide < 3 || high < wide * 0.06) return 0; // the mouth is shut
  const [W, H] = [96, Math.max(8, Math.round((96 * high) / wide))];
  const mouth = part(left, top, wide, high, W, H);
  pen.beginPath();
  for (const p of innerLips) pen.lineTo(((p[0] - left) / wide) * W, ((p[1] - top) / high) * H);
  pen.closePath();
  const inside = mouth.filter((_, i) => {
    const [px, py] = [i % W, Math.floor(i / W)];
    return px >= 4 && px < W - 4 && px % 2 === 0 && py % 2 === 0 && pen.isPointInPath(px, py);
  });
  const teeth = inside.filter((pixel) => pixel.light > light * 0.62 && pixel.red < red + 0.07);
  return inside.length ? teeth.length / inside.length : 0;
}

/** What one frame says: its light, and its faces. `measured`: how light, how red and how strong in its red each place is (Press.measure),
 *  W by H of them; `found`: the faces, as film.swift finds them in a picture `across` wide. */
function read(film, pen, { value, redness, red }, W, H, { w: across, faces: found }) {
  const k = W / across;
  const places = Array.from({ length: W * H }, (_, i) => [(i % W) / k, Math.floor(i / W) / k]);
  const half = 0.5 / k;
  /** How much of each place these outlines cover, 0 to 1. */
  const cover = (outlines) => {
    Object.assign(pen.canvas, { width: W, height: H });
    pen.fillStyle = '#fff';
    for (const points of outlines) {
      outline(
        pen,
        points.map((p) => [p[0] * k, p[1] * k]),
      );
      pen.fill();
    }
    const { data } = pen.getImageData(0, 0, W, H);
    return places.map((_, i) => data[i * 4 + 3] / 255);
  };

  // six at most, and none so small that its drawing would be a few strokes
  const faces = found
    .filter((face) => face.box[2] > across * 0.028 && face.outerLips.length > 5 && face.contour.length > 5)
    .sort((a, b) => b.box[2] - a.box[2])
    .slice(0, 6);
  const features = cover(
    faces.flatMap((face) => [
      ...[face.leftEye, face.rightEye, face.outerLips].map((points) => grown(points, 1.5)),
      ...[face.leftEyebrow, face.rightEyebrow].map((points) => grown(points, 1.25)),
    ]),
  );

  /** What counts as light on a face, and its contrast, by its skin alone; and what counts as light in either eye. */
  const lightOf = (face, whole) => {
    const covered = cover([whole]);
    const skin = Array.from(value).filter((_, i) => covered[i] > 0.9 && features[i] < 0.1);
    if (skin.filter((v) => v > 0.1).length < 30) return { light: 0.4, contrast: 1.5, eyes: [0.3, 0.3] };
    const seen = sorted(skin.filter((v) => v > 0.02));
    const tone = (share) => under(seen, share);
    // one lit from the side has a light half and a dark one; one lit flat is left light, but for its hollows
    const ratio = tone(0.8) / Math.max(0.01, tone(0.15));
    const [shaded, hard] = [smooth(1.18, 1.5, ratio), between((ratio - 1.5) / 1.4, 0, 1)];
    const light = mix(tone(0.1) * 0.9, mix(tone(0.24), tone(0.45), hard), shaded);
    const dark = Math.min(light * 0.8, mix(tone(0.03) * 0.8, mix(tone(0.07), tone(0.17), hard), shaded));
    const contrast = between(Math.log(LOOK.lo / LOOK.hi) / Math.log(Math.max(0.05, dark) / light), 1.5, 4.5);
    const eyes = [face.leftEye, face.rightEye].map((eye) => {
      const lid = cover([grown(eye, 1.05)]);
      const inside = sorted(Array.from(value).filter((_, i) => lid[i] > 0.45));
      return inside.length < 5 ? 0.3 : Math.min(under(inside, 0.93) * 0.62, light * 1.05);
    });
    return { light, contrast, eyes };
  };
  /** How red what is lit in an oval is, sorted. */
  const reds = (shape, size) => {
    const far = within(shape, size);
    return sorted(places.flatMap(([x, y], i) => (value[i] > 0.03 && far(x + half, y + half) < 1 ? [redness[i]] : [])));
  };

  const onFace = new Array(W * H).fill(false);
  const f = faces.map((face) => {
    const whole = wholeFace(face);
    const shape = oval(whole);
    const far = within(shape);
    places.forEach(([x, y], i) => (onFace[i] ||= far(x, y) < 1.1));
    const { light, contrast, eyes } = lightOf(face, whole);
    const share = (x) => round(x / across);
    const shares = ([x, y, wide, high, turn]) => [...[x, y, wide, high].map(share), round(turn)];
    return {
      o: shares(shape),
      h: round(light),
      g: round(contrast),
      e: [face.leftEye, face.rightEye].map((eye, i) => [...shares(oval(eye)), round(eyes[i])]),
      l: face.outerLips.flat().map(share),
      i: face.innerLips.flat().map(share),
      r: [round(under(reds(shape, 0.7), 0.5)), round(under(reds(oval(face.outerLips), 0.9), 0.72))],
      t: round(teethOf(film, pen, face, across)),
    };
  });

  // the picture as a whole, without its faces: enough black in it, not too much paper, and its red neither dull nor flat
  const rest = [...places.keys()].filter((i) => !onFace[i]);
  const isRed = (i) => redness[i] > LOOK.red;
  const tones = sorted(rest.filter((i) => !isRed(i)).map((i) => value[i]));
  const lit = tones.filter((v) => v > 0.05);
  const lamps = sorted(rest.filter(isRed).map((i) => red[i]));
  const paper = Math.max(0.035, 0.13 - ((W * H - rest.length) / (W * H)) * 0.8) * W * H;
  const base = Math.max(0.18, under(tones, 1 - paper / Math.max(1, tones.length)), under(lit, 0.74));
  const strong = under(lamps, Math.max(0.62, 1 - (0.16 * W * H) / lamps.length));
  return {
    b: round(Math.min(1.1, base)),
    r: lamps.length > W * H * 0.008 ? round(between(0.42 / Math.max(0.05, strong), 0.45, 2.4)) : 1,
    f,
  };
}

/** Knows a face again from frame to frame, in whatever order they are found: gives each its number (id), and each frame its faces by their
 *  numbers. One that is gone for less than half a second keeps it. How many faces there are in all. */
function recognize(keys) {
  let many = 0;
  let last = [];
  keys.forEach((key, i) => {
    if (key.cut) last = [];
    const pairs = key.f
      .flatMap((face) => last.map((old) => ({ face, old, far: distance(old.face, face) / face.o[2] })))
      .filter(({ far }) => far < 1.2)
      .sort((a, b) => a.far - b.far);
    const taken = new Set();
    for (const { face, old } of pairs) {
      if (face.id !== undefined || taken.has(old)) continue;
      face.id = old.face.id;
      taken.add(old);
    }
    for (const face of key.f) face.id ??= many++;
    key.f.sort((a, b) => a.id - b.id);
    const gone = last.filter((old) => i - old.i < 12 && !key.f.some((face) => face.id === old.face.id));
    last = [...key.f.map((face) => ({ face, i })), ...gone];
  });
  return many;
}

/** Evens the keys out in time: every number becomes the mean of its own in the frames round it, as far as the shot goes. */
function settle(keys, faces) {
  let shot = 0;
  const shots = keys.map((key) => (key.cut ? ++shot : shot));
  /** `name`: which number, or list of numbers, of what `of` finds in a key; `wide`: over how many frames, for a list also one by one. */
  const even = (of, name, wide) => {
    const were = keys.map((key) => of(key) && [of(key)[name]].flat());
    keys.forEach((key, i) => {
      const now = were[i]?.map((_, n) => {
        const w = Array.isArray(wide) ? wide[n] : wide;
        const reach = Math.ceil(w * 3);
        let [sum, all] = [0, 0];
        for (let j = Math.max(0, i - reach); j <= Math.min(keys.length - 1, i + reach); j++) {
          if (shots[j] !== shots[i] || were[j]?.[n] === undefined) continue;
          const weight = Math.exp(-((j - i) ** 2) / (2 * w * w));
          sum += were[j][n] * weight;
          all += weight;
        }
        return round(sum / all);
      });
      if (now) of(key)[name] = Array.isArray(of(key)[name]) ? now : now[0];
    });
  };
  even((key) => key, 'b', 5);
  even((key) => key, 'r', 6);
  for (let id = 0; id < faces; id++) {
    const face = (key) => key.f.find((one) => one.id === id);
    even(face, 'h', 5);
    even(face, 'g', 6);
    even(face, 'o', 2);
    for (const eye of [0, 1]) even((key) => face(key)?.e, eye, [1.2, 1.2, 1.2, 1.2, 1.2, 5]);
    even(face, 'l', 1.1);
    even(face, 'i', 1.1);
    even(face, 'r', 6);
    even(face, 't', 3);
  }
}

/** Works a track out. `frames`: which of the film's, by number; `found`: the faces in each; `stand`: puts the film on one of them. */
export async function trackOf(film, frames, found, stand) {
  const [wide, high] = [film.videoWidth, film.videoHeight];
  const canvas = Object.assign(document.createElement('canvas'), {
    width: 960,
    height: Math.round((960 * high) / wide),
  });
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const press = new Press(canvas, film, { across: 860 });
  const [W, H] = [ACROSS, Math.round((ACROSS * high) / wide)];
  const keys = [];
  let before;
  for (const [n, frame] of frames.entries()) {
    await stand(frame);
    const measured = press.measure(W, H);
    const { value } = measured;
    const other = before && value.reduce((sum, v, i) => sum + Math.abs(v - before[i]), 0) / (W * H);
    before = value;
    const key = { t: round(frame / RATE), ...read(film, pen, measured, W, H, found[n]) };
    keys.push(other > CUT ? { ...key, cut: 1 } : key);
  }
  settle(keys, recognize(keys));
  for (const key of keys) for (const face of key.f) delete face.id;
  const kept = (key, i) => frames[i] % 2 === 0 || key.cut || keys[i + 1]?.cut || i === keys.length - 1;
  return { ratio: round(wide / high), keys: keys.filter(kept) };
}
