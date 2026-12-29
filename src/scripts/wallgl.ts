// THE WALL drawn as one picture. styles/wall.css lays the wall as five layers: the stone, the lamp with its mask, the
// lattice the lamp lights, the shade and the glow, two of them blended with what lies under them (overlay) on every
// frame. Here it is worked out in one pass of the graphics card, pixel by pixel, into one canvas: one layer, drawn
// again only as the page moves (components/Wall.astro).

import { hardwareGL } from './gpu';
import { bitmapsOk } from './bitmap';
import { glows, SLOTS, NEAR, ZW } from './lights';

export type GlWall = {
  /** Draw the wall with the lamp swung by `lamp` (degrees from straight down, to the left for more than 0, as the
   *  CSS lamp turns) and the page scrolled to `at` (where the pictures that light it are: scripts/lights.ts). */
  draw(lamp: number, at: number): void;
  /** After the window has changed: false if the wall must be made again. */
  resize(): boolean;
  dispose(): void;
};

/** How the relief is stored (public/img/wall/relief*.avif): 128 + ENC × height, one byte a point; the swells
 *  under it, at a quarter of its size, 128 + ENC_LO × height. */
const ENC = 9,
  ENC_LO = 3;

// How the stone is lit: as in the pictures of it (public/img/wall/stone*), so that one takes the other's place
// unseen.
const LIT = {
  level: 0.3,
  strength: 0.72,
  gamma: 2.8,
  sand: 0.4,
  body: 8,
  tone: 0.3,
  knee: 30,
  slope: 0.28,
  cast: 0.05,
  cord: 1,
  rise: 0.1,
  fall: 0.4,
  swell: 1,
  // how much of that light is left, in the hollows and on the ridges (at `ridge`, of 255): next to black, the grain
  // still sharp. The pictures' own light on the stone, GLOW, is not taken down with it
  deep: 0.34,
  high: 0.58,
  ridge: 44,
};
// The pictures' light on the stone, lit through the same relief as the lamp's (a face of the grain turned to the light
// catches it, the stone's high points paler). Two parts: a rim close round the edge (rim, over rimR of the picture's
// smaller side, never under rimMin px) and a wide soft wash (wash, over washR).
const GLOW = {
  lgain: 4,
  lcap: 4.5,
  gain: 1.5,
  cap: 2,
  strength: 1,
  gamma: 2,
  grain: 0.7,
  flat: 0,
  rim: 1.8,
  rimR: 0.03,
  rimMin: 6,
  wash: 0.5,
  washR: 0.2,
  fall: 2.2,
  far: 0.3,
  stand: 0.03,
  sat: 1.35,
  roomR: 0.4,
  grey: 0.22,
  washMax: 180,
  knee: 0.05,
  crisp: 1.8,
  glint: 1.2,
  ember: 1,
  emberL: 0.15,
  emberW: 0.45,
  swell: 0.3,
};
/** A number as GLSL writes a float. */
const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
/** The light pass gathers one point for every CELL × CELL CSS px of the screen: the light changes slowly over the stone. */
const CELL = 3;

