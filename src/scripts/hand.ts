/* The hand behind the glass (GlassHand.astro; 2026-12-14, Luka after Simone Andreotti's "Glass Hand" lab piece: "i kinda
   liked this custom mouse and its effects ... build smth similar for our website, make sure it fits our site and
   branding and is smooth like in this reference").
   The page is the club's smoked glass, and on its far side a woman's hand in a long satin glove follows the pointer,
   lit by the club's red light. What touches the glass is sharp and bright; what is further from it goes soft and
   dark, as anything behind smoked glass does: moving, she draws back from the glass and blurs; still, she comes to
   it; pressed (a click), her palm lies flat on it, its middle lit white-hot, and lifting it leaves a print of light
   on the glass that fades. Her arm goes back into the dark from her wrist. Over something to press she comes closer;
   over a field to type in she draws back. The system's own arrow stays the pointer, at her palm.
   Drawn by the GPU in one pass: the hand is a signed-distance shape (a tapered capsule for each finger and the arm,
   a rounded quadrilateral for the palm, all blended smoothly), each point blurred by how far its part is from the
   glass (a Gaussian edge on the distance), laid over the page in screen mode so it only ever adds light. Our own
   code throughout (the reference's code and assets are not used).
   Only with a mouse (hover and a fine pointer), never with less motion asked for, and only where WebGL works; it
   waits for the 18+ question. A tab out of sight draws nothing; a hand at rest stops drawing. */

const N = 9;   // capsules: four fingers, the thumb in two, its ball, the web to the index, the forearm
const NP = 8;  // the print: the hand without the arm

// The hand in centimetres, the palm's middle at 0, the fingers up (y), her left hand palm to the glass, so to us the
// thumb is on the left. Each finger from its knuckle: base, length, its radius at the base and at the tip, its lean
// from upright in degrees (+ towards the thumb).
const FINGERS: [number, number, number, number, number, number][] = [
  [-2.45, 4.25, 7.4, 0.82, 0.63, 6],    // index
  [-0.78, 4.6, 8.2, 0.84, 0.65, 1],     // middle
  [0.85, 4.4, 7.7, 0.8, 0.62, -4],      // ring
  [2.35, 3.85, 6.1, 0.72, 0.56, -10.5], // little
];
const THUMB = { cmc: [-2.15, -2.9], mcp: [-4.05, -0.35], tip: [-5.55, 3.05], r: [1.05, 0.88, 0.66] };
const PAD = { a: [-1.9, -3.3], b: [-3.2, -0.55], r: [1.5, 1.2] };     // the ball of the thumb
const WEB = { a: [-3.75, 0.35], b: [-2.85, 2.9], r: [0.62, 0.5] };   // the skin between the thumb and the index
const PALM = [[-2.75, 3.65], [2.45, 3.05], [2.25, -3.75], [-1.85, -4.05]];  // inset by its rounding, PALM_R
const PALM_R = 0.9;
const WRIST: [number, number] = [0.15, -4.4];
const HAND_LEN = 18.4;                                                // wrist crease to the middle finger's tip

const VERT = `attribute vec2 aP; void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;
const FRAG = `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision highp float;
#define N ${N}
#define NP ${NP}
uniform vec2 uRes;
uniform vec4 uA[N];   // a.xy b.xy, px (y down)
uniform vec4 uB[N];   // ra rb (px), za zb (cm from the glass)
uniform vec4 uQ0;     // the palm's corners
uniform vec4 uQ1;
uniform vec4 uQm;     // rounding (px), depth (cm), size (px)
uniform vec4 uBlur;   // sigma at the glass (px), sigma per cm (px), light's fall (cm), blend (px)
uniform vec4 uLook;   // gain, sheen, press, print
uniform vec4 uBox;    // where there can be anything to draw
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uCore;
uniform vec4 uPA[NP];
uniform vec4 uPB[NP];
uniform vec4 uPQ0;
uniform vec4 uPQ1;
uniform vec4 uPQm;

