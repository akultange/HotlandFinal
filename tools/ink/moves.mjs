// How the drawings that move do so (move.mjs). Places are shares of the picture from its top left corner, and strokes are counted as in "draw"
// of settings.json: [first, last]. `u` goes from 0 to 1 in one round, and by then every movement is back where it began.
//   width, seconds   the film's
//   parts            what is cut out of the drawing, from the back to the front: its "shapes", and its "move" at a place and a moment, in
//                    shares of the picture; without one it stands still, in front of what moves. "over" is drawn on it, moment by moment
//   behind           how all the rest moves; "strewn" is drawn on that, behind the parts
//   looks            another face for a moment: "when" it is seen, and the "strokes" it has "instead" of those of the drawing

const SPACE = 2 * Math.PI;
/** There and back so many times a round. */
const wave = (u, beats = 1, late = 0) => Math.sin(SPACE * (u * beats - late));
/** 0 but for a stretch of the round, where it rises to 1 and sinks again. */
const swell = (u, from, to) => (u > from && u < to ? Math.sin((Math.PI * (u - from)) / (to - from)) ** 2 : 0);
/** 1 up to `a` and 0 from `b` on, softly in between; either may be the greater. */
const fall = (v, a, b) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return 1 - k * k * (3 - 2 * k);
};
/** Where a place goes as the picture turns round a point, clockwise; `shape` is the picture's width over its height. */
const turn = (shape, x, y, [cx, cy], degrees) => {
  const by = (degrees * Math.PI) / 180;
  const [a, b] = [(x - cx) * shape, y - cy];
  return [(a * Math.cos(by) - b * Math.sin(by) - a) / shape, a * Math.sin(by) + b * Math.cos(by) - b];
};
const all = (...ways) => ways.reduce(([x, y], [dx, dy]) => [x + dx, y + dy]);
/** A number between 0 and 1 that is always the same for the same i. */
const chance = (i, k = 1) => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);

const black = (w, p, tip = 0.6) => ({ p, w, ink: 'black', tip });
const PAPER = '#f2efea';
const RED = '#e3160b';

const WIDE = 1920 / 1072;
const lamp = (first, x, late) => ({
  shapes: [[first, first + 8]],
  move: (px, py, u) => turn(WIDE, px, py, [x, 0.236], 1.7 * wave(u, 2, late)),
});