// The light pass: every picture's light at each point of a coarse grid over the screen: how much of each colour (oA, as
// L / (1 + L)), and from where along the wall (oB).
const LFS = `#version 300 es
precision highp float;
uniform vec2 uLs;
uniform float uCell;
uniform int uGN;
uniform vec4 uQA[${NEAR}];
uniform vec4 uQB[${NEAR}];
uniform vec4 uGK[${NEAR}];
uniform vec3 uGT[${NEAR}];
uniform sampler2D uZ;
layout(location = 0) out vec4 oA;
layout(location = 1) out vec4 oB;

// the picture's colour, as light, at s round its edge: its side, and how far along it, clockwise from its top left
// corner: lights.ts ZW
vec3 zone(float slot, float s) {
  vec3 z = texture(uZ, vec2(s * 0.25, (slot + 0.5) / ${SLOTS}.0)).rgb;
  return z * z;
}

// The nearest point to p of the side from a to b, side n of the picture: kept in q, s and dd where it is nearer than
// the nearest so far.
void side(vec2 p, vec2 a, vec2 b, float n, inout vec2 q, inout float s, inout float dd, inout int out_) {
  vec2 e = b - a;
  float t = clamp(dot(p - a, e) / max(dot(e, e), 1e-6), 0.0, 1.0);
  vec2 c = a + t * e;
  vec2 w = p - c;
  float d2 = dot(w, w);
  if (d2 < dd) { dd = d2; q = c; s = n + t; }
  if (e.x * (p.y - a.y) - e.y * (p.x - a.x) < 0.0) out_ = 1;
}

// how much of a part's light it casts: next to none from its dark parts, KNEE; by its brightest colour, so that a red
// is as bright as it looks
vec3 emit(vec3 c) {
  float v = max(max(c.r, c.g), c.b);
  return c * (v * v / max(v * v + ${f(GLOW.knee)} * ${f(GLOW.knee)}, 1e-12));
}

// A part's light as the stone takes it, LGAIN of it, flattening off by LCAP (the stone round a big bright photograph
// not that much lighter than round a small dark one).
vec3 lit(vec3 c) {
  float v = max(max(c.r, c.g), c.b);
  return c * (${f(GLOW.lgain)} / (1.0 + ${f(GLOW.lcap)} * ${f(GLOW.lgain)} * v));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uLs.y - gl_FragCoord.y) * uCell;
  vec3 L = vec3(0.0);
  vec2 P = vec2(0.0);
  float Pw = 0.0;
  for (int i = 0; i < ${NEAR}; i++) {
    if (i >= uGN) break;
    vec4 K = uGK[i];
    if (K.x <= 0.0) continue;
    // its corners as the page shows them: a turned picture's light comes from its edges as they are
    vec2 c0 = uQA[i].xy, c1 = uQA[i].zw, c2 = uQB[i].xy, c3 = uQB[i].zw;
    vec2 q = c0;
    float s = 0.0, dd = 1e20;
    int out_ = 0;
    side(p, c0, c1, 0.0, q, s, dd, out_);
    side(p, c1, c2, 1.0, q, s, dd, out_);
    side(p, c2, c3, 2.0, q, s, dd, out_);
    side(p, c3, c0, 3.0, q, s, dd, out_);
    if (out_ == 0) q = p;
    vec2 dv = q - p;
    float d = length(dv);
    float m = max(1.0, min(length(c1 - c0), length(c3 - c0)));
    // the wash, wide and soft (a room's out to ROOMR of its height, as wide as the page); the rim, close round the
    // edge (a room has none)
    float wr = K.z > 1.5 ? ${f(GLOW.roomR)} * m : min(${f(GLOW.washR)} * m, ${f(GLOW.washMax)});
    float W = ${f(GLOW.wash)} * pow(1.0 + (d * d) / (wr * wr), -${f(GLOW.fall)});
    float rr = clamp(${f(GLOW.rimR)} * m, ${f(GLOW.rimMin)}, 4.0 * ${f(GLOW.rimMin)});
    float R = K.z > 1.5 ? 0.0 : ${f(GLOW.rim)} * exp(-d / rr);
    if ((W + R) * K.x < 0.0004) continue;
    vec3 z = lit(emit(zone(K.y, s)));
    vec3 Li = K.x * (R * z + W * mix(z, lit(emit(uGT[i])), ${f(GLOW.far)} * smoothstep(0.0, 2.0 * wr, d)));
    // from the edge, out of the picture's face STAND off the wall: along the wall as far off as it is from over it
    float zs = ${f(GLOW.stand)} * m;
    vec2 dir = dv * inversesqrt(d * d + zs * zs);
    L += Li;
    float y = dot(Li, vec3(0.2126, 0.7152, 0.0722));
    P += (y * y) * dir; Pw += y * y;
  }
  P = clamp(P / max(Pw, 1e-12), -1.0, 1.0);
  // A warm light grows redder as it dims, as a lamp's does, EMBER: its tail on the stone an ember, never brown or
  // rust. A white or a cool light keeps its colour
  float v = max(max(L.r, L.g), L.b);
  if (v > 1e-6 && L.r >= v) {
    float warm = smoothstep(0.1, ${f(GLOW.emberW)}, (L.r - min(L.g, L.b)) / L.r);
    float e = mix(1.0, smoothstep(0.0, ${f(GLOW.emberL)}, v), ${f(GLOW.ember)} * warm);
    L.gb *= e;
  }
  // its colours a little fuller, SAT; and its grey kept down to GREY of it: light on stone this dark reads as light
  // by its colour, grey light on it as a paler stone
  L = max(vec3(0.0), mix(vec3(dot(L, vec3(0.2126, 0.7152, 0.0722))), L, ${f(GLOW.sat)}));
  float hi = max(max(L.r, L.g), L.b), lo = min(min(L.r, L.g), L.b);
  L *= mix(${f(GLOW.grey)}, 1.0, hi > 1e-6 ? (hi - lo) / hi : 0.0);
  oA = vec4(L / (1.0 + L), 1.0);
  oB = vec4(P * 0.5 + 0.5, 0.5, 1.0);
}`;

