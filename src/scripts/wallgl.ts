// THE WALL drawn as one picture (2026-12-10, the phone speed audit). styles/wall.css lays the wall as five layers:
// the stone, the lamp with its mask, the lattice the lamp lights, the room's shade and its glow, two of them blended
// with what lies under them (overlay) on every frame. Scrolling a phone's home page, they were half the frames that
// came late: 35% late with them, 17% with the wall as one still layer, 14% with no wall at all (Chrome as a mid-range
// phone). Here the wall is worked out in one pass of the graphics card, pixel by pixel, into one canvas: one layer,
// drawn again only as the page moves (components/Wall.astro).
// LIT HERE since 2026-12-14 (Gio: the wall is "too much, it fucks up the contrast ... dividers are not visible ...
// just have it 1 viewport fixed, no scroll all the time, make it darker, but have light / shadow effect on scroll so
// it's not too static"). The stone stands still behind the page now, and darker; what moves is the light. The lamp
// hangs above the screen and swings from side to side as the page scrolls, and the stone's own relief
// (tools/wall/stone.mjs: relief.avif, and the swells under it, relief-lo.avif) is lit by it here, at each of the
// screen's pixels, with the very sums the stone's lit pictures are made with: a face of the grain turned to the lamp
// catches it, a face turned away goes black, and as the lamp swings the lit faces and the shadows turn with it. Nearer
// the lamp the light is stronger: it gathers at the top of the screen and follows the lamp across.
// The CSS wall stays: the same stone lit once, from where the lamp hangs on a page's first screen. It is what shows
// until this one has drawn its first frame (and this one comes up over it), and what comes back where WebGL2 or
// off-thread decoding isn't there, the graphics card is a software one, the context is lost, or less motion is asked
// for (then the wall stands still and costs nothing). ?wall=css in the address keeps the CSS wall.

import { hardwareGL } from './gpu';
import { bitmapsOk } from './bitmap';

export type GlWall = {
  /** Draw the wall with the stone slid up by `wy` (CSS px; 0 since 2026-12-14: it stands) and the lamp swung by
   *  `lamp` (degrees from straight down, to the left for more than 0, as the CSS lamp turns). */
  draw(wy: number, lamp: number): void;
  /** After the window has changed: false if the wall must be made again (its pictures no longer fit). */
  resize(): boolean;
  dispose(): void;
};

/** stone.mjs's ENC and ENC_LO: the relief is stored as 128 + ENC × height, one byte a point; the swells under it, at a
 *  quarter of its size, as 128 + ENC_LO × height. */
const ENC = 9, ENC_LO = 3;

// How the stone is lit (stone.mjs, render(): the same names, the same sums). LEVEL is how much light there is
// (stone.mjs lights its pictures at the same level, so the CSS wall and this one are the same wall on a page's first
// screen); the relief catches it by STRENGTH, and GAMMA sets how sharply its lit faces stand out of the dark; SAND is
// the grain finer than the photograph, at the screen's own pixel; BODY the stone's own near black and TONE how much
// its height shows in it; KNEE and SLOPE keep the brightest points from glittering. CAST: how much the club's lily,
// pressed into the stone, shows.
// The lamp (below): CORD its cord, in screen widths; RISE how far above the screen's top edge it hangs when it hangs
// straight, in screen heights; FALL how far its light carries, in screen heights (where it is nearer than that, the
// light grows fast). SWELL: how much of the broad swells' height is lit (their relief-lo.avif is baked at its own).
const LIT = { level: 0.3, strength: 0.72, gamma: 2.8, sand: 0.4, body: 8, tone: 0.3, knee: 30, slope: 0.28, cast: 0.05, cord: 1, rise: 0.1, fall: 0.4, swell: 1 };

const VS = `#version 300 es
in vec2 aP;
void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uCanvas;
uniform vec2 uSize;
uniform float uWy;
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
out vec4 o;

float ramp(float t, vec3 ts, vec3 as) {
  if (t <= ts.x) return as.x;
  if (t <= ts.y) return mix(as.x, as.y, (t - ts.x) / (ts.y - ts.x));
  if (t <= ts.z) return mix(as.y, as.z, (t - ts.y) / (ts.z - ts.y));
  return as.z;
}
float ell(vec2 p, vec4 e) { return length((p - e.zw) / e.xy); }

// (the sand: a number for each of the screen's pixels, always the same one for the same pixel)
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float grain(vec2 q) { uvec2 u = uvec2(ivec2(floor(q)) + 32768); return float(pcg(u.x ^ pcg(u.y + 0x9E3779B9u))) * (1.0 / 4294967295.0); }

vec4 castAt(vec2 p, vec4 L) {
  if (L.z <= 0.0) return vec4(0.0);
  vec2 q = vec2(p.x - L.x, p.y + uWy - L.y);
  if (uCastAcross == 0 && (q.x < 0.0 || q.x > L.z)) return vec4(0.0);
  return texture(uCast, q / L.zw);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  vec2 p = px * (uSize / uCanvas);
  // the relief here, and its slope (in its own points: stone.mjs measures the grain's strength so)
  vec2 uv = vec2((p.x - uBox.x) / uBox.y, (p.y + uWy) / uBox.z);
  vec2 t = 1.0 / uRelTex;
  float hc = texture(uRelief, uv).r;
  vec2 g = vec2(texture(uRelief, uv + vec2(t.x, 0.0)).r - texture(uRelief, uv - vec2(t.x, 0.0)).r,
                texture(uRelief, uv + vec2(0.0, t.y)).r - texture(uRelief, uv - vec2(0.0, t.y)).r) * (127.5 / uEnc.x);
  // (and the swells', from their own quarter-size picture, in the same points)
  vec2 tl = 1.0 / uLoTex;
  g += vec2(texture(uRelLo, uv + vec2(tl.x, 0.0)).r - texture(uRelLo, uv - vec2(tl.x, 0.0)).r,
            texture(uRelLo, uv + vec2(0.0, tl.y)).r - texture(uRelLo, uv - vec2(0.0, tl.y)).r) * (127.5 / uEnc.y) * (uLoTex / uRelTex) * uSwell;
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
  o = vec4(c, 1.0);
}`;