export const MOVES = {
  // the lamps swing, she sways with the door in her hands, blinks and winks
  doors: {
    width: 1920,
    seconds: 5,
    parts: [
      lamp(21, 0.404, 0),
      lamp(30, 0.599, 0.2),
      lamp(39, 0.628, 0.32),
      lamp(48, 0.66, 0.44),
      {
        shapes: [
          [59, 92],
          [135, 181],
        ],
        move: (x, y, u) =>
          all(
            turn(WIDE, x, y, [0.5, 0.95], 0.7 * wave(u) * fall(y, 0.55, 0.9) * fall(x, 0.55, 0.64)),
            turn(WIDE, x, y, [0.515, 0.38], 1.8 * wave(u, 1, 0.1) * fall(y, 0.3, 0.42)),
          ),
      },
      { shapes: [[93, 134]] },
    ],
    looks: [
      {
        when: [[0.2, 0.23]],
        instead: [139, 148],
        strokes: [
          black(0.0019, [
            [0.468, 0.2655],
            [0.4725, 0.2705],
            [0.479, 0.273],
            [0.4855, 0.27],
            [0.4905, 0.264],
          ]),
          black(
            0.0005,
            [
              [0.472, 0.2585],
              [0.478, 0.2565],
              [0.485, 0.258],
            ],
            0.8,
          ),
          black(0.0019, [
            [0.501, 0.2525],
            [0.5055, 0.2565],
            [0.511, 0.2565],
            [0.516, 0.253],
            [0.5205, 0.2465],
          ]),
          black(
            0.0005,
            [
              [0.5045, 0.244],
              [0.5095, 0.2405],
              [0.515, 0.239],
            ],
            0.8,
          ),
        ],
      },
      {
        when: [[0.6, 0.7]],
        instead: [144, 148],
        strokes: [
          black(0.002, [
            [0.5005, 0.2555],
            [0.505, 0.2525],
            [0.511, 0.2505],
            [0.5165, 0.2475],
            [0.5215, 0.241],
          ]),
          black(
            0.0007,
            [
              [0.505, 0.262],
              [0.51, 0.2605],
              [0.515, 0.257],
            ],
            0.8,
          ),
          black(
            0.0006,
            [
              [0.5195, 0.2505],
              [0.5215, 0.2515],
              [0.5235, 0.251],
            ],
            0.9,
          ),
        ],
      },
    ],
  },

  // she sings, her hair and her dress sway, the smoke rises from her lips
  mic: {
    width: 1200,
    seconds: 5,
    behind: (x, y, u) => {
      const shape = 3 / 4;
      const sung = swell(u, 0.06, 0.4) + 0.75 * swell(u, 0.5, 0.72);
      // under the line between her lips, and softer the deeper into the cheek
      const line = y - 0.349 - (x - 0.482) * 0.26;
      const edge = 0.003 + 0.6 * Math.max(0, x - 0.505);
      const here = 1 - fall(x, 0.438, 0.462); // the microphone and her hand stand still
      const jaw = here * (1 - fall(line, -edge, edge)) * fall(y, 0.42, 0.52) * fall(x, 0.55, 0.62);
      const face = here * fall(y, 0.44, 0.55);
      const hair = (1 - fall(x, 0.62, 0.75)) * (1 - fall(y, 0.2, 0.5)) * fall(y, 0.53, 0.72);
      const dress = 1 - fall(y, 0.56, 0.95);
      return all(
        turn(shape, x, y, [0.575, 0.325], -7.5 * sung * jaw),
        turn(shape, x, y, [0.62, 0.5], 0.8 * wave(u) * face),
        [0.007 * hair * wave(u, 1, (y - 0.2) * 1.6) + 0.006 * dress * wave(u, 1, 0.1 + y * 0.8), 0],
      );
    },
    parts: [
      {
        shapes: [[155, 164]],
        move: (x, y, u) => {
          const up = 0.355 - y;
          const loose = 1 - fall(up, 0.005, 0.17);
          return [
            0.017 * loose * wave(u, 2, up / 0.12),
            0.006 * loose * wave(u, 2, up / 0.12 + 0.2) - 0.03 * up * wave(u),
          ];
        },
      },
    ],
  },

  // the cloud rolls out of her lips, the water bubbles, the floor shimmers; she blinks
  hookah: {
    width: 1290,
    seconds: 5,
    behind: (x, y, u) => {
      const head = fall(y, 0.25, 0.33) * fall(Math.abs(x - 0.4), 0.09, 0.16);
      const floor = 1 - fall(y, 0.915, 0.928);
      return all(turn(1290 / 1602, x, y, [0.42, 0.29], 0.9 * wave(u) * head), [0.009 * floor * wave(u, 1, y * 37), 0]);
    },
    parts: [
      {
        shapes: [[185, 220]],
        move: (x, y, u) => {
          const [out, up] = [x - 0.455, y - 0.236];
          const loose = 1 - fall(Math.hypot(out, up), 0.01, 0.22);
          const roll = Math.hypot(out, up) / 0.16;
          return all(
            [out * 0.045 * loose * wave(u, 1, 0.1), up * 0.06 * loose * wave(u, 1, 0.1)],
            turn(1290 / 1602, x, y, [0.62, 0.225], 1.6 * loose * wave(u, 1, 0.3)),
            [0.0045 * loose * wave(u, 2, roll), 0.005 * loose * wave(u, 2, roll + 0.25 + x)],
          );
        },
        over: (u, [wide, high]) =>
          [0, 1, 2, 3, 4, 5, 6]
            .map((i) => {
              const way = (2 * u + chance(i, 3)) % 1;
              const x = wide * (0.768 + 0.03 * chance(i) + 0.003 * wave(2 * u, 2, chance(i, 2)));
              const r = wide * (0.0022 + 0.0022 * chance(i, 5)) * (0.6 + 0.6 * way) * fall(way, 0.9, 1);
              return `<circle cx="${x}" cy="${high * (0.888 - 0.105 * way)}" r="${r}" fill="none" stroke="${PAPER}" stroke-width="1.6"/>`;
            })
            .join(''),
      },
    ],
    looks: [
      {
        when: [[0.62, 0.65]],
        instead: [168, 177],
        strokes: [
          black(0.0028, [
            [0.39, 0.1965],
            [0.3955, 0.1995],
            [0.4035, 0.201],
            [0.4115, 0.1995],
            [0.4195, 0.196],
          ]),
          black(
            0.0007,
            [
              [0.395, 0.1895],
              [0.403, 0.187],
              [0.413, 0.189],
            ],
            0.8,
          ),
          black(0.0026, [
            [0.4385, 0.194],
            [0.443, 0.1972],
            [0.4485, 0.198],
            [0.4535, 0.1965],
            [0.4575, 0.1935],
          ]),
          black(
            0.0006,
            [
              [0.441, 0.1885],
              [0.447, 0.1865],
              [0.453, 0.188],
            ],
            0.8,
          ),
        ],
      },
    ],
  },

  // she laughs with her eyes shut, the shoe swings on her finger, the glass is raised, confetti falls and the sequins glitter
  morning: {
    width: 1920,
    seconds: 5,
    behind: (x, y, u) => {
      const curtain =
        x > 0.069 && x < 0.188
          ? Math.sin((Math.PI * (x - 0.069)) / 0.119) * (1 - fall(y, 0.12, 0.4)) * fall(y, 0.46, 0.5)
          : 0;
      return [0.004 * curtain * wave(u, 1, x * 9), 0];
    },
    strewn: (u, [wide, high]) =>
      Array.from({ length: 40 }, (_, i) => {
        const way = (u * (i % 3 ? 1 : 2) + chance(i)) % 1;
        const x = wide * (0.2 + 0.78 * chance(i, 2) + 0.012 * wave(u, 2, chance(i, 3)));
        const [l, w] = [wide * (0.0026 + 0.0028 * chance(i, 4)), wide * (0.0012 + 0.001 * chance(i, 5))];
        const lean = 360 * (chance(i, 6) + u * (i % 2 ? 2 : -1));
        return `<path d="M${-l} 0Q0 ${-w * 2} ${l} 0Q0 ${w * 2} ${-l} 0Z" fill="${i % 4 ? PAPER : RED}"
          transform="translate(${x} ${high * (1.1 * way - 0.05)}) rotate(${lean})"/>`;
      }).join(''),
    parts: [
      {
        shapes: [[115, 730]],
        move: (x, y, u) => {
          const laugh = swell(u, 0.3, 0.85);
          const shoulders = fall(Math.abs(x - 0.585), 0.07, 0.17) * fall(y, 0.5, 0.95);
          return all(
            turn(
              WIDE,
              x,
              y,
              [0.595, 0.41],
              (1.5 * wave(u) - 1.6 * laugh + 0.5 * laugh * wave(u, 6)) * fall(y, 0.3, 0.43),
            ),
            [0, 0.0035 * laugh * shoulders * wave(u, 6, 0.25)],
          );
        },
        over: (u, [wide, high], strokes) =>
          strokes
            .slice(7, 567)
            .map(({ p }, i) => {
              if ((3 * u + chance(i)) % 1 > 0.16) return '';
              const [x, y] = [0, 1].map((k) => p.reduce((sum, at) => sum + at[k], 0) / p.length);
              return `<circle cx="${x * wide}" cy="${y * high}" r="${(Math.max(...p.map((at) => at[0])) - x) * wide + 1.2}" fill="#050505"/>`;
            })
            .join(''),
      },
      { shapes: [[731, 733]] },
      { shapes: [[734, 745]], move: (x, y, u) => turn(WIDE, x, y, [0.365, 0.4], 2.6 * wave(u, 2)) },
      { shapes: [[746, 755]] },
      {
        shapes: [
          [766, 774],
          [776, 781],
        ],
        move: (x, y, u) =>
          all(turn(WIDE, x, y, [0.86, 0.72], 1.8 * wave(u, 1, 0.12)), [0, -0.008 * swell(u, 0.35, 0.95)]),
      },
    ],
    looks: [
      {
        when: [
          [0.1, 0.13],
          [0.42, 0.66],
        ],
        instead: [697, 707],
        strokes: [
          black(0.002, [
            [0.6115, 0.236],
            [0.6195, 0.2285],
            [0.6285, 0.2325],
            [0.6355, 0.243],
            [0.6395, 0.253],
          ]),
          black(
            0.0006,
            [
              [0.617, 0.221],
              [0.612, 0.217],
              [0.608, 0.218],
            ],
            0.9,
          ),
          black(
            0.0006,
            [
              [0.614, 0.229],
              [0.61, 0.228],
              [0.606, 0.231],
            ],
            0.9,
          ),
          black(
            0.0006,
            [
              [0.616, 0.248],
              [0.624, 0.258],
              [0.633, 0.262],
            ],
            0.9,
          ),
          {
            p: [
              [0.659, 0.276],
              [0.665, 0.268],
              [0.672, 0.269],
              [0.679, 0.277],
            ],
            w: 0.001,
            tip: 0.7,
          },
          {
            p: [
              [0.66, 0.286],
              [0.6655, 0.281],
              [0.671, 0.281],
              [0.6755, 0.285],
            ],
            w: 0.0013,
            tip: 0.7,
          },
          {
            p: [
              [0.656, 0.259],
              [0.666, 0.254],
              [0.676, 0.257],
            ],
            w: 0.0007,
            tip: 0.8,
          },
        ],
      },
    ],
  },
};
