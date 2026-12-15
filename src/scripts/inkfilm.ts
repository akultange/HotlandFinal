/* The drawn film of «Ваш праздник, ваш сценарий» (Parties.astro): one film, a chapter for each occasion.
   (Phase 8 of the club's notes, edition 1.5, pp. 14–15: "a drawn adult-comic video; during the camera's fly-around,
   contour lines draw the person and the whole space"; "cycle: fly-around, graphics and drawing, the real room and the
   situation, then the next fly-around"; the hero our own, between Harry of «Гангстерленд» and John Wick.)
   Each chapter is one camera move round our hero at the occasion (public/media/pty-film-*.mp4, tools/inkfilm). The
   film draws it as it plays, in the GPU, every frame:
     a line of light rises from the floor (as the scan in Darya's video does, in the club's red): under it the pen has
       passed and the clip is drawn, the contours where it passes, the hatching after them, then the light, then the
       red; over it, what was there before;
     the drawing is the club's: its dark as the page, the light in paper white (flat where the light is full, hatched
       where it falls off), crisp contours and only the club's red (tools/inkfilm/ink.py is the same look in Python);
     then the line rises again and under it is the room as it is (the club's own photographs and film come at the end
       of January, notes V04: they go in as the clips, and are drawn by the same pen);
     then the next chapter's line rises over the room.
   The chapters follow one another while nobody has chosen; a guest's choice plays that chapter now (or as soon as
   the line on its way has crossed) and again after itself. The clock is each clip's own (currentTime), so nothing
   runs ahead of a clip that waits for the network. Returns null where there is no WebGL: the stage keeps its
   stills. */

export type FilmClip = {
  /** the clip */
  src: string;
  /** its levels: the light that is the clip's black and its white (from tools/inkfilm/levels.py) */
  lo: number;
  hi: number;
  /** when its second line (to the room as it is) sets out, in seconds of the chapter */
  real?: number;
  /** its camera's motion, a sample every quarter second of the clip: the picture's slide (its width and height a
   *  second, right and down) and growth (ln(scale) a second); src/data/inkmotion.ts, tools/inkfilm/motion.py */
  mv?: [number, number, number][];
};
export type Film = {
  /** begins with chapter k, already drawn: its still on the stage comes alive (the stage's stills are the chapters'
   *  first frames drawn by this film: ?ptydebug, at(k, -1)) */
  start: (k: number) => void;
  /** a guest's choice */
  go: (k: number) => void;
  /** out of view, or back */
  pause: (v: boolean) => void;
  /** the chosen chapter plays again after itself instead of the next */
  hold: (v: boolean) => void;
  chapter: () => number;
  /** the chapter's progress, 0..1 (for the fuse in the script) */
  progress: () => number;
  destroy: () => void;
  /** (tests: ?ptydebug) the frame at chapter k, `t` seconds in, the line as in that moment */
  at?: (k: number, t: number, before?: { k: number; t: number; mode: 0 | 1 | 2 }) => Promise<void>;
  /** (tests) the same, with the clips' frames given as pictures (a headless browser doesn't show a seek's frame) */
  frame?: (k: number, t: number, src: string, before?: { k: number; mode: 0 | 1 | 2; src?: string }) => Promise<void>;
};

const RATE = 0.85;      // the clips play a little slower than they were made: room for the drawing and the room
const CROSS = 1.25;     // the line's crossing, in seconds
const REAL = 3.5;       // when the second line sets out (a clip's own `real` may say otherwise)
const DRAWN = 3;        // (age that is surely drawn)
// At most this many pictures a second (2026-12-15, Luka: "i hear how my pc gets louder on that section"): while a line
// crossed or the pen was at work it drew one for every frame of the screen, 60 to 165 a second, each pixel 49 reads of
// the clip; the clips themselves have 24 frames a second, and the line moves as smoothly at this
const FPS = 30;
// A chapter waits for its clip's first frame before its line sets out, this long at most (then it goes anyway)
const WAIT = 1.6;
// The join (2026-12-16, the review call of 15 December, Levonika: «на повороте динамику соединить, а то он живет
// отдельной жизнью»; Luka: the loops don't meet): each clip is its own camera move, and at a change the new one set out
// from its own start as the old one still swung or pushed in, two moves at once. Now the new chapter's picture starts
// moving as the old one was (its slide and growth at that moment, from the clips' measured motion: mv) and comes round
// to its own move over this many seconds, so the turn runs on through the change as one move. Where that asks for more
// of the clip than the frame shows, the picture starts a little grown, and lets it go slowly over the chapter.
const JOIN = 0.8;
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const joinLeft = (t: number) => (t >= 2.6 ? 0 : Math.exp(-Math.max(0, t) / JOIN) * (1 - sstep(1.6, 2.6, t)));
const marginLeft = (t: number) => 1 - sstep(0, 5.5, t);
const NONE = [0, 0, 0, 0];

