/* The hand behind the glass (GlassHand.astro; 2026-12-14, Luka after Simone Andreotti's "Glass Hand" lab piece: "i kinda
   liked this custom mouse and its effects ... build smth similar for our website, make sure it fits our site and
   branding and is smooth like in this reference").
   The page is the club's smoked glass, and on its far side a woman's hand in a long black satin glove follows the
   pointer, caught in the club's red light. What touches the glass is sharp; what is further from it goes soft and
   dark, as anything behind smoked glass does: moving, she draws back from the glass and blurs; still, she comes to it;
   pressed (a click), her palm lies flat on it, the light on the satin turning white-hot, and lifting it leaves a print
   on the glass that fades. Her arm goes back into the dark. Over something to press she comes closer; over a field to
   type in she draws back. The system's own arrow stays the pointer, at her palm.
   The hand is a photograph (public/img/hand/hand.webp: Higgsfield, GPT Image 2.6, 2026-12-14, after Luka of the first,
   drawn one: "it looks poor and cheap ... try better"), on black, her silhouette in its alpha: laid over the page, her
   glove's black satin takes some three fifths of the light behind it and its sheen and the red rim are added over that, so whatever is
   under her still reads. Its depth is a blur: the GPU makes four softer copies of it once (a
   Gaussian pyramid) and each frame takes the one between them that her distance from the glass asks for, softer still
   down her arm. Our own code throughout (the reference's code and assets are not used).
   Only with a mouse (hover and a fine pointer), never with less motion asked for, and only where WebGL works; it
   waits for the 18+ question. A tab out of sight draws nothing; a hand at rest stops drawing. */

// the photograph: her palm's middle (where the pointer is), and how much of its height is the hand (fingertips to wrist)
const ANCHOR: [number, number] = [0.534, 0.478];
const HAND_SHARE = 0.56;
const LEVELS = 5;

