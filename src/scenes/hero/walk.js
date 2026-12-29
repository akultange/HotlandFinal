// The way in: past the man, over the wet stones, through the drawn door and into the real club.
// The street is what one sees while the club's film is on its way (components/Hero.astro). Then one WebGL picture stands in for the scene: the
// drawing comes nearer, the film's still shows through its open door in strokes of the pen, and when the door has gone by there is only that.
//
//   const walk = await prepare(scene, dpr);         the door drawn again, large enough to walk up to, in pieces; null where WebGL2 is missing
//   await walk.go(place, still, { ms, onStart });   plays over `place`; true when only the still is left, filling the place as the page's own does
//   walk.drop();                                    gives everything back; the page's own still must stand under it by then
import { mix, hold, ease, dot } from './ink.js';
import * as street from './street.js';
import { paving, mirror, wave } from './wet.js';
import * as man from './man.js';

const { INK, PAPER, RED, DOOR } = street;
const breathe = () =>
  new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 200 }) : setTimeout(ok, 16)));

const VERT = `#version 300 es
in vec2 p; out vec2 v;
void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D club, road, door, man, near;
uniform vec2 size;       // the screen, in px of the page
uniform vec3 roadAt;     // where the drawing of the street lies on it: x, y, scale
uniform vec3 manAt, nearAt;
uniform vec4 doorBox, manBox; // the boxes the two large drawings cover, in px of the drawing
uniform vec4 hall;       // the club: x, y, width, height
uniform vec2 eye;        // the middle of the door on the screen
uniform float front, wide, pitch, beat, dpr, close, wet, rush, base, u;
const vec3 INK = vec3(.0196), PAPER = vec3(.949,.937,.918), RED = vec3(.93,.075,.035);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .6 + noise(p * 2.03 + 7.1) * .4; }
float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
float within(vec2 q) { vec2 a = step(vec2(0.), q) * step(q, vec2(1.)); return a.x * a.y; }

/** a layer of pure line work: its edges stay sharp however near it comes */
vec4 lines(sampler2D t, vec2 q, float z) {
  vec4 c = texture(t, clamp(q, 0., 1.)) * within(q);
  float k = smoothstep(1.4, 3.4, z), w = mix(.5, .5 / z, k);
  return mix(c, smoothstep(vec4(.5 - w), vec4(.5 + w), c) * vec4(PAPER, 1.), k);
}
/** rain, falling as the pen's hatching leans: columns along it, a drop in some of their lengths */
float fall(vec2 p, float w, float len, float speed, float keep, float seed, float thick) {
  float x = (p.x + p.y * .364) / w, c = floor(x), h = hash(vec2(c, seed));
  float y = p.y / len - beat * speed * (.8 + .4 * h) + h * 17., n = floor(y), f = fract(y);
  float on = step(hash(vec2(c + seed, n)), keep), l = .35 + .6 * hash(vec2(n, c));
  float at = abs((fract(x) - .2 - .6 * h) * w), t = thick * (.5 + .5 * f / l) * step(f, l);
  return on * (1. - smoothstep(t - .5 / dpr, t + .5 / dpr, at)) * step(.01, t);
}

void main() {
  vec2 p = v * size, s = (p - roadAt.xy) / roadAt.z;
  // the wet ground trembles
  float low = smoothstep(base, base + 14. * u, s.y);
  vec2 q = s + vec2((noise(vec2(s.y * .45 / u, floor(beat * 12.) * 3.7)) - .5) * 5. * u * low, 0.);
  vec3 c = mix(INK, texture(road, clamp(q / size, 0., 1.)).rgb, within(s / size));

  // the hall behind the door: the club comes through the drawing in pen strokes, red first
  vec3 F = texture(club, clamp((p - hall.xy) / hall.zw, 0., 1.)).rgb;
  float t = dot(p, vec2(.94, .342)) / pitch + (fbm(p / 64. + floor(beat * 12.) * 3.1) - .5) * .5;
  float tri = abs(fract(t) - .5) * 2., aa = 1.6 / (pitch * dpr);
  float a = (front - length((p - eye) * vec2(1., .6))) / wide + (fbm(p / 60.) - .5) * 1.1;
  float ro = smoothstep(-.1, .42, a) * .96, po = smoothstep(.18, .95, a) * 1.12;
  float fresh = 1. - smoothstep(.75, 2.6, a);
  vec3 h = mix(c, RED, smoothstep(tri - aa, tri + aa, ro) * step(.001, ro));
  h = mix(h, F * (1. + .3 * fresh) + RED * .05 * fresh, smoothstep(tri - aa, tri + aa, po) * step(.001, po));

  // the door itself, drawn large; clear where one sees through it
  vec2 d = (s - doorBox.xy) / doorBox.zw;
  vec4 D = texture(door, clamp(d, 0., 1.));
  vec2 g = min(d, 1. - d) * doorBox.zw * roadAt.z;
  c = mix(c, D.rgb + (1. - D.a) * h, within(d) * smoothstep(0., 12., min(g.x, g.y)) * close);

  // what we walk past
  float r = 0.;
  if (wet > .001) {
    vec2 k = p - eye * (1. - 1. / rush);
    r = fall(k, 26. * u * rush, 90. * u * rush * rush, 7., .30 * wet, 1.7, .45) * .8;
    r = max(r, fall(k, 47. * u * rush, 170. * u * rush * rush, 6., .26 * wet, 5.3, .7));
    c = mix(c, PAPER, r);
  }
  vec4 m = lines(man, ((p - manAt.xy) / manAt.z - manBox.xy) / manBox.zw, manAt.z);
  c = c * (1. - m.a) + m.rgb;
  vec4 n = lines(near, (p - nearAt.xy) / nearAt.z / size, nearAt.z);
  c = c * (1. - n.a) + n.rgb;
  if (wet > .001) c = mix(c, PAPER, fall(p, 210. * u * rush, 330. * u * rush * rush, 5., .3 * wet, 9.1, 1.1));
  o = vec4(c, 1.);
}`;

