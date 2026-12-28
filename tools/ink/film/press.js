// The press: a frame of a film becomes a drawing in the site's three inks, on the graphics card (WebGL2). First the frame is made simple: its
// colours are carried along its edges, and the edges become cuts. Then its light is judged by the film's track (track.js), which knows for
// every moment how bright the picture is, where the faces are and how each is lit. What is bright is bare paper, what is dark is black, what
// is red is red; between them lie strokes, as wide as the place is light, that follow the forms. White and black lines go along the edges.
// The mouths, too small to come out well by themselves, are painted from their outlines. Every frame is drawn afresh.

/** What can be set for a film, in films.json or after its name as key=value; here is what each is if nothing is said. Moments are in seconds;
 *  places in shares of the picture's width and height, from its top left corner; other sizes in points, of which a picture 16 by 9 has 1080
 *  across. */
export const LOOK = {
  // Light
  shade: 1, // how much falls to black: under 1 less, over 1 more
  faceShade: 1, // the same on faces
  // light put somewhere by hand, in soft ovals: [[from, to, x, y, half its width, half its height, how many times brighter] ...], both halves
  // in shares of the picture's width
  spots: [],
  contrast: 1.25, // how suddenly light turns to shadow
  faceContrast: 0, // the same on faces; 0: each face's own, from the track
  black: 0.04, // the film's tone that counts as black
  white: 0.85, // and the one that counts as white
  warm: 0.25, // how much of the light is taken from the film's red alone: skin comes out lighter
  bright: 0.3, // large parts lighter than this are taken down, so that their own shading shows
  even: 0.55, // how far, 0 to 1
  hi: 0.5, // over this tone the paper is bare
  lo: 0.2, // under this one it is black
  // Red
  red: 0.58, // how red a thing must be to be printed red: less gives more red, over 1 only the lips are
  redNearFace: 0, // how much redder than that round a face, so that ears and necks stay white: 0.1
  glow: 1, // how strong the red light is: under 1 black strokes come into it sooner
  // Lips
  lips: 'film', // true: all are painted red but the men's; false: none; 'film': those with lipstick on
  men: [], // the faces inside these places keep their own mouths: [[from, to, x0, y0, x1, y1] ...]
  lipMiddle: 0.35, // how freely the middle of the lips is painted: 0 only where the film is lip-red, over 1 always
  // Lines
  whiteLines: 7, // how strong white lines on black are
  blackLines: 7, // and black ones on white
  faceLines: 1, // the share of both on faces, but for the eyes: less for a small or a creased face
  line: 1.15, // how thick a line is
  flow: 7, // how far it is carried along its edge
  // Strokes
  gap: 10, // from one to the next, in pixels of a drawing 1440 across
  lean: 20, // their slant, in degrees
  bend: 0.62, // how far they turn along the forms, 0 to 1
  form: 9, // the size of the forms they follow
  long: 1.6, // how long they run even, in gaps
  thin: 1.25, // the thinnest, in the drawing's pixels
  fat: 0.72, // the widest, as a share of the gap
  hard: 1.1, // how sharp an edge must be for the strokes to end at it
  solid: 0.16, // how much darker than its surroundings a mark must be for no stroke to run across it
  // How simple the picture is made
  fine: 1.9, // the smallest detail an edge is found by
  carry: 3, // how far colours are carried along an edge
  rounds: 1, // how many times over
  soft: 1.2, // how far the cuts are smoothed at the end
};

const VERTEX = `#version 300 es
out vec2 uv;
uniform float flip;
void main() {
  uv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(uv * 2. - 1., 0., 1.);
  gl_Position.y *= flip;
}`;

// what every step may use. uv: where it draws; px: a pixel of what it draws; ep: a pixel of the picture it reads (a)
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 uv;
out vec4 o;
uniform vec2 px, ep;
const float PI = 3.14159265;
float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
float redness(vec3 c) { return (c.r - max(c.g, c.b * .9)) / (c.r + .03); }
// a structure tensor (xx, yy, xy): the direction along the edge, and how sure it is
vec2 along(vec3 g) {
  float D = g.x - g.y, R = sqrt(D * D + 4. * g.z * g.z), l = .5 * (g.x + g.y + R);
  vec2 v = D > 0. ? vec2(-g.z, l - g.y) : vec2(l - g.x, -g.z);
  float n = length(v);
  return n > 1e-9 ? v / n : vec2(0., 1.);
}
float sure(vec3 g) { float D = g.x - g.y; return sqrt(D * D + 4. * g.z * g.z) / (g.x + g.y + 1e-5); }
// a direction out of its doubled angle, which is how directions are kept: a stroke has no beginning and no end
vec2 heading(vec4 q) { float a = .5 * atan(q.y, q.x); return vec2(cos(a), sin(a)); }
// a picture read through a cubic b-spline, by four ordinary readings: smooth outlines when it is cut at a level
vec4 smoothRead(sampler2D t, vec2 p) {
  vec2 sz = vec2(textureSize(t, 0)), c = p * sz - .5, i = floor(c), f = c - i, f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w2 = (1. + 3. * f + 3. * f2 - 3. * f3) / 6., w3 = f3 / 6.;
  vec2 g0 = w0 + w1, g1 = w2 + w3, a = (i - .5 + w1 / g0) / sz, b = (i + 1.5 + w3 / g1) / sz;
  return g0.y * (g0.x * texture(t, a) + g1.x * texture(t, vec2(b.x, a.y))) + g1.y * (g0.x * texture(t, vec2(a.x, b.y)) + g1.x * texture(t, b));
}
`;

// how light a colour is, between the film's black and its white
const VALUE = `uniform float black, white, warm;
float level(float x) { return clamp((x - black) / (white - black), 0., 1.2); }
float value(vec3 c) { return level(mix(mix(luma(c), max(c.r, max(c.g, c.b)), .45), c.r, warm)); }
`;
// a place's light, with that of large bright parts evened out; its redness; how strong its red is
const LIGHT = `${VALUE}uniform sampler2D a, around;
uniform float bright, even;
vec3 light(vec2 p) {
  vec3 c = texture(a, p).rgb;
  float m = smoothRead(around, p).r;
  return vec3(value(c) * pow(bright / max(m, bright), even), redness(c) * smoothstep(.06, .14, c.r), level(c.r));
}
`;

const STEPS = {
  // the frame at the size of the work, every pixel the mean of nine readings; win: the part of it that shows
  load: `uniform sampler2D a;
