// THE WALL drawn as one picture (2026-12-10, the phone speed audit). styles/wall.css lays the wall as five layers:
// the stone, the lamp with its mask, the lattice the lamp lights, the room's shade and its glow, two of them blended
// with what lies under them (overlay) on every frame. Scrolling a phone's home page, they were half the frames that
// came late: 35% late with them, 17% with the wall as one still layer, 14% with no wall at all (Chrome as a mid-range
// phone). Here the same wall is worked out in one pass of the graphics card, pixel by pixel, with the very sums the
// browser does for each of those layers (the same pictures at the same sizes and places, the same gradients, overlay
// as CSS defines it), into one canvas: one layer, drawn again only as the page moves (components/Wall.astro).
// The CSS wall stays. It is what shows until this one has drawn its first frame, and what comes back where WebGL2 or
// off-thread decoding isn't there, the graphics card is a software one, the context is lost, or less motion is asked
// for (then the wall stands still and costs nothing). ?wall=css in the address keeps the CSS wall.

import { hardwareGL } from './gpu';
import { bitmapsOk } from './bitmap';

export type GlWall = {
  /** The length the stone travels before it meets itself, in CSS px: wy is taken round it. */
  len: number;
  /** Draw the wall with the stone slid up by `wy` (CSS px) and the lamp turned by `lamp` (degrees). */
  draw(wy: number, lamp: number): void;
  /** After the window has changed: false if the wall must be made again (its pictures no longer fit). */
  resize(): boolean;
  dispose(): void;
};

const VS = `#version 300 es
in vec2 aP;
void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;

// Every sum below is the one CSS does, in the same order (wall.css): the ground, the stone (background, repeat-y),
// what is cast in it at a tenth (::after), the lamp (its light and its lattice, masked by cone × reach, blended by
// overlay), the shade's three darks, the glow (overlay). Colours are worked in sRGB values, as the browser blends them.
const FS = `#version 300 es
precision highp float;
uniform vec2 uCanvas;
uniform vec2 uSize;
uniform float uWy;
uniform float uTurn;
uniform sampler2D uStone;
uniform vec3 uStoneBox;
uniform int uCubic;
uniform vec2 uBC;
uniform float uLod;
uniform sampler2D uCast;
uniform vec4 uCastA;
uniform vec4 uCastB;
uniform int uCastAcross;
uniform vec4 uLamp;
uniform float uReach;
uniform vec4 uS1; uniform vec3 uS1t; uniform vec3 uS1a;
uniform vec3 uS2t; uniform vec3 uS2a;
uniform vec4 uS3; uniform vec3 uS3t; uniform vec3 uS3a;
uniform vec4 uG; uniform vec3 uGt; uniform vec3 uGa;
out vec4 o;

float ramp(float t, vec3 ts, vec3 as) {
  if (t <= ts.x) return as.x;
  if (t <= ts.y) return mix(as.x, as.y, (t - ts.x) / (ts.y - ts.x));
  if (t <= ts.z) return mix(as.y, as.z, (t - ts.y) / (ts.z - ts.y));
  return as.z;
}
float ell(vec2 p, vec4 e) { return length((p - e.zw) / e.xy); }

const float CA[13] = float[13](0.0, 3.0, 6.5, 10.0, 13.5, 17.0, 20.0, 23.0, 26.5, 30.0, 33.5, 37.0, 40.0);
const float CV[13] = float[13](0.0, 0.06, 0.22, 0.5, 0.8, 0.96, 1.0, 0.96, 0.8, 0.5, 0.22, 0.06, 0.0);
float cone(float a) {
  if (a <= 0.0 || a >= 40.0) return 0.0;
  for (int i = 1; i < 13; i++) if (a <= CA[i]) return mix(CV[i - 1], CV[i], (a - CA[i - 1]) / (CA[i] - CA[i - 1]));
  return 0.0;
}
float reach(float r) {
  if (r <= 0.34) return 1.0;
  if (r <= 0.58) return mix(1.0, 0.62, (r - 0.34) / 0.24);
  if (r <= 0.80) return mix(0.62, 0.2, (r - 0.58) / 0.22);
  if (r <= 0.97) return mix(0.2, 0.0, (r - 0.80) / 0.17);
  return 0.0;
}
vec3 overlay(vec3 b, vec3 s) { return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b)); }