const VS = `#version 300 es
in vec2 aP;
void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uCanvas;
uniform vec2 uSize;
uniform sampler2D uRelief;
uniform vec2 uRelTex;
uniform sampler2D uRelLo;
uniform vec2 uLoTex;
uniform vec3 uBox;
uniform vec2 uEnc;
uniform vec2 uLampP;
uniform vec2 uFall;
uniform vec4 uLit;
uniform vec4 uLit2;
uniform float uSwell;
uniform sampler2D uCast;
uniform vec4 uCastA;
uniform vec4 uCastB;
uniform int uCastAcross;
uniform float uCastK;
uniform vec4 uS1; uniform vec3 uS1t; uniform vec3 uS1a;
uniform vec3 uS2t; uniform vec3 uS2a;
uniform int uLon;
uniform sampler2D uLA;
uniform sampler2D uLB;
uniform vec2 uLext;
out vec4 o;

float ramp(float t, vec3 ts, vec3 as) {
  if (t <= ts.x) return as.x;
  if (t <= ts.y) return mix(as.x, as.y, (t - ts.x) / (ts.y - ts.x));
  if (t <= ts.z) return mix(as.y, as.z, (t - ts.y) / (ts.z - ts.y));
  return as.z;
}
float ell(vec2 p, vec4 e) { return length((p - e.zw) / e.xy); }

// the sand: a number for each of the screen's pixels, always the same one for the same pixel
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float grain(vec2 q) { uvec2 u = uvec2(ivec2(floor(q)) + 32768); return float(pcg(u.x ^ pcg(u.y + 0x9E3779B9u))) * (1.0 / 4294967295.0); }

vec4 castAt(vec2 p, vec4 L) {
  if (L.z <= 0.0) return vec4(0.0);
  vec2 q = vec2(p.x - L.x, p.y - L.y);
  if (uCastAcross == 0 && (q.x < 0.0 || q.x > L.z)) return vec4(0.0);
  return texture(uCast, q / L.zw);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  vec2 p = px * (uSize / uCanvas);
  // the relief here, and its slope, in its own points
  vec2 uv = vec2((p.x - uBox.x) / uBox.y, p.y / uBox.z);
  vec2 t = 1.0 / uRelTex;
  float hc = texture(uRelief, uv).r;
  vec2 g = vec2(texture(uRelief, uv + vec2(t.x, 0.0)).r - texture(uRelief, uv - vec2(t.x, 0.0)).r,
                texture(uRelief, uv + vec2(0.0, t.y)).r - texture(uRelief, uv - vec2(0.0, t.y)).r) * (127.5 / uEnc.x);
  // and the swells', from their own quarter-size picture, in the same points
  vec2 tl = 1.0 / uLoTex;
  vec2 gl = vec2(texture(uRelLo, uv + vec2(tl.x, 0.0)).r - texture(uRelLo, uv - vec2(tl.x, 0.0)).r,
                 texture(uRelLo, uv + vec2(0.0, tl.y)).r - texture(uRelLo, uv - vec2(0.0, tl.y)).r) * (127.5 / uEnc.y) * (uLoTex / uRelTex) * uSwell;
  vec2 gh = g;
  g += gl;
  // towards the lamp; how far it is
  vec2 d = uLampP - p;
  float r2 = dot(d, d);
  vec2 L = d * inversesqrt(max(r2, 1.0));
  // the sand's slope towards it (white grain, its two neighbours either way: of a strength of one)
  float sx = grain(px + vec2(1.0, 0.0)) - grain(px - vec2(1.0, 0.0));
  float sy = grain(px + vec2(0.0, 1.0)) - grain(px - vec2(0.0, 1.0));
  float F = -dot(g, L) - uLit.w * 2.449 * (sx * L.x + sy * L.y);
  float tone = max(0.0, uLit2.x + uLit2.y * (hc * 255.0 - 128.0) / uEnc.x);
  float near = uFall.y / (uFall.x + r2);
  float v = uLit.x * tone * pow(max(0.0, 1.0 + uLit.y * F), uLit.z) * near;
  if (v > uLit2.z) v = uLit2.z + (v - uLit2.z) * uLit2.w;
  v *= mix(${f(LIT.deep)}, ${f(LIT.high)}, smoothstep(0.0, ${f(LIT.ridge)}, v));
  vec3 c = vec3(v / 255.0);
  // the lily in the stone, as much as the light shows it
  vec4 k = castAt(p, uCastA);
  k += castAt(p, uCastB) * (1.0 - k.a);
  float s = uCastK * min(1.4, near);
  c = c * (1.0 - s * k.a) + s * k.rgb;
  // the room: its corners and its foot going dark, as wall.css has them (its third shade, the slides' light up and to
  // the left, is the lamp's own here, and goes where the lamp goes)
  c *= 1.0 - ramp(p.y / uSize.y, uS2t, uS2a);
  c *= 1.0 - ramp(ell(p, uS1), uS1t, uS1a);
  // the pictures' light (scripts/lights.ts), through the same relief and on the same stone as the lamp's
  vec2 sl = vec2(sx, sy) * (uLit.w * 2.449);
  if (uLon == 1) {
    // A: every picture's, gathered by the light pass (LFS): how much of each colour, and from where along the wall
    // (each face of the grain turned to the light catches it)
    vec2 luv = vec2(p.x / uLext.x, 1.0 - p.y / uLext.y);
    vec3 a = texture(uLA, luv).rgb;
    vec3 Lc = a / max(vec3(1.0) - a, vec3(0.004));
    vec2 B = texture(uLB, luv).xy * 2.0 - 1.0;
    // the broad swells by SWELL of theirs: a picture's light is near the stone, and the grain is what it rakes; a
    // swell turned to it would take a dim light up to a bright smear
    float F = -dot(gl * ${f(GLOW.swell)} + gh * ${f(GLOW.grain)} + sl, B);
    float sh = mix(1.0, pow(max(0.0, 1.0 + ${f(GLOW.strength)} * F), ${f(GLOW.gamma)}), 1.0 - ${f(GLOW.flat)});
    // on the grain's tops, its hollows left black: CRISP; a white light only on the very tops, glints, GLINT: on
    // stone this dark a white light over the grain reads as a paler stone, a coloured one as light
    float lh = max(max(Lc.r, Lc.g), Lc.b), ll = min(min(Lc.r, Lc.g), Lc.b);
    float lk = ${f(GLOW.crisp)} * (1.0 + ${f(GLOW.glint)} * (lh > 1e-6 ? ll / lh : 0.0));
    vec3 h = Lc * sh * (${f(GLOW.gain)} * pow(tone / max(uLit2.x, 0.001), lk));
    // however bright, never burnt out: CAP, the same for its three colours, so that red light stays red
    c += h / (1.0 + ${f(GLOW.cap)} * max(max(h.r, h.g), h.b));
  }
  o = vec4(c, 1.0);
}`;

