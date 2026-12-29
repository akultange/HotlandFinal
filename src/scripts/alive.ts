// A drawing turns real. From the red of her lips strokes of red run out over the drawing, on the slant it is hatched on, and the photograph it
// was drawn from opens in them, while the camera draws back to show more of her. The two pictures lie in the page one over the other; the
// change is drawn on a canvas over them (WebGL2), and once it is over the page's own picture is there.
// The canvases are few and serve one picture after another: a browser allows a page only so many, and each takes a moment to make ready.
import { idle } from './idle';

/** Shares of a picture, or px of the place it stands in. */
export type Rect = [x: number, y: number, w: number, h: number];
export type Point = [x: number, y: number];
export type Shown = HTMLImageElement | HTMLVideoElement;
export interface Turn {
  /** The drawing: as the page has it, or drawn over on a canvas. */
  ink: Shown | HTMLCanvasElement | ImageBitmap;
  real: Shown | ImageBitmap;
  /** Where the whole of the drawing stands as this begins, and where the whole of the real picture will: px of the place. */
  from: Rect;
  to: Rect;
  /** Where the drawing lies in the real picture, and where the red is that it begins from: shares of the real one. */
  drawn: Rect;
  lips: Point;
  ms: number;
}

const VS = `#version 300 es
in vec2 p; out vec2 v;
void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D real, ink;
uniform vec2 size, lips;
uniform vec4 photo, draw;
uniform float front, wide, pitch, beat, dots, open, last;
const vec3 INK = vec3(.0196), PAPER = vec3(.949, .937, .918), RED = vec3(.93, .075, .035);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.03 + 7.1) * .3 + noise(p * 4.1 + 3.7) * .15; }
float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
float within(vec2 q) { vec2 a = step(vec2(0.), q) * step(q, vec2(1.)); return a.x * a.y; }
void main() {
  vec2 p = v * size, q = (p - photo.xy) / photo.zw, k = (p - draw.xy) / draw.zw;
  vec3 R = mix(INK, texture(real, q).rgb, within(q));
  // strokes on the slant the drawings are hatched on; a hand's, so they waver, and are drawn anew eleven times a second
  float s = dot(p, vec2(.94, .342)) / pitch + (fbm(p / 64. + beat * 3.1) - .5) * .5;
  float tri = abs(fract(s) - .5) * 2., aa = 1.6 / (pitch * dots);
  // the drawing closes into black at each side that has come into view
  vec4 side = mix(vec4(1e4), vec4(k, 1. - k) * draw.zwzw, clamp(vec4(draw.xy, size - draw.xy - draw.zw) / 24., 0., 1.));
  float has = smoothstep(tri - aa * 2., tri + aa * 2., clamp(min(min(side.x, side.y), min(side.z, side.w)) / 38., 0., 1.) * 1.6) * within(k);
  vec3 D = mix(INK, texture(ink, clamp(k, 0., 1.)).rgb, has);
  float l = lum(R), ld = lum(D);
  // past it the photograph is hatched for as long as it is not real
  float red = smoothstep(.10, .22, R.r - max(R.g, R.b) * 1.25);
  float hatch = smoothstep(tri - aa, tri + aa, smoothstep(.02, .62, l) * 1.15) * smoothstep(.05, .09, l);
  D = mix(D, mix(INK, mix(PAPER, RED, red), hatch), (1. - has) * open);
  // how far each point has come: outwards from the red, the lights a little before the shadows
  float a = (front - length((p - lips) * vec2(1., .82))) / wide + (fbm(p / 96.) - .5) * 1.25 + (max(l, ld) - .3) * .45 + last * 2.2;
  float lit = smoothstep(.03, .25, max(l, ld)) * (1. - last);
  float ro = smoothstep(-.1, .42, a) * .96, po = smoothstep(.18, .95, a) * 1.12;
  float mr = smoothstep(tri - aa, tri + aa, ro) * step(.001, ro) * lit, mp = smoothstep(tri - aa, tri + aa, po) * step(.001, po);
  // the photograph arrives with the light still on it, and the pen's black lies over it a moment longer
  float fresh = 1. - smoothstep(.75, 2.1, a), pen = (1. - smoothstep(1.2, 2.6, a)) * has;
  vec3 P = R * (1. + .22 * fresh) + RED * .045 * fresh * lit;
  P *= mix(1., smoothstep(0., .35, ld) * .92 + .08, pen * .85);
  o = vec4(mix(mix(D, RED, mr), P, mp), 1.);
}`;
const NAMES = ['size', 'lips', 'photo', 'draw', 'front', 'wide', 'pitch', 'beat', 'dots', 'open', 'last'] as const;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const camera = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
const pause = (ms: number) => new Promise((go) => setTimeout(go, ms));
/** The dots of one canvas at most; fewer for all of them where a change is found to stumble. */
let most = 2.6e6;