uniform vec4 win;
void main() {
  vec3 s = vec3(0.);
  for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) s += texture(a, win.xy + (uv + (vec2(i, j) - 1.) / 3. * px) * win.zw).rgb;
  o = vec4(s / 9., 1.);
}`,
  // where the picture changes, and which way
  tensor: `uniform sampler2D a;
vec3 at(float i, float j) { return texture(a, uv + vec2(i, j) * ep).rgb; }
void main() {
  const float p = .183;
  vec3 u = 16. * (p * (at(1., -1.) - at(-1., -1.)) + (1. - 2. * p) * (at(1., 0.) - at(-1., 0.)) + p * (at(1., 1.) - at(-1., 1.)));
  vec3 v = 16. * (p * (at(-1., 1.) - at(-1., -1.)) + (1. - 2. * p) * (at(0., 1.) - at(0., -1.)) + p * (at(1., 1.) - at(1., -1.)));
  o = vec4(dot(u, u), dot(v, v), dot(u, v), 1.);
}`,
  gauss: `uniform sampler2D a;
uniform float sigma;
void main() {
  vec4 s = vec4(0.);
  float w = 0.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 q = vec2(i, j) * .85;
    float k = exp(-dot(q, q) * .5);
    s += k * texture(a, uv + q * sigma * ep);
    w += k;
  }
  o = s / w;
}`,
  // each place takes the mean along its edge (t), as far as the picture stays like itself (sr)
  flow: `uniform sampler2D a, t;
uniform float sigma, sr;
void main() {
  vec4 c0 = texture(a, uv), c = c0;
  float w = 1., h = ceil(2. * sigma);
  vec2 v0 = along(texture(t, uv).xyz);
  for (int s = -1; s <= 1; s += 2) {
    vec2 v = v0 * float(s), p = uv;
    for (float u = 1.; u <= h; u += 1.) {
      p += v * px;
      vec2 q = along(texture(t, p).xyz);
      if (dot(q, v) < 0.) q = -q;
      v = q;
      vec4 e = texture(a, p);
      vec3 d = e.rgb - c0.rgb;
      float k = exp(-u * u / (2. * sigma * sigma) - dot(d, d) / (2. * sr * sr));
      c += k * e;
      w += k;
    }
  }
  o = c / w;
}`,
  // a soft edge becomes a cut: on either side of it a place takes the darker or the lighter of its neighbours
  crisp: `uniform sampler2D a, t;
uniform float sigma, tau;
void main() {
  vec2 v = along(texture(t, uv).xyz), n = vec2(v.y, -v.x) * px;
  vec4 c = texture(a, uv), e0 = c, e1 = c;
  float sp = 0., wp = 0., sn = 0., wn = 0.;
  int h = int(ceil(sigma * 3.));
  for (int i = -h; i <= h; i++) {
    float x = float(i), g = exp(-x * x / (2. * sigma * sigma)) * (x * x / (sigma * sigma) - 1.);
    vec4 q = texture(a, uv + n * x);
    float l = luma(q.rgb);
    if (i == -1) e0 = q;
    if (i == 1) e1 = q;
    if (g > 0.) { sp += g * l; wp += g; } else { sn -= g * l; wn -= g; }
  }
  float z = sp / wp - sn / wn, l0 = luma(e0.rgb), l1 = luma(e1.rgb), lc = luma(c.rgb);
  vec4 b = c;
  if (z > 0.) { if (l0 < lc) { b = e0; lc = l0; } if (l1 < lc) b = e1; }
  else { if (l0 > lc) { b = e0; lc = l0; } if (l1 > lc) b = e1; }
  o = mix(c, b, smoothstep(tau * .5, tau * 1.5, abs(z)));
}`,
  // the mean light of large parts
  area: `${VALUE}uniform sampler2D a;