vec2 segd(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a, w = p - a;
  vec2 q = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
  return vec2(dot(q, q), e.x * w.y - e.y * w.x);
}
float quad(vec2 p, vec4 q0, vec4 q1) {
  vec2 a = segd(p, q0.xy, q0.zw), b = segd(p, q0.zw, q1.xy), c = segd(p, q1.xy, q1.zw), d = segd(p, q1.zw, q0.xy);
  float dist = sqrt(min(min(a.x, b.x), min(c.x, d.x)));
  bool inside = (a.y > 0.0 && b.y > 0.0 && c.y > 0.0 && d.y > 0.0) || (a.y < 0.0 && b.y < 0.0 && c.y < 0.0 && d.y < 0.0);
  return inside ? -dist : dist;
}
// a tapered capsule: (distance, depth, facing, sheen)
vec4 cap(vec2 p, vec4 ab, vec4 rz) {
  vec2 e = ab.zw - ab.xy;
  float L2 = max(dot(e, e), 1e-3);
  float t = clamp(dot(p - ab.xy, e) / L2, 0.0, 1.0);
  float r = mix(rz.x, rz.y, t);
  vec2 q = p - (ab.xy + e * t);
  float u = clamp(dot(q, vec2(e.y, -e.x)) / (sqrt(L2) * r), -1.0, 1.0);   // across it, towards the light (upper left)
  float face = 1.0 - u * u;
  float band = exp(-pow((u - 0.42) / 0.3, 2.0));
  return vec4(length(q) - r, mix(rz.z, rz.w, t), face, band);
}
vec4 smin(vec4 a, vec4 b, float k) {
  float h = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);
  vec4 m = mix(b, a, h);
  m.x -= k * h * (1.0 - h);
  return m;
}
vec4 palm(vec2 p, vec4 q0, vec4 q1, vec4 qm) {
  float d = quad(p, q0, q1) - qm.x;
  float inner = clamp(-d / (qm.z * 0.5), 0.0, 1.0);
  return vec4(d, qm.y, 0.35 + 0.65 * inner, 0.25 * inner);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec3 col = vec3(0.0);
  if (p.x > uBox.x && p.y > uBox.y && p.x < uBox.z && p.y < uBox.w) {
    vec4 m = palm(p, uQ0, uQ1, uQm);
    for (int i = 0; i < N; i++) m = smin(m, cap(p, uA[i], uB[i]), uBlur.w);
    float sig = uBlur.x + uBlur.y * m.y;
    float cov = 1.0 / (1.0 + exp(1.702 * m.x / sig));
    float light = exp(-m.y / uBlur.z);
    float sharp = 1.0 / (1.0 + sig / 2.6);
    vec3 c = uDeep * (0.45 + 0.55 * m.z)
      + uMid * (m.w * uLook.y * sharp * 1.1 + m.z * 0.22)
      + uCore * (uLook.z * m.z * m.z * 0.7 * sharp);
    col = c * cov * light * uLook.x;
  }
  if (uLook.w > 0.004) {
    vec4 m = palm(p, uPQ0, uPQ1, uPQm);
    for (int i = 0; i < NP; i++) m = smin(m, cap(p, uPA[i], uPB[i]), uPQm.w);
    float cov = clamp(0.5 - m.x / 1.4, 0.0, 1.0);
    float fog = 0.45 + 0.55 * noise(p * 0.09) * (0.6 + 0.4 * noise(p * 0.37 + 7.0));
    float rim = exp(-m.x * m.x / 18.0);
    col += uLook.w * (mix(uMid, uCore, 0.55) * cov * fog * 0.2 + uCore * rim * 0.12);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

type V2 = [number, number];
const rot = (v: V2, c: number, s: number): V2 => [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
/** a damped spring, stepped finely so a slow frame never throws it */
function spring(x: number, v: number, to: number, w: number, z: number, dt: number): [number, number] {
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
  for (let i = 0; i < n; i++) { v += (w * w * (to - x) - 2 * z * w * v) * h; x += v * h; }
  return [x, v];
}

export interface Hand { destroy(): void }

export function mountHand(canvas: HTMLCanvasElement): Hand | null {
  const ctx = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false }) as WebGLRenderingContext | null;
  if (!ctx) return null;
  const gl: WebGLRenderingContext = ctx;
  gl.getExtension('OES_standard_derivatives');
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('hand: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('hand: ' + gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aP = gl.getAttribLocation(prog, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = {
    res: U('uRes'), A: U('uA'), B: U('uB'), Q0: U('uQ0'), Q1: U('uQ1'), Qm: U('uQm'), blur: U('uBlur'), look: U('uLook'), box: U('uBox'),
    deep: U('uDeep'), mid: U('uMid'), core: U('uCore'), PA: U('uPA'), PB: U('uPB'), PQ0: U('uPQ0'), PQ1: U('uPQ1'), PQm: U('uPQm'),
  };
  // the club's light: the deep red of satin in shadow, the line's red, its white-hot core
  gl.uniform3f(u.deep, 0.36, 0.035, 0.05);
  gl.uniform3f(u.mid, 1.0, 0.18, 0.18);
  gl.uniform3f(u.core, 1.0, 0.89, 0.87);

  const A = new Float32Array(N * 4), B = new Float32Array(N * 4);
  const PA = new Float32Array(NP * 4), PB = new Float32Array(NP * 4);
  const pq = new Float32Array(12);

  // ---- the state ----
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 1, H = 1, rs = 1, k = 17;          // css size, render scale, px per cm (css)
  let quality = 1;
  const s = {
    x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, seen: false,
    z: 14, vz: 0, press: 0, vpress: 0, held: false, heldUntil: 0,
    roll: 0, vroll: 0, presence: 0, vpres: 0, inside: false, near: 0, vnear: 0, field: 0, vfield: 0,
    idle: 0, vidle: 0, lastMove: 0, angle: 0, time: 0, print: 0, printed: false,
  };
  let near = false, field = false;

  const size = () => {
    W = Math.max(1, innerWidth); H = Math.max(1, innerHeight);
    rs = Math.min(devicePixelRatio || 1, 1.25) * quality;
    canvas.width = Math.round(W * rs); canvas.height = Math.round(H * rs);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    // her hand about two fifths of the window's height (life size on a large screen, a little under on a laptop)
    k = Math.min(330, Math.max(210, H * 0.41)) / HAND_LEN;
  };

  // ---- the pose: centimetres to canvas pixels ----
  function pose(out: { A: Float32Array; B: Float32Array; q: Float32Array; box?: number[] }, P: V2, ang: number, sc: number, splay: number, curl: number, zh: number, withArm: boolean) {
    const c = Math.cos(ang), sn = Math.sin(ang), kk = k * sc * rs;
    const toPx = (v: V2): V2 => { const r = rot(v, c, sn); return [P[0] * rs + r[0] * kk, P[1] * rs - r[1] * kk]; };
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    const grow = (x: number, y: number, m: number) => { bx0 = Math.min(bx0, x - m); by0 = Math.min(by0, y - m); bx1 = Math.max(bx1, x + m); by1 = Math.max(by1, y + m); };
    const sig = (z: number) => (0.6 + 2.3 * z) * rs;
    let i = 0;
    const put = (a: V2, b: V2, ra: number, rb: number, za: number, zb: number) => {
      const pa = toPx(a), pb = toPx(b);
      out.A.set([pa[0], pa[1], pb[0], pb[1]], i * 4);
      out.B.set([ra * kk, rb * kk, za, zb], i * 4);
      grow(pa[0], pa[1], ra * kk + 3 * sig(za)); grow(pb[0], pb[1], rb * kk + 3 * sig(zb));
      i++;
    };
    FINGERS.forEach(([bx, by, len, r0, r1, lean]) => {
      const a = (lean * splay * Math.PI) / 180;
      const L = len * (1 - 0.1 * curl);
      put([bx, by], [bx - Math.sin(a) * L, by + Math.cos(a) * L], r0, r1, zh + 0.15 * curl, zh + 0.3 + 2.2 * curl);
    });
    // the thumb turns out from its root as the hand spreads
    const ta = (splay - 1) * 0.22, tc = Math.cos(ta), ts = Math.sin(ta);
    const tr = (v: number[]): V2 => { const d = rot([v[0] - THUMB.cmc[0], v[1] - THUMB.cmc[1]], tc, ts); return [THUMB.cmc[0] + d[0], THUMB.cmc[1] + d[1]]; };
    put(tr(THUMB.cmc), tr(THUMB.mcp), THUMB.r[0], THUMB.r[1], zh + 0.3, zh + 0.4);
    put(tr(THUMB.mcp), tr(THUMB.tip), THUMB.r[1], THUMB.r[2], zh + 0.3, zh + 0.4 + 1.4 * curl);
    put(PAD.a as V2, PAD.b as V2, PAD.r[0], PAD.r[1], zh + 0.2, zh + 0.25);
    put(tr(WEB.a), tr(WEB.b), WEB.r[0], WEB.r[1], zh + 0.3, zh + 0.3);
    if (withArm) {
      // the forearm, from the wrist towards the elbow (an arm reaching up from below and behind, its shoulder under the
      // window's lower edge, right of the middle), going back from the glass, so into the dark
      const wr = toPx(WRIST);
      const sx = (W * 0.62) * rs, sy = (H * 1.18) * rs;
      let dx = sx - wr[0], dy = sy - wr[1];
      const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const len = Math.min(dl, 34 * kk);
      const el: V2 = [wr[0] + dx * len, wr[1] + dy * len];
      out.A.set([wr[0], wr[1], el[0], el[1]], i * 4);
      out.B.set([2.35 * kk, 3.1 * kk, zh + 1.4, zh + 26], i * 4);
      grow(wr[0], wr[1], 2.35 * kk + 3 * sig(zh + 1.4));
      grow(wr[0] + dx * len * 0.42, wr[1] + dy * len * 0.42, 2.9 * kk + 3 * sig(zh + 12));
      i++;
    }
    const q = PALM.map((v) => toPx(v as V2));
    out.q.set([q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1], PALM_R * kk, zh, 6.6 * kk, 0]);
    q.forEach((v) => grow(v[0], v[1], PALM_R * kk + 3 * sig(zh)));
    out.box = [bx0, by0, bx1, by1];
  }

  const cur = { A, B, q: new Float32Array(12) as Float32Array, box: [0, 0, 0, 0] as number[] };
  const prn = { A: PA, B: PB, q: pq };

  function draw() {
    const press = s.press;
    const sc = 1 + 0.035 * press;
    const speed = Math.hypot(s.vx, s.vy) / k;                 // cm a second
    const splay = 1 + 0.34 * press - 0.22 * Math.min(1, speed / 70);
    const curl = Math.min(1, s.z / 7) * 0.6 * (1 - press);
    pose(cur, [s.x, s.y], s.angle, sc, splay, curl, Math.max(0, s.z), true);
    gl.uniform4fv(u.A, cur.A); gl.uniform4fv(u.B, cur.B);
    gl.uniform4f(u.Q0, cur.q[0], cur.q[1], cur.q[2], cur.q[3]);
    gl.uniform4f(u.Q1, cur.q[4], cur.q[5], cur.q[6], cur.q[7]);
    gl.uniform4f(u.Qm, cur.q[8], cur.q[9], cur.q[10], 0);
    const sigHand = (0.6 + 2.3 * Math.max(0, s.z)) * rs;
    gl.uniform4f(u.blur, 0.6 * rs, 2.3 * rs, 9, (0.3 * k * rs) + 0.9 * sigHand);
    const vis = s.presence;
    gl.uniform4f(u.look, 0.95 * vis * (1 - 0.32 * s.idle) * (1 + 0.12 * s.near), 1, press, s.print);
    const b = cur.box!;
    gl.uniform4f(u.box, b[0], b[1], b[2], b[3]);
    gl.uniform4fv(u.PA, prn.A); gl.uniform4fv(u.PB, prn.B);
    gl.uniform4f(u.PQ0, pq[0], pq[1], pq[2], pq[3]); gl.uniform4f(u.PQ1, pq[4], pq[5], pq[6], pq[7]);
    gl.uniform4f(u.PQm, pq[8], 0, pq[10], 0.3 * k * rs);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function step(dt: number) {
    s.time += dt;
    const reduce = still();
    const wPos = reduce ? 60 : 19;
    [s.x, s.vx] = spring(s.x, s.vx, s.tx, wPos, 1, dt);
    [s.y, s.vy] = spring(s.y, s.vy, s.ty, wPos, 1, dt);
    const held = s.held || s.time < s.heldUntil;
    [s.press, s.vpress] = held ? spring(s.press, s.vpress, 1, 17, 0.55, dt) : spring(s.press, s.vpress, 0, 8, 1, dt);
    s.press = Math.max(0, s.press);
    const shut = document.documentElement.classList.contains('ask-lock');   // a card open over the page
    [s.presence, s.vpres] = spring(s.presence, s.vpres, s.inside && !shut ? 1 : 0, s.inside && !shut ? 6 : 3.2, 1, dt);
    [s.near, s.vnear] = spring(s.near, s.vnear, near ? 1 : 0, 7, 1, dt);
    [s.field, s.vfield] = spring(s.field, s.vfield, field ? 1 : 0, 6, 1, dt);
    [s.idle, s.vidle] = spring(s.idle, s.vidle, s.time - s.lastMove > 3.5 ? 1 : 0, 1.4, 1, dt);
    const speed = Math.hypot(s.vx, s.vy) / k;
    const zTo = Math.max(0, 0.5 + Math.min(6, speed * 0.05) - 0.35 * s.near + 4.5 * s.field + 1.8 * s.idle + (1 - s.presence) * 15 - 0.5 * s.press);
    [s.z, s.vz] = spring(s.z, s.vz, zTo, zTo > s.z ? 15 : 6.5, 1, dt);
    const rollTo = reduce ? 0 : Math.max(-0.22, Math.min(0.22, (s.vx / k) * 0.0042));
    [s.roll, s.vroll] = spring(s.roll, s.vroll, rollTo, 9, 0.75, dt);
    // the hand leans with the arm: towards the shoulder's side as it reaches across
    const lean = Math.atan2((s.x - W * 0.62), (H * 1.18 - s.y));
    s.angle = -0.42 * lean + s.roll;
    // the print: as her palm lies flat, it is left on the glass; it fades once she lifts it
    if (held && s.press > 0.9 && !s.printed) {
      s.printed = true;
      pose(prn, [s.x, s.y], s.angle, 1.035, 1.34, 0, 0, false);
      s.print = 1;
    }
    if (!held) s.printed = false;
    if (s.print > 0 && !held) s.print = Math.max(0, s.print - dt / 2.4);
  }

  // ---- the loop ----
  let raf = 0, last = 0, slow = 0, avg = 16, frozen = false;
  const off = () => document.documentElement.getAttribute('data-v-hand') === 'off';
  const busy = () => {
    const sp = Math.hypot(s.vx, s.vy) + Math.abs(s.vz) * 40 + Math.abs(s.vpress) * 40 + Math.abs(s.vpres) * 40 + Math.abs(s.vroll) * 40 + Math.abs(s.vnear) * 40 + Math.abs(s.vfield) * 40 + Math.abs(s.vidle) * 40;
    const gap = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y);
    return sp > 0.5 || gap > 0.3 || s.print > 0 || s.held || s.time < s.heldUntil || (s.time - s.lastMove < 5);
  };
  function frame(t: number) {
    raf = 0;
    if (document.hidden || frozen) return;
    const dt = last ? Math.min((t - last) / 1000, 1 / 20) : 1 / 60;
    if (last) {
      avg += ((t - last) - avg) * 0.05;
      slow = avg > 24 ? slow + 1 : 0;
      if (slow > 90 && quality > 0.5) { quality = quality > 0.8 ? 0.75 : 0.5; slow = 0; size(); }
    }
    last = t;
    step(dt);
    if (off()) { gl.clear(gl.COLOR_BUFFER_BIT); last = 0; return; }
    draw();
    if (busy()) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  const wake = () => { if (!raf && !document.hidden && !frozen) raf = requestAnimationFrame(frame); };

  // ---- the pointer ----
  const NEAR = 'a[href], button, [role="button"], label, summary, select, [data-hand-near]';
  const FIELD = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]';
  const ac = new AbortController();
  const on = (t: EventTarget, e: string, f: (ev: any) => void, o: AddEventListenerOptions = {}) => t.addEventListener(e, f, { ...o, signal: ac.signal });
  on(window, 'pointermove', (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || !e.isPrimary) return;
    if (!s.seen) { s.x = s.tx = e.clientX; s.y = s.ty = e.clientY; s.seen = true; }
    s.tx = e.clientX; s.ty = e.clientY; s.inside = true; s.lastMove = s.time;
    const el = e.target as Element | null;
    field = !!el?.closest?.(FIELD);
    near = !field && !!el?.closest?.(NEAR);
    wake();
  }, { passive: true });
  on(window, 'pointerdown', (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    s.held = true; s.heldUntil = s.time + 0.32; s.lastMove = s.time; wake();
  }, { passive: true });
  const up = () => { s.held = false; wake(); };
  on(window, 'pointerup', up, { passive: true });
  on(window, 'pointercancel', up, { passive: true });
  on(document, 'mouseout', (e: MouseEvent) => { if (!e.relatedTarget) { s.inside = false; s.held = false; wake(); } }, { passive: true });
  on(window, 'blur', () => { s.inside = false; s.held = false; wake(); });
  on(window, 'resize', () => { size(); wake(); }, { passive: true });
  on(document, 'visibilitychange', () => { last = 0; if (!document.hidden) wake(); });
  on(canvas, 'webglcontextlost', (e: Event) => { e.preventDefault(); if (raf) cancelAnimationFrame(raf); raf = 0; });

  gl.clearColor(0, 0, 0, 1);
  size();
  canvas.classList.add('is-on');

  // a test hook (?handdebug): hold the hand in a state and draw it once (tools: Playwright)
  if (/[?&]handdebug\b/.test(location.search)) {
    (window as any).__hand = {
      freeze() { frozen = true; if (raf) cancelAnimationFrame(raf); raf = 0; },
      set(o: Partial<typeof s>) { Object.assign(s, o); },
      near(v: boolean) { near = v; }, field(v: boolean) { field = v; },
      step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); },
      draw() { draw(); },
      state: s,
    };
  }

  return {
    destroy() { ac.abort(); if (raf) cancelAnimationFrame(raf); canvas.classList.remove('is-on'); },
  };
}
