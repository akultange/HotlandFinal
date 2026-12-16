// Tenor Sans, the brandbook's one face (HotLand.pdf, «Фирменные шрифты»): how far each sign advances, in em, read
// from the font's own files (tools/brand/prepare.py writes them; measured with fontTools, 1000 units to the em).
// For sizing a line before the browser lays it out: a page's name, a night's name on its poster, so the longest
// word always fits its room at the size the design gives it.
// (The face has one set of figures, proportional: a 1 is half as wide as a 0, and nothing in the font makes them
// tabular.)
export const TENOR: Record<string, number> = {
  "A": 0.732, "B": 0.661, "C": 0.759, "D": 0.765, "E": 0.602, "F": 0.602, "G": 0.817, "H": 0.841, "I": 0.411, "J": 0.522,
  "K": 0.724, "L": 0.602, "M": 1.026, "N": 0.85, "O": 0.865, "P": 0.613, "Q": 0.894, "R": 0.718, "S": 0.625, "T": 0.667,
  "U": 0.72, "V": 0.697, "W": 1.056, "X": 0.719, "Y": 0.639, "Z": 0.666, "a": 0.54, "b": 0.604, "c": 0.544, "d": 0.604,
  "e": 0.574, "f": 0.363, "g": 0.602, "h": 0.569, "i": 0.308, "j": 0.291, "k": 0.536, "l": 0.285, "m": 0.859, "n": 0.581,
  "o": 0.618, "p": 0.604, "q": 0.604, "r": 0.382, "s": 0.48, "t": 0.375, "u": 0.581, "v": 0.51, "w": 0.746, "x": 0.531,
  "y": 0.504, "z": 0.49, "А": 0.732, "Б": 0.671, "В": 0.641, "Г": 0.577, "Д": 0.841, "Е": 0.602, "Ё": 0.602, "Ж": 1.198,
  "З": 0.664, "И": 0.837, "Й": 0.837, "К": 0.724, "Л": 0.79, "М": 1.026, "Н": 0.841, "О": 0.865, "П": 0.841, "Р": 0.643,
  "С": 0.781, "Т": 0.667, "У": 0.66, "Ф": 0.872, "Х": 0.699, "Ц": 0.863, "Ч": 0.708, "Ш": 1.137, "Щ": 1.162, "Ъ": 0.802,
  "Ы": 0.92, "Ь": 0.669, "Э": 0.771, "Ю": 1.152, "Я": 0.718, "а": 0.54, "б": 0.621, "в": 0.539, "г": 0.418, "д": 0.6,
  "е": 0.574, "ё": 0.579, "ж": 0.845, "з": 0.516, "и": 0.6, "й": 0.6, "к": 0.552, "л": 0.59, "м": 0.68, "н": 0.583,
  "о": 0.618, "п": 0.563, "р": 0.604, "с": 0.544, "т": 0.525, "у": 0.514, "ф": 0.863, "х": 0.531, "ц": 0.587, "ч": 0.504,
  "ш": 0.848, "щ": 0.866, "ъ": 0.647, "ы": 0.758, "ь": 0.538, "э": 0.538, "ю": 0.814, "я": 0.537, "0": 0.597, "1": 0.319,
  "2": 0.544, "3": 0.574, "4": 0.547, "5": 0.564, "6": 0.585, "7": 0.531, "8": 0.585, "9": 0.585, " ": 0.35, "-": 0.367,
  "–": 0.928, "—": 1.108, "&": 0.706, "’": 0.195, "'": 0.16, ".": 0.268, ",": 0.254, ":": 0.228, ";": 0.228, "!": 0.348,
  "?": 0.519, "«": 0.54, "»": 0.54, "\"": 0.345, "(": 0.3, ")": 0.3, "/": 0.516, "·": 0.228, "№": 1.127, "+": 0.888,
  "%": 0.742,
};

/** Each capital's side bearings in em, [left, right]: the room the face leaves between a sign's box and its ink
 *  (read from the same files with fontTools). For setting a large name flush with what stands under it: its first
 *  stem on the page's edge, its last letter's ink where its end is measured (an И leaves .12em on each side). */
export const TENOR_SB: Record<string, [number, number]> = {
  "A": [0.03, 0.03], "B": [0.12, 0.05], "C": [0.05, 0.02], "D": [0.13, 0.03], "E": [0.12, 0.03], "F": [0.12, 0.03],
  "G": [0.06, 0.058], "H": [0.12, 0.12], "I": [0.16, 0.16], "J": [0.01, 0.12], "K": [0.12, 0.03], "L": [0.12, 0.03],
  "M": [0.12, 0.12], "N": [0.12, 0.12], "O": [0.05, 0.05], "P": [0.12, 0.03], "Q": [0.065, 0.055], "R": [0.12, 0.03],
  "S": [0.037, 0.068], "T": [0.02, 0.02], "U": [0.08, 0.08], "V": [0.03, 0.03], "W": [0.03, 0.03], "X": [0.03, 0.03],
  "Y": [0.03, 0.03], "Z": [0.03, 0.03], "0": [0.06, 0.06], "1": [0.03, 0.1], "2": [0.05, 0.03], "3": [0.05, 0.06],
  "4": [0.03, 0.04], "5": [0.03, 0.06], "6": [0.06, 0.06], "7": [0.03, 0.03], "8": [0.06, 0.06], "9": [0.06, 0.06],
  "А": [0.03, 0.03], "Б": [0.12, 0.06], "В": [0.12, 0.03], "Г": [0.12, 0.03], "Д": [0.03, 0.03], "Е": [0.12, 0.03],
  "Ё": [0.12, 0.03], "Ж": [0.03, 0.03], "З": [0.06, 0.06], "И": [0.12, 0.12], "Й": [0.12, 0.12], "К": [0.12, 0.03],
  "Л": [0.03, 0.03], "М": [0.12, 0.12], "Н": [0.12, 0.12], "О": [0.05, 0.05], "П": [0.12, 0.12], "Р": [0.12, 0.06],
  "С": [0.062, 0.03], "Т": [0.02, 0.02], "У": [0.03, 0.03], "Ф": [0.06, 0.06], "Х": [0.02, 0.02], "Ц": [0.12, 0.06],
  "Ч": [0.06, 0.12], "Ш": [0.12, 0.12], "Щ": [0.12, 0.06], "Ъ": [0.03, 0.06], "Ы": [0.12, 0.12], "Ь": [0.12, 0.06],
  "Э": [0.03, 0.06], "Ю": [0.12, 0.06], "Я": [0.03, 0.12]
};

/** The width of a line in em, as the site sets it: in capitals by default (headings), each sign followed by
 *  `track` em of letter-spacing (as CSS adds it, after every sign). An unknown sign counts as a wide capital. */
export const tenorWidth = (s: string, track = 0, caps = true): number =>
  [...(caps ? s.toUpperCase() : s)].reduce((w, c) => w + (TENOR[c] ?? 0.85) + track, 0);

/** The spacing of the capitals since the review call of 15 December (styles/type-tenor.css): a heading as the
 *  brandbook's «ИНТЕРЬЕР» (its page 12, measured from the club's notes: the stone between two letters three quarters
 *  of a capital's height, .52em, less Tenor's own .17em), on a phone a step closer; a name in a list a step less. */
export const TRACK = { h: 0.36, hPhone: 0.24, n: 0.26 };