void main() {
  float s = 0.;
  for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) s += value(texture(a, uv + (vec2(i, j) - 3.5) / 8. * px).rgb);
  o = vec4(s / 64., 0., 0., 1.);
}`,
  light: `${LIGHT}void main() { o = vec4(light(uv), 1.); }`,
  // the tone of each place, judged by the map; its redness; the strength of its red; and its light in even steps, for the lines
  tone: `${LIGHT}uniform sampler2D map, mouths;
uniform vec3 lipstick;
uniform float hi, glow;
void main() {
  vec3 l = light(uv), mouth = texture(mouths, uv).rgb;
  vec4 m = texture(map, uv);
  float T = hi * pow(l.x / max(m.x, .02), m.z), r = l.z * glow * m.w, red = l.y, lip = mouth.r;
  // lips are red where the film itself is lip-red, so a hand in front stays in front: strictly at the rim, less so in the middle, where
  // light washes the colour out
  if (lip > .02) {
    float least = lipstick.x - lipstick.z * smoothstep(.08, .2, mouth.b);
    lip = min(lip, smoothstep(least - lipstick.y, least + lipstick.y, red));
    red = mix(red, 2., lip);
    r = mix(r, 1., lip);
  }
  o = vec4(min(T, 3.), red, r, log(l.x + .07) * m.z);
}`,
  // lines: where the light differs from that beside it, across the edge
  line: `uniform sampler2D a, t;
uniform float line;
void main() {
  vec2 v = along(texture(t, uv).xyz), n = vec2(v.y, -v.x) * px;
  float s1 = line, s2 = line * 1.6, a1 = 0., w1 = 0., a2 = 0., w2 = 0.;
  int h = int(ceil(s2 * 2.4));
  for (int i = -h; i <= h; i++) {
    float x = float(i), l = texture(a, uv + n * x).a, g1 = exp(-x * x / (2. * s1 * s1)), g2 = exp(-x * x / (2. * s2 * s2));
    a1 += g1 * l; w1 += g1; a2 += g2 * l; w2 += g2;
  }
  o = vec4(a1 / w1 - a2 / w2, 0., 0., 1.);
}`,
  // a picture four times smaller
  quarter: `uniform sampler2D a;
void main() {
  vec4 s = vec4(0.);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) s += texture(a, uv + (vec2(i, j) - 1.5) / 4. * px);
  o = vec4(clamp((s / 16.).rgb, 0., 1.), 1.);
}`,
  // tone and lines in one field, to be cut into paper and black; and what is red: whole parts, not thin edges, unless they are very red; no
  // face, and little round one; painted lips always
  field: `uniform sampler2D a, lines, small, map, faces;
uniform float whiteLines, blackLines, faceLines, red, redNearFace;
void main() {
  vec4 t = texture(a, uv), m = texture(map, uv), f = texture(faces, uv);
  vec3 c = smoothRead(small, uv).rgb;
  float L = texture(lines, uv).r, off = redNearFace * f.r + smoothstep(.1, .5, f.b);
  float part = redness(c) * smoothstep(.05, .12, c.r) - off, own = t.g - off;
  float r = max(smoothstep(red - .07, red + .07, part), smoothstep(red + .13, red + .23, own));
  if (f.b > .3) r = 0.;
  r = max(r, smoothstep(.9, 1.4, t.g));
  float k = L > 0. ? whiteLines * m.y * mix(1., 0., smoothstep(.22, .45, part)) : blackLines;
  o = vec4(t.r + L * k * mix(1., faceLines, smoothstep(.3, .7, f.b) * smoothstep(.45, .8, m.y)), t.r, t.b, r);
}`,
  // which way the strokes go: at rest on their slant, on a clear form along it
  turn: `uniform sampler2D a;
uniform float sigma, bend, clear;
uniform vec2 rest;
void main() {
  vec3 g = vec3(0.);
  float n = 0.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 q = vec2(i, j) * .85;
    float k = exp(-dot(q, q) * .5);
    g += k * texture(a, uv + q * sigma * ep).xyz;
    n += k;
  }
  g /= n;
  vec2 v = along(g);
  float A = sure(g), w = bend * A * A * smoothstep(clear * .4, clear * 2., sqrt(g.x + g.y));
  o = vec4(mix(vec2(rest.x * rest.x - rest.y * rest.y, 2. * rest.x * rest.y), vec2(v.x * v.x - v.y * v.y, 2. * v.x * v.y), w), w, 1.);
}`,
  // strokes as a wave across their direction (way): ruled in small tiles to begin with, a little unevenly
  rule: `uniform sampler2D way;
uniform float gap;
uniform vec2 size;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 P = uv * size;
  float tile = gap * 7.;
  vec2 c = (floor(P / tile) + .5) * tile, v = heading(texture(way, c / size)), n = vec2(v.y, -v.x);
  if (n.x < 0.) n = -n;
  o = vec4(cos(2. * PI * dot(P - c, n) / gap) + .3 * (hash(P) - .5), 0., 0., 1.);
}`,
  // combed along
  comb: `uniform sampler2D a, way;