/** One canvas, made ready to draw a change, and then another. */
export class Press {
  readonly canvas = document.createElement('canvas');
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly at = {} as Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
  private readonly textures: WebGLTexture[] = [];
  private raf = 0;
  private over: ((whole: boolean) => void) | null = null;

  constructor() {
    this.canvas.className = 'alive';
    this.canvas.setAttribute('aria-hidden', 'true');
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
    if (!gl) throw new Error('no WebGL2');
    this.gl = gl;
    this.program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VS],
      [gl.FRAGMENT_SHADER, FS],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(this.program, shader);
    }
    gl.linkProgram(this.program);
    this.canvas.addEventListener('webglcontextlost', () => this.stop());
  }

  /** The program compiles beside the page where the browser can (it says when it is done); asked sooner, it would hold the page up. */
  async ready() {
    const { gl, program } = this;
    const beside = gl.getExtension('KHR_parallel_shader_compile');
    if (beside)
      for (let i = 0; i < 200 && !gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR); i++) await pause(16);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) || 'the program was not linked');
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    for (const name of NAMES) this.at[name] = gl.getUniformLocation(program, name);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    ['real', 'ink'].forEach((name, unit) => {
      this.textures[unit] = gl.createTexture()!;
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
    });
    return this;
  }

  private load(unit: number, from: TexImageSource) {
    const { gl } = this;
    const film = from instanceof HTMLVideoElement;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[unit]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    if (!film) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, film ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Draws the change over a place that takes `w` by `h` px. `first` is called with its first drawing: that is the moment to lay the canvas
   *  over the two pictures. Resolves true once the real picture stands whole, false if it was stopped on the way. */
  turn(w: number, h: number, { ink, real, from, to, drawn, lips, ms }: Turn, first: () => void) {
    this.stop();
    const { gl, canvas, at } = this;
    const fit = () => {
      const dots = Math.min(devicePixelRatio || 1, 3, Math.sqrt(most / (w * h)));
      canvas.width = Math.max(1, Math.round(w * dots));
      canvas.height = Math.max(1, Math.round(h * dots));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(at.dots, dots);
    };
    fit();
    this.load(0, real);
    this.load(1, ink);
    const wide = clamp(w * 0.31, 90, 240);
    const pitch = clamp(w / 52, 8, 13);
    gl.uniform2f(at.size, w, h);
    gl.uniform1f(at.wide, wide);
    gl.uniform1f(at.pitch, pitch);
    // the whole real picture, as it would stand now if it were there
    const now: Rect = [0, 0, from[2] / drawn[2], from[3] / drawn[3]];
    now[0] = from[0] - drawn[0] * now[2];
    now[1] = from[1] - drawn[1] * now[3];
    const red = (r: Rect): Point => [r[0] + lips[0] * r[2], r[1] + lips[1] * r[3]];
    const [a, b] = [red(now), red(to)];
    const corner = ([x, y]: Point) => Math.hypot(x - b[0], (y - b[1]) * 0.82);
    const reach = Math.max(...([[0, 0], [w, 0], [0, h], [w, h]] as Point[]).map(corner)); // prettier-ignore
    const frame = (t: number) => {
      if (real instanceof HTMLVideoElement && real.readyState > 1) this.load(0, real);
      if (ink instanceof HTMLVideoElement && ink.readyState > 1) this.load(1, ink);
      const e = camera(clamp((t - 0.2) / 0.8));
      const [pw, ph] = [2, 3].map((i) => now[i] ** (1 - e) * to[i] ** e);
      const [x, y] = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
      const [px, py] = [x - lips[0] * pw, y - lips[1] * ph];
      const f = clamp((t - 0.05) / 0.67);
      gl.uniform2f(at.lips, x, y);
      gl.uniform4f(at.photo, px, py, pw, ph);
      gl.uniform4f(at.draw, px + drawn[0] * pw, py + drawn[1] * ph, drawn[2] * pw, drawn[3] * ph);
      gl.uniform1f(at.front, -wide * 1.1 + (reach + wide * 3.4) * (f * f * (3 - 2 * f) * 0.55 + f * 0.45));
      gl.uniform1f(at.beat, Math.floor((t * ms) / 90));
      gl.uniform1f(at.open, clamp(t / 0.12));
      gl.uniform1f(at.last, clamp((t - 0.82) / 0.16));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    frame(0);
    first();
    return new Promise<boolean>((done) => {
      this.over = done;
      const t0 = performance.now();
      let before = t0;
      let all = 0;
      let late = 0;
      const step = (time: number) => {
        const t = clamp((time - t0) / ms);
        // a graphics card that cannot keep up gets half of the dots, now and from now on
        if (time - before < 200) {
          all++;
          if (time - before > 26) late++;
        }
        before = time;
        if (all === 12 && late > 6 && most > 0.7e6) {
          most /= 2;
          fit();
        }
        frame(t);
        if (t < 1) this.raf = requestAnimationFrame(step);
        else this.end(true);
      };
      this.raf = requestAnimationFrame(step);
    });
  }

  private end(whole: boolean) {
    cancelAnimationFrame(this.raf);
    const { over } = this;
    this.over = null;
    over?.(whole);
  }
  /** The change that is on its way goes no further. */
  stop() {
    this.end(false);
  }
  /** Out of the page, and of the graphics card's memory, until it is wanted again. */
  rest() {
    this.stop();
    this.canvas.remove();
    this.canvas.width = this.canvas.height = 1;
    for (const unit of [0, 1]) this.load(unit, new ImageData(1, 1));
  }
}

/* ---------- The few there are ---------- */
const MOST = 3;
const free: Press[] = [];
const wanting: ((press: Press | null) => void)[] = [];
let made = 0;
let able = true;

async function another(): Promise<Press | null> {
  made++;
  try {
    return await new Press().ready();
  } catch (err) {
    console.warn(err);
    able = false; // nor will the next one work
    while (wanting.length) wanting.shift()!(null);
    return null;
  }
}
/** A canvas to draw a change on; null where the browser can't. It is given back with `back`. */
export async function borrow() {
  if (!able) return null;
  return free.pop() ?? (made < MOST ? another() : new Promise<Press | null>((take) => wanting.push(take)));
}
export function back(press: Press) {
  press.rest();
  const next = wanting.shift();
  if (next) next(press);
  else free.push(press);
}
/** Makes some ready in idle moments, before they are wanted. */
export function warm(many: number) {
  idle(async () => {
    if (!able || made >= Math.min(many, MOST)) return;
    const press = await another();
    if (press) back(press);
    warm(many);
  }, 1200);
}

/* ---------- The pictures ---------- */
/** A picture of the page, unpacked beside it, so that handing it to the graphics card takes no time. */
export async function unpacked(img: HTMLImageElement) {
  await img.decode();
  const own = new Image();
  own.src = img.currentSrc || img.src;
  await own.decode();
  return createImageBitmap(own).catch(() => own);
}
/** Where the whole of a picture lies that fills its box and is cut by it (object-fit: cover), in px from the corner of its place. */
export function lies(el: Shown): Rect {
  const css = getComputedStyle(el);
  const [w, h] = [parseFloat(css.width), parseFloat(css.height)];
  const [nw, nh] =
    el instanceof HTMLVideoElement ? [el.videoWidth, el.videoHeight] : [el.naturalWidth, el.naturalHeight];
  const k = Math.max(w / nw, h / nh);
  const [x, y] = css.objectPosition.split(' ').map((share) => parseFloat(share) / 100);
  return [el.offsetLeft + (w - nw * k) * x, el.offsetTop + (h - nh * k) * y, nw * k, nh * k];
}