type Look = {
  W: number;
  H: number;
  vw: number;
  dpr: number;
  phone: boolean;
  url: string;
  urlLo: string;
  boxW: number;
  cast: { url: string; w: number; h: number; a: [number, number]; b: [number, number] | null; across: boolean };
};

/** What this screen's wall is: its relief, the strip it lies in, the lattice's tiles and where they lie. */
function look(wall: HTMLElement): Look {
  const W = wall.clientWidth,
    H = wall.clientHeight,
    vw = innerWidth / 100;
  const phone = matchMedia('(max-width: 899px)').matches;
  // Drawn at most twice the screen's points on a phone: a 3x phone's canvas added nothing to the stone but memory.
  const dpr = Math.min(devicePixelRatio || 1, phone ? 2 : Infinity);
  // A phone, 480px across or less, sees only the middle of the strip, which is never narrower than 1200px: it gets
  // only that middle of the relief, two fifths of it.
  const strip = matchMedia('(max-width: 480px)').matches;
  const src = (k: string, d: string) => wall.dataset[k] || d;
  const url = strip ? src('reliefP', '/img/wall/relief-p.avif') : src('relief', '/img/wall/relief.avif');
  const urlLo = strip ? src('reliefLoP', '/img/wall/relief-lo-p.avif') : src('reliefLo', '/img/wall/relief-lo.avif');
  const stoneW = Math.max(innerWidth, 1200),
    stoneLen = stoneW * 1.1245;
  const boxW = strip ? stoneW * 0.4 : stoneW;
  // the lattice: on a phone a lily at each edge, half on the screen (--cast-edge); elsewhere the lattice, its tile
  // centred (--cast, 50% 0 / --cast-size), as wall.css lays them
  const cast = phone
    ? {
        url: src('lily', '/img/wall/lily.svg'),
        w: 44,
        h: stoneLen / 2,
        a: [W / 2 - 22 - 50 * vw, 0] as [number, number],
        b: [W / 2 - 22 + 50 * vw, stoneLen / 4] as [number, number],
        across: false,
      }
    : {
        url: src('lilies', '/img/wall/lilies.svg'),
        w: stoneW * 0.36,
        h: stoneLen / 3,
        a: [W / 2 - (stoneW * 0.36) / 2, 0] as [number, number],
        b: null,
        across: true,
      };
  return { W, H, vw, dpr, phone, url, urlLo, boxW, cast };
}