const VS = `attribute vec2 a_p; varying vec2 v_uv; void main() { v_uv = a_p * 0.5 + 0.5; gl_Position = vec4(a_p, 0.0, 1.0); }`;
const FS = (hi: boolean) => `precision ${hi ? 'highp' : 'mediump'} float;
varying vec2 v_uv;
uniform sampler2D u_t0;    // the clip under the line
uniform sampler2D u_t1;    // what is over it
uniform vec2 u_px;         // one pixel of a clip, in its uv
uniform vec4 u_map;        // the canvas's uv to a clip's: scale, offset
uniform vec2 u_lv0, u_lv1; // each one's levels
uniform float u_below;     // 0: drawn (as the pen passes), 1: the room as it is
uniform float u_above;     // 0: the room as it is, 1: drawn, 2: the dark
uniform float u_ft;        // seconds since the line set out from under the frame
uniform vec2 u_res;        // the canvas, in pixels
uniform float u_boil;      // the lines' boil: a whole number, a few times a second
uniform vec4 u_j0, u_j1;   // each one's join to the move before it: its slide and growth at the start, its margin
uniform vec2 u_fg0, u_fg1; // how much of the join is left (it dies away), and of the margin (more slowly)

const vec3 ROOM = vec3(0.0549, 0.0510, 0.0510);    // the rooms' black (global.css, --room-black)
const vec3 PAPER = vec3(0.925, 0.925, 0.929);      // the brand's white
// (the review call of 15 December: «когда графика поднимается, тоже этот цвет углубить»: the line, the pen's heat and
// the red the drawing keeps are the glow's deeper red now, Levonika's, as the rest of the site's: --light #e3160b, its
// core --light-core, and a velvet that goes to #960c08 in the dark, where it was a pinkish crimson)
const vec3 LIGHT = vec3(0.890, 0.086, 0.043);      // the light (--light, #e3160b)
const vec3 CORE = vec3(1.0, 0.886, 0.831);         // its white-hot core (--light-core, #ffe2d4)
const vec3 VELVET = vec3(0.70, 0.055, 0.035);
const float Y0 = -0.16;
const float Y1 = 1.16;
const float CROSS = ${CROSS.toFixed(3)};

float sstep(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// a layer of hatching: pen strokes across n (lines along the form), each broken where the pen lifts and swelling as it
// presses, as an inker's are
float hatchLines(vec2 P, vec2 n, float period, float width, float wob, float seed) {
  float u = (dot(P, n) + wob) / period;
  float idx = floor(u + 0.5);
  float along = dot(P, vec2(-n.y, n.x));
  float lift = sstep(0.16, 0.24, noise(vec2(idx * 1.7 + seed, along / 23.0 + idx * 3.1)));
  float press = 0.7 + 0.6 * noise(vec2(idx * 2.3 + seed, along / 29.0));
  float d = abs(u - idx) * period;
  float w = width * press;
  return (1.0 - sstep(w - 0.5, w + 0.5, d)) * lift;
}
vec3 hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-6)), d / (q.x + 1e-6), q.x);
}
vec3 room(sampler2D t, vec2 uv) { return max(texture2D(t, uv).rgb, ROOM); }
// a clip's picture as its join to the move before it shows it: grown about its middle and slid (scripts: join())
vec2 xf(vec2 uv, vec4 j, vec2 fg) { float S = exp(j.z * fg.x) * (1.0 + j.w * fg.y); return 0.5 + (uv - 0.5) / S - j.xy * fg.x; }

// The drawing of a clip at uv, \`age\` seconds after the pen passed: its colour; how much of it is line (the pen's
// heat lights the lines) and its light.
vec3 drawn(sampler2D t, vec2 uv, vec2 lv, float age, out float line, out float lum) {
  float sb = 0.0, s8 = 0.0, gx = 0.0, gy = 0.0;
  vec3 c8 = vec3(0.0);
  for (int j = -3; j <= 3; j++) {
    for (int i = -3; i <= 3; i++) {
      vec2 o = vec2(float(i), float(j));
      vec3 c = texture2D(t, uv + o * u_px).rgb;
      float y = dot(c, vec3(0.299, 0.587, 0.114));
      float r2 = dot(o, o);
      float w = exp(-r2 / 5.12), w8 = exp(-r2 / 1.28);
      sb += w * y; s8 += w8 * y; c8 += w8 * c;
      gx += o.x * w * y; gy += o.y * w * y;
    }
  }
  // the levels and the curve after the blur (the same to the eye, and 49 powers fewer)
  float span = max(0.05, lv.y - lv.x);
  float tb = clamp((sb / 15.2537 - lv.x) / span, 0.0, 1.0);
  float t8 = clamp((s8 / 4.0209 - lv.x) / span, 0.0, 1.0);
  float Lb = pow(tb, 0.85), L8 = pow(t8, 0.85);
  float g = 8.0 * 0.85 * pow(max(tb, 0.03), -0.15) / span * length(vec2(gx, gy)) / 32.849;
  vec3 C = c8 / 4.0209;
  float T = 0.43;
  float white = sstep(T - 0.025, T + 0.025, Lb);
  float k = sstep(T - 0.30, T, Lb) * (1.0 - white);
  vec2 P = vec2(uv.x, 1.0 - uv.y) / u_px;
  // the inker's two slants, the second across the first where the light is lower
  vec2 hn = vec2(0.7431, 0.6691);
  float wob = (noise(P / 50.0 + u_boil * vec2(3.7, 1.9)) - 0.5) * 0.9;
  float hatch = max(hatchLines(P, hn, 5.5, 0.3 + 1.5 * k, wob, 0.0) * sstep(0.05, 0.25, k),
                    hatchLines(P, vec2(0.6691, -0.7431), 6.0, 0.25 + 1.1 * k, wob, 17.0) * sstep(0.5, 0.75, k));
  float edge = sstep(0.10, 0.28, g);
  float detail = sstep(0.012, 0.04, Lb - L8) * white;
  // the pen: the contours where it passes, the hatching after, then the light, then the red
  float n = noise(P / 90.0) * 0.65 + noise(P / 31.0) * 0.35;
  float c = sstep(0.0, 0.08, age);
  float hh = sstep(0.25 + 0.5 * n, 0.55 + 0.5 * n, age);
  float ff = sstep(0.45 + 0.5 * n, 0.8 + 0.5 * n, age);
  float rr = sstep(1.0, 1.5, age);
  float paper = max(edge * c * (1.0 - 0.1 * ff) * (1.0 - white * ff), max(hatch * hh, white * ff)) * (1.0 - 0.85 * detail * ff);
  vec3 h = hsv(C);
  float red = sstep(0.5, 0.68, h.y) * sstep(0.15, 0.3, h.z) * max(1.0 - sstep(0.022, 0.034, h.x), sstep(0.956, 0.967, h.x)) * rr;
  line = max(edge * c, hatch * hh);
  lum = Lb;
  return mix(mix(ROOM, PAPER, paper), VELVET * (0.5 + 0.5 * h.z), red);
}

void main() {
  vec2 uv = (v_uv - 0.5) * u_map.xy + 0.5 + u_map.zw;
  vec2 uv0 = xf(uv, u_j0, u_fg0), uv1 = xf(uv, u_j1, u_fg1);
  // the line: ragged, rising from under the frame
  float yf = v_uv.y + (noise(vec2(v_uv.x * 5.0, u_ft * 0.8)) - 0.5) * 0.08 + (noise(vec2(v_uv.x * 21.0, u_ft * 2.3 + 7.0)) - 0.5) * 0.022;
  float front = Y0 + u_ft / CROSS * (Y1 - Y0);
  float age = (front - yf) / (Y1 - Y0) * CROSS;     // seconds since the line passed (under 0: still to come)
  float dpx = (front - yf) * u_res.y;
  float line = 0.0, lum = 0.0;
  vec3 col;
  // the mesh of light the line leaves for a moment on what it passes (as the scan's in Darya's video)
  vec2 q = fract(gl_FragCoord.xy / max(3.0, u_res.y / 150.0)) - 0.5;
  float dots = 1.0 - sstep(0.17, 0.32, length(q));
  if (age >= 0.0) {
    if (u_below < 0.5) {
      col = drawn(u_t0, uv0, u_lv0, age, line, lum);
      float pen = exp(-age / 0.22);
      col = mix(col, mix(LIGHT, CORE, pen * pen), clamp(line * pen * 1.4, 0.0, 1.0));
      col += LIGHT * pen * 0.07 + mix(LIGHT, CORE, 0.25) * dots * exp(-age / 0.14) * (0.12 + 0.88 * lum) * 0.9;
    } else if (age < 0.8) {
      vec3 ink = drawn(u_t0, uv0, u_lv0, ${DRAWN.toFixed(1)}, line, lum);
      float burn = exp(-age / 0.12);
      col = mix(room(u_t0, uv0), ink, burn * 0.85);
      col = mix(col, mix(LIGHT, CORE, burn * burn), clamp(line * burn, 0.0, 1.0));
      col += mix(LIGHT, CORE, 0.25) * dots * exp(-age / 0.12) * (0.12 + 0.88 * lum) * 0.7;
    } else col = room(u_t0, uv0);
  } else {
    if (u_above < 0.5) col = room(u_t1, uv1);
    else if (u_above < 1.5) col = drawn(u_t1, uv1, u_lv1, ${DRAWN.toFixed(1)}, line, lum);
    else col = ROOM;
    col += LIGHT * 0.32 * exp(age / 0.05) * (0.3 + col);  // the heat ahead of the line
  }
  // the line itself: white-hot in its middle, the club's red round it
  col += CORE * exp(-abs(dpx) / 1.1) * 0.9 + LIGHT * exp(-abs(dpx) / 16.0) * 0.28;
  gl_FragColor = vec4(col, 1.0);
}`;