const VQUAD = `
attribute vec2 aP;
uniform vec2 uRes; uniform vec2 uC; uniform vec2 uSize; uniform vec2 uAnchor; uniform float uRot;
varying vec2 vUv;
void main() {
  vUv = aP;
  vec2 l = (aP - uAnchor) * uSize;
  float c = cos(uRot), s = sin(uRot);
  vec2 p = uC + vec2(l.x * c - l.y * s, l.x * s + l.y * c);
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const FQUAD = `
precision mediump float;
uniform sampler2D uT0; uniform sampler2D uT1; uniform sampler2D uT2; uniform sampler2D uT3; uniform sampler2D uT4;
uniform float uBlur; uniform float uArm; uniform float uGain; uniform float uPress; uniform float uPrint; uniform float uShade;
uniform vec3 uCore; uniform vec2 uSeed;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float b = clamp(uBlur + uArm * smoothstep(0.5, 0.95, vUv.y), 0.0, 4.0);
  vec4 t = texture2D(uT0, vUv) * max(0.0, 1.0 - b)
    + texture2D(uT1, vUv) * max(0.0, 1.0 - abs(b - 1.0))
    + texture2D(uT2, vUv) * max(0.0, 1.0 - abs(b - 2.0))
    + texture2D(uT3, vUv) * max(0.0, 1.0 - abs(b - 3.0))
    + texture2D(uT4, vUv) * max(0.0, b - 3.0);
  vec3 c = t.rgb;
  float l = max(c.r, max(c.g, c.b));
  if (uPrint > 0.0) {
    // the print: where her glove's light lay on the glass, a pale haze, broken by the glass's own fog
    vec2 q = vUv * vec2(9.0, 15.6) + uSeed;
    float fog = 0.35 + 0.65 * noise(q * 3.1) * (0.55 + 0.45 * noise(q * 11.0));
    gl_FragColor = vec4(mix(c * 1.4, uCore, 0.45) * smoothstep(0.04, 0.45, l) * fog * uPrint, 0.0);
    return;
  }
  // her light added, and the black satin of her glove taking some of the light behind it: laid on the page as light
  // over a shade (premultiplied: the page shows through by 1 - alpha, her light on top)
  c = pow(c, vec3(0.92)) * uGain;
  c += uCore * uPress * smoothstep(0.16, 0.7, l) * 0.6;
  gl_FragColor = vec4(c, t.a * uShade);
}`;
const VBLUR = `attribute vec2 aP; void main() { gl_Position = vec4(aP * 2.0 - 1.0, 0.0, 1.0); }`;
const FBLUR = `
precision mediump float;
uniform sampler2D uSrc; uniform vec2 uDst; uniform vec2 uStep;
void main() {
  vec2 uv = gl_FragCoord.xy / uDst;
  vec4 c = texture2D(uSrc, uv) * 0.2270;
  c += (texture2D(uSrc, uv + uStep) + texture2D(uSrc, uv - uStep)) * 0.1945;
  c += (texture2D(uSrc, uv + uStep * 2.0) + texture2D(uSrc, uv - uStep * 2.0)) * 0.1216;
  c += (texture2D(uSrc, uv + uStep * 3.0) + texture2D(uSrc, uv - uStep * 3.0)) * 0.0540;
  c += (texture2D(uSrc, uv + uStep * 4.0) + texture2D(uSrc, uv - uStep * 4.0)) * 0.0162;
  gl_FragColor = c;
}`;

/** a damped spring, stepped finely so a slow frame never throws it */
function spring(x: number, v: number, to: number, w: number, z: number, dt: number): [number, number] {
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
  for (let i = 0; i < n; i++) { v += (w * w * (to - x) - 2 * z * w * v) * h; x += v * h; }
  return [x, v];
}

export interface Hand { destroy(): void }

export async function mountHand(canvas: HTMLCanvasElement, src: string): Promise<Hand | null> {
  const ctx = canvas.getContext('webgl', { alpha: true, antialias: true, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power', preserveDrawingBuffer: false }) as WebGLRenderingContext | null;
  if (!ctx) return null;
  const gl: WebGLRenderingContext = ctx;
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  await img.decode();

  const sh = (type: number, code: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('hand: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const program = (v: string, f: string) => {
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('hand: ' + gl.getProgramInfoLog(p));
    return p;
  };
  const quadP = program(VQUAD, FQUAD), blurP = program(VBLUR, FBLUR);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  const attr = (p: WebGLProgram) => { const a = gl.getAttribLocation(p, 'aP'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); };

  // ---- the photograph and its softer copies (once) ----
  const tex = (w: number, h: number, from?: HTMLImageElement) => {
    const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (from) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const T: WebGLTexture[] = [tex(0, 0, img)];
  const fb = gl.createFramebuffer();
  gl.useProgram(blurP); attr(blurP);
  const bu = { src: gl.getUniformLocation(blurP, 'uSrc'), dst: gl.getUniformLocation(blurP, 'uDst'), step: gl.getUniformLocation(blurP, 'uStep') };
  let w = img.naturalWidth, h = img.naturalHeight;
  for (let k = 1; k < LEVELS; k++) {
    const sw = w, shh = h;
    w = Math.max(1, Math.ceil(w / 2)); h = Math.max(1, Math.ceil(h / 2));
    const tmp = tex(w, h), out = tex(w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(bu.src, 0); gl.uniform2f(bu.dst, w, h);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tmp, 0);
    gl.bindTexture(gl.TEXTURE_2D, T[k - 1]); gl.uniform2f(bu.step, 1.5 / sw, 0); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0);
    gl.bindTexture(gl.TEXTURE_2D, tmp); gl.uniform2f(bu.step, 0, 1.5 / shh); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.deleteTexture(tmp);
    T.push(out);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const aspect = img.naturalWidth / img.naturalHeight;

  gl.useProgram(quadP); attr(quadP);
  const U = (n: string) => gl.getUniformLocation(quadP, n);
  const u = { res: U('uRes'), c: U('uC'), size: U('uSize'), anchor: U('uAnchor'), rot: U('uRot'), blur: U('uBlur'), arm: U('uArm'), gain: U('uGain'), press: U('uPress'), print: U('uPrint'), core: U('uCore'), seed: U('uSeed'), shade: U('uShade') };
  ['uT0', 'uT1', 'uT2', 'uT3', 'uT4'].forEach((n, i) => { gl.uniform1i(U(n), i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[i]); });
  gl.uniform2f(u.anchor, ANCHOR[0], ANCHOR[1]);
  gl.uniform3f(u.core, 1.0, 0.89, 0.87);   // the line's white-hot core
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  // ---- the state ----
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 1, H = 1, rs = 1, quality = 1, handH = 300;
  const s = {
    x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, seen: false,
    z: 14, vz: 0, press: 0, vpress: 0, held: false, heldUntil: 0,
    roll: 0, vroll: 0, presence: 0, vpres: 0, inside: false, near: 0, vnear: 0, field: 0, vfield: 0,
    idle: 0, vidle: 0, lastMove: 0, angle: 0, time: 0,
    print: 0, printed: false, px: 0, py: 0, pa: 0, ps: 1, seed: 0,
  };
  let near = false, field = false;

  const size = () => {
    W = Math.max(1, innerWidth); H = Math.max(1, innerHeight);
    rs = Math.min(devicePixelRatio || 1, 1.5) * quality;
    canvas.width = Math.round(W * rs); canvas.height = Math.round(H * rs);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    // her hand, fingertips to wrist, a little under half the window's height
    handH = Math.min(390, Math.max(240, H * 0.45));
  };

  function quad(x: number, y: number, ang: number, sc: number) {
    const qh = (handH / HAND_SHARE) * sc * rs;
    gl.uniform2f(u.c, x * rs, y * rs);
    gl.uniform2f(u.size, qh * aspect, qh);
    gl.uniform1f(u.rot, ang);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  function draw() {
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (s.print > 0.004) {
      gl.uniform1f(u.print, s.print * 0.55); gl.uniform1f(u.blur, 0.7); gl.uniform1f(u.arm, 1.5); gl.uniform2f(u.seed, s.seed, s.seed * 0.7);
      quad(s.px, s.py, s.pa, s.ps);
    }
    if (s.presence > 0.004) {
      const z = Math.max(0, s.z);
      gl.uniform1f(u.print, 0);
      gl.uniform1f(u.blur, Math.min(4, Math.max(0, (z - 0.3) * 0.55)));
      gl.uniform1f(u.arm, 1.8);
      const vis = s.presence * Math.exp(-z / 10) * (1 - 0.3 * s.idle);
      gl.uniform1f(u.gain, 1.12 * vis * (1 + 0.12 * s.near));
      gl.uniform1f(u.shade, 0.62 * vis);
      gl.uniform1f(u.press, s.press);
      quad(s.x, s.y, s.angle, (1 - 0.012 * z) * (1 + 0.03 * s.press));
    }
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
    const speed = Math.hypot(s.vx, s.vy) / (handH / 18);   // in hand-centimetres a second
    const zTo = Math.max(0, 0.45 + Math.min(6, speed * 0.05) - 0.3 * s.near + 4.5 * s.field + 1.8 * s.idle + (1 - s.presence) * 15 - 0.45 * s.press);
    [s.z, s.vz] = spring(s.z, s.vz, zTo, zTo > s.z ? 15 : 6.5, 1, dt);
    const rollTo = reduce ? 0 : Math.max(-0.2, Math.min(0.2, (s.vx / (handH / 18)) * 0.004));
    [s.roll, s.vroll] = spring(s.roll, s.vroll, rollTo, 9, 0.75, dt);
    // she leans with her arm, which reaches up from below and behind, its shoulder under the window, right of its middle
    const lean = Math.atan2(s.x - W * 0.62, H * 1.25 - s.y);
    s.angle = 0.4 * lean + s.roll;
    // the print: as her palm lies flat, it is left on the glass; it fades once she lifts it
    if (held && s.press > 0.9 && !s.printed) {
      s.printed = true;
      Object.assign(s, { px: s.x, py: s.y, pa: s.angle, ps: 1.03, seed: Math.random() * 50, print: 1 });
    }
    if (!held) s.printed = false;
    if (s.print > 0 && !held) s.print = Math.max(0, s.print - dt / 2.4);
  }

  // ---- the loop ----
  let raf = 0, last = 0, slow = 0, avg = 16, frozen = false;
  const off = () => document.documentElement.getAttribute('data-v-hand') === 'off';
  const busy = () => {
    const sp = Math.hypot(s.vx, s.vy) + (Math.abs(s.vz) + Math.abs(s.vpress) + Math.abs(s.vpres) + Math.abs(s.vroll) + Math.abs(s.vnear) + Math.abs(s.vfield) + Math.abs(s.vidle)) * 40;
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