type Look = {
  W: number; H: number; vw: number; dpr: number; phone: boolean; url: string; urlLo: string; boxW: number;
  cast: { url: string; w: number; h: number; a: [number, number]; b: [number, number] | null; across: boolean };
};

/** What this screen's wall is: its relief, the strip it lies in, the lattice's tiles and where they lie. */
function look(wall: HTMLElement): Look {
  const W = wall.clientWidth, H = wall.clientHeight, vw = innerWidth / 100;
  const phone = matchMedia('(max-width: 899px)').matches;
  // (drawn at most twice the screen's points on a phone: a 3x phone's canvas added nothing to the stone but memory.
  // The audit's fix 4, 2026-12-10. ?walldpr= sets it, for testing)
  const want = +(new URLSearchParams(location.search).get('walldpr') || 0);
  const dpr = want > 0 ? want : Math.min(devicePixelRatio || 1, phone ? 2 : Infinity);
  // (a phone, 480px across or less, sees only the middle of the strip, which is never narrower than 1200px: it gets
  // only that middle of the relief, two fifths of it, laid in the middle of the strip at two fifths of its width, as
  // its stone-p.avif is. Each address as the page names it, fingerprint and all: Wall.astro)
  const strip = matchMedia('(max-width: 480px)').matches;
  const src = (k: string, d: string) => wall.dataset[k] || d;
  const url = strip ? src('reliefP', '/img/wall/relief-p.avif') : src('relief', '/img/wall/relief.avif');
  const urlLo = strip ? src('reliefLoP', '/img/wall/relief-lo-p.avif') : src('reliefLo', '/img/wall/relief-lo.avif');
  const stoneW = Math.max(innerWidth, 1200), stoneLen = stoneW * 1.1245;
  const boxW = strip ? stoneW * 0.4 : stoneW;
  // the lattice: on a phone a lily at each edge, half on the screen (--cast-edge); elsewhere the lattice, its tile
  // centred (--cast, 50% 0 / --cast-size), as wall.css lays them
  const cast = phone
    ? { url: src('lily', '/img/wall/lily.svg'), w: 44, h: stoneLen / 2, a: [W / 2 - 22 - 50 * vw, 0] as [number, number], b: [W / 2 - 22 + 50 * vw, stoneLen / 4] as [number, number], across: false }
    : { url: src('lilies', '/img/wall/lilies.svg'), w: stoneW * 0.36, h: stoneLen / 3, a: [W / 2 - (stoneW * 0.36) / 2, 0] as [number, number], b: null, across: true };
  return { W, H, vw, dpr, phone, url, urlLo, boxW, cast };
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

/** The relief, decoded off the page's thread: numbers, not colours (no colour management), the right way up, so it
 *  lies exactly under the CSS wall's stone. */
async function relief(url: string): Promise<ImageBitmap> {
  const res = await fetch(url, { priority: 'low' } as RequestInit);
  if (!res.ok) throw new Error(`relief ${res.status}`);
  return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

const breathe = () => new Promise((r) => setTimeout(r, 0));

/** The wall as one canvas, laid over its CSS layers (the caller brings it up and then hides them), or null where it
 *  can't be. `onLost`: the graphics context has gone, the CSS wall must come back. */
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

  // the pictures: the relief and its swells (decoded off the page's thread), and the lattice's tile at the screen's
  // own pixels
  let reliefBm: ImageBitmap, loBm: ImageBitmap, castC: HTMLCanvasElement;
  try {
    [reliefBm, loBm, castC] = await Promise.all([relief(L.url), relief(L.urlLo), tile(L.cast.url, L.cast.w * L.dpr, L.cast.h * L.dpr)]);
  } catch (err) {
    console.warn('wall gl', err);
    return null;
  }
  if (lost) return null;
  const px = [reliefBm.width, reliefBm.height], pxLo = [loBm.width, loBm.height];
  await breathe();
  // (one byte a point on the card too: a quarter of the memory a colour picture of it would take)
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
  gl.uniform1i(u('uRelief'), 0);
  gl.uniform1i(u('uCast'), 1);
  gl.uniform1i(u('uRelLo'), 2);
  const uWy = u('uWy'), uLampP = u('uLampP');

  // (?walllit=fall:.5,swell:2 sets how the stone is lit, any of LIT's numbers by name, for trying looks)
  const lit = { ...LIT };
  for (const kv of (new URLSearchParams(location.search).get('walllit') || '').split(',')) {
    const [k, v] = kv.split(':');
    if (k in LIT && v !== '' && Number.isFinite(+v)) lit[k as keyof typeof LIT] = +v;
  }

  // the lamp: it hangs on a cord as long as the screen is wide, from a point above the screen's middle, a tenth of a
  // screen above the top edge when it hangs straight, and swings on it (draw: `lamp`, as the CSS lamp turns): at the
  // end of its swing it is a ninth of the screen from its side, and a little higher. On a page's first screen it is up
  // and to the left of the middle, where the stone's own pictures are lit from (stone.mjs: LX, LY), and its light
  // gathers there; as the page scrolls it crosses to the right and back, its pool of light with it, brightest as it
  // passes over the middle, where it hangs lowest
  let cord = 1, pivotY = 0;
  const lampAt = (deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [L.W / 2 - cord * Math.sin(a), pivotY + cord * Math.cos(a)];
  };

  /** Everything that holds until the window changes. */
  const place = () => {
    const { W, H, dpr, boxW, cast } = L;
    // (a canvas given its size again is wiped, even the same size: only when it changes)
    const cw = Math.max(1, Math.round(W * dpr)), ch = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('uCanvas'), canvas.width, canvas.height);
    gl.uniform2f(u('uSize'), W, H);
    gl.uniform2f(u('uRelTex'), px[0], px[1]);
    gl.uniform2f(u('uLoTex'), pxLo[0], pxLo[1]);
    gl.uniform3f(u('uBox'), W / 2 - boxW / 2, boxW, (boxW * px[1]) / px[0]);
    gl.uniform2f(u('uEnc'), ENC, ENC_LO);
    gl.uniform4f(u('uLit'), lit.level, lit.strength, lit.gamma, lit.sand);
    gl.uniform4f(u('uLit2'), lit.body, lit.tone, lit.knee, lit.slope);
    gl.uniform1f(u('uCastK'), lit.cast);
    gl.uniform1f(u('uSwell'), lit.swell);
    gl.uniform4f(u('uCastA'), cast.a[0], cast.a[1], cast.w, cast.h);
    gl.uniform4f(u('uCastB'), cast.b ? cast.b[0] : 0, cast.b ? cast.b[1] : 0, cast.b ? cast.w : 0, cast.h);
    gl.uniform1i(u('uCastAcross'), cast.across ? 1 : 0);
    cord = lit.cord * W;
    pivotY = -(cord + lit.rise * H);
    // the light's fall with distance (a lamp's: as the square of it, softened within FALL), of a strength of one at the
    // screen's middle when the lamp hangs as it does on a page's first screen (Wall.astro's START): there the stone is
    // lit as its pictures are (stone.mjs)
    const [lx, ly] = lampAt(23 * Math.sin(0.52));
    const r = lit.fall * H, d0 = (lx - W / 2) ** 2 + (ly - H / 2) ** 2;
    gl.uniform2f(u('uFall'), r * r, r * r + d0);
    // the shade (each an ellipse: its two radii and its centre, then its stops), as wall.css has it
    const phone = L.phone;
    const e = (rx: number, ry: number, cx: number, cy: number) => [rx * W, ry * H, cx * W, cy * H] as const;
    const two = (t0: number, a0: number, t1: number, a1: number) => [[t0, t1, t1 + 1], [a0, a1, a1]] as const;
    const S1 = phone ? e(1.6, 1.1, 0.5, 0.4) : e(1.5, 1.2, 0.5, 0.42);
    const S1s = phone ? two(0.44, 0, 1, 0.6) : two(0.46, 0, 1, 0.6);
    const S2s = phone ? two(0.56, 0, 1, 0.28) : two(0.52, 0, 1, 0.3);
    gl.uniform4f(u('uS1'), ...S1); gl.uniform3f(u('uS1t'), ...S1s[0]); gl.uniform3f(u('uS1a'), ...S1s[1]);
    gl.uniform3f(u('uS2t'), ...S2s[0]); gl.uniform3f(u('uS2a'), ...S2s[1]);
  };
  place();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, reliefT);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, castT);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, loT);
  // (last in the wall: over its CSS layers, which it comes up over, Wall.astro and wall.css .gl-on)
  wall.append(canvas);

  return {
    draw(wy, lamp) {
      if (lost) return;
      gl.uniform1f(uWy, wy);
      gl.uniform2f(uLampP, ...lampAt(lamp));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize() {
      const next = look(wall);
      // (a new width, density or relief: its pictures are made again, by the caller)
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