// (enlarged, the browser draws a picture through a cubic filter: the same here, its four by four texels read as nine
// by the card's own blending of each middle pair, which is exact where both weights are positive, as they are)
float kern(float x, vec2 bc) {
  float B = bc.x, C = bc.y; x = abs(x);
  if (x < 1.0) return ((12.0 - 9.0 * B - 6.0 * C) * x * x * x + (-18.0 + 12.0 * B + 6.0 * C) * x * x + (6.0 - 2.0 * B)) / 6.0;
  if (x < 2.0) return ((-B - 6.0 * C) * x * x * x + (6.0 * B + 30.0 * C) * x * x + (-12.0 * B - 48.0 * C) * x + (8.0 * B + 24.0 * C)) / 6.0;
  return 0.0;
}
vec3 stone(vec2 uv) {
  if (uCubic == 0) return textureLod(uStone, uv, uLod).rgb;
  vec2 n = vec2(textureSize(uStone, 0));
  vec2 t = uv * n - 0.5;
  vec2 i = floor(t), f = t - i;
  vec2 w0 = vec2(kern(1.0 + f.x, uBC), kern(1.0 + f.y, uBC));
  vec2 w1 = vec2(kern(f.x, uBC), kern(f.y, uBC));
  vec2 w2 = vec2(kern(1.0 - f.x, uBC), kern(1.0 - f.y, uBC));
  vec2 w3 = vec2(kern(2.0 - f.x, uBC), kern(2.0 - f.y, uBC));
  vec2 w12 = w1 + w2;
  vec2 a = (i - 0.5) / n, b = (i + 0.5 + w2 / w12) / n, c = (i + 2.5) / n;
  vec3 r = textureLod(uStone, vec2(a.x, a.y), 0.0).rgb * w0.x * w0.y
         + textureLod(uStone, vec2(b.x, a.y), 0.0).rgb * w12.x * w0.y
         + textureLod(uStone, vec2(c.x, a.y), 0.0).rgb * w3.x * w0.y
         + textureLod(uStone, vec2(a.x, b.y), 0.0).rgb * w0.x * w12.y
         + textureLod(uStone, vec2(b.x, b.y), 0.0).rgb * w12.x * w12.y
         + textureLod(uStone, vec2(c.x, b.y), 0.0).rgb * w3.x * w12.y
         + textureLod(uStone, vec2(a.x, c.y), 0.0).rgb * w0.x * w3.y
         + textureLod(uStone, vec2(b.x, c.y), 0.0).rgb * w12.x * w3.y
         + textureLod(uStone, vec2(c.x, c.y), 0.0).rgb * w3.x * w3.y;
  return clamp(r, 0.0, 1.0);
}
vec4 castAt(vec2 p, vec4 L) {
  if (L.z <= 0.0) return vec4(0.0);
  vec2 q = vec2(p.x - L.x, p.y + uWy - L.y);
  if (uCastAcross == 0 && (q.x < 0.0 || q.x > L.z)) return vec4(0.0);
  return texture(uCast, q / L.zw);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y) * (uSize / uCanvas);
  vec3 c = vec3(20.0 / 255.0);
  float u = (p.x - uStoneBox.x) / uStoneBox.y;
  if (u >= 0.0 && u <= 1.0) c = stone(vec2(u, (p.y + uWy) / uStoneBox.z));
  vec4 k = castAt(p, uCastA);
  k += castAt(p, uCastB) * (1.0 - k.a);
  c = c * (1.0 - 0.1 * k.a) + 0.1 * k.rgb;
  vec2 d = p - uLamp.xy;
  float cs = cos(uTurn), sn = sin(uTurn);
  vec2 q = vec2(d.x * cs + d.y * sn, -d.x * sn + d.y * cs);
  if (abs(q.x) <= uLamp.z * 0.5 && q.y >= 0.0 && q.y <= uLamp.w) {
    float m = cone(mod(degrees(atan(q.x, -q.y)) - 160.0, 360.0)) * reach(length(q) / uReach);
    if (m > 0.0) {
      float A = k.a + (1.0 - k.a) * 0.38;
      vec3 G = (k.rgb + (1.0 - k.a) * vec3(0.38)) / A;
      float s = A * m;
      c = (1.0 - s) * c + s * overlay(c, G);
    }
  }
  c *= 1.0 - ramp(ell(p, uS3), uS3t, uS3a);
  c *= 1.0 - ramp(p.y / uSize.y, uS2t, uS2a);
  c *= 1.0 - ramp(ell(p, uS1), uS1t, uS1a);
  float g = ramp(ell(p, uG), uGt, uGa);
  c = (1.0 - g) * c + g * overlay(c, vec3(1.0));
  o = vec4(c, 1.0);
}`;

type Look = {
  W: number; H: number; vw: number; dpr: number; phone: boolean; url: string;
  boxW: number; stoneW: number; stoneLen: number;
  cast: { url: string; w: number; h: number; a: [number, number]; b: [number, number] | null; across: boolean };
};

const AVIF_SET = "image-set(url('/img/wall/stone.avif') type('image/avif') 1x)";
const PHONE_SET = "image-set(url('/img/wall/stone-p.avif') type('image/avif') 2x)";

/** What wall.css draws on this screen: which stone, its strip, the lattice's tiles and where they lie. */
function look(wall: HTMLElement): Look {
  const W = wall.clientWidth, H = wall.clientHeight, vw = innerWidth / 100;
  const phone = matchMedia('(max-width: 899px)').matches;
  // (drawn at most twice the screen's points on a phone: its stone is the 2x strip, so a 3x phone's canvas added no
  // grain to it, only 19 of the wall's 49 MB, the lattice it lights being a tenth of a colour. The audit's fix 4,
  // 2026-12-10. ?walldpr= sets it, for testing)
  const want = +(new URLSearchParams(location.search).get('walldpr') || 0);
  const dpr = want > 0 ? want : Math.min(devicePixelRatio || 1, phone ? 2 : Infinity);
  const sets = CSS.supports('background-image', AVIF_SET);
  const strip = matchMedia('(max-width: 480px)').matches && CSS.supports('background-image', PHONE_SET);
  // (the image-set's choice: the 2x strip for any screen denser than one to one; each address as the page names it,
  // fingerprint and all, the one the CSS wall fetched: Wall.astro)
  const src = (k: string, d: string) => wall.dataset[k] || d;
  const url = strip ? src('stoneP', '/img/wall/stone-p.avif') : sets ? (dpr > 1 ? src('stone2x', '/img/wall/stone@2x.avif') : src('stoneAvif', '/img/wall/stone.avif')) : phone ? src('stoneM', '/img/wall/stone-m.webp') : src('stone', '/img/wall/stone.webp');
  const stoneW = Math.max(innerWidth, 1200), stoneLen = stoneW * 1.1245;
  const boxW = strip ? 480 : stoneW;
  // the lattice: on a phone a lily at each edge, half on the screen (--cast-edge); elsewhere the lattice, its tile
  // centred (--cast, 50% 0 / --cast-size). In the stone's strip and in the lamp's alike, it lies in the same place.
  const cast = phone
    ? { url: src('lily', '/img/wall/lily.svg'), w: 44, h: stoneLen / 2, a: [W / 2 - 22 - 50 * vw, 0] as [number, number], b: [W / 2 - 22 + 50 * vw, stoneLen / 4] as [number, number], across: false }
    : { url: src('lilies', '/img/wall/lilies.svg'), w: stoneW * 0.36, h: stoneLen / 3, a: [W / 2 - (stoneW * 0.36) / 2, 0] as [number, number], b: null, across: true };
  return { W, H, vw, dpr, phone, url, boxW, stoneW, stoneLen, cast };
}

/** An SVG drawn at a tile's size in the screen's own pixels, as the browser draws it for a background of that size
 *  (its viewBox fitted and centred: the default preserveAspectRatio). */
async function tile(url: string, w: number, h: number): Promise<HTMLCanvasElement> {
  const pw = Math.max(1, Math.round(w)), ph = Math.max(1, Math.round(h));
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
    c.width = pw; c.height = ph;
    c.getContext('2d')!.drawImage(img, 0, 0, pw, ph);
    return c;
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** The stone the CSS wall has fetched (or is fetching), decoded off the page's thread. */
async function stone(url: string): Promise<ImageBitmap> {
  // (an <img> of the same address waits on the CSS wall's own request, so the stone comes down once)
  await new Promise<void>((res, rej) => { const im = new Image(); im.onload = () => res(); im.onerror = rej; im.src = url; });
  const blob = await (await fetch(url)).blob();
  return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'default' });
}

const breathe = () => new Promise((r) => setTimeout(r, 0));

/** The wall as one canvas, put in the wall under its CSS layers (which the caller then hides), or null where it can't
 *  be. `onLost`: the graphics context has gone, the CSS wall must come back. */
export async function glWall(wall: HTMLElement, onLost: () => void): Promise<GlWall | null> {
  if (/[?&]wall=css\b/.test(location.search) || !hardwareGL() || !bitmapsOk()) return null;
  const L = look(wall);
  const canvas = document.createElement('canvas');
  canvas.className = 'wall-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  let lost = false;
  canvas.addEventListener('webglcontextlost', () => { if (!lost) { lost = true; onLost(); } });

  // the program, compiled while the page goes on, where the browser can (KHR_parallel_shader_compile)
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!;
  const fs = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  const par = gl.getExtension('KHR_parallel_shader_compile');
  if (par) for (let i = 0; i < 300 && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR); i++) await new Promise((r) => setTimeout(r, 16));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('wall gl', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog));
    return null;
  }

  // the pictures: the stone (decoded off the page's thread), and the lattice's tile at the screen's own pixels
  let stoneBm: ImageBitmap, castC: HTMLCanvasElement;
  try {
    [stoneBm, castC] = await Promise.all([stone(L.url), tile(L.cast.url, L.cast.w * L.dpr, L.cast.h * L.dpr)]);
  } catch (err) {
    console.warn('wall gl', err);
    return null;
  }
  if (lost) return null;
  const px = [stoneBm.width, stoneBm.height];
  // (how much the stone is enlarged or shrunk on this screen: enlarged, the cubic filter; shrunk to half or less,
  // read from the smaller copy the browser would take: the smallest still at least the size drawn)
  const scale = (L.boxW * L.dpr) / px[0];
  const cubic = scale > 1.001;
  const lod = cubic ? 0 : Math.max(0, Math.floor(Math.log2(1 / scale) + 1e-6));
  await breathe();
  const stoneT = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, stoneT);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, stoneBm);
  if (lod > 0) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lod > 0 ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  stoneBm.close();
  await breathe();
  const castT = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, castT);
  // (the tile as a browser lays one on: its colours multiplied by their own cover)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, castC);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  castC.width = castC.height = 0;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, L.cast.across ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

  // one triangle over the whole canvas
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.bindVertexArray(gl.createVertexArray());
  const aP = gl.getAttribLocation(prog, 'aP');
  gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(prog);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  gl.uniform1i(u('uStone'), 0);
  gl.uniform1i(u('uCast'), 1);
  const uWy = u('uWy'), uTurn = u('uTurn');
  // (the cubic filter's two numbers: Mitchell's, a third and a third, the closest to Chrome's own picture of the CSS
  // wall, measured against others on 2026-12-10)
  const bc = [1 / 3, 1 / 3];
  const tileH = (L.boxW * px[1]) / px[0];

  /** Everything that holds until the window changes. */
  const place = () => {
    const { W, H, dpr, phone, boxW, cast } = L;
    // (a canvas given its size again is wiped, even the same size: only when it changes)
    const cw = Math.max(1, Math.round(W * dpr)), ch = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('uCanvas'), canvas.width, canvas.height);
    gl.uniform2f(u('uSize'), W, H);
    gl.uniform3f(u('uStoneBox'), W / 2 - boxW / 2, boxW, tileH);
    gl.uniform1i(u('uCubic'), cubic ? 1 : 0);
    gl.uniform2f(u('uBC'), bc[0] || 0, bc[1] || 0);
    gl.uniform1f(u('uLod'), lod);
    gl.uniform4f(u('uCastA'), cast.a[0], cast.a[1], cast.w, cast.h);
    gl.uniform4f(u('uCastB'), cast.b ? cast.b[0] : 0, cast.b ? cast.b[1] : 0, cast.b ? cast.w : 0, cast.h);
    gl.uniform1i(u('uCastAcross'), cast.across ? 1 : 0);
    const lvh = H / 100, Lw = 132 * lvh, Ll = 176 * lvh;
    gl.uniform4f(u('uLamp'), W / 2, -36 * lvh, Lw, Ll);
    gl.uniform1f(u('uReach'), Math.hypot(Lw / 2, Ll));
    // the shade (each an ellipse: its two radii and its centre, then its stops) and the glow, as wall.css has them
    const r = (rx: number, ry: number, cx: number, cy: number) => [rx * W, ry * H, cx * W, cy * H] as const;
    const two = (t0: number, a0: number, t1: number, a1: number) => [[t0, t1, t1 + 1], [a0, a1, a1]] as const;
    const S1 = phone ? r(1.6, 1.1, 0.5, 0.4) : r(1.5, 1.2, 0.5, 0.42);
    const S1s = phone ? two(0.44, 0, 1, 0.6) : two(0.46, 0, 1, 0.6);
    const S2s = phone ? two(0.56, 0, 1, 0.28) : two(0.52, 0, 1, 0.3);
    const S3 = phone ? r(1.2, 0.9, 0.42, 0.3) : r(0.92, 0.96, 0.34, 0.3);
    const S3s = phone ? two(0.34, 0, 1, 0.4) : ([[0.3, 0.58, 1], [0, 0.2, 0.52]] as const);
    const G = phone ? r(1.2, 0.6, 0.5, -0.06) : r(1.2, 0.8, 0.5, -0.08);
    const Gs = phone ? two(0, 0.28, 0.58, 0) : two(0, 0.3, 0.58, 0);
    gl.uniform4f(u('uS1'), ...S1); gl.uniform3f(u('uS1t'), ...S1s[0]); gl.uniform3f(u('uS1a'), ...S1s[1]);
    gl.uniform3f(u('uS2t'), ...S2s[0]); gl.uniform3f(u('uS2a'), ...S2s[1]);
    gl.uniform4f(u('uS3'), ...S3); gl.uniform3f(u('uS3t'), ...S3s[0]); gl.uniform3f(u('uS3a'), ...S3s[1]);
    gl.uniform4f(u('uG'), ...G); gl.uniform3f(u('uGt'), ...Gs[0]); gl.uniform3f(u('uGa'), ...Gs[1]);
  };
  place();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, stoneT);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, castT);
  // (first in the wall: under its CSS layers until the caller hides them)
  wall.prepend(canvas);

  return {
    len: tileH,
    draw(wy, lamp) {
      if (lost) return;
      gl.uniform1f(uWy, wy);
      gl.uniform1f(uTurn, (lamp * Math.PI) / 180);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize() {
      const next = look(wall);
      // (a new width, density or stone: its pictures are made again, by the caller)
      if (next.W !== L.W || next.dpr !== L.dpr || next.url !== L.url || next.vw !== L.vw || next.phone !== L.phone) return false;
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