type Above = { tex: WebGLTexture; mode: 0 | 1 | 2; lv: [number, number]; video: HTMLVideoElement | null; same?: boolean; j?: number[]; fg?: [number, number] };

// (drawn: its picture can be read straight after, before the page shows it; its drawing isn't kept)
const SAID = new Event('hl:drawn');

export function inkFilm(
  canvas: HTMLCanvasElement,
  clips: FilmClip[],
  o: {
    /** where the clips' videos wait (hidden; a phone's Safari decodes only what is in the page) */
    host: HTMLElement;
    /** a new chapter begins (auto: by itself, not by a guest's choice) */
    onChapter?: (k: number, auto: boolean) => void;
    /** every frame of the screen while it plays: the chapter and how far along it is */
    onTick?: (k: number, p: number) => void;
    /** the first picture is on the canvas */
    onFirst?: () => void;
    /** it can't play here after all (a phone in low-power mode, the GPU lost): back to the stills */
    onFail?: () => void;
    debug?: boolean;
  },
): Film | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: !!o.debug, powerPreference: 'low-power' })
      || (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
  } catch { gl = null; }
  if (!gl) return null;
  const g = gl;
  const hp = g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT);
  const shader = (type: number, src: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, src);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.warn('[inkfilm]', g.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = shader(g.VERTEX_SHADER, VS), fs = shader(g.FRAGMENT_SHADER, FS(!!hp && hp.precision > 0));
  if (!vs || !fs) return null;
  const prog = g.createProgram()!;
  g.attachShader(prog, vs);
  g.attachShader(prog, fs);
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) { console.warn('[inkfilm]', g.getProgramInfoLog(prog)); return null; }
  g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const ap = g.getAttribLocation(prog, 'a_p');
  g.enableVertexAttribArray(ap);
  g.vertexAttribPointer(ap, 2, g.FLOAT, false, 0, 0);
  const U = (n: string) => g.getUniformLocation(prog, n);
  const u = { t0: U('u_t0'), t1: U('u_t1'), px: U('u_px'), map: U('u_map'), lv0: U('u_lv0'), lv1: U('u_lv1'), below: U('u_below'), above: U('u_above'), ft: U('u_ft'), res: U('u_res'), boil: U('u_boil'), j0: U('u_j0'), j1: U('u_j1'), fg0: U('u_fg0'), fg1: U('u_fg1') };
  g.uniform1i(u.t0, 0);
  g.uniform1i(u.t1, 1);
  g.uniform2f(u.px, 1 / 1280, 1 / 720);
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  const texture = () => {
    const t = g.createTexture()!;
    g.bindTexture(g.TEXTURE_2D, t);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([14, 13, 13]));
    return t;
  };
  const upload = (t: WebGLTexture, src: TexImageSource) => {
    g.bindTexture(g.TEXTURE_2D, t);
    try { g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, src); } catch { /* (not ready) */ }
  };

  const vids = clips.map((c) => {
    const v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('muted', '');
    v.disablePictureInPicture = true;
    v.preload = 'none';
    v.className = 'pty-src';
    v.setAttribute('aria-hidden', 'true');
    v.tabIndex = -1;
    v.dataset.src = c.src;
    o.host.append(v);
    return v;
  });
  const want = (n: number) => {
    const v = vids[n];
    if (v && !v.getAttribute('src')) { v.preload = 'auto'; v.src = v.dataset.src!; v.load(); }
  };
  const texs = clips.map(() => texture());
  let spare = texture();
  const dark = texture();
  // Each clip's picture kept ready while it waits its turn: its first frame, put in its texture as soon as it is there
  // (loaded, or wound back to its start after it has played), so a chapter's line never rises over an empty texture.
  // That was the black second on every change (2026-12-15, Luka of the computer: "on every change of video 1 second
  // this black screen appears"): the line set out over a clip still loading or still winding back, and under it
  // the pen drew the texture's dark.
  vids.forEach((v, i) => {
    const prime = () => { if (i !== k && above?.video !== v && v.readyState >= 2) upload(texs[i], v); };
    v.addEventListener('loadeddata', prime);
    v.addEventListener('seeked', prime);
  });
  const rewind = (v: HTMLVideoElement) => { if (v.currentTime > 0.05) try { v.currentTime = 0; } catch { /* (not loaded) */ } };

  // each chapter's join to the move before it: the slide (in the clip's uv) and growth (ln) it starts with, and its margin
  const jj: number[][] = clips.map(() => NONE.slice());
  let win: [number, number] = [1, 1];  // how much of a clip the canvas shows, across and up (size())
  const vel = (n: number, t: number) => {
    const mv = clips[n].mv;
    if (!mv || !mv.length) return [0, 0, 0];
    const x = Math.min(mv.length - 1, Math.max(0, t / 0.25)), i = Math.floor(x), j = Math.min(mv.length - 1, i + 1), f = x - i;
    return [0, 1, 2].map((c) => mv[i][c] + (mv[j][c] - mv[i][c]) * f);
  };
  // chapter n begins over chapter k as it is now: n's picture starts with what k's move has and n's lacks, dying away
  const join = (n: number) => {
    const vo = vel(k, vids[k].currentTime), vi = vel(n, 0);
    const cap = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    // (per second of the screen; the slide right and down in the picture is, in the clip's uv, right and up)
    const ex = cap(-(vo[0] - vi[0]) * RATE * JOIN, 0.06), ey = cap((vo[1] - vi[1]) * RATE * JOIN, 0.06);
    const lz = cap(-(vo[2] - vi[2]) * RATE * JOIN, 0.12);
    const need = Math.max(win[0] / (1 - 2 * Math.abs(ex)), win[1] / (1 - 2 * Math.abs(ey)));
    const m = need > Math.exp(lz) ? need / Math.exp(lz) - 1 + 0.006 : 0;
    jj[n] = [ex, ey, lz, m];
  };

  let k = -1;                       // the chapter under the line
  let phase: 'draw' | 'real' = 'draw';
  let above: Above | null = null;   // what the line rises over, while it crosses
  let queued = -1;
  let held = false;
  let paused = true;
  let started = false;
  let first = false;
  let dead = false;
  let raf = 0;
  let ahead = 0;                    // (the first chapter: drawn already, its line long gone)
  let frozen = false;               // (tests: the clips' frames come as pictures)
  let waiting = -1;                 // a chapter waiting for its clip's first frame (begin), since when, and how it came
  let waitSince = 0;
  let waitAuto = false;
  let got = false;                  // the first chapter's clip has given the canvas a picture (until then: the still)
  let drewAt = -1e9;                // (the wall clock, ms, of the last picture: FPS)
  // the chapter's clock: the clip's own time (so nothing runs ahead of a clip that waits for the network), carried
  // between its frames by the wall clock (a clip's time can move in its frames' steps, and a line moved by it would
  // jump some thirty pixels a step)
  let T = 0, wall = 0, lastV = -1, drawnAt = -1;
  const tick = () => {
    const now = performance.now() / 1000;
    if (k < 0) { wall = now; return; }
    const v = vids[k];
    const vt = v.currentTime / RATE;
    const moving = !v.paused && !v.seeking && !v.ended && v.readyState >= 3;
    if (!moving || Math.abs(vt - T) > 0.15) T = vt;
    else T = Math.max(T, T + (now - wall) + (vt - T) * 0.08);
    wall = now;
  };
  const realAt = (n: number) => clips[n].real ?? REAL;
  const length = (n: number) => {
    const d = vids[n].duration;
    return (isFinite(d) && d > 0 ? d : 7.04) / RATE - CROSS;
  };
  const ft = () => (phase === 'draw' ? T + ahead : T - realAt(k));
  const crossing = () => k >= 0 && ft() < CROSS + 0.05;

  const play = (v: HTMLVideoElement) => {
    v.playbackRate = RATE;
    const p = v.play();
    if (p) p.catch((e: DOMException) => { if (e && e.name === 'NotAllowedError') fail(); });
  };

  // a chapter begins: the new line rises over the chapter as it is now (the room, or its drawing). The first begins
  // drawn: it is the still on the stage, come alive.
  const begin = (n: number, auto: boolean) => {
    n = ((n % clips.length) + clips.length) % clips.length;
    want(n);
    want((n + 1) % clips.length);
    // (a clip with no frame yet: the chapter waits for it, the one on the stage holding, WAIT at most: loop)
    if (k >= 0 && n !== k && vids[n].readyState < 2) {
      if (waiting !== n) { waiting = n; waitSince = performance.now(); waitAuto = auto; }
      if (performance.now() - waitSince < WAIT * 1000) return;
    }
    waiting = -1;
    ahead = 0;
    if (k < 0) {
      above = null;
      ahead = 99;
      // (on a computer the other clips are fetched once the first has begun, so a guest's choice never waits for one;
      // a phone fetches the next only)
      if (matchMedia('(min-width: 900px)').matches) setTimeout(() => { if (!dead) clips.forEach((_, i) => want(i)); }, 2500);
    } else {
      const lv: [number, number] = [clips[k].lo, clips[k].hi];
      const mode = phase === 'real' ? 0 : 1;
      if (n === k) {
        // the same chapter again: the line rises over its last frame, which stays (its clip is wanted from the start)
        const t = texs[k];
        texs[k] = spare;
        spare = t;
        above = { tex: t, mode, lv, video: null, j: jj[k].slice(), fg: [joinLeft(T), marginLeft(T)] };
      } else above = { tex: texs[k], mode, lv, video: vids[k] };
    }
    if (k >= 0) join(n); else jj[n] = NONE.slice();
    k = n;
    phase = 'draw';
    T = 0;
    lastV = -1;
    const v = vids[n];
    if (!v.paused) v.pause();
    // (wound back only if it has moved: a clip waiting at its start keeps its first frame, where winding it back lost it
    // for as long as the seek took)
    rewind(v);
    if (!paused) play(v);
    o.onChapter?.(n, auto);
  };

  // the chapter's own course: its second line, then the next chapter (or this one again); a guest's choice that
  // waited for a line to cross
  const course = () => {
    if (phase === 'draw' && T >= realAt(k) && queued < 0) {
      phase = 'real';
      above = { tex: texs[k], mode: 1, lv: [clips[k].lo, clips[k].hi], video: null, same: true };
    }
    if (above && ft() > CROSS + 0.1) {
      // (the chapter that has gone, wound back to its start at once: its first frame is ready for its next turn)
      if (above.video && above.video !== vids[k]) { above.video.pause(); rewind(above.video); }
      above = null;
    }
    // (a chapter waiting for its clip: its line sets out as soon as the clip has a frame, or WAIT has passed)
    if (waiting >= 0) {
      if (vids[waiting].readyState >= 2 || performance.now() - waitSince >= WAIT * 1000) begin(waiting, waitAuto);
      return;
    }
    if (queued >= 0 && !crossing()) { const n = queued; queued = -1; begin(n, false); return; }
    if (phase === 'real' && !above && (T >= length(k) || vids[k].ended)) begin(held ? k : k + 1, !held);
  };

  const size = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (w > 1600) { h = Math.round((h * 1600) / w); w = 1600; }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // the clip covers the canvas (its sides cut, or its top and foot)
    const A = 16 / 9, C = w / h;
    g.viewport(0, 0, w, h);
    win = [C > A ? 1 : C / A, C > A ? A / C : 1];
    g.uniform4f(u.map, win[0], win[1], 0, 0);
    g.uniform2f(u.res, w, h);
  };

  const render = () => {
    if (k < 0 || dead) return;
    const v = vids[k];
    if (!frozen && v.readyState >= 2) { upload(texs[k], v); got = true; }
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, texs[k]);
    g.uniform2f(u.lv0, clips[k].lo, clips[k].hi);
    g.uniform1f(u.below, phase === 'draw' ? 0 : 1);
    g.uniform1f(u.ft, Math.max(0, ft()));
    g.uniform1f(u.boil, Math.floor(T * 8) % 3);
    // (each picture as its join shows it: the chapter's own; over the line, the chapter before, at its own moment)
    const j0 = jj[k];
    g.uniform4f(u.j0, j0[0], j0[1], j0[2], j0[3]);
    g.uniform2f(u.fg0, joinLeft(T), marginLeft(T));
    let j1 = NONE, fg1: [number, number] = [0, 0];
    if (above?.same) { j1 = j0; fg1 = [joinLeft(T), marginLeft(T)]; }
    else if (above?.video) { const ka = vids.indexOf(above.video), ta = above.video.currentTime / RATE; if (ka >= 0) { j1 = jj[ka]; fg1 = [joinLeft(ta), marginLeft(ta)]; } }
    else if (above?.j && above.fg) { j1 = above.j; fg1 = above.fg; }
    g.uniform4f(u.j1, j1[0], j1[1], j1[2], j1[3]);
    g.uniform2f(u.fg1, fg1[0], fg1[1]);
    if (!frozen && above?.video && above.video.readyState >= 2 && above.tex !== texs[k]) upload(above.tex, above.video);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, above ? above.tex : dark);
    g.uniform2f(u.lv1, above ? above.lv[0] : 0, above ? above.lv[1] : 1);
    g.uniform1f(u.above, above ? above.mode : 2);
    g.drawArrays(g.TRIANGLES, 0, 3);
    // (said on the canvas, for whoever reads its picture as it is drawn: the wall's light, scripts/pictures.ts)
    canvas.dispatchEvent(SAID);
    drawnAt = T;
    // (shown only once the clip has given it a picture: before that the canvas was the texture's dark, laid over the
    // stage's still)
    if (!first && got) { first = true; o.onFirst?.(); }
  };

  const loop = () => {
    raf = 0;
    if (paused || dead) return;
    tick();
    course();
    // a new picture every frame of the screen while a line crosses or the pen is at work; otherwise only when the
    // clip has a new frame or the lines boil (a drawing that holds costs a third as much)
    // (and never more than FPS pictures a second)
    const vt = vids[k].currentTime;
    const busy = !!above || ft() < CROSS + 2;
    const now = performance.now();
    if (now - drewAt >= 1000 / FPS - 4 && T !== drawnAt && (busy || vt !== lastV || Math.floor(T * 8) !== Math.floor(drawnAt * 8))) { lastV = vt; drewAt = now; render(); }
    o.onTick?.(k, Math.min(1, Math.max(0, T / length(k))));
    raf = requestAnimationFrame(loop);
  };

  // (a new size clears the canvas, so it is drawn again at once, in the same frame, playing or not: on a computer the
  // stage stands as tall as the script beside it, whose words close and open over .6 s at every change of chapter, and
  // until the next picture came, up to two frames later at FPS, each step showed the cleared canvas, black; 2026-12-15,
  // Luka's recording: "it blinks twice while changing on next video")
  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { size(); if (first) render(); }) : null;
  ro?.observe(canvas);
  size();

  const fail = () => {
    if (dead) return;
    destroy();
    o.onFail?.();
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(); });
  const destroy = () => {
    dead = true;
    cancelAnimationFrame(raf);
    ro?.disconnect();
    vids.forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); });
  };

  const film: Film = {
    start: (n) => {
      if (started || dead) return;
      started = true;
      begin(n, true);
      film.pause(false);
    },
    go: (n) => {
      if (!started || dead) return;
      if (n === k) return;          // (it is playing: it will play again after itself)
      want(n);
      if (crossing()) queued = n; else begin(n, false);
    },
    pause: (v) => {
      if (dead || !started || k < 0 || v === paused) return;
      paused = v;
      if (v) { vids.forEach((x) => x.pause()); cancelAnimationFrame(raf); raf = 0; return; }
      play(vids[k]);
      if (above?.video) play(above.video);
      wall = performance.now() / 1000;
      if (!raf) raf = requestAnimationFrame(loop);
    },
    hold: (v) => { held = v; },
    chapter: () => k,
    progress: () => (k >= 0 ? Math.min(1, Math.max(0, T / length(k))) : 0),
    destroy,
  };

  if (o.debug) {
    // (tests) the frame at chapter n, t seconds in; `before`: what the line rises over (chapter, its time, as it is
    // 0, drawn 1, or the dark 2); t < 0: its first frame, drawn (the stage's still)
    const seek = (v: HTMLVideoElement, s: number) => new Promise<void>((res) => {
      const go = () => {
        const to = Math.max(0, Math.min(s, (v.duration || 7.04) - 0.02));
        if (Math.abs(v.currentTime - to) < 0.001 && v.readyState >= 2) { requestAnimationFrame(() => res()); return; }
        v.addEventListener('seeked', () => requestAnimationFrame(() => res()), { once: true });
        v.currentTime = to;
      };
      want(vids.indexOf(v));
      if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true });
    });
    film.at = async (n, t, before) => {
      paused = true;
      started = true;
      cancelAnimationFrame(raf);
      vids.forEach((x) => x.pause());
      await seek(vids[n], Math.max(0, t) * RATE);
      k = n;
      queued = -1;
      ahead = 0;
      if (t < 0) { phase = 'draw'; T = 99; above = null; render(); return; }
      T = t;
      phase = t >= realAt(n) ? 'real' : 'draw';
      above = null;
      if (phase === 'draw' && t < CROSS + 0.1 && before) {
        if (before.mode === 2) above = { tex: dark, mode: 2, lv: [0, 1], video: null };
        else {
          await seek(vids[before.k], before.t * RATE);
          upload(texs[before.k], vids[before.k]);
          above = { tex: texs[before.k], mode: before.mode, lv: [clips[before.k].lo, clips[before.k].hi], video: null };
        }
      } else if (phase === 'real' && ft() < CROSS + 0.1) above = { tex: texs[n], mode: 1, lv: [clips[n].lo, clips[n].hi], video: null };
      render();
    };
    const picture = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = src;
    });
    film.frame = async (n, t, src, before) => {
      paused = true;
      started = true;
      frozen = true;
      cancelAnimationFrame(raf);
      vids.forEach((x) => x.pause());
      upload(texs[n], await picture(src));
      got = true;
      k = n;
      queued = -1;
      ahead = 0;
      T = t;
      phase = t >= realAt(n) ? 'real' : 'draw';
      above = null;
      if (phase === 'draw' && t < CROSS + 0.1 && before) {
        if (before.mode === 2 || !before.src) above = { tex: dark, mode: 2, lv: [0, 1], video: null };
        else {
          upload(spare, await picture(before.src));
          above = { tex: spare, mode: before.mode, lv: [clips[before.k].lo, clips[before.k].hi], video: null };
        }
      } else if (phase === 'real' && ft() < CROSS + 0.1) above = { tex: texs[n], mode: 1, lv: [clips[n].lo, clips[n].hi], video: null };
      render();
    };
  }
  return film;
}