/** An SVG drawn at a tile's size in the screen's own pixels, as the browser draws it for a background of that
 *  size (its viewBox fitted and centred: the default preserveAspectRatio). */
async function tile(url: string, w: number, h: number): Promise<HTMLCanvasElement> {
  const pw = Math.max(1, Math.round(w)),
    ph = Math.max(1, Math.round(h));
  const doc = new DOMParser().parseFromString(await (await fetch(url)).text(), 'image/svg+xml');
  const svg = doc.documentElement;
  svg.setAttribute('width', String(pw));
  svg.setAttribute('height', String(ph));
  const src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = pw;
    c.height = ph;
    c.getContext('2d')!.drawImage(img, 0, 0, pw, ph);
    return c;
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** The relief, decoded off the page's thread: numbers, not colours (no colour management), the right way up, so
 *  it lies exactly under the CSS wall's stone. */
async function relief(url: string): Promise<ImageBitmap> {
  const res = await fetch(url, { priority: 'low' } as RequestInit);
  if (!res.ok) throw new Error(`relief ${res.status}`);
  return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

const breathe = () => new Promise((r) => setTimeout(r, 0));

/** The wall as one canvas, laid over its CSS layers (the caller brings it up and then hides them), or null where
 *  it can't be. `onLost`: the graphics context has gone, the CSS wall must come back. */
export async function glWall(wall: HTMLElement, onLost: () => void): Promise<GlWall | null> {
  if (!hardwareGL() || !bitmapsOk()) return null;
  const L = look(wall);
  const canvas = document.createElement('canvas');
  canvas.className = 'wall-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  let lost = false;
  canvas.addEventListener('webglcontextlost', () => {
    if (!lost) {
      lost = true;
      onLost();
    }
  });

  // the programs (the stone's, and the light pass), compiled while the page goes on, where the browser can
  // (KHR_parallel_shader_compile)
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VS);
  const program = (src: string) => {
    const p = gl.createProgram()!;
    const f = sh(gl.FRAGMENT_SHADER, src);
    gl.attachShader(p, vs);
    gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, 'aP');
    gl.linkProgram(p);
    return { p, f };
  };
  const main = program(FS),
    pass = program(LFS);
  const prog = main.p,
    lprog = pass.p;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  if (par)
    for (
      let i = 0;
      i < 300 &&
      !(
        gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR) &&
        gl.getProgramParameter(lprog, par.COMPLETION_STATUS_KHR)
      );
      i++
    )
      await new Promise((r) => setTimeout(r, 16));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('wall gl', gl.getShaderInfoLog(main.f) || gl.getProgramInfoLog(prog));
    return null;
  }
  // (without its light pass the wall still stands)
  let passOk = !!gl.getProgramParameter(lprog, gl.LINK_STATUS);
  if (!passOk) console.warn('wall gl light', gl.getShaderInfoLog(pass.f) || gl.getProgramInfoLog(lprog));

  // the pictures: the relief and its swells (decoded off the page's thread), and the lattice's tile at the screen's
  // own pixels
  let reliefBm: ImageBitmap, loBm: ImageBitmap, castC: HTMLCanvasElement;
  try {
    [reliefBm, loBm, castC] = await Promise.all([
      relief(L.url),
      relief(L.urlLo),
      tile(L.cast.url, L.cast.w * L.dpr, L.cast.h * L.dpr),
    ]);
  } catch (err) {
    console.warn('wall gl', err);
    return null;
  }
  if (lost) return null;
  const px = [reliefBm.width, reliefBm.height],
    pxLo = [loBm.width, loBm.height];
  await breathe();
  // one byte a point on the card too: a quarter of the memory a colour picture of it would take
  const heights = (bm: ImageBitmap) => {
    const T = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, T);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bm);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    bm.close();
    return T;
  };
  const reliefT = heights(reliefBm);
  const loT = heights(loBm);
  await breathe();
  const castT = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, castT);
  // the tile as a browser lays one on: its colours multiplied by their own cover
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, castC);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  castC.width = castC.height = 0;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, L.cast.across ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

  // the pictures' colours, a row for each (scripts/lights.ts)
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ZW, SLOTS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  // the light pass: two pictures of the gathered light, a point for each CELL × CELL of the screen (lights in half
  // floats where the card can draw them, else in bytes: the light is kept as L / (1 + L) either way)
  const lightT = [0, 1].map((i) => {
    const T = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE5 + i);
    gl.bindTexture(gl.TEXTURE_2D, T);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return T;
  });
  const lfb = gl.createFramebuffer()!;
  let halfOk = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  let gw = 0,
    gh = 0;
  const sizeLight = () => {
    const w = Math.max(1, Math.ceil(L.W / CELL)),
      h = Math.max(1, Math.ceil(L.H / CELL));
    if (w === gw && h === gh) return;
    gw = w;
    gh = h;
    for (;;) {
      lightT.forEach((T, i) => {
        gl.activeTexture(gl.TEXTURE5 + i);
        gl.bindTexture(gl.TEXTURE_2D, T);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          halfOk ? gl.RGBA16F : gl.RGBA8,
          w,
          h,
          0,
          gl.RGBA,
          halfOk ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
          null,
        );
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, lfb);
      lightT.forEach((T, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, T, 0));
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (ok) break;
      if (halfOk) {
        halfOk = false;
        continue;
      }
      console.warn('wall gl light: no target');
      passOk = false;
      break;
    }
  };

  // one triangle over the whole canvas
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.bindVertexArray(gl.createVertexArray());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const lu = (n: string) => gl.getUniformLocation(lprog, n);
  const lGN = lu('uGN'),
    lQA = lu('uQA'),
    lQB = lu('uQB'),
    lGK = lu('uGK'),
    lGT = lu('uGT');
  if (passOk) {
    gl.useProgram(lprog);
    gl.uniform1i(lu('uZ'), 4);
  }
  gl.useProgram(prog);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  gl.uniform1i(u('uRelief'), 0);
  gl.uniform1i(u('uCast'), 1);
  gl.uniform1i(u('uRelLo'), 2);
  gl.uniform1i(u('uLA'), 5);
  gl.uniform1i(u('uLB'), 6);
  const uLampP = u('uLampP');
  const uLon = u('uLon');
  const gK = new Float32Array(NEAR * 4),
    gT = new Float32Array(NEAR * 3);
  const qA = new Float32Array(NEAR * 4),
    qB = new Float32Array(NEAR * 4);
  let litWas = false;

  // The lamp: it hangs on a cord as long as the screen is wide, from a point above the screen's middle, a tenth of a
  // screen above the top edge when it hangs straight.
  let cord = 1,
    pivotY = 0;
  const lampAt = (deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [L.W / 2 - cord * Math.sin(a), pivotY + cord * Math.cos(a)];
  };

  const place = () => {
    const { W, H, dpr, boxW, cast } = L;
    // a canvas given its size again is wiped, even the same size: only when it changes
    const cw = Math.max(1, Math.round(W * dpr)),
      ch = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('uCanvas'), canvas.width, canvas.height);
    gl.uniform2f(u('uSize'), W, H);
    gl.uniform2f(u('uRelTex'), px[0], px[1]);
    gl.uniform2f(u('uLoTex'), pxLo[0], pxLo[1]);
    gl.uniform3f(u('uBox'), W / 2 - boxW / 2, boxW, (boxW * px[1]) / px[0]);
    gl.uniform2f(u('uEnc'), ENC, ENC_LO);
    gl.uniform4f(u('uLit'), LIT.level, LIT.strength, LIT.gamma, LIT.sand);
    gl.uniform4f(u('uLit2'), LIT.body, LIT.tone, LIT.knee, LIT.slope);
    gl.uniform1f(u('uCastK'), LIT.cast);
    gl.uniform1f(u('uSwell'), LIT.swell);
    gl.uniform4f(u('uCastA'), cast.a[0], cast.a[1], cast.w, cast.h);
    gl.uniform4f(u('uCastB'), cast.b ? cast.b[0] : 0, cast.b ? cast.b[1] : 0, cast.b ? cast.w : 0, cast.h);
    gl.uniform1i(u('uCastAcross'), cast.across ? 1 : 0);
    cord = LIT.cord * W;
    pivotY = -(cord + LIT.rise * H);
    // The light's fall with distance (a lamp's: as the square of it, softened within FALL), of a strength of one at
    // the screen's middle when the lamp hangs as it does on a page's first screen (Wall.astro's START).
    const [lx, ly] = lampAt(23 * Math.sin(0.52));
    const r = LIT.fall * H,
      d0 = (lx - W / 2) ** 2 + (ly - H / 2) ** 2;
    gl.uniform2f(u('uFall'), r * r, r * r + d0);
    sizeLight();
    if (passOk) {
      gl.useProgram(lprog);
      gl.uniform2f(lu('uLs'), gw, gh);
      gl.uniform1f(lu('uCell'), CELL);
      gl.useProgram(prog);
      gl.uniform2f(u('uLext'), gw * CELL, gh * CELL);
    }
    // the shade (each an ellipse: its two radii and its centre, then its stops), as wall.css has it
    const phone = L.phone;
    const e = (rx: number, ry: number, cx: number, cy: number) => [rx * W, ry * H, cx * W, cy * H] as const;
    const two = (t0: number, a0: number, t1: number, a1: number) =>
      [
        [t0, t1, t1 + 1],
        [a0, a1, a1],
      ] as const;
    const S1 = phone ? e(1.6, 1.1, 0.5, 0.4) : e(1.5, 1.2, 0.5, 0.42);
    const S1s = phone ? two(0.44, 0, 1, 0.6) : two(0.46, 0, 1, 0.6);
    const S2s = phone ? two(0.56, 0, 1, 0.28) : two(0.52, 0, 1, 0.3);
    gl.uniform4f(u('uS1'), ...S1);
    gl.uniform3f(u('uS1t'), ...S1s[0]);
    gl.uniform3f(u('uS1a'), ...S1s[1]);
    gl.uniform3f(u('uS2t'), ...S2s[0]);
    gl.uniform3f(u('uS2a'), ...S2s[1]);
  };
  place();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, reliefT);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, castT);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, loT);
  // last in the wall: over its CSS layers, which it comes up over, Wall.astro and wall.css .gl-on
  wall.append(canvas);

  let lamp = 0,
    at = 0;
  let pending = false;
  const render = () => {
    pending = false;
    if (lost) return;
    gl.uniform2f(uLampP, ...lampAt(lamp));
    // the pictures that light it, nearest the screen first: their light gathered at its grid
    const near = passOk && glows.on && glows.list.length ? glows.at(at, L.W, L.H) : [];
    const lit = near.length > 0;
    if (lit) {
      gl.activeTexture(gl.TEXTURE4);
      for (const g of glows.list) {
        if (!g.dirty || g.slot < 0) continue;
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, g.slot, ZW, 1, gl.RGBA, gl.UNSIGNED_BYTE, g.zones);
        g.dirty = false;
      }
      gK.fill(0);
      gT.fill(0);
      qA.fill(0);
      qB.fill(0);
      near.forEach((n, i) => {
        gK.set([n.k, n.slot, n.kind, 0], i * 4);
        gT.set(n.whole, i * 3);
        qA.set(n.q.slice(0, 4), i * 4);
        qB.set(n.q.slice(4, 8), i * 4);
      });
      gl.useProgram(lprog);
      gl.uniform1i(lGN, near.length);
      gl.uniform4fv(lQA, qA);
      gl.uniform4fv(lQB, qB);
      gl.uniform4fv(lGK, gK);
      gl.uniform3fv(lGT, gT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, lfb);
      gl.viewport(0, 0, gw, gh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
    }
    if (lit !== litWas) {
      gl.uniform1i(uLon, lit ? 1 : 0);
      litWas = lit;
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    draw(swing, scrolled) {
      lamp = swing;
      at = scrolled;
      // with pictures that move by themselves on the page (the gallery's walk, its films' strip), once the rest of
      // the page has moved this frame: their boxes as they will be seen
      if (glows.live && glows.on) {
        if (!pending) {
          pending = true;
          queueMicrotask(render);
        }
      } else render();
    },
    resize() {
      const next = look(wall);
      // a new width, density or relief: its pictures are made again, by the caller
      if (next.W !== L.W || next.dpr !== L.dpr || next.url !== L.url || next.vw !== L.vw || next.phone !== L.phone)
        return false;
      L.H = next.H;
      place();
      return true;
    },
    dispose() {
      lost = true;
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