uniform float sigma;
void main() {
  float s = texture(a, uv).r, w = 1., h = ceil(2.2 * sigma), st = max(1., sigma / 5.);
  vec2 v0 = heading(texture(way, uv));
  for (int k = -1; k <= 1; k += 2) {
    vec2 v = v0 * float(k), p = uv;
    for (float u = st; u <= h; u += st) {
      p += v * px * st;
      vec2 q = heading(texture(way, p));
      if (dot(q, v) < 0.) q = -q;
      v = q;
      float g = exp(-u * u / (2. * sigma * sigma));
      s += g * texture(a, p).r;
      w += g;
    }
  }
  o = vec4(s / w, 0., 0., 1.);
}`,
  // and set evenly across: the cosine of the wave, and its sine as a vector across the stroke, so that no sign goes wrong between pixels
  ply: `uniform sampler2D a, way;
uniform float gap, wide;
void main() {
  vec2 v = heading(texture(way, uv)), n = vec2(v.y, -v.x);
  float c = 0., s = 0., w = 0., dc = 0., S = gap * wide;
  int h = int(ceil(2.4 * S));
  for (int i = -h; i <= h; i++) {
    float x = float(i), g = exp(-x * x / (2. * S * S)), ph = 2. * PI * x / gap, e = texture(a, uv + n * px * x).r;
    c += g * cos(ph) * e; s += g * sin(ph) * e; dc += g * e; w += g;
  }
  c = (c - exp(-2. * PI * PI * wide * wide) * dc) / w;
  s /= w;
  float A = sqrt(c * c + s * s) + .004;
  o = vec4(c / A, s / A * n.x, s / A * n.y, 1.);
}`,
  // the tone for the strokes: at a hard edge all light or all dark
  snap: `uniform sampler2D a;
uniform float gap, hi, lo, hard;
void main() {
  vec4 t = texture(a, uv);
  vec2 e = px * 1.5;
  vec2 G = vec2(texture(a, uv + vec2(e.x, 0.)).r - texture(a, uv - vec2(e.x, 0.)).r, texture(a, uv + vec2(0., e.y)).r - texture(a, uv - vec2(0., e.y)).r);
  float h = smoothstep(hard * .6, hard * 1.4, length(G) / 3. * gap / (hi - lo)), m = min(t.r, 1.);
  o = vec4(mix(m, m > mix(lo, hi, .45) ? 1. : 0., h), h, t.b, 1.);
}`,
  // and carried along each stroke, so that its width changes slowly
  reach: `uniform sampler2D a, way;
uniform float gap, sr;
void main() {
  vec4 c0 = texture(a, uv), s = c0;
  float w = 1.;
  vec2 v = heading(texture(way, uv)) * px, n = vec2(v.y * px.x / px.y, -v.x * px.y / px.x);
  for (int j = -1; j <= 1; j++) for (int i = -4; i <= 4; i++) {
    if (i == 0 && j == 0) continue;
    vec2 q = vec2(float(i) * .62, float(j) * .55);
    vec4 e = texture(a, uv + (v * q.x + n * q.y) * gap);
    float dd = e.r - c0.r, g = exp(-dot(q, q) / 2.4 - dd * dd / (2. * sr * sr));
    s += g * e;
    w += g;
  }
  o = s / w;
}`,
  // the drawing, at its own size: scale, how many of its pixels a point of the work is
  print: `uniform sampler2D a, tones, strokes, mouths;