const sheet = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

/** The layers under `el` as they stand now, in one canvas the size of the scene. */
function flat(el, W, H, dpr, ground) {
  const out = sheet(W * dpr, H * dpr),
    c = out.getContext('2d'),
    px = (s, k) => parseFloat(s[k]) || 0;
  if (ground) {
    c.fillStyle = ground;
    c.fillRect(0, 0, out.width, out.height);
  }
  const lay = (e, alpha) => {
    if (e.classList.contains('hs-off') || e.style.visibility === 'hidden') return;
    const s = e.style,
      o = alpha * (s.opacity === '' ? 1 : +s.opacity);
    if (o <= 0) return;
    const box = [px(s, 'left') * dpr, px(s, 'top') * dpr, px(s, 'width') * dpr, px(s, 'height') * dpr];
    if (e.tagName === 'CANVAS') {
      if (!e.width || !e.height) return;
      c.globalAlpha = o;
      c.drawImage(e, ...box);
    } else if (e.classList.contains('hs-cell')) {
      // a loop of drawings, one of them in its window
      const k = e.firstElementChild,
        [, x, y] = /translate3d\((-?[\d.]+)px, ?(-?[\d.]+)px/.exec(k.style.transform) || [0, 0, 0],
        r = k.width / px(k.style, 'width');
      c.globalAlpha = o;
      c.drawImage(k, -x * r, -y * r, px(s, 'width') * r, px(s, 'height') * r, ...box);
    } else for (const kid of e.children) lay(kid, o);
  };
  if (el) lay(el, 1);
  return out;
}

/** The door and the wall round it, drawn anew in the box [x, y, w, h] at k times the size, a piece at a time. */
async function drawDoor(S, box, k) {
  const out = sheet(box[2] * k, box[3] * k),
    c = out.getContext('2d'),
    at = S.right,
    D = DOOR;
  c.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
  c.fillStyle = INK;
  c.fillRect(...box);
  const hole = (at) => {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    for (const [u, v] of [
      [-D.half, D.sill],
      [-D.half, D.top],
      [D.half, D.top],
      [D.half, D.sill],
    ])
      c.lineTo(...at(u, v));
    c.fill();
    c.restore();
  };
  for (const part of [
    () => street.frontWall(c, at, S),
    () => paving(c, S),
    () => street.doorDark(c, at),
    ...[-1, 1].flatMap((sd) => [1, 0].map((low) => () => street.strip(c, at, sd, low, k))),
    () => hole(at),
    () => street.banner(c, at),
    () => {
      street.leaves(c, at);
      street.stairs(c, at);
    },
    // and what the wet stones give back of the light
    () => Object.values(mirror(S)).forEach((list) => list.length && wave(c, list, 0, 6)),
  ]) {
    part();
    await breathe();
  }
  return out;
}

/** The man, k times the size of the drawing he stands in. */
function drawMan(S, box, k) {
  const out = sheet(box[2] * k, box[3] * k),
    c = out.getContext('2d'),
    m = S.man;
  c.setTransform(k * m.s, 0, 0, k * m.s, (m.x - box[0]) * k, (m.y - box[1]) * k);
  street.fill(c, INK, man.body);
  const reds = [],
    lines = [];
  man.strokes((_, black, red) => {
    const p = new Path2D();
    if (red) reds.push([RED, p]);
    else lines.push([black ? INK : PAPER, p]);
    return p;
  }, 0);
  for (const [ink, p] of [...reds, ...lines]) {
    c.fillStyle = ink;
    c.fill(p);
  }
  street.fill(c, PAPER, (p) => {
    for (const [x, y, r] of man.dots()) dot(p, x, y, r);
  });
  return out;
}

function program(gl) {
  const part = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, part(gl.VERTEX_SHADER, VERT));
  gl.attachShader(pr, part(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'walk: no program');
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  return (name, ...x) => gl[`uniform${x.length}f`]((U[name] ??= gl.getUniformLocation(pr, name)), ...x);
}

const NAMES = ['club', 'road', 'door', 'man', 'near'];

export async function prepare(scene, dpr) {
  const P = scene.layers();
  if (!P) return null;
  const { S, W, H } = P,
    canvas = sheet(W * dpr, H * dpr),
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const at = S.right,
    D = DOOR,
    mouth = [at(-D.half, D.sill), at(D.half, D.sill), at(-D.half, D.top), at(D.half, D.top)],
    dw = mouth[1][0] - mouth[0][0],
    dh = mouth[0][1] - mouth[2][1],
    heart = [(mouth[0][0] + mouth[1][0]) / 2, (mouth[0][1] + mouth[2][1]) / 2];
  // the large drawing takes over once the street's own would show its grain: it covers the screen from twice the size on
  const w = Math.min(W * 1.2, Math.max(W / 1.9, dw * 2.6)),
    h = Math.min(H, Math.max(H / 1.9, dh * 1.5)),
    x = heart[0] - w / 2,
    y = Math.max(0, heart[1] - h * 0.52),
    box = [x, y, w, Math.min(h, H - y)],
    k = Math.min(9, Math.sqrt((S.tall ? 3.6e6 : 5.6e6) / (box[2] * box[3])));
  const m = S.man,
    room = [m.x + 336 * m.s, m.y + 34 * m.s, 432 * m.s, H - m.y - 34 * m.s];
  const door = await drawDoor(S, box, k);
  const him = drawMan(S, room, Math.min(2 * dpr, Math.sqrt(4.2e6 / (room[2] * room[3]))));
  await breathe();
  const u = program(gl);
  const texture = {};
  const put = (name, source, premultiplied = true) => {
    const i = NAMES.indexOf(name);
    gl.activeTexture(gl.TEXTURE0 + i);
    if (!texture[name]) {
      gl.bindTexture(gl.TEXTURE_2D, (texture[name] = gl.createTexture()));
      for (const [key, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, key, v);
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiplied);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };
  const pr = gl.getParameter(gl.CURRENT_PROGRAM);
  NAMES.forEach((n, i) => gl.uniform1i(gl.getUniformLocation(pr, n), i));
  put('door', door);
  await breathe();
  put('man', him);
  for (const c of [door, him]) c.width = c.height = 0;

  let raf = 0,
    gone = false;
  const drop = () => {
    gone = true;
    cancelAnimationFrame(raf);
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };

  /** The size of the hall when seen from the street, against its own. */
  const FAR = 0.62;
  async function go(place, still, { ms = 2600, onStart } = {}) {
    const now = scene.layers(true);
    // the screen has been turned meanwhile: the drawing is another one by now
    if (gone || !now || now.W !== W || now.H !== H || gl.isContextLost()) return false;
    const fw = still.naturalWidth,
      fh = still.naturalHeight;
    put('road', flat(now.street, W, H, now.dpr, INK), false);
    put('near', flat(now.table, W, H, now.dpr));
    put('club', still, false);
    gl.viewport(0, 0, canvas.width, canvas.height);
    // where each layer stands now, moved by the pointer and by the scroll: from there on
    const stand = ([tx, ty, s, ox, oy]) => [ox - ox * s + tx, oy - oy * s + ty, s];
    const from = { road: stand(now.streetNow), man: stand(now.manNow), near: stand(now.tableNow ?? [0, 0, 1, 0, 0]) },
      eye0 = [from.road[0] + heart[0] * from.road[2], from.road[1] + heart[1] * from.road[2]],
      Z = (Math.max(W / dw, H / dh) * 1.14) / from.road[2],
      scale = Math.max(W / fw, H / fh),
      full = [fw * scale, fh * scale];
    const smooth = (x) => ease(0, 1, hold(x, 0, 1));
    const draw = (t, clock) => {
      const e = smooth((t - 0.1) / 0.9),
        z = Z ** (e ** 1.2),
        near = 1 - 1 / z,
        turn = smooth(e * 1.12),
        step = Math.sin(clock * Math.PI * 3.1) * 2.6 * S.u * smooth(e * 5) * smooth((1 - e) * 4),
        eye = [mix(eye0[0], W / 2, turn), mix(eye0[1], H / 2, turn) + step];
      // a layer nearer than the door grows faster, seen from the same eye
      const layer = ([x, y, s], n) => {
        const g = 1 / Math.max(0.012, 1 - near * n);
        return [eye[0] - (eye0[0] - x) * g, eye[1] - (eye0[1] - y) * g, s * g];
      };
      const f = mix(FAR, 1, smooth(e * 1.05)) * (1 + 0.02 * (1 - e));
      const wide = Math.max(64, dh * 0.42) * z ** 0.6,
        rush = 1 + 1.1 * e;
      u('size', W, H);
      u('eye', ...eye);
      u('roadAt', ...layer(from.road, 1));
      u('manAt', ...layer(from.man, 2.1));
      u('nearAt', ...layer(from.near, 3.4));
      u('doorBox', ...box);
      u('manBox', ...room);
      u('hall', eye[0] - (full[0] * f) / 2, eye[1] - (full[1] * f) / 2 - step, full[0] * f, full[1] * f);
      u('front', -wide * 1.1 + (dh * z ** 0.6 + wide * 3) * smooth((t - 0.03) / 0.4) + wide * 3 * e);
      u('wide', wide);
      u('pitch', 7 + 5 * e);
      u('beat', clock);
      u('dpr', dpr);
      u('close', smooth(t / 0.14));
      u('wet', smooth((0.78 - e) / 0.36));
      u('rush', rush);
      u('base', at.base);
      u('u', S.u);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    return new Promise((done) => {
      let t0 = 0;
      const tick = (time) => {
        if (gone || gl.isContextLost()) return done(false);
        t0 ||= time;
        const t = hold((time - t0) / ms, 0, 1);
        draw(t, (time - t0) / 1000);
        if (time === t0) {
          place.append(canvas); // the first picture is the street as it stood: nobody sees the change
          onStart?.();
        }
        if (t < 1) raf = requestAnimationFrame(tick);
        else done(true);
      };
      raf = requestAnimationFrame(tick);
    });
  }
  canvas.className = 'hv-walk';
  return { go, drop };
}