uniform float gap, hi, lo, thin, fat, solid, scale;
uniform vec2 size;
const vec3 BLACK = vec3(5., 5., 5.) / 255., PAPER = vec3(242., 239., 234.) / 255., RED = vec3(227., 22., 11.) / 255., DEEP = vec3(143., 11., 7.) / 255.;
float cut(float x, float at) { return clamp((x - at) / max(fwidth(x), 1e-5) + .5, 0., 1.); }
void main() {
  // how far the middle of the nearest stroke is, and what tone it has there
  vec4 s = smoothRead(strokes, uv);
  vec2 q = s.yz;
  float sn = length(q), d = atan(sn, s.x) / (2. * PI) * gap;
  vec2 middle = uv - (sn > 1e-4 ? q / sn : vec2(0.)) * d / size;
  vec4 f = smoothRead(a, uv), h = texture(tones, middle), m = smoothRead(mouths, uv);
  // paper: a stroke of its width, but not across a thin dark mark; or bare, cut from the calm tone, or from the lines and hard edges
  float aa = .5 / scale, x = (h.r - lo) / (hi - lo), w = x <= 0. ? 0. : mix(thin, fat * gap, pow(min(x, 1.), .8));
  float stroke = w > thin * .4 ? 1. - smoothstep(w * .5 - aa, w * .5 + aa, d) : 0.;
  stroke *= cut(f.y, lo * .45) * cut(f.x, lo * .3) * cut(f.x + solid - texture(tones, uv).r, 0.);
  vec4 h0 = texture(tones, uv);
  float k = max(smoothstep(.05, .22, abs(f.x - f.y)), smoothstep(.12, .45, h0.g));
  vec3 col = mix(BLACK, PAPER, max(cut(mix(h0.r, f.x, k), hi), stroke));
  // red: flat in the light, with black strokes in it as it darkens, dark red strokes at the end
  float rx = clamp((h.b - .09) / .31, 0., 1.), rw = h.b <= .09 ? 0. : mix(thin, gap * 1.06, pow(rx, .85));
  if (gap - rw < 1.3 / scale) rw = gap * 2.;
  float rs = (rw > thin * .4 ? 1. - smoothstep(rw * .5 - aa, rw * .5 + aa, d) : 0.) * cut(f.z, .045), red = cut(f.w, .5);
  col = mix(col, mix(BLACK, rx < .16 ? DEEP : RED, rs), red);
  // a mouth: the black line between the lips, the light on them, the teeth
  col = mix(col, BLACK, m.g > .02 ? cut(m.g, .5) : 0.);
  col = mix(col, PAPER, m.b > .02 ? max(cut(m.b, .5) * red, cut(m.b, .8)) : 0.);
  o = vec4(col, 1.);
}`,
};

/** How finely the maps of the light and of the faces are laid out. */
const [ACROSS, DOWN] = [96, 54];
const RAD = Math.PI / 180;
/** From the middle of one of the track's faces to that of another. */
export const distance = (a, b) => Math.hypot(a.o[0] - b.o[0], a.o[1] - b.o[1]);
/** The middle of some points. */
export const middle = (points) => [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);

/** A smooth closed outline through some points, as the path of a canvas. */
export function outline(pen, points) {
  const n = points.length;
  const at = (i) => points[(i + n) % n];
  pen.beginPath();
  pen.moveTo(...points[0]);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    pen.bezierCurveTo(
      b[0] + (c[0] - a[0]) / 6,
      b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6,
      c[1] - (d[1] - b[1]) / 6,
      ...c,
    );
  }
  pen.closePath();
}

/** Who wears lipstick: how red the skin and the lips of each face in the track are, as means over its shot, so that no odd moment paints a
 *  mouth. */
function lipstick(track) {
  const means = new Map();
  let seen = [];
  for (const { cut, f: faces } of track.keys) {
    if (cut) seen = [];
    const met = new Set();
    for (const face of faces) {
      const [same] = seen
        .filter((other) => !met.has(other) && distance(other, face) < face.o[2] * 1.3)
        .sort((a, b) => distance(a, face) - distance(b, face));
      const mean = same ? means.get(same) : { n: 0, skin: 0, lips: 0 };
      mean.n++;
      mean.skin += face.r[0];
      mean.lips += face.r[1];
      means.set(face, mean);
      if (same) met.add(same);
    }
    seen = [...faces, ...seen.filter((other) => !met.has(other))];
  }
  return (face) => {
    const { n, skin, lips } = means.get(face);
    return lips - skin >= 0.045 * n || skin >= 0.45 * n; // or everything stands in red light
  };
}

/** Paints a mouth: its lips red, their middle a little blue; the line between them green; the light on them, or the teeth, more blue. From
 *  the lips' outline, the line's, the slant of the face and how much of the teeth is seen. False if it is too small. */
function paintMouth(pen, lips, between, slant, teeth) {
  const roll = Math.abs(slant) > Math.PI / 4 ? slant - (Math.sign(slant) * Math.PI) / 2 : slant;
  const [ux, uy] = [Math.cos(roll), Math.sin(roll)];
  const c = middle(lips);
  const along = (p) => (p[0] - c[0]) * ux + (p[1] - c[1]) * uy;
  const left = lips.reduce((z, p) => (along(p) < along(z) ? p : z));
  const right = lips.reduce((z, p) => (along(p) > along(z) ? p : z));
  const wide = Math.hypot(right[0] - left[0], right[1] - left[1]);
  if (wide < 5) return false;
  const fill = (colour, points) => {
    pen.fillStyle = colour;
    if (points) outline(pen, points);
    pen.fill();
  };
  const sized = (x, y) => lips.map((p) => [c[0] + (p[0] - c[0]) * x, c[1] + (p[1] - c[1]) * y]);
  pen.save();
  fill('#f00', sized(1.03, 1.06));
  pen.clip();
  fill('#000040', sized(0.86, 0.8));

  // the line, from corner to corner, bowed through the middle of the lips' inner outline
  const chord = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
  const inside = between.length ? middle(between) : c;
  const [nx, ny] = [(left[1] - right[1]) / wide, (right[0] - left[0]) / wide];
  const off = (inside[0] - chord[0]) * nx + (inside[1] - chord[1]) * ny;
  const m = [chord[0] + nx * off, chord[1] + ny * off];
  const bow = [2 * m[0] - chord[0], 2 * m[1] - chord[1]];
  const h = wide * 0.022;
  pen.beginPath();
  pen.moveTo(...left);
  pen.quadraticCurveTo(bow[0], bow[1] - h * 2, ...right);
  pen.quadraticCurveTo(bow[0], bow[1] + h * 2, ...left);
  fill('#0f0');

  const heights = between.map((p) => -(p[0] - m[0]) * uy + (p[1] - m[1]) * ux);
  const open = between.length ? Math.max(...heights) - Math.min(...heights) : 0;
  if (open > wide * 0.11 && teeth > 0.3) {
    // a crescent along the line, as high as the mouth is open
    const crescent = (more, colour) => {
      const [up, down] = [[], []];
      for (let j = 0; j <= 14; j++) {
        const v = 0.1 + (0.8 * j) / 14;
        const k = 1 - v;
        const x = k * k * left[0] + 2 * k * v * bow[0] + v * v * right[0];
        const y = k * k * left[1] + 2 * k * v * bow[1] + v * v * right[1];
        const round = Math.pow(Math.sin(Math.PI * Math.min(0.99, Math.max(0.01, j / 14))), 0.6);
        const half = (open * 1.1 * round + more) / 2;
        up.push([x + uy * half, y - ux * half]);
        down.push([x - uy * half, y + ux * half]);
      }
      pen.beginPath();
      for (const p of [...up, ...down.reverse()]) pen.lineTo(...p);
      fill(colour);
    };
    crescent(wide * 0.05, '#0f0');
    crescent(0, '#00f');
  } else {
    const x = m[0] + ux * wide * 0.1 - uy * wide * 0.12;
    const y = m[1] + uy * wide * 0.1 + ux * wide * 0.12;
    pen.beginPath();
    pen.ellipse(x, y, wide * 0.075, wide * 0.02, roll, 0, 7);
    fill('#00005a');
  }
  pen.restore();
  return true;
}

export class Press {
  /** Draws a loaded film on a canvas as large as the drawing is to be. `settings`: what is not as in LOOK; `track`: the film's light and faces;
   *  `across`: how many points across the work is for a picture 16 by 9, one of another shape gets about as many points in all. */
  constructor(canvas, film, { settings, track, across = 1080 }) {
    const g = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
    if (!g?.getExtension('EXT_color_buffer_float')) throw new Error('this Chrome has no WebGL2');
    const { width: W, height: H } = canvas;
    const w = Math.round(Math.min(across * Math.sqrt((9 / 16) * (W / H)), W) / 4) * 4;
    const h = Math.round((w * H) / W / 4) * 4;
    const s = { ...LOOK, ...settings };
    // the film and the drawing differ in shape by a hair, as a drawing is a whole and even number of pixels high
    const [a, b] = [film.videoWidth / film.videoHeight, W / H];
    const win = a > b ? [(1 - b / a) / 2, 0, b / a, 1] : [0, (1 - a / b) / 2, 1, a / b];
    // in a smaller drawing the strokes stand closer, but not as much closer as it is smaller, or they would run into grey
    const gap = Math.max(4, s.gap * Math.pow(Math.sqrt(W * H) / 1080, 0.55) * (w / W));
    Object.assign(this, { g, film, track, w, h, win, s: { ...s, gap }, scale: W / w });
    this.frame = g.createFramebuffer();
    this.vertex = this.compile(g.VERTEX_SHADER, VERTEX);
    this.shaders = new Map();
    this.sheets = new Map();
    this.wears = track && lipstick(track);
    this.mouths = Object.assign(document.createElement('canvas'), { width: 640, height: Math.round((640 * H) / W) });
    this.pen = this.mouths.getContext('2d', { alpha: false });
  }
  compile(type, source) {
    const { g } = this;
    const shader = g.createShader(type);
    g.shaderSource(shader, source);
    g.compileShader(shader);
    if (!g.getShaderParameter(shader, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(shader));
    return shader;
  }
  /** A step's shader, and where it takes what it is given. */
  shader(name) {
    const { g } = this;
    if (!this.shaders.has(name)) {
      const program = g.createProgram();
      g.attachShader(program, this.vertex);
      g.attachShader(program, this.compile(g.FRAGMENT_SHADER, HEAD + STEPS[name]));
      g.linkProgram(program);
      if (!g.getProgramParameter(program, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(program));
      const takes = Array.from({ length: g.getProgramParameter(program, g.ACTIVE_UNIFORMS) }, (_, i) => {
        const key = g.getActiveUniform(program, i).name;
        return [key, g.getUniformLocation(program, key)];
      });
      this.shaders.set(name, { program, takes });
    }
    return this.shaders.get(name);
  }
  texture() {
    const { g } = this;
    const texture = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, texture);
    for (const side of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, side, g.CLAMP_TO_EDGE);
    for (const way of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, way, g.LINEAR);
    return texture;
  }
  /** A sheet for a step to draw on, kept under its name. */
  sheet(name, w = this.w, h = this.h) {
    const { g, sheets } = this;
    if (!sheets.has(name)) {
      sheets.set(name, Object.assign(this.texture(), { w, h }));
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.FLOAT, null);
    }
    return sheets.get(name);
  }
  /** The film's frame, a canvas or a map as a sheet. */
  put(name, source, w = source.videoWidth ?? source.width, h = source.videoHeight ?? source.height) {
    const { g, sheets } = this;
    if (!sheets.has(name)) sheets.set(name, this.texture());
    const sheet = Object.assign(sheets.get(name), { w, h });
    g.bindTexture(g.TEXTURE_2D, sheet);
    if (source instanceof Float32Array) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.FLOAT, source);
    else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, source);
    return sheet;
  }
  /** One step, drawn on a sheet, or on the canvas if there is none. What it needs of the settings it finds by itself. */
  run(name, sheet, given) {
    const { g } = this;
    const { program, takes } = this.shader(name);
    const [w, h] = sheet ? [sheet.w, sheet.h] : [g.canvas.width, g.canvas.height];
    const from = given.a ?? given.way;
    const all = { ...this.s, px: [1 / w, 1 / h], ep: [1 / from.w, 1 / from.h], flip: sheet ? 1 : -1, ...given };
    g.useProgram(program);
    g.bindFramebuffer(g.FRAMEBUFFER, sheet ? this.frame : null);
    if (sheet) g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, sheet, 0);
    g.viewport(0, 0, w, h);
    let unit = 0;
    for (const [key, place] of takes) {
      const value = all[key];
      if (value instanceof WebGLTexture) {
        g.activeTexture(g.TEXTURE0 + unit);
        g.bindTexture(g.TEXTURE_2D, value);
        g.uniform1i(place, unit++);
      } else g[`uniform${value.length ?? 1}fv`](place, [value].flat());
    }
    g.drawArrays(g.TRIANGLES, 0, 3);
    return sheet;
  }

  /** The frame the film stands on, made simple; which way its edges run; and the light of its large parts. */
  simplify() {
    const { s, w, h } = this;
    const frame = this.run('load', this.sheet('frame'), { a: this.put('film', this.film), win: this.win });
    const raw = this.run('tensor', this.sheet('raw', w >> 1, h >> 1), { a: frame });
    const edges = this.run('gauss', this.sheet('edges', w >> 1, h >> 1), { a: raw, sigma: s.fine / 2 });
    let flat = frame;
    for (let i = 0; i < s.rounds; i++) {
      const carried = this.run('flow', this.sheet('carried'), { a: flat, t: edges, sigma: s.carry, sr: 0.25 });
      flat = this.run('crisp', this.sheet('crisp'), { a: carried, t: edges, sigma: 1.16, tau: 0.012 });
    }
    flat = this.run('flow', this.sheet('flat'), { a: flat, t: edges, sigma: s.soft, sr: 9 });
    const around = this.run('area', this.sheet('around', Math.ceil(w / 32), Math.ceil(h / 32)), { a: flat });
    return { flat, edges, around };
  }

  /** Draws the frame the film stands on. */
  draw() {
    const { s, w, h, scale } = this;
    const { gap } = s;
    const { flat, edges, around } = this.simplify();
    const known = this.follow();
    const tone = this.run('tone', this.sheet('tone'), { a: flat, around, ...known });

    const wide = { a: edges, sigma: (s.fine * Math.sqrt(1.6 * 1.6 - 1)) / 2 };
    const t = this.run('gauss', this.sheet('wide', w >> 1, h >> 1), wide);
    const found = this.run('line', this.sheet('found'), { a: tone, t });
    const lines = this.run('flow', this.sheet('lines'), { a: found, t, sigma: s.flow, sr: 9 });
    const small = this.run('quarter', this.sheet('small', w >> 2, h >> 2), { a: flat });
    const both = this.run('field', this.sheet('both'), { a: tone, lines, small, ...known });
    const field = this.run('flow', this.sheet('field'), { a: both, t: edges, sigma: s.soft, sr: 9 });

    const forms = this.run('tensor', this.sheet('forms', w >> 2, h >> 2), { a: small });
    const rest = [Math.sin(s.lean * RAD), -Math.cos(s.lean * RAD)];
    const turned = this.run('turn', this.sheet('turned', w >> 3, h >> 3), {
      a: forms,
      sigma: s.form / 4,
      rest,
      clear: 0.15,
    });
    const way = this.run('gauss', this.sheet('way', w >> 3, h >> 3), { a: turned, sigma: 1.1 });
    const strokes = this.run('rule', this.sheet('strokes'), { way, size: [w, h] });
    // combed until nothing is left of the tiles
    for (let i = 0; i < 13; i++) {
      const combed = this.run('comb', this.sheet('combed'), { a: strokes, way, sigma: gap * s.long });
      this.run('ply', strokes, { a: combed, way, wide: 0.5 });
    }
    const snapped = this.run('snap', this.sheet('snapped'), { a: tone });
    const tones = this.run('reach', this.sheet('tones'), { a: snapped, way, sr: 0.22 });

    const thin = Math.max(0.55, s.thin / scale);
    this.run('print', null, { a: field, tones, strokes, mouths: known.mouths, thin, scale, size: [w, h] });
    if (this.g.isContextLost()) throw new Error('the graphics card has let go of the drawing: start again');
  }

  /** For the track: how light each place of the frame is, how red, and how strong its red, W by H of them. */
  measure(W, H) {
    const { g } = this;
    const { flat, around } = this.simplify();
    this.run('light', this.sheet('light', W, H), { a: flat, around });
    const numbers = new Float32Array(W * H * 4);
    g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, numbers);
    const [value, redness, red] = [0, 1, 2].map((k) =>
      Float32Array.from({ length: W * H }, (_, i) => numbers[i * 4 + k]),
    );
    return { value, redness, red };
  }

  /** What the track says of this moment, as small pictures for the steps to read. map: in each place, the light that counts as light there,
   *  how strong its white lines are, its contrast, how much its red is strengthened; faces: red round a face, blue on it; mouths: as
   *  paintMouth leaves them; and lipstick: how red lips are in this film. */
  follow() {
    const { s, track, pen, mouths } = this;
    const [wx, wy, ww, wh] = this.win;
    const { keys, ratio } = track;
    const now = this.film.currentTime + 0.004;
    const a = keys.findLast((key) => key.t <= now) ?? keys[0];
    const after = keys[keys.indexOf(a) + 1];
    const b = after && !after.cut ? after : a;
    const u = b === a ? 0 : Math.min(1, (now - a.t) / (b.t - a.t));
    const mix = (x, y) => x + (y - x) * u;
    const mixed = (x, y) => x.map((v, k) => mix(v, y[k] ?? v));

    const map = new Float32Array(ACROSS * DOWN * 4);
    const near = new ImageData(ACROSS, DOWN);
    const whole = [mix(a.b, b.b) * s.shade, 1, s.contrast, mix(a.r, b.r)];
    for (let k = 0; k < map.length; k += 4) map.set(whole, k);
    const X = (x) => (x - wx) / ww;
    const Y = (y) => (y * ratio - wy) / wh;
    /** Goes over a soft oval on the maps: whole to `from` of its size, gone at `to`. */
    const lay = ([cx, cy, rx, ry, turn], grow, from, to, put) => {
      const reach = Math.max(rx, ry) * grow * to;
      const [c, d] = [Math.cos(turn), Math.sin(turn)];
      const x1 = Math.min(ACROSS - 1, Math.ceil(X(cx + reach) * ACROSS));
      const y1 = Math.min(DOWN - 1, Math.ceil(Y(cy + reach) * DOWN));
      for (let y = Math.max(0, Math.floor(Y(cy - reach) * DOWN)); y <= y1; y++)
        for (let x = Math.max(0, Math.floor(X(cx - reach) * ACROSS)); x <= x1; x++) {
          const e = wx + ((x + 0.5) / ACROSS) * ww - cx;
          const f = (wy + ((y + 0.5) / DOWN) * wh) / ratio - cy;
          const r = Math.hypot((e * c + f * d) / (rx * grow), (-e * d + f * c) / (ry * grow));
          if (r >= to) continue;
          const v = r <= from ? 1 : 1 - (r - from) / (to - from);
          put((y * ACROSS + x) * 4, v * v * (3 - 2 * v));
        }
    };

    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, mouths.width, mouths.height);
    pen.globalCompositeOperation = 'lighter'; // each colour means something else, so they add up
    const painted = [];
    for (const f of a.f) {
      // the same face in the next key: the nearest one
      const next = b.f.reduce((z, q) => (z && distance(z, f) <= distance(q, f) ? z : q), null);
      const g = next && distance(next, f) < f.o[2] ? next : f;
      const oval = mixed(f.o, g.o);
      const light = mix(f.h, g.h) * s.faceShade;
      const contrast = s.faceContrast || mix(f.g, g.g);
      lay(oval, 1, 0.86, 1.16, (k, v) => {
        map[k] += (light - map[k]) * v;
        map[k + 2] += (contrast - map[k + 2]) * v;
        near.data[k + 2] = Math.max(near.data[k + 2], v * 255);
      });
      lay(oval, 1.9, 0.75, 1.05, (k, v) => (near.data[k] = Math.max(near.data[k], v * 255)));
      f.e.forEach((eye, k) => {
        const [x, y, rx, ry, turn, own] = mixed(eye, g.e[k]);
        lay([x, y, rx, Math.max(ry, rx * 0.42), turn], 1.3, 0.75, 1.3, (k, v) => {
          map[k] += (own * s.faceShade - map[k]) * v;
          map[k + 1] += (0.35 - map[k + 1]) * v;
          map[k + 2] += (Math.max(3, contrast) - map[k + 2]) * v;
        });
      });

      const man = s.men.some(
        ([from, to, x0, y0, x1, y1]) =>
          now >= from && now < to && f.o[0] > x0 && f.o[0] < x1 && f.o[1] * ratio > y0 && f.o[1] * ratio < y1,
      );
      if (!s.lips || man || (s.lips === 'film' && !this.wears(f))) continue;
      const points = (flat) =>
        Array.from({ length: flat.length / 2 }, (_, k) => [
          X(flat[2 * k]) * mouths.width,
          Y(flat[2 * k + 1]) * mouths.height,
        ]);
      const [lips, between] = [points(mixed(f.l, g.l)), points(mixed(f.i, g.i))];
      if (!paintMouth(pen, lips, between, f.o[4], mix(f.t, g.t))) continue;
      const [skin, lip] = f.r;
      const more = lip - skin;
      painted.push(
        more > 0.07 ? [skin + more * 0.5, Math.max(0.03, more * 0.22), more * s.lipMiddle] : [0.12, 0.05, 0],
      );
    }
    for (const [from, to, x, y, rx, ry, times] of s.spots)
      if (now >= from && now < to)
        lay([x, y / ratio, rx, ry, 0], 1, 0.45, 1.25, (k, v) => (map[k] *= 1 + (1 / times - 1) * v));

    return {
      map: this.put('map', map, ACROSS, DOWN),
      faces: this.put('faces', near),
      mouths: this.put('mouths', mouths),
      lipstick: painted.length
        ? [0, 1, 2].map((k) => painted.reduce((sum, p) => sum + p[k], 0) / painted.length)
        : [0, 0, 0],
    };
  }
}
