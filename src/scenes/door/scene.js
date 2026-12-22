// The 18+ door as a place (scripts/gate.ts loads this where a graphics card can draw it). Two concrete slabs thirteen
// metres tall set back in a wall, the club's sign burning in the joint between them, the name across them in steel,
// the club's flower standing either side, haze, a wet floor.
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LOGO, FLOWER } from '../../data/wordmark';
import { FRAMES, frameFor } from './frames.js';
import { bitmap } from '../../scripts/bitmap';
import { forced } from '../../scripts/gpu';
import { pacer } from '../../scripts/pace';
import slabC from './assets/slab-c.webp?url';
import slabN from './assets/slab-n.webp?url';
import slabO from './assets/slab-o.webp?url';
import wallC from './assets/wall-c.webp?url';
import wallN from './assets/wall-n.webp?url';
import wallO from './assets/wall-o.webp?url';
import floorM from './assets/floor-m.webp?url';
// a phone's copies, half the width (tools/pictures/phone-maps.mjs)
import slabCp from './assets/slab-c.phone.webp?url';
import slabNp from './assets/slab-n.phone.webp?url';
import slabOp from './assets/slab-o.phone.webp?url';
import wallCp from './assets/wall-c.phone.webp?url';
import wallNp from './assets/wall-n.phone.webp?url';
import wallOp from './assets/wall-o.phone.webp?url';
import floorMp from './assets/floor-m.phone.webp?url';
import floorR from './assets/floor-r.webp?url';
import hazeT from './assets/haze.webp?url';
import signT from './assets/sign.webp?url';

// ---------- measures (metres) ----------
const SLAB_W = 3.7,
  SLAB_H = 13,
  SLAB_D = 0.9,
  GAP = 0.07,
  RECESS = 0.5,
  TRAVEL = 2.95,
  GROUND = -0.17;
const LAND_Z = 1.9; // where the threshold's one step ends and the wet floor begins
const K = 3.36 / LOGO.landWidth; // metres per unit of the logo's outlines: LAND is 3.36 m long
const CAP = 705 * K; // a capital's height
const U = CAP / 47.4; // one unit of the club's logo artwork (a capital is 47.4 of them)
const INSIDE = -2.4; // how far behind the door's face the doorway's light (and the page) stands
const THROUGH = -0.6; // where going in ends: inside the doorway, the page filling the view
const RED = new THREE.Color(1.0, 0.05, 0.026);
// The ground before the door.
const WASH = 0.07,
  MIRROR = 0.2,
  LAND_K = 0.8,
  SILL = 4;
const PLINTH_FLOOR = 0.4; // the plinths' line of red on the floor round their feet
// The scene's own clock starts here when it comes alive: the posters are drawn at this moment of it, so its first
// frame is theirs (the haze, the dust where they were).
const POSTER_T = 12;

const canvas = document.getElementById('d3-scene'),
  gate = canvas.parentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t, p = 2.4) => Math.pow(clamp(t), p);
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const small = Math.min(innerWidth, innerHeight) < 600;
// a phone held upright, the door's poster for one included: the planters' feet, below
const UPRIGHT = small && innerHeight > innerWidth;
// 'lit' or 'dark': one still frame of the door instead of the scene, kept on the canvas for tools/pictures/scenes.mjs
const POSTER = window.hlStill?.door;
const phone = small && !POSTER;
const MSAA = phone ? 2 : 4,
  REFL = small ? 512 : 1024,
  REFL_MSAA = phone ? 0 : 4;
const SHADOW = phone ? 512 : small ? 1024 : 2048,
  SLAB_PX = phone ? 384 : 0,
  ROOM_PX = phone ? 512 : 0;
const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  premultipliedAlpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: !!POSTER,
});
renderer.setPixelRatio(window.hlStill?.dpr ?? Math.min(devicePixelRatio || 1, small ? 1.75 : 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
const FOGC = new THREE.Color(0x020203);
const scene = new THREE.Scene();
scene.background = FOGC.clone();
scene.fog = new THREE.FogExp2(FOGC.getHex(), 0.019);
const camera = new THREE.PerspectiveCamera(34, 1, 0.3, 190);
camera.layers.enable(1); // the drawing on a phone: seen, not mirrored, inkMesh

// Light added to the picture adds colour only. The picture's alpha says where the page shows through, and light in
// the air in front of the doorway must not cover the page: it lies over it.
const ADD = {
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
  transparent: true,
  depthWrite: false,
};

// ---------- pictures ----------
// Decoded off the page's thread where the browser can (scripts/bitmap.ts), as the 3D rooms' are, and on a phone no
// wider than `width`.
const loader = new THREE.TextureLoader();
const sources = [];
const tex = async (url, { srgb = false, repeat = false, width = 0 } = {}) => {
  const bm = await bitmap(url, { data: !srgb, width });
  let t;
  if (bm) {
    t = new THREE.Texture(bm);
    t.flipY = false;
    t.needsUpdate = true;
  } else t = await loader.loadAsync(url);
  const im = t.image;
  if (width && im && im.width > width) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = Math.round((im.height * width) / im.width);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    if (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) im.close();
    t.image = c;
    t.needsUpdate = true;
  }
  sources.push(t);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
};
// once the door has opened, its pictures are let go with it, the decoded copies too: the module stays loaded for the
// visit, and with it every picture it still pointed at
const letGo = () => {
  for (const t of sources) {
    const im = t.image;
    try {
      if (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) im.close();
      else if (im && 'src' in im) im.src = '';
    } catch {
      /* already gone */
    }
    t.dispose();
  }
  sources.length = 0;
};

// ---------- small helpers for geometry ----------
/** A geometry's texture coordinates set from its positions, face by face, so a texture lies on it at the world's
 *  scale (`tile` metres to one repeat) as on the walls. */
function worldUV(g, tile = [4.932, 5.2]) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i));
    const [u, v] = ax > 0.5 ? [p.getZ(i), p.getY(i)] : ay > 0.5 ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    uv.setXY(i, u / tile[0], v / tile[1]);
  }
  return g;
}
function block(x0, x1, y0, y1, z0, z1, mat, tile = [4.932, 5.2]) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  worldUV(g, tile);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Outlines (SVG path data) as shapes. */
const svgLoader = new SVGLoader();
function shapes(paths) {
  const data = svgLoader.parse(
    `<svg xmlns="http://www.w3.org/2000/svg">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`,
  );
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}
/** An extruded outline set upright: SVG's y runs down, the world's up, so the solid is mirrored and its faces
 *  turned back. */
function upright(geo, k) {
  geo.scale(k, -k, k);
  const flip = (attr) => {
    if (!attr) return;
    const a = attr.array,
      s = attr.itemSize;
    for (let i = 0; i < a.length; i += 3 * s)
      for (let j = 0; j < s; j++) {
        const t = a[i + s + j];
        a[i + s + j] = a[i + 2 * s + j];
        a[i + 2 * s + j] = t;
      }
    attr.needsUpdate = true;
  };
  if (geo.index) {
    const ix = geo.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i + 1];
      ix[i + 1] = ix[i + 2];
      ix[i + 2] = t;
    }
  } else ['position', 'normal', 'uv'].forEach((n) => flip(geo.attributes[n]));
  geo.computeVertexNormals();
  // a triangle with no area has no normal, and a normal of no length becomes an invalid number in the shader
  const nm = geo.attributes.normal;
  for (let i = 0; i < nm.count; i++) if (!(Math.hypot(nm.getX(i), nm.getY(i), nm.getZ(i)) > 0.5)) nm.setXYZ(i, 0, 0, 1);
  return geo;
}
const QUAD_VS = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// ---------- the look of the light in the joint, shared by everything that shows it ----------
const LIGHT = {
  power: { value: 0 },
  glow: { value: 0 },
  extent: { value: 1 },
  open: { value: 0 },
  time: { value: 0 },
  gap: { value: GAP },
  foot: { value: 0.33 },
};
const SQ = 'float sq(float v) { return v * v; }';

// ---------- the key's flight, one shot from the press to the doorway.
const B = {
  crash: [0, 0.8],
  ground: [0.56, 0.94],
  wall: [0.94, 1.6],
  reveal: [1.64, 2.26],
  light: [2.18, 2.44],
  end: 2.5,
};
const WALL_TOP = 19.2; // the top of the drawing (the wall's panels run up to 19 m)
// (The front climbs to the top the camera sees as it sets out, if that is lower: none of its time spent off the
// screen) the camera's way (flight, below): from rest, up to its pace over FLIGHT_RAMP seconds.
const FLIGHT = 0.6,
  FLIGHT_RAMP = 0.42;
// On a screen held upright the camera stands far back already, so that the tall picture holds the door: there it comes in
// from much nearer, and looks lower (LOOK_UP) until the wall is built, so the door is never small over a black floor.
const FLIGHT_UP = 0.21,
  LOOK_UP = 6.0;
const tall = () => smooth(1.05, 0.62, camera.aspect); // 0 wide, 1 a phone held upright
const flightK = () => mix(FLIGHT, FLIGHT_UP, tall());
// And all of it, from the press to the door opening, played SLOW times slower than its moments are written: B, the
// flight, the picture breaking, every stroke.
const SLOW = 1.8;
const T_PASS = 0.672; // when the camera goes into her crack, her picture's plane: shatter.js PASS x STRETCH
const BUILD = { front: { value: -1 }, band: { value: 0 }, floor: { value: -1 } };
const INK = {
  ink: { value: 0 },
  fade: { value: 1 },
  red: { value: 1 },
  px: { value: 1 },
  w: { value: 1 },
  res: { value: new THREE.Vector2(1, 1) },
};
// The build's front, the line of light the world is drawn under (update sets it once the ground's start is known,
// from where the screen's foot meets the ground): scan x, when it sets out over the ground.
const FRONT = {
  scan: { value: new THREE.Vector4(1e4, 0, 1e4, GROUND) },
  speed: { value: new THREE.Vector2(1, 1) },
  ground: { value: new THREE.Vector4(30, 1.3, 0.3, 0.05) },
};
const groundAngle = (z) => Math.atan(FRONT.ground.value.y / Math.max(FRONT.ground.value.x - z, 0.01));
// the front as it is seen: a line of light across the whole width where it is (a, b, world), a fine white-hot core in
// a red haze, as wide on the screen whatever its distance; k, how much of it shows
const SCAN = { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, k: { value: 0 } };
function scanLine() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]), 2));
  g.setIndex([0, 1, 3, 0, 3, 2]);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uA: SCAN.a, uB: SCAN.b, uK: SCAN.k, uPx: INK.px, uW: INK.w, uRes: INK.res },
      vertexShader: /* glsl */ `
      attribute vec2 aQ;
      uniform vec3 uA, uB; uniform float uPx, uW; uniform vec2 uRes;
      varying float vS;
      void main() {
        vec4 ca = projectionMatrix * viewMatrix * vec4(uA, 1.0), cb = projectionMatrix * viewMatrix * vec4(uB, 1.0);
        const float E = 0.05;
        if (ca.w < E && cb.w < E) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vS = 1.0; return; }
        if (ca.w < E) ca = mix(ca, cb, (E - ca.w) / (cb.w - ca.w));
        if (cb.w < E) cb = mix(cb, ca, (E - cb.w) / (ca.w - cb.w));
        vec2 dir = (cb.xy / cb.w - ca.xy / ca.w) * uRes;
        float len = length(dir);
        dir = len > 1e-4 ? dir / len : vec2(1.0, 0.0);
        vec4 c = aQ.x < 0.5 ? ca : cb;
        c.xy += vec2(-dir.y, dir.x) * aQ.y * 18.0 * uW * uPx / uRes * c.w;
        gl_Position = c; vS = aQ.y;
      }`,
      fragmentShader: /* glsl */ `
      uniform float uK; varying float vS;
      void main() {
        float s = abs(vS);
        vec3 col = vec3(1.0, 0.92, 0.86) * exp(-s * s * 110.0) * 1.7 + vec3(1.0, 0.07, 0.035) * (exp(-s * s * 5.0) * 0.75 + exp(-s * s * 1.6) * 0.18);
        gl_FragColor = vec4(col * uK, 1.0);
      }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 10;
  m.visible = false;
  return m;
}
// A line of ink, drawn as it goes: a quad along each stroke, as wide on the screen as its pen (pixels), drawn from
// its end the build's front reaches first.
const INK_VS = /* glsl */ `
  attribute vec3 aB; attribute vec2 aQ, aK; attribute vec4 aD;
  uniform float uInk, uPx, uW; uniform vec2 uRes; uniform vec4 uScan, uGround; uniform vec2 uSpeed;
  varying float vS, vA, vTip, vKind, vL, vP, vSeed, vT0, vDt; varying vec3 vW;
  #ifdef SHARD
  attribute vec3 aOff;
  varying float vFly;
  #endif
  // When the front reaches a point (world): the ground from its near edge to the wall's foot, then the wall and what
  // stands on it from its foot up.
  float front(vec3 w) {
    float h = w.y - uScan.w;
    if (h > 0.25 || (h > 0.02 && w.z < ${(RECESS + 0.1).toFixed(2)})) return uScan.z + h / uSpeed.y;
    if (h < -0.05) return uScan.z - h / uSpeed.y;
    float a = atan(uGround.y / max(uGround.x - w.z, 0.01));
    return uScan.x + clamp((uGround.z - a) / (uGround.z - uGround.w), 0.0, 1.0) * (uScan.z - uScan.x);
  }
  void main() {
    #ifdef SHARD
    // a fragment flying in: whole all the way, coming in from aOff (eased), landing as the front passes its middle
    float land = uScan.z + max(aD.x - uScan.w, 0.0) / uSpeed.y + 0.05 + 0.07 * aK.y;
    float f = clamp((uInk - land + aD.y) / aD.y, 0.0, 1.0), p = 1.0;
    vec3 off = aOff * pow(1.0 - f, 3.0);
    vFly = uInk - land;
    vec3 s0 = position, s1 = aB;
    #else
    vec3 A = (modelMatrix * vec4(position, 1.0)).xyz, Bw = (modelMatrix * vec4(aB, 1.0)).xyz;
    float ta = front(A), tb = front(Bw);
    // a level stroke runs out quickly from its first end: a layout line's bright point shooting out sideways, the
    // ground's grid printed across under the front; the rest at a pen's pace at least
    float run = aK.x > 2.5 && aK.x < 3.5 ? 240.0 : (aK.x > 0.5 && aK.x < 1.5 ? 320.0 : 110.0);
    float t0 = min(ta, tb) + min(aD.x, 0.36) * 0.12, dt = max(max(abs(tb - ta), length(Bw - A) / run), 0.012);
    float p = clamp((uInk - t0) / dt, 0.0, 1.0);
    vec3 off = vec3(0.0);
    vec3 s0 = tb < ta ? aB : position, s1 = tb < ta ? position : aB;
    vT0 = t0; vDt = dt;
    #endif
    vec4 wa = modelMatrix * vec4(s0 + off, 1.0), wb = modelMatrix * vec4(mix(s0, s1, p) + off, 1.0);
    vec4 ca = projectionMatrix * viewMatrix * wa, cb = projectionMatrix * viewMatrix * wb;
    // an end behind the lens is brought to it
    const float E = 0.05;
    if (ca.w < E && cb.w < E) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
    if (ca.w < E) ca = mix(ca, cb, (E - ca.w) / (cb.w - ca.w));
    if (cb.w < E) cb = mix(cb, ca, (E - cb.w) / (ca.w - cb.w));
    vec2 dir = (cb.xy / cb.w - ca.xy / ca.w) * uRes;
    float len = length(dir);
    dir = len > 1e-4 ? dir / len : vec2(1.0, 0.0);
    vec4 c = aQ.x < 0.5 ? ca : cb;
    c.xy += vec2(-dir.y, dir.x) * aQ.y * aD.z * uW * uPx / uRes * c.w;
    gl_Position = c;
    #ifdef SHARD
    vA = step(aD.x, uInk) * aD.w;
    #else
    vA = step(0.0001, p) * aD.w;
    #endif
    vS = aQ.y; vTip = aQ.x * (1.0 - step(0.999, p)); vKind = aK.x; vL = aQ.x; vP = p; vSeed = aK.y;
    vW = (aQ.x < 0.5 ? wa : wb).xyz;
  }`;
const INK_FS = /* glsl */ `
  uniform float uInk, uFront, uFloor, uFade, uRed; uniform vec3 uInkCol, uGridCol, uRedCol;
  varying float vS, vA, vTip, vKind, vL, vP, vSeed, vT0, vDt; varying vec3 vW;
  #ifdef SHARD
  varying float vFly;
  #endif
  void main() {
    float across = abs(vS);
    float a = vA * (1.0 - smoothstep(0.5, 1.0, across));
    vec3 col = uInkCol;
    if (vKind < 0.5 || vKind > 4.5) a *= smoothstep(0.0, 0.18, vL) * (1.0 - smoothstep(0.82, 1.0, vL)) * 0.55 + 0.45 * smoothstep(0.0, 0.06, vL) * (1.0 - smoothstep(0.94, 1.0, vL));
    else if (vKind < 1.5) col = uGridCol;
    else if (vKind < 2.5) { a = vA * exp(-across * across * 3.2); col = mix(uRedCol, vec3(1.0, 0.66, 0.52), exp(-across * across * 40.0) * 0.8); }
    // the pen's point brighter as it draws (a layout line's much brighter, a light running along it), and a stroke
    // flickering as it comes in (the world forming, not yet steady)
    col *= 1.0 + (vKind > 2.5 && vKind < 3.5 ? 5.0 : 1.6) * vTip;
    float fl = fract(sin(vSeed * 91.7 + floor(uInk * 38.0) * 17.3) * 43758.5);
    a *= mix(1.0, 0.45 + 0.75 * step(0.35, fl), (1.0 - vP) * step(0.001, vP));
    #ifndef SHARD
    // hot where the front has just passed, cooling behind it: the line of light printing the world as it goes
    float here = vT0 + vDt * vL * vP;
    col *= 1.0 + (vKind > 0.5 && vKind < 1.5 ? 3.5 : 1.6) * exp(-max(uInk - here, 0.0) * 15.0);
    #endif
    #ifdef SHARD
    // in flight: coming up out of nothing; arrived: a flash, and gone into the drawing
    a *= smoothstep(-0.5, -0.32, vFly) * (1.0 - smoothstep(0.0, 0.16, vFly));
    col *= 1.0 + 2.5 * exp(-abs(vFly) * 22.0);
    #endif
    // Gone where the real door has come (further from the joint than the front), just ahead of it; on the ground, as
    // the ground comes (from the joint's foot).
    bool ground = (vKind > 0.5 && vKind < 1.5) || vKind > 4.5;
    float far = ground ? length(vec2(vW.x, max(vW.z - ${LAND_Z.toFixed(2)}, 0.0) * 0.8)) : abs(vW.x), lim = ground ? uFloor : uFront;
    float gone = vKind > 1.5 && vKind < 2.5 ? uRed : 1.0 - smoothstep(lim - 0.3, lim + 0.04, far);
    gl_FragColor = vec4(col * a * gone * uFade, 1.0);
  }`;
const inkUniforms = () => ({
  uInk: INK.ink,
  uFade: INK.fade,
  uRed: INK.red,
  uPx: INK.px,
  uW: INK.w,
  uRes: INK.res,
  uFront: BUILD.front,
  uFloor: BUILD.floor,
  uScan: FRONT.scan,
  uSpeed: FRONT.speed,
  uGround: FRONT.ground,
  uInkCol: { value: new THREE.Color(0.93, 0.9, 0.85) },
  uGridCol: { value: new THREE.Color(1.0, 0.1, 0.06) },
  uRedCol: { value: new THREE.Color(1.0, 0.06, 0.03).multiplyScalar(2.4) },
});
const INK_MAT = new THREE.ShaderMaterial({
  uniforms: inkUniforms(),
  vertexShader: INK_VS,
  fragmentShader: INK_FS,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  fog: false,
  side: THREE.DoubleSide,
});
const SHARD_MAT = new THREE.ShaderMaterial({
  uniforms: inkUniforms(),
  vertexShader: INK_VS,
  fragmentShader: INK_FS,
  defines: { SHARD: 1 },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  fog: false,
  side: THREE.DoubleSide,
});
function inkMesh(list, shard = false) {
  const n = list.length,
    A = new Float32Array(n * 12),
    Bb = new Float32Array(n * 12),
    Qa = new Float32Array(n * 8),
    D = new Float32Array(n * 16),
    Ka = new Float32Array(n * 8);
  const O = shard ? new Float32Array(n * 12) : null;
  const idx = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6);
  list.forEach((st, i) => {
    const seed = st.seed ?? hash(i * 0.37 + 0.11);
    for (let k = 0; k < 4; k++) {
      const o = i * 4 + k;
      A.set(st.a, o * 3);
      Bb.set(st.b, o * 3);
      Qa.set([k >> 1, k & 1 ? 1 : -1], o * 2);
      D.set([st.t0, st.dt, st.w, st.k], o * 4);
      Ka.set([st.kind || 0, seed], o * 2);
      if (O) O.set(st.off, o * 3);
    }
    const b = i * 4;
    idx.set([b, b + 1, b + 3, b, b + 3, b + 2], i * 6);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(A, 3));
  g.setAttribute('aB', new THREE.BufferAttribute(Bb, 3));
  g.setAttribute('aQ', new THREE.BufferAttribute(Qa, 2));
  g.setAttribute('aD', new THREE.BufferAttribute(D, 4));
  g.setAttribute('aK', new THREE.BufferAttribute(Ka, 2));
  if (O) g.setAttribute('aOff', new THREE.BufferAttribute(O, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.Mesh(g, shard ? SHARD_MAT : INK_MAT);
  m.frustumCulled = false;
  m.renderOrder = 9;
  m.visible = false;
  // on a phone the drawing is not in the wet ground's mirror: the mirror's camera sees layer 0 only, Reflector
  if (small) m.layers.set(1);
  return m;
}
/** A material made only further from the joint than the front (BUILD.front, closing in on it from both sides),
 *  its edge lit in the joint's red as it comes, whatever else it already does. */
function built(mat) {
  const own = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  mat.onBeforeCompile = (sh, r) => {
    if (own) own.call(mat, sh, r);
    sh.uniforms.uFront = BUILD.front;
    sh.uniforms.uBand = BUILD.band;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBw;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvBw = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBw; uniform float uFront, uBand;')
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n  if (abs(vBw.x) < uFront) discard;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  { float inside = max(abs(vBw.x) - uFront, 0.0); totalEmissiveRadiance += vec3(1.0, 0.07, 0.035) * uBand * (4.0 * exp(-inside / 0.03) + 0.1 * exp(-inside / 0.3)); }',
      );
  };
  mat.customProgramCacheKey = () => 'built3|' + (own ? own.toString() : '');
}
const PROFILE = /* glsl */ `
  ${SQ}
  uniform float uFoot;                 // the height the name stands at, as a share of the door's
  // how bright the joint is at a height (0 at the threshold, 1 at the door's top): hottest where the sign stands
  float jointAt(float y) {
    float core = exp(-sq((y - uFoot) / 0.16));
    float body = smoothstep(0.0, 0.02, y) * (1.0 - 0.72 * smoothstep(0.62, 1.0, y));
    return (0.34 + 0.66 * core) * body;
  }
  // how far the light has run from the sign's foot (extent 0..1)
  float jointLit(float y, float extent) {
    return smoothstep(0.0, 0.05, extent * 1.05 - abs(y - uFoot) / 0.78);
  }`;

async function build() {
  const [sc, sn, so, wc, wn, wo, fm, fr, hz, sg] = await Promise.all([
    tex(phone ? slabCp : slabC, { srgb: true, width: SLAB_PX }),
    tex(phone ? slabNp : slabN, { width: SLAB_PX }),
    tex(phone ? slabOp : slabO, { width: SLAB_PX }),
    tex(phone ? wallCp : wallC, { srgb: true, repeat: true, width: ROOM_PX }),
    tex(phone ? wallNp : wallN, { repeat: true, width: ROOM_PX }),
    tex(phone ? wallOp : wallO, { repeat: true, width: ROOM_PX }),
    tex(phone ? floorMp : floorM, { repeat: true, width: ROOM_PX }),
    tex(floorR, { repeat: true }),
    tex(hazeT, { repeat: true }),
    tex(signT, { srgb: true }),
  ]);

  // ---- what polished things reflect: a dark room, a soft pale wall behind us, one cool lamp high on the left
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x010102);
  const glow = (color, power, pos, size) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(size, 20, 14),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }),
    );
    m.position.set(...pos);
    envScene.add(m);
  };
  glow(0xaab8d8, 0.62, [0, 3, 13], 8);
  glow(0xa9c2ff, 9, [-9, 9, 6], 2.6);
  glow(0xff2410, 5, [0, 1, -7], 1.5);
  const env = pm.fromScene(envScene, 0.04).texture;
  pm.dispose();

  // ---- concrete, steel, black stone
  const DARK = 0.06;
  const concrete = (map, normalMap, orm, ns = 3.4) =>
    new THREE.MeshStandardMaterial({
      map,
      normalMap,
      aoMap: orm,
      roughnessMap: orm,
      roughness: 0.72,
      metalness: 0,
      normalScale: new THREE.Vector2(ns, ns),
      color: new THREE.Color().setScalar(DARK),
      envMap: env,
      envMapIntensity: 0.2,
    });
  const slabMatL = concrete(sc, sn, so);
  const turned = (t) => {
    const c = t.clone();
    c.center.set(0.5, 0.5);
    c.rotation = Math.PI;
    c.needsUpdate = true;
    return c;
  };
  const slabMatR = concrete(turned(sc), turned(sn), turned(so), -3.4); // the same cast, turned end for end
  const wallMat = concrete(wc, wn, wo, 3.0);
  wallMat.color.set(0xd2d4d8).multiplyScalar(DARK);
  // The landing before the door: the wall's concrete, with the joint's red lying on it as it lies on the wet floor
  // beyond (WASH, the floor's own).
  const landMat = wallMat.clone();
  landMat.onBeforeCompile = (sh) => {
    sh.uniforms.uPower = LIGHT.power;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uPower;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        { float z = max(vWp.z - 0.5, 0.0); totalEmissiveRadiance += vec3(1.0, 0.05, 0.026) * exp(-abs(vWp.x) / (3.4 + z * 0.5)) * exp(-z * 0.05) * uPower * ${(WASH * LAND_K).toFixed(4)}; }`,
      );
  };
  const steel = new THREE.MeshStandardMaterial({
    color: 0xd6d9df,
    metalness: 1,
    roughness: 0.34,
    envMap: env,
    envMapIntensity: 0,
  });
  const stone = new THREE.MeshStandardMaterial({
    color: 0xb4b7c0,
    metalness: 1,
    roughness: 0.4,
    envMap: env,
    envMapIntensity: 0,
  });

  // ---- the two slabs, each with its half of the name
  const door = { L: new THREE.Group(), R: new THREE.Group() };
  const slabGeo = new THREE.BoxGeometry(SLAB_W, SLAB_H, SLAB_D);
  for (const [side, mat] of [
    ['L', slabMatL],
    ['R', slabMatR],
  ]) {
    const s = side === 'L' ? -1 : 1;
    const slab = new THREE.Mesh(slabGeo, mat);
    slab.position.set(s * (SLAB_W / 2), SLAB_H / 2, -SLAB_D / 2);
    slab.castShadow = slab.receiveShadow = true;
    door[side].add(slab);
    door[side].position.x = (s * GAP) / 2;
    scene.add(door[side]);
  }
  // the joint's light lying on the concrete either side of it: one unbroken fall of red along the whole height,
  // strongest at the edge, showing the concrete's own grain (a row of lamps would leave a row of pools)
  const GLOW_W = 2.6;
  for (const side of ['L', 'R']) {
    const R = side === 'R';
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(GLOW_W, SLAB_H),
      new THREE.ShaderMaterial({
        uniforms: {
          uPower: LIGHT.glow,
          uExtent: LIGHT.extent,
          uFoot: LIGHT.foot,
          uMap: { value: sc },
          uFront: BUILD.front,
        },
        vertexShader: QUAD_VS,
        fragmentShader: /* glsl */ `
        uniform float uPower, uExtent, uFront; uniform sampler2D uMap; varying vec2 vUv;
        ${PROFILE}
        void main() {
          float d = ${R ? 'vUv.x' : '(1.0 - vUv.x)'} * ${GLOW_W.toFixed(2)};                 // metres from the joint
          if (d < uFront) discard;                                       // only on concrete that is there
          float g = (0.85 * exp(-d / 0.16) + ${Math.sqrt(DARK).toFixed(3)} * (0.2 * exp(-d / 0.5) + 0.03 * exp(-d / 1.7))) * smoothstep(${GLOW_W.toFixed(2)}, ${(GLOW_W * 0.6).toFixed(2)}, d);
          float y = vUv.y, j = jointAt(y) * jointLit(y, uExtent);
          float grain = texture2D(uMap, vec2(1.0 - d / ${SLAB_W.toFixed(2)}, ${R ? '1.0 - y' : 'y'})).r;
          gl_FragColor = vec4(vec3(1.0, 0.032, 0.016) * g * j * (0.35 + 1.5 * grain) * uPower, 1.0);
        }`,
        ...ADD,
        toneMapped: false,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    card.position.set(((R ? 1 : -1) * GLOW_W) / 2, SLAB_H / 2, 0.004);
    card.renderOrder = 1;
    door[side].add(card);
  }
  // The name: thin steel capitals standing off the concrete, HOT on the left slab, LAND on the right.
  const extrude = {
    depth: 96,
    bevelEnabled: true,
    bevelThickness: 10,
    bevelSize: 8,
    bevelOffset: -8,
    bevelSegments: 2,
    curveSegments: 10,
  };
  const lettering = (paths, x0) => {
    const m = new THREE.Mesh(upright(new THREE.ExtrudeGeometry(shapes(paths), extrude), K), steel);
    m.position.set(x0, 0, 0.04);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const EDGE = 0.014; // the L's distance from its slab's edge
  const names = [lettering(LOGO.land, EDGE), lettering(LOGO.hot, EDGE - (LOGO.gap + LOGO.hotWidth) * K)];
  door.R.add(names[0]);
  door.L.add(names[1]);

  // ---- the wall the door is set back into, the landing in front of it and its steps
  const X = SLAB_W + GAP / 2;
  scene.add(block(-80, -X, GROUND - 0.4, 50, -1.3, RECESS, wallMat));
  scene.add(block(X, 80, GROUND - 0.4, 50, -1.3, RECESS, wallMat));
  scene.add(block(-X, X, SLAB_H, 50, -1.3, RECESS, wallMat));
  scene.add(block(-5.2, 5.2, GROUND - 0.3, 0, INSIDE - 0.1, LAND_Z, landMat));

  // ---- the club's flower, twice: dark steel, taller than two men, on a plinth either side of the door and turned a
  // little towards it, so the joint's light lies on its face.
  const FLOWERS = false;
  const FLOWER_H = 3.9,
    PLINTH = 0.8,
    fk = FLOWER_H / 140.99;
  const SHADOW_GAP = 0.05;
  // the plinth's foot lit by the line under it, evenly along each face, fading up its first hand's breadth
  const plinthMat = wallMat.clone();
  plinthMat.onBeforeCompile = (sh) => {
    sh.uniforms.uPower = LIGHT.power;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uPower;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.05, 0.026) * exp(-max(vWp.y - ${(GROUND + SHADOW_GAP).toFixed(3)}, 0.0) / 0.18) * uPower * 0.2 * (0.6 + 0.8 * diffuseColor.g / max(${DARK.toFixed(4)}, 0.001));`,
      );
  };
  const plinthGeo = worldUV(new RoundedBoxGeometry(1.2, PLINTH - SHADOW_GAP, 0.8, 4, 0.025));
  const plinthBase = new THREE.BoxGeometry(1.06, SHADOW_GAP, 0.66);
  const gapMat = new THREE.MeshStandardMaterial({ color: 0x030304, roughness: 0.9 });
  // the line of light in the gap, the joint's red: the plinth floats on it, as the door's light runs in its joint
  const lineMat = new THREE.MeshBasicMaterial({ color: RED.clone().multiplyScalar(2.2) });
  // On an upright phone the planters' foot line is 2 cm, not 8 mm, and they turn 13 degrees to the door, not 24.
  const LINE_H = UPRIGHT ? 0.02 : 0.008;
  const lineGeo = new THREE.BoxGeometry(1.1, LINE_H, 0.7);
  const lilyGeo = upright(
    new THREE.ExtrudeGeometry(shapes([FLOWER.d]), {
      depth: 2,
      bevelEnabled: true,
      bevelThickness: 0.7,
      bevelSize: 0.45,
      bevelOffset: -0.45,
      bevelSegments: 3,
      curveSegments: 18,
    }),
    fk,
  );
  const flowers = (FLOWERS ? [-1, 1] : []).map((s) => {
    const g = new THREE.Group();
    const lily = new THREE.Mesh(lilyGeo, stone);
    lily.position.set(-24 * fk, GROUND + PLINTH + FLOWER_H, -1 * fk);
    if (s < 0) {
      lily.scale.x = -1;
      lily.position.x = 24 * fk;
    }
    lily.castShadow = lily.receiveShadow = true;
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, GROUND + SHADOW_GAP + (PLINTH - SHADOW_GAP) / 2, 0);
    plinth.castShadow = plinth.receiveShadow = true;
    const base = new THREE.Mesh(plinthBase, gapMat);
    base.position.set(0, GROUND + SHADOW_GAP / 2, 0);
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.position.set(0, GROUND + LINE_H / 2, 0);
    g.add(lily, plinth, base, line);
    g.rotation.y = -s * (UPRIGHT ? 0.22 : 0.42);
    g.userData.side = s;
    scene.add(g);
    return g;
  });

  // ---- the light in the joint: a sheet in the gap itself while the door is shut
  const slit = new THREE.Mesh(
    new THREE.PlaneGeometry(1, SLAB_H),
    new THREE.ShaderMaterial({
      uniforms: { uPower: LIGHT.power, uExtent: LIGHT.extent, uFoot: LIGHT.foot, uFade: { value: 1 } },
      vertexShader: QUAD_VS,
      fragmentShader: /* glsl */ `
      uniform float uPower, uExtent, uFade; varying vec2 vUv;
      ${PROFILE}
      void main() {
        float j = jointAt(vUv.y);
        float across = pow(1.0 - abs(vUv.x * 2.0 - 1.0), 5.0);
        vec3 col = mix(vec3(1.0, 0.035, 0.018), vec3(1.0, 0.62, 0.5), j * j * across) * (0.9 + 2.6 * j * j) * jointLit(vUv.y, uExtent);
        gl_FragColor = vec4(col * uPower, uFade);
      }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  slit.position.set(0, SLAB_H / 2, -0.05);
  slit.renderOrder = 2;
  scene.add(slit);

  // ---- behind the door: the doorway is a hole in the picture, and the page shows through it. (Colour times cover,
  // with the cover as the picture's alpha: the picture is composed over the page that way.)
  const hole = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.ShaderMaterial({
      uniforms: {
        uPower: { value: 1 },
        uClear: { value: 0 },
        uOpen: LIGHT.open,
        uTime: LIGHT.time,
        uHaze: { value: hz },
        uFront: BUILD.front,
      },
      vertexShader: QUAD_VS,
      fragmentShader: /* glsl */ `
      uniform float uPower, uClear, uOpen, uTime, uFront; uniform sampler2D uHaze; varying vec2 vUv;
      ${SQ}
      void main() {
        float x = (vUv.x - 0.5) * 16.0, y = vUv.y * 16.0;
        if (abs(x) < uFront) discard;                                    // only behind door that is there
        float drift = uTime * 0.004 + uOpen * 0.08;                       // stirred as the door opens
        float folds = texture2D(uHaze, vec2(x * 0.11 + 0.3, y * 0.012 + drift)).b;
        float smoke = texture2D(uHaze, vec2(x * 0.05 - uTime * 0.01 - drift, y * 0.06 + uTime * 0.006)).r;
        float across = exp(-sq(x / 2.0));
        float up = exp(-sq((y - 2.8) / 5.0));
        // the source: a blade of white-hot light deep inside, where the joint was, widening as the door opens
        float blade = exp(-sq(x / (0.22 + 0.8 * uOpen))) * exp(-sq((y - 3.2) / 5.5));
        float heat = clamp(across * up * (0.45 + 0.7 * folds) * (0.7 + 0.5 * smoke) + 0.5 * blade, 0.0, 1.15);
        vec3 col = mix(vec3(0.4, 0.012, 0.006), vec3(1.0, 0.05, 0.026), smoothstep(0.0, 0.55, heat));
        col = mix(col, vec3(1.0, 0.42, 0.28), smoothstep(0.7, 1.15, heat)) * (0.45 + 1.8 * heat * heat);
        float r = length(vec2(x / 2.2, (y - 1.55) / 2.4)) + (smoke - 0.5) * 0.55 + (folds - 0.5) * 0.35;
        float R = uClear * 3.9 - 0.6;
        float cover = smoothstep(R - 0.4, R + 0.18, r);
        col *= 1.0 + 6.0 * cover * (1.0 - cover) * step(0.0005, uClear);
        gl_FragColor = vec4(col * uPower * cover, cover);
      }`,
      toneMapped: false,
      fog: false,
    }),
  );
  hole.position.set(0, 8, INSIDE);
  scene.add(hole);

  // the club's sign itself, its own artwork, as a card of light lying on the concrete where the name is (the steel
  // letters stand in front of it)
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(127.8 * U, 596.58 * U),
    new THREE.MeshBasicMaterial({ map: sg, ...ADD, toneMapped: false, fog: false }),
  );
  sign.position.set((127.8 / 2 - 58.85) * U, 0, 0.022);
  sign.renderOrder = 5;
  scene.add(sign);

  // ---- the light answering "yes": a flash drawn across the door at the sign, as a lens draws a bright point
  const streak = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 1.4),
    new THREE.ShaderMaterial({
      uniforms: { uOn: { value: 0 } },
      vertexShader: QUAD_VS,
      fragmentShader: /* glsl */ `
      uniform float uOn; varying vec2 vUv;
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0, y = abs(vUv.y - 0.5) * 2.0;
        float thin = exp(-y * y * 420.0), soft = exp(-y * y * 12.0);
        float a = (exp(-x * 3.4) * (thin + 0.07 * soft) + exp(-x * 16.0) * soft * 0.35) * uOn;
        vec3 col = mix(vec3(1.0, 0.05, 0.026), vec3(1.0, 0.74, 0.6), exp(-x * 7.0) * thin);
        gl_FragColor = vec4(col * a * 1.5, 1.0);
      }`,
      ...ADD,
      toneMapped: false,
      fog: false,
    }),
  );
  streak.renderOrder = 8;
  streak.visible = false;
  scene.add(streak);

  // ---- the light in the air: sheets fanning out of the joint through the haze, each from its own slab's edge
  const fanN = small ? 22 : 34,
    fanL = 15;
  const fpos = [],
    fuv = [],
    fseed = [],
    fside = [],
    fidx = [];
  for (let i = 0; i < fanN; i++) {
    const a = THREE.MathUtils.degToRad(mix(9, 171, (i + 0.5) / fanN)),
      cx = Math.cos(a),
      cz = Math.sin(a),
      b = fpos.length / 3;
    fpos.push(0, 0, 0.02, fanL * cx, 0, 0.02 + fanL * cz, fanL * cx, SLAB_H, 0.02 + fanL * cz, 0, SLAB_H, 0.02);
    fuv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let k = 0; k < 4; k++) {
      fseed.push(hash(i * 3.7 + 1));
      fside.push(cx > 0 ? 1 : -1);
    }
    fidx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3));
  fanGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
  fanGeo.setAttribute('seed', new THREE.Float32BufferAttribute(fseed, 1));
  fanGeo.setAttribute('side', new THREE.Float32BufferAttribute(fside, 1));
  fanGeo.setIndex(fidx);
  fanGeo.computeVertexNormals();
  const fan = new THREE.Mesh(
    fanGeo,
    new THREE.ShaderMaterial({
      uniforms: {
        uPower: LIGHT.power,
        uExtent: LIGHT.extent,
        uOpen: LIGHT.open,
        uTime: LIGHT.time,
        uGap: LIGHT.gap,
        uFoot: LIGHT.foot,
        uHaze: { value: hz },
        uNear: { value: 1 },
      },
      vertexShader: /* glsl */ `
      attribute float seed, side; uniform float uGap; varying vec2 vUv; varying float vSeed; varying vec3 vView, vNrm;
      void main() {
        vUv = uv; vSeed = seed;
        vec3 p = position; p.x += side * uGap * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vView = -mv.xyz; vNrm = normalMatrix * normal;
        gl_Position = projectionMatrix * mv;
      }`,
      fragmentShader: /* glsl */ `
      uniform float uPower, uExtent, uOpen, uTime, uNear; uniform sampler2D uHaze; varying vec2 vUv; varying float vSeed; varying vec3 vView, vNrm;
      ${PROFILE}
      void main() {
        float along = vUv.x, y = vUv.y;
        // the light from each height spreads up and down as it travels
        float spread = 0.16 + along * 0.6;
        float prof = (0.3 + 0.7 * exp(-sq((y - uFoot) / spread))) * smoothstep(0.0, 0.03 + along * 0.1, y) * (1.0 - smoothstep(0.7, 1.0, y) * 0.8);
        float fall = exp(-along * 3.4) * (1.0 - along) + 0.05 * (1.0 - along) * (1.0 - along);
        float haze = texture2D(uHaze, vec2(along * 1.1 + vSeed * 3.0 - uTime * 0.012, y * 1.6 + vSeed * 5.0 + uTime * 0.004)).r;
        float bands = texture2D(uHaze, vec2(vSeed * 0.3 + uTime * 0.003, y * 2.2 - along * 0.35)).b;
        float lit = jointLit(mix(y, uFoot, along * 0.5), uExtent);
        float facing = abs(dot(normalize(vNrm), normalize(vView)));
        float a = fall * prof * (0.35 + 1.25 * haze) * (0.7 + 0.6 * bands) * lit * smoothstep(0.015, 0.4, facing);
        vec3 col = mix(vec3(1.0, 0.04, 0.02), vec3(1.0, 0.3, 0.17), clamp(fall * prof * 0.9 + uOpen * 0.3, 0.0, 1.0));
        gl_FragColor = vec4(col * a * uPower * (0.006 + 0.028 * uOpen) * uNear, 1.0);
      }`,
      ...ADD,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    }),
  );
  fan.renderOrder = 4;
  scene.add(fan);

  // ---- haze: sheets of slow mist between us and the door, lit cool by the lamp and red by the joint (thinning out
  // close by, so that going in we pass through it rather than through its sheets)
  const hazeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: LIGHT.time, uPower: LIGHT.power, uOpen: LIGHT.open, uHaze: { value: hz }, uKey: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vW; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uPower, uOpen, uKey; uniform sampler2D uHaze; varying vec3 vW; varying vec2 vUv;
      ${SQ}
      void main() {
        vec2 q = vW.xy * 0.03 + vec2(vW.z * 0.37, vW.z * 0.11);
        float n = texture2D(uHaze, q + vec2(uTime * 0.005, uTime * 0.0012)).r * 0.7 + texture2D(uHaze, q * 1.9 - vec2(uTime * 0.003, 0.0)).g * 0.3;
        float low = exp(-max(vW.y + 0.5, 0.0) / 3.0);                       // mist lies low
        float dens = smoothstep(0.2, 0.9, n) * (0.3 + 0.7 * low);
        // the lamp's beam through the air, from high on the left down to the door
        vec2 d = normalize(vec2(1.0, -0.95)); vec2 r = vW.xy - vec2(-13.0, 19.0);
        float off = abs(r.x * d.y - r.y * d.x), t = dot(r, d);
        float beam = exp(-sq(off / 4.2)) * smoothstep(0.0, 6.0, t) * exp(-max(vW.z, 0.0) * 0.08);
        float red = exp(-abs(vW.x) / (2.0 + vW.z * 0.2 + uOpen * 6.0)) * exp(-max(vW.z - 0.5, 0.0) * 0.12) * (0.35 + 0.65 * exp(-sq((vW.y - 4.0) / 6.0)));
        vec3 col = vec3(0.48, 0.58, 0.82) * beam * uKey * 0.013 + vec3(1.0, 0.04, 0.02) * red * uPower * (0.008 + 0.035 * uOpen);
        float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
        float near = smoothstep(0.6, 4.0, distance(cameraPosition, vW));
        gl_FragColor = vec4(col * dens * edge * near, 1.0);
      }`,
    ...ADD,
    toneMapped: false,
    fog: false,
  });
  for (const z of [1.4, 3.8, 6.4, 9.2]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), hazeMat);
    m.position.set(0, 11, z);
    m.renderOrder = 3;
    scene.add(m);
  }

  // ---- dust in the air, each mote lit by where it is; and the dust the slabs shake down when they move
  const motes = (count, falling) => {
    const pos = new Float32Array(count * 3),
      seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      if (falling) {
        const top = hash(i * 1.3) < 0.6;
        pos.set(
          [
            top ? mix(-X, X, hash(i * 2.1)) : (hash(i * 4.7) - 0.5) * 0.3,
            top ? SLAB_H - hash(i * 9.1) * 0.4 : mix(2, SLAB_H, hash(i * 3.3)),
            0.05 + hash(i * 5.9) * 0.6,
          ],
          i * 3,
        );
      } else
        pos.set(
          [mix(-9, 9, hash(i * 1.7)), mix(GROUND, 11, Math.pow(hash(i * 2.9), 1.5)), mix(0.4, 12, hash(i * 4.3))],
          i * 3,
        );
      seed.set([hash(i * 7.1), hash(i * 8.3), hash(i * 9.7), hash(i * 11.9)], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: LIGHT.time,
          uPower: LIGHT.power,
          uOpen: LIGHT.open,
          uFall: { value: -1 },
          uPx: { value: 1 },
          uKey: { value: 0 },
        },
        vertexShader: /* glsl */ `
        attribute vec4 seed; uniform float uTime, uPower, uOpen, uFall, uPx, uKey; varying float vA; varying vec3 vCol;
        ${SQ}
        void main() {
          vec3 p = position; float life = 1.0;
          ${
            falling
              ? /* glsl */ `
            float t = uFall - seed.x * 1.4;                             // each grain lets go in its own moment
            life = step(0.0, t) * step(0.0, uFall);
            float drop = 2.6 * t + 6.0 * (1.0 - exp(-t * 0.8)) * seed.y;
            p.y -= max(drop, 0.0); p.x += sin(t * 2.0 + seed.z * 6.3) * 0.12 * t; p.z += seed.w * 0.6 * t;
            life *= smoothstep(${GROUND.toFixed(2)}, ${(GROUND + 1.2).toFixed(2)}, p.y) * exp(-t * 0.35);
          `
              : /* glsl */ `
            float t = uTime * (0.02 + seed.x * 0.03);
            p.x += sin(t * 6.3 + seed.y * 6.3) * 0.5 + uTime * 0.012 * (seed.z - 0.3);
            p.y += sin(t * 4.1 + seed.z * 6.3) * 0.35 + uTime * 0.01 * (seed.w - 0.45);
            p.z += cos(t * 5.0 + seed.w * 6.3) * 0.4;
            p.y = mod(p.y - ${GROUND.toFixed(2)}, 11.5) + ${GROUND.toFixed(2)}; p.x = mod(p.x + 9.0, 18.0) - 9.0;
          `
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float red = exp(-abs(p.x) / (1.4 + p.z * 0.3 + uOpen * 5.0)) * exp(-p.z * 0.1) * uPower;
          vec2 d = normalize(vec2(1.0, -0.95)); vec2 r = p.xy - vec2(-13.0, 19.0);
          float beam = exp(-sq(abs(r.x * d.y - r.y * d.x) / 3.6)) * uKey;
          vCol = vec3(1.0, 0.075, 0.04) * red * ${falling ? '2.6' : '1.1'} + vec3(0.62, 0.72, 0.95) * beam * ${falling ? '0.3' : '0.1'};
          vA = life * (0.3 + 0.7 * seed.w);
          gl_PointSize = uPx * (${falling ? '1.3 + 1.8' : '0.9 + 1.7'} * seed.y) * 13.0 / max(-mv.z, 1.5);
          gl_Position = projectionMatrix * mv;
        }`,
        fragmentShader: /* glsl */ `varying float vA; varying vec3 vCol; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.2, r); gl_FragColor = vec4(vCol * a * vA, 1.0); }`,
        ...ADD,
        toneMapped: false,
        fog: false,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 7;
    scene.add(m);
    return m;
  };
  const dust = motes(small ? 600 : 1300, false);
  const grit = motes(small ? 300 : 620, true);

  // ---- the floor: wet stone.
  const floor = new Reflector(new THREE.PlaneGeometry(170, 110), {
    textureWidth: REFL,
    textureHeight: REFL,
    clipBias: 0.003,
    multisample: REFL_MSAA,
    shader: {
      name: 'WetStone',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        uMask: { value: null },
        uRipple: { value: null },
        uTime: { value: 0 },
        uPower: { value: 0 },
        uOpen: { value: 0 },
        uKey: { value: 0 },
        uWash: { value: WASH },
        uMirror: { value: MIRROR },
        uPlinth: { value: 0 },
        uPl: { value: new THREE.Vector4() },
        uPlA: { value: 0 },
        uFog: { value: new THREE.Vector4(FOGC.r, FOGC.g, FOGC.b, 0.019) },
        uFloorR: { value: 1e4 },
        uBand: { value: 0 },
      },
      vertexShader: /* glsl */ `
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main() { vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse, uMask, uRipple; uniform float uTime, uPower, uOpen, uKey, uWash, uMirror, uPlinth, uPlA, uFloorR, uBand; uniform vec4 uPl; uniform vec4 uFog; varying vec4 vUv; varying vec3 vW;
        void main() {
          vec3 m = texture2D(uMask, vW.xz / 8.0).rgb;                       // r: how wet, g: joints, b: grain
          vec2 rip = (texture2D(uRipple, vW.xz / 2.3 + vec2(uTime * 0.004, uTime * 0.002)).rg - 0.5) * 2.0;
          float wet = smoothstep(0.1, 0.55, m.r);
          vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
          vec4 uv = vUv; uv.xy += rip * mix(0.045, 0.012, wet) * uv.w;
          vec4 seen = texture2DProj(tDiffuse, uv);
          vec4 uv2 = vUv; uv2.xy += rip.yx * mix(0.08, 0.018, wet) * uv2.w;
          vec3 refl = mix(seen.rgb, texture2DProj(tDiffuse, uv2).rgb, 0.4) + (1.0 - clamp(seen.a, 0.0, 1.0)) * vec3(0.05, 0.012, 0.008);
          float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.4);
          float mirror = mix(uMirror, 0.92, fres) * mix(0.32, 1.0, wet) * (1.0 - 0.7 * m.g);
          // the stone's own surface: nearly black, the joint's red lying on it and fading with distance from the door
          float z = max(vW.z - 0.5, 0.0);
          float redOn = exp(-abs(vW.x) / (1.1 + z * 0.4 + uOpen * 5.0)) * exp(-z * 0.1) * uPower * (0.5 + 0.5 * m.b) * (1.0 - 0.45 * wet);
          // the door's glow as a lamp some metres wide (the slabs' red either side of the joint) washing the stone
          // before it, wide and low, so the floor reads out to the frame's edges
          float wash = exp(-abs(vW.x) / (3.4 + z * 0.5)) * exp(-z * 0.05) * uPower * (0.55 + 0.9 * m.b) * (1.0 - 0.3 * wet);
          // the line of red under each plinth, lying on the stone round its foot (uPl: the two plinths' x, z; uPlA:
          // their turn)
          float halo = 0.0;
          for (int i = 0; i < 2; i++) {
            vec2 c = i == 0 ? uPl.xy : uPl.zw; float a = i == 0 ? uPlA : -uPlA;
            vec2 q = vW.xz - c; q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
            float d = length(max(abs(q) - vec2(0.55, 0.35), 0.0));
            halo += exp(-d / 0.16) + 0.35 * exp(-d / 0.6);
          }
          vec3 col = vec3(0.008, 0.009, 0.012) * (0.55 + 0.9 * m.b) * (0.5 + uKey) + vec3(1.0, 0.045, 0.024) * redOn * (0.04 + 0.07 * uOpen) + vec3(1.0, 0.05, 0.026) * wash * uWash + vec3(1.0, 0.05, 0.026) * halo * uPlinth * (0.6 + 0.6 * m.b) + refl * mirror;
          col *= 1.0 - 0.35 * m.g;
          float f = 1.0 - exp(-uFog.w * uFog.w * dist * dist);
          // the key's flight: the ground made as the door is, closing in on the joint's foot
          if (length(vec2(vW.x, max(vW.z - ${LAND_Z.toFixed(2)}, 0.0) * 0.8)) < uFloorR) discard;
          gl_FragColor = vec4(mix(col, uFog.rgb, f), 1.0);
        }`,
    },
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, GROUND, 30);
  floor.material.uniforms.uMask.value = fm;
  floor.material.uniforms.uRipple.value = fr;
  floor.material.fog = false;
  // the reflector copies its uniforms: the build's own are put back, to move with it
  floor.material.uniforms.uFloorR = BUILD.floor;
  floor.material.uniforms.uBand = BUILD.band;
  scene.add(floor);

  // ---- lamps
  const hemi = new THREE.HemisphereLight(0x1b2436, 0x0a0406, 0.3);
  scene.add(hemi);
  const key = new THREE.SpotLight(0xd6deee, 0, 80, 0.4, 1, 1.4); // the one cool lamp, high on the left
  key.position.set(-9.5, 19, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(SHADOW, SHADOW);
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.03;
  key.shadow.camera.near = 6;
  key.shadow.camera.far = 50;
  key.shadow.radius = 4;
  scene.add(key, key.target);
  const reds = [0.4, 1.0, 0.4].map((k) => {
    const l = new THREE.PointLight(RED, 0, 4.5, 2.0);
    l.userData.k = k;
    scene.add(l);
    return l;
  }); // for the steel: the letters' edges
  // the joint's light on the threshold under it (SILL)
  const sill = new THREE.PointLight(RED, 0, 9, 1.5);
  sill.position.set(0, 0.9, 1.1);
  scene.add(sill);
  const spill = new THREE.PointLight(new THREE.Color(1, 0.14, 0.08), 0, 30, 1.5); // the flood, once the door opens
  spill.position.set(0, 1.4, 4.2);
  scene.add(spill);

  // ---- the key's flight: the door as a comic's ink drawing before it is made (B, BUILD, FRONT; update).
  let sd = 20261220;
  const rnd = () => {
    sd = (sd * 1664525 + 1013904223) >>> 0;
    return sd / 4294967296;
  };
  const jit = (v, j) => v + (rnd() - 0.5) * j;
  const PW = 4.932 / 4,
    PH = 5.2 / 2; // the cast's panels: the joints in its textures, slab and wall alike
  const ZW = RECESS + 0.006,
    ZS = 0.006; // the wall's face, the slabs' face (a hair in front of each)
  const at0 = () => 0;
  const ink = { L: [], R: [], wall: [], shards: [] };
  const seg = (list, a, b, t0, dt, w, k, kind = 0) => {
    list.push({ a, b, t0, dt, w, k, kind, seed: rnd() });
    // an outline gone over twice, a hair apart and a moment later, as an inker's pen does
    if (kind === 4 && w >= 1.8) {
      const o = () => (rnd() - 0.5) * 0.03;
      list.push({
        a: a.map((v) => v + o()),
        b: b.map((v) => v + o()),
        t0: t0 + 0.05 + rnd() * 0.06,
        dt: dt * 0.9,
        w: w * 0.5,
        k: k * 0.65,
        kind,
        seed: rnd(),
      });
    }
  };
  // a stroke at a pen's pace (metres a second)
  const pen = (list, a, b, t0, v, w, k, kind) =>
    seg(list, a, b, t0, Math.max(0.03, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / v), w, k, kind);
  // a small ring, drawn round (u, v on a face; map: the face's point in space)
  const ring = (list, u, v, r, n, t0, w, k, map) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832,
        a1 = ((i + 1) / n) * 6.2832;
      seg(
        list,
        map(u + r * Math.cos(a0), v + r * Math.sin(a0)),
        map(u + r * Math.cos(a1), v + r * Math.sin(a1)),
        t0 + i * 0.01,
        0.025,
        w,
        k,
        4,
      );
    }
  };
  // hatching over a rectangle of a face (u across, v up): strokes at angle ang, gap apart, broken into dashes, each
  // kept as dens(u, v) says; when(u, v): its moment
  const hatch = (list, u0, u1, v0, v1, map, ang, gap, dens, when, w, k, len = [0.35, 1.1]) => {
    const dx = Math.cos(ang),
      dy = Math.sin(ang),
      nx = -dy,
      ny = dx;
    const cs = [
      [u0, v0],
      [u1, v0],
      [u0, v1],
      [u1, v1],
    ].map(([u, v]) => u * nx + v * ny);
    for (let c = Math.min(...cs) + gap * rnd(); c < Math.max(...cs); c += gap * (0.8 + 0.4 * rnd())) {
      // the line through c, cut to the rectangle
      const ts = [];
      const p0 = [c * nx, c * ny];
      if (Math.abs(dx) > 1e-6)
        for (const u of [u0, u1]) {
          const t = (u - p0[0]) / dx,
            v = p0[1] + t * dy;
          if (v >= v0 - 1e-6 && v <= v1 + 1e-6) ts.push(t);
        }
      if (Math.abs(dy) > 1e-6)
        for (const v of [v0, v1]) {
          const t = (v - p0[1]) / dy,
            u = p0[0] + t * dx;
          if (u >= u0 - 1e-6 && u <= u1 + 1e-6) ts.push(t);
        }
      if (ts.length < 2) continue;
      const ta = Math.min(...ts),
        tb = Math.max(...ts);
      let t = ta + rnd() * 0.2;
      while (t < tb) {
        const te = Math.min(tb, t + len[0] + rnd() * (len[1] - len[0]));
        const um = p0[0] + (dx * (t + te)) / 2,
          vm = p0[1] + (dy * (t + te)) / 2;
        if (te - t > 0.12 && rnd() < dens(um, vm)) {
          const a = map(jit(p0[0] + dx * t, 0.03), jit(p0[1] + dy * t, 0.03)),
            b = map(jit(p0[0] + dx * te, 0.03), jit(p0[1] + dy * te, 0.03));
          seg(list, a, b, when(um, vm), 0.07 + 0.08 * rnd(), w, k, 0);
        }
        t = te + 0.05 + rnd() * 0.25;
      }
    }
  };
  // a panel of the cast: its tie holes, its pits, now and then a hairline crack (u, v on its face)
  const panel = (list, u0, u1, v0, v1, map, when, rich) => {
    const pw = u1 - u0,
      ph = v1 - v0;
    for (const fu of [0.25, 0.75])
      for (const fv of [0.22, 0.78]) {
        if (!rich && rnd() < 0.5) continue;
        ring(list, u0 + fu * pw, v0 + fv * ph, 0.034, rich ? 8 : 6, when + 0.12 + rnd() * 0.1, 1.05, 0.72, map);
      }
    const pits = rich ? (small ? 8 : 15) : small ? 3 : 6;
    for (let i = 0; i < pits; i++) {
      const u = u0 + 0.06 * pw + 0.88 * pw * rnd(),
        v = v0 + 0.05 * ph + 0.9 * ph * Math.pow(rnd(), 0.8),
        l = 0.018 + 0.04 * rnd(),
        a = rnd() * 6.28;
      seg(
        list,
        map(u, v),
        map(u + l * Math.cos(a), v + l * Math.sin(a)),
        when + 0.15 + rnd() * 0.2,
        0.03,
        1.3,
        0.55 + 0.3 * rnd(),
        0,
      );
    }
    if (rnd() < (rich ? 0.3 : 0.16)) {
      let u = u0 + pw * (0.15 + 0.7 * rnd()),
        v = v0 + ph * (0.15 + 0.7 * rnd()),
        a = rnd() * 6.28,
        t = when + 0.2 + rnd() * 0.15;
      const n = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const l = 0.08 + 0.17 * rnd();
        a += (rnd() - 0.5) * 1.1;
        const u2 = clamp(u + l * Math.cos(a), u0 + 0.02, u1 - 0.02),
          v2 = clamp(v + l * Math.sin(a), v0 + 0.02, v1 - 0.02);
        seg(list, map(u, v), map(u2, v2), t, 0.04, 0.95, 0.6, 0);
        u = u2;
        v = v2;
        t += 0.04;
      }
    }
  };

  // A panel's light, as an inker lays it in white on the black: a band of close strokes along its edge towards the
  // joint (the light will come from there) and a few under its top.
  const light = (list, u0, u1, v0, v1, map, L, when) => {
    if (L < 0.06) return;
    const pw = u1 - u0,
      ph = v1 - v0,
      gap = (0.04 + 0.08 * (1 - L)) * (small ? 1.7 : 1),
      bw = pw * (0.12 + 0.5 * L);
    for (let u = u0 + 0.03; u < u0 + bw; u += gap * (0.75 + 0.5 * rnd())) {
      const f = (u - u0) / bw;
      const va = v0 + 0.05 * ph + rnd() * 0.12 * ph,
        vb = v1 - 0.05 * ph - (0.1 + 0.6 * f) * ph * rnd();
      if (vb - va > 0.15)
        seg(list, map(u, va), map(jit(u, 0.012), vb), when + f * 0.08 + rnd() * 0.06, 0.08, 1.05, 0.4 + 0.45 * L, 0);
    }
    for (let v = v1 - 0.03; v > v1 - ph * (0.04 + 0.12 * L); v -= gap * (0.8 + 0.4 * rnd())) {
      const ua = u0 + bw * 0.6 + rnd() * 0.1 * pw,
        ub = u1 - 0.05 * pw - rnd() * 0.3 * pw;
      if (ub - ua > 0.12)
        seg(list, map(ua, v), map(ub, jit(v, 0.01)), when + 0.06 + rnd() * 0.06, 0.07, 1.0, 0.3 + 0.3 * L, 0);
    }
    if (L > (small ? 0.8 : 0.6))
      hatch(
        list,
        u0 + 0.02,
        u1 - 0.02,
        v0 + 0.02,
        v1 - 0.02,
        map,
        1.05,
        0.11 + 0.1 * (1 - L),
        () => 0.4 + 0.4 * L,
        () => when + 0.1 + rnd() * 0.08,
        1.0,
        0.3 + 0.2 * L,
        [0.3, 0.9],
      );
  };

  // the joint's red line, from about the key's height up the door and down to its foot, and its reflection in the wet
  // ground, broken by the ripples
  const RW = ink.wall,
    YI = 1.1;
  seg(RW, [0, YI, 0.012], [0, SLAB_H, 0.012], 0, 0, 4.6, 1.0, 2);
  seg(RW, [0, YI, 0.012], [0, 0, 0.012], 0, 0, 4.6, 1.0, 2);
  for (let i = 0; i < 12; i++) {
    const y = GROUND - 0.12 - i * 0.55;
    seg(RW, [0, y, 0.012], [0, y - 0.32 + i * 0.012, 0.012], 0.02, 0.05, 3.2, 0.42 * (1 - i / 13), 2);
  }

  // The layout lines: level lines running out from the joint across the wall, and a line shooting up at every edge
  // and joint as they reach it.
  const L0 = 0,
    LV = 46;
  const levels = [GROUND, 0, SLAB_H];
  for (let j = 1; j * PH < 19; j++) levels.push(j * PH);
  levels.forEach((y, i) => {
    for (const s of [-1, 1]) pen(RW, [0, y, ZW], [s * 28, y, ZW], L0 + 0.012 * i, LV, 1.0, 0.5, 3);
  });
  const uprights = [X, GAP / 2 + PW, GAP / 2 + 2 * PW];
  for (let k = 4; k * PW < 24; k++) uprights.push(k * PW);
  for (const x of uprights)
    for (const s of [-1, 1])
      pen(
        RW,
        [s * x, GROUND - 0.6, x > X ? ZW : ZS],
        [s * x, 19, x > X ? ZW : ZS],
        L0 + x / LV + 0.02,
        34,
        1.0,
        0.45,
        3,
      );
  const GY = GROUND + 0.004;
  for (let k = -26; k <= 26; k++) pen(RW, [k * PW, GY, LAND_Z], [k * PW, GY, 64], 0, 30, 1.0, k ? 0.3 : 0.5, 1);
  for (let j = 0; j <= 50; j++)
    for (const s of [-1, 1])
      pen(RW, [0, GY, LAND_Z + j * PW], [s * (22 + j * 0.45), GY, LAND_Z + j * PW], 0, 40, 1.0, 0.26, 1);
  for (let i = 0, n = small ? 45 : 90; i < n; i++) {
    const z = LAND_Z + 0.4 + Math.pow(rnd(), 1.6) * 9,
      x = (rnd() - 0.5) * 2 * (1.5 + z * 0.75),
      l = 0.25 + 1.3 * rnd();
    seg(
      RW,
      [x, GY + 0.002, z],
      [x + l, GY + 0.002, z + (rnd() - 0.5) * 0.05],
      at0(x) + 0.3 + z * 0.03 + rnd() * 0.1,
      0.08,
      1.0,
      0.22 + 0.25 * rnd(),
      5,
    );
  }

  // the slabs: outlines, the cast's joints, each panel's marks, hatching converging on the joint, a rim of light
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? -1 : 1,
      list = ink[side];
    const at = (u, v) => [sx * u, v, ZS];
    const t0 = at0(0);
    pen(list, at(0, 0), at(0, SLAB_H), t0, 30, 3.0, 1.15, 4);
    pen(list, at(SLAB_W, 0), at(SLAB_W, SLAB_H), at0(SLAB_W), 30, 3.0, 1.15, 4);
    pen(list, at(0, 0), at(SLAB_W, 0), t0 + 0.02, 14, 3.0, 1.15, 4);
    pen(list, at(0, SLAB_H), at(SLAB_W, SLAB_H), t0 + 0.3, 14, 2.6, 1.0, 4);
    for (const u of [PW, 2 * PW]) pen(list, at(u, 0), at(u, SLAB_H), at0(u) + 0.04, 26, 1.8, 0.88, 4);
    for (let j = 1; j * PH < SLAB_H - 0.01; j++)
      pen(list, at(0, j * PH), at(SLAB_W, j * PH), t0 + 0.06 + j * 0.035, 14, 1.8, 0.88, 4);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j * PH < SLAB_H - 0.01; j++) {
        const v0 = j * PH,
          v1 = Math.min(SLAB_H, (j + 1) * PH),
          when = at0((i + 0.5) * PW) + 0.04 * j;
        panel(list, i * PW, (i + 1) * PW, v0, v1, at, when, true);
        // the most light by the joint, at the name's height most of all, where the joint burns hottest
        const L = 0.95 * Math.exp(-i * 0.8) * (0.72 + 0.28 * Math.exp(-((((v0 + v1) / 2 - 3.8) / 4.5) ** 2)));
        light(list, i * PW, (i + 1) * PW, v0, v1, at, L, when + 0.1);
      }
    // the joint's light running out over the slab: fine strokes from beside the red line, most of them short, most of
    // them about the name's height where the joint burns hottest
    for (let i = 0, n = small ? 28 : 80; i < n; i++) {
      const v = clamp(3.8 + (rnd() + rnd() + rnd() - 1.5) * 5.2, 0.15, SLAB_H - 0.15),
        u0 = 0.05 + 0.12 * rnd();
      const l = 0.4 + 2.9 * Math.pow(rnd(), 2.2),
        a = (rnd() - 0.5) * 0.09,
        u1 = Math.min(SLAB_W - 0.1, u0 + l);
      seg(
        list,
        at(u0, v),
        at(u1, v + (u1 - u0) * a),
        at0(0) + 0.12 + rnd() * 0.3,
        (u1 - u0) / 11,
        1.0,
        0.3 + 0.35 * rnd() * (1 - l / 3.4),
        0,
      );
    }
  }

  // The wall the door is set back into: the opening's edges, the recess ruled, the lintel, the foot; every panel's
  // joints out to the frame's edges and beyond, their crossings ticked.
  const W = ink.wall;
  for (const s of [-1, 1]) {
    pen(W, [s * X, GROUND, ZW], [s * X, SLAB_H, ZW], at0(X), 30, 3.0, 1.15, 4);
    pen(W, [s * X, 0, ZS], [s * X, SLAB_H, ZS], at0(X) + 0.06, 30, 1.5, 0.8, 4);
    for (const z of [0.17, 0.34]) pen(W, [s * X, 0, z], [s * X, SLAB_H, z], at0(X) + 0.12, 34, 1.0, 0.5, 4);
    pen(W, [s * X, SLAB_H, ZS], [s * X, SLAB_H, ZW], at0(X) + 0.32, 6, 1.5, 0.8, 4);
    pen(W, [s * X, 0, ZS], [s * X, 0, ZW], at0(X) + 0.05, 6, 1.5, 0.8, 4);
    pen(W, [0, SLAB_H, ZW], [s * X, SLAB_H, ZW], at0(0) + 0.3, 14, 3.0, 1.15, 4);
    pen(W, [0, SLAB_H, ZS], [s * X, SLAB_H, ZS], at0(0) + 0.36, 14, 1.4, 0.75, 4);
    pen(W, [s * X, GROUND, ZW], [s * 26, GROUND, ZW], at0(X) + 0.03, 18, 1.9, 0.9, 4);
    // the panels' joints and their crossings
    for (let k = 4; k * PW < 23; k++)
      pen(W, [s * k * PW, GROUND, ZW], [s * k * PW, 19, ZW], at0(k * PW) + 0.04, 20, 1.6, 0.8, 4);
    for (let j = 1; j * PH < 19; j++)
      pen(W, [s * X, j * PH, ZW], [s * 23, j * PH, ZW], at0(X) + 0.06 + j * 0.02, 18, 1.6, 0.8, 4);
    for (let k = 4; k * PW < 16; k++)
      for (let j = 1; j * PH < 17; j++) {
        const x = s * k * PW,
          y = j * PH,
          t = at0(x) + 0.16;
        seg(W, [x - 0.09, y, ZW], [x + 0.09, y, ZW], t, 0.03, 1.0, 0.6, 4);
        seg(W, [x, y - 0.09, ZW], [x, y + 0.09, ZW], t, 0.03, 1.0, 0.6, 4);
      }
    for (let k = 3; (k + 1) * PW < 15; k++)
      for (let j = 0; (j + 1) * PH < 17.5; j++) {
        const ua = Math.max(X, k * PW),
          ub = (k + 1) * PW,
          near = ub < 10.5,
          map = (u, v) => [s * u, v, ZW];
        panel(W, ua, ub, j * PH, (j + 1) * PH, map, at0(ua) + 0.05, near);
        light(W, ua, ub, j * PH, (j + 1) * PH, map, 0.42 * Math.exp(-(ua - X) / 2.4), at0(ua) + 0.14);
      }
    // above the door: the lintel's panels
    for (let k = 0; k * PW < X; k++)
      pen(W, [s * k * PW, SLAB_H, ZW], [s * k * PW, 19, ZW], at0(k * PW) + 0.26, 16, 1.3, 0.72, 4);
  }
  for (let j = 6; j * PH < 19; j++)
    pen(W, [-X, j * PH, ZW], [X, j * PH, ZW], at0(0) + 0.3 + j * 0.02, 14, 1.3, 0.72, 4);
  for (let k = -3; k < 3; k++)
    for (let j = 5; (j + 1) * PH < 19; j++) {
      const ua = Math.max(-X, k * PW),
        ub = Math.min(X, (k + 1) * PW),
        map = (u, v) => [u, v, ZW];
      panel(W, ua, ub, j * PH, (j + 1) * PH, map, at0(Math.min(Math.abs(ua), Math.abs(ub))) + 0.3, true);
    }
  // the landing before the door: its edges, its stones' joints in step with the wall's
  for (const s of [-1, 1]) {
    pen(W, [0, 0.004, LAND_Z], [s * 5.2, 0.004, LAND_Z], at0(0) + 0.06, 14, 2.1, 0.95, 4);
    pen(W, [0, GY, LAND_Z + 0.004], [s * 5.2, GY, LAND_Z + 0.004], at0(0) + 0.08, 14, 1.5, 0.7, 4);
    pen(W, [s * 5.2, GY, LAND_Z + 0.004], [s * 5.2, 0.004, LAND_Z + 0.004], at0(5.2) + 0.04, 4, 1.5, 0.8, 4);
    pen(W, [s * 5.2, 0.004, LAND_Z], [s * 5.2, 0.004, RECESS], at0(5.2) + 0.08, 8, 1.5, 0.8, 4);
    for (let k = 1; k * PW < 5.2; k++)
      pen(W, [s * k * PW, 0.004, RECESS], [s * k * PW, 0.004, LAND_Z], at0(k * PW) + 0.12, 8, 1.0, 0.55, 4);
  }
  pen(W, [-5.2, 0.004, 1.2], [5.2, 0.004, 1.2], at0(0) + 0.14, 16, 1.0, 0.5, 4);
  // the door's edges in the wet ground, broken
  for (const x of [GAP / 2, GAP / 2 + PW, GAP / 2 + 2 * PW, GAP / 2 + SLAB_W, X])
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const y = GROUND - 0.15 - i * 0.62;
        seg(W, [s * x, y, ZS], [s * x, y - 0.3, ZS], at0(x) + 0.2 + i * 0.03, 0.05, 1.2, 0.3 * (1 - i / 8), 0);
      }

  // the name in depth: each steel capital's face outlined, its back finer, the edges between where its corners turn
  const nameInk = names.map((n) => {
    const eg = new THREE.EdgesGeometry(n.geometry, 30),
      pa = eg.attributes.position,
      list = [];
    let zt = -Infinity,
      zb = Infinity;
    for (let i = 0; i < pa.count; i++) {
      zt = Math.max(zt, pa.getZ(i));
      zb = Math.min(zb, pa.getZ(i));
    }
    const ox = n.position.x + n.parent.position.x,
      depth = zt - zb;
    for (let i = 0; i < pa.count; i += 2) {
      const a = [pa.getX(i), pa.getY(i), pa.getZ(i) + 0.002],
        b = [pa.getX(i + 1), pa.getY(i + 1), pa.getZ(i + 1) + 0.002];
      const front = a[2] > zt - 0.004 && b[2] > zt - 0.004,
        back = a[2] < zb + 0.004 && b[2] < zb + 0.004,
        side = Math.abs(a[2] - b[2]) > 0.6 * depth;
      const t = at0(ox + (a[0] + b[0]) / 2) + 0.18 + rnd() * 0.05;
      if (front) seg(list, a, b, t, 0.14, 1.9, 1.0, 4);
      else if (back) seg(list, a, b, t + 0.1, 0.12, 0.9, 0.42, 4);
      else if (side) seg(list, a, b, t + 0.05, 0.08, 0.9, 0.5, 4);
    }
    eg.dispose();
    const m = inkMesh(list);
    n.add(m);
    return m;
  });

  // The cast's panels slotting in, as a game builds its world: a panel's outline coming in from a little in front of
  // the wall and a little further out, settling onto it as the drawing reaches it.
  const SH = ink.shards;
  const slot = (x0, x1, y0, y1, z, s) => {
    const e = 0.03,
      off = [(s * 0.1 * (x0 + x1)) / 2, 0.06, 1.1 + 0.9 * rnd()];
    const a = [s * (x0 + e), y0 + e, z],
      b = [s * (x1 - e), y0 + e, z],
      c = [s * (x1 - e), y1 - e, z],
      d = [s * (x0 + e), y1 - e, z];
    // all four sides land together, as the front passes the panel's middle: t0 carries that height, INK_VS
    const dt = 0.22 + 0.1 * rnd(),
      mid = (y0 + y1) / 2,
      seed = rnd();
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, d],
      [d, a],
    ])
      SH.push({ a: p, b: q, t0: mid, dt, w: 1.5, k: 1.0, kind: 4, off, seed });
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++)
        if (rnd() < 0.75) slot(GAP / 2 + i * PW, GAP / 2 + (i + 1) * PW, j * PH, (j + 1) * PH, ZS + 0.003, s);
    for (let k = 3; (k + 1) * PW < 10.5; k++)
      for (let j = 0; j < 4; j++)
        if (rnd() < (small ? 0.35 : 0.55)) slot(Math.max(X, k * PW), (k + 1) * PW, j * PH, (j + 1) * PH, ZW + 0.003, s);
  }

  const inks = [inkMesh(ink.L), inkMesh(ink.R), inkMesh(ink.wall), inkMesh(ink.shards, true), ...nameInk];
  door.L.add(inks[0]);
  door.R.add(inks[1]);
  scene.add(inks[2], inks[3]);
  // and the line of light they are drawn under
  const scan = scanLine();
  scene.add(scan);
  // and what is drawn is made only as far from the joint as the real door has spread
  for (const m of [slabMatL, slabMatR, wallMat, landMat, plinthMat, steel, stone, gapMat, sign.material]) built(m);

  return {
    door,
    names,
    slit,
    hole,
    sign,
    streak,
    fan,
    hazeMat,
    dust,
    grit,
    floor,
    key,
    hemi,
    reds,
    sill,
    spill,
    steel,
    stone,
    flowers,
    inks,
    scan,
  };
}

// ---------- post: bloom, then the film's own look (edges falling off, grain, a breath of colour fringing) ----------
// Every pass keeps the picture's alpha (where the page shows through) as it is.
class SceneTo extends RenderPass {
  constructor(sc, cam, target) {
    super(sc, cam);
    this.target = target;
  }
  render(r, writeBuffer, _readBuffer, delta, mask) {
    super.render(r, writeBuffer, this.target, delta, mask);
  }
}
function post(w, h) {
  const sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: MSAA });
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new SceneTo(scene, camera, sceneRT));
  // One invalid or boundless value anywhere in the picture and the bloom spreads it into a black block.
  const guard = new ShaderPass(
    {
      uniforms: { tDiffuse: { value: null } },
      vertexShader: QUAD_VS,
      fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; varying vec2 vUv;
      float ok(float v, float hi) { return (v >= 0.0 && v <= hi) ? v : (v > hi ? hi : 0.0); }
      void main() { vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(ok(c.r, 48.0), ok(c.g, 48.0), ok(c.b, 48.0), ok(c.a, 1.0)); }`,
    },
    'tScene',
  );
  guard.uniforms.tDiffuse.value = sceneRT.texture;
  composer.addPass(guard);
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.42, 0.4, 1.0);
  // the bloom's buffers only ever hold flat pictures: no depth buffer each, which three.js gives them by default
  for (const t of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical])
    t.depthBuffer = false;
  // its glow is added to the colour as three.js adds it, and leaves the alpha alone
  Object.assign(bloom.blendMaterial, {
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  bloom.blendMaterial.needsUpdate = true;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // uCrop: the part of the poster's frame this window shows (see resize), so the film's look sits on the picture as
  // it does on the poster. uBlur: going in fast, the picture streams out from the middle.
  const film = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uGrain: { value: 0 },
      uVig: { value: 1 },
      uBlur: { value: 0 },
      uCrop: { value: new THREE.Vector4(0, 0, 1, 1) },
    },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform float uTime, uAspect, uGrain, uVig, uBlur; uniform vec4 uCrop; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec2 c = uCrop.xy + vUv * uCrop.zw - 0.5; float r2 = dot(c, c);
        vec4 here = texture2D(tDiffuse, vUv);
        vec3 col; float a = here.a;
        if (uBlur > 0.0005) {
          vec4 acc = vec4(0.0);
          for (int i = 0; i < 12; i++) acc += texture2D(tDiffuse, 0.5 + (vUv - 0.5) * (1.0 - uBlur * float(i) / 11.0));
          acc /= 12.0; col = acc.rgb; a = acc.a;
        } else {
          vec2 off = c * r2 * 0.006 / uCrop.zw;
          col = vec3(texture2D(tDiffuse, vUv + off).r, here.g, texture2D(tDiffuse, vUv - off).b);
        }
        col = col * col * (3.0 - 2.0 * col) * 0.55 + col * 0.45;                  // a little more contrast in the middle
        // lighter on the ground, the foot of the picture, than on the wall
        vec2 v = c * vec2(min(uAspect, 1.0) * 0.5 + 0.5, mix(1.0, 0.55, smoothstep(-0.1, -0.42, c.y)));
        float vig = mix(1.0, smoothstep(0.95, 0.25, length(v) * 1.15), 0.7 * uVig);
        col *= vig;
        a = 1.0 - (1.0 - a) * vig;                       // the page seen through the doorway darkens with the picture
        float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime * 7.0) * 100.0) - 0.5;
        col += g * uGrain * (0.35 + 0.9 * (1.0 - dot(col, vec3(0.33))));
        gl_FragColor = vec4(max(col, 0.0), a);
      }`,
  });
  composer.addPass(film);
  return { composer, bloom, film, sceneRT };
}

// ---------- where we stand ----------
// A view is given by what it shows of the door's plane: from which height to which. The camera's distance and tilt
// follow from that, its own height and its lens.
const EYE = 1.15;
function views(aspect) {
  const land = smooth(0.75, 1.35, aspect); // 0: a phone held upright; 1: a wide window
  const fov = mix(44, 34, land);
  const Wf = mix(8.9, 14.4, land); // how wide a piece of the wall the view shows
  const Hf = Math.max(mix(8.5, 7.8, land), Wf / aspect);
  const hero = { yb: -mix(0.3, 0.235, land) * Hf, yt: 0 };
  hero.yt = hero.yb + Hf;
  const nameY = clamp(hero.yb + mix(0.665, 0.72, land) * Hf, 3.6, 7.4);
  return { land, fov, hero, nameY };
}
function stand(yb, yt, fov) {
  const f = THREE.MathUtils.degToRad(fov);
  let lo = 2,
    hi = 300;
  for (let i = 0; i < 40; i++) {
    const d = (lo + hi) / 2;
    if (Math.atan((yt - EYE) / d) - Math.atan((yb - EYE) / d) > f) lo = d;
    else hi = d;
  }
  const d = (lo + hi) / 2,
    pitch = (Math.atan((yt - EYE) / d) + Math.atan((yb - EYE) / d)) / 2;
  return { d, lookY: EYE + d * Math.tan(pitch) };
}

/** How far out the camera sees, now: on the wall's face, the furthest from the joint; on the ground, the furthest
 *  from the joint's foot (as the ground's reveal measures it). Where the reveal starts closing in from, a metre
 *  beyond. */
/** Where the ground starts for the build's front: the nearest of it the camera sees now, where the foot of the
 *  screen meets it (z, metres). */
function groundNear() {
  const o = camera.position,
    v = new THREE.Vector3(0, -1, 0.5).unproject(camera).sub(o).normalize();
  const z = v.y < -1e-3 ? o.z + v.z * ((GROUND - o.y) / v.y) : o.z - 4;
  return Math.max(Math.min(z, o.z - 1), RECESS + 6);
}
/** How high on the wall the top of the screen is now (metres), for the front to climb no higher than it is seen. */
function wallSeen() {
  const o = camera.position,
    v = new THREE.Vector3(0, 1, 0.5).unproject(camera).sub(o).normalize();
  return v.z < -1e-3 ? o.y + v.y * ((RECESS - o.z) / v.z) : WALL_TOP;
}

function reachNow() {
  const o = camera.position,
    v = new THREE.Vector3();
  let wall = 4,
    ground = 4;
  for (const [nx, ny] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
    [-1, 0],
    [1, 0],
    [0, -1],
  ]) {
    v.set(nx, ny, 0.5).unproject(camera).sub(o).normalize();
    if (v.z < -1e-3) {
      const t = (RECESS - o.z) / v.z;
      wall = Math.max(wall, Math.abs(o.x + v.x * t));
    }
    if (v.y < -1e-3) {
      const t = (GROUND - o.y) / v.y;
      ground = Math.max(ground, Math.hypot(o.x + v.x * t, Math.max(o.z + v.z * t - LAND_Z, 0) * 0.8));
    }
  }
  return { wall: wall + 1, ground: ground + 1 };
}

/** The key's flight: how far the camera has come by t seconds from the press (stand: its distance at its stand).
 *  From rest, up to its pace (FLIGHT of that distance a second) over FLIGHT_RAMP seconds, smoothly, then on at
 *  that pace. */
function flight(t, stand) {
  const V = flightK() * stand,
    R = FLIGHT_RAMP,
    x = clamp(t / R);
  return t < R ? V * R * (x * x * x - (x * x * x * x) / 2) : (V * R) / 2 + V * (t - R);
}

// ---------- the story, as functions of time ----------
// drift: the camera's movement as the key's film of the flight hands over (open, below), carried on and dying away
const story = { t0: 0, yes: -1, done: null, drift: null, build: null, built: null, overlay: null };
/** The key's flight is a film (AgeGate.astro): one shot from her lips to the door, ending on the door as this
 *  scene frames it, a little nearer (the page pushes in on the film over its last second). */
const DRIFT = 0.45;
// the way in from the film: as far as the doorway (THROUGH) in WAY seconds, from the film's speed, quickening as
// WAY_P
const WAY = 1.1,
  WAY_P = 2.6;
// while the film plays, the scene frames itself as one of the film's two cuts: as the 16:9 door for any screen wider
// than tall, as the upright door for any other; the posters' other shapes are not filmed
let cut = false;
const view = { par: new THREE.Vector2(), aim: new THREE.Vector2(), v: null, footY: 0, w: 1280, h: 800, sd: 0 };
/** The light in the joint, breathing as a lit room's lamps do: a few per cent either way, slowly and a little
 *  unevenly (-1 to 1). Nothing else moves it. So the light holds. */
const breath = (t) => 0.7 * Math.sin((2 * Math.PI * t) / 6.4) + 0.3 * Math.sin((2 * Math.PI * t) / 2.9 + 1.3);

let parts, fx;

/** Everything whose place depends on the picture's shape: the name's height on the door, the flowers. */
function layout() {
  const v = (view.v = views(camera.aspect));
  const footY = (view.footY = v.nameY - CAP / 2);
  LIGHT.foot.value = footY / SLAB_H;
  const { names, sign, reds, key, flowers, streak } = parts;
  for (const n of names) n.position.y = footY - 5 * K;
  sign.position.y = footY + (304.5 - 596.58 / 2) * U;
  streak.position.set(0, footY, 0.45);
  [footY - 1.7, footY + 0.25, footY + 2.1].forEach((y, i) => reds[i].position.set(0, y, 0.55));
  key.target.position.set(0.4, footY + 0.9, 0);
  // the flowers stand as far out as the view allows
  const h = stand(v.hero.yb, v.hero.yt, v.fov),
    half = Math.tan(THREE.MathUtils.degToRad(v.fov) / 2) * camera.aspect;
  const fz = 2.9,
    fxm = Math.min(4.9, (h.d - fz) * half - 1.15);
  for (const f of flowers) f.position.set(f.userData.side * fxm, 0, fz);
  const fl = parts.floor.material.uniforms;
  fl.uPl.value.set(-fxm, fz, fxm, fz);
  fl.uPlA.value = 0.42;
}

/** The opening, second by second from "yes". */
const T = {
  part: [0.14, 0.68], // the slabs, once loose (0.05 to 0.12), slide into the wall: start, length
  go: [0.18, 0.92], // we go in: start, length
  clear: [0.34, 0.62], // the light in the doorway clears from the middle: start, length
  fade: [1.0, 1.2], // the last of the picture (the light in the air) goes
};

function update(t) {
  const L = t - POSTER_T;
  const o = story.yes < 0 ? -1 : t - story.yes; // since "yes"
  // what a poster leaves out comes in slowly once the scene has taken its place: grain, the light's breath
  const live = POSTER ? 0 : smooth(0, 2.5, L);
  const bt = story.build ? (t - story.build.t0) / SLOW : 1e9;
  const litB = smooth(B.light[0], B.light[1], bt);
  // the real door closing in from the screen's edges onto the red line, from both sides, slowing as the two meet
  // there: from as far out as the camera sees at its start (reach), the wall's and the ground's each
  if (story.build && bt >= B.reveal[0] && !story.build.reach) story.build.reach = reachNow();
  // The build's front: setting out over the ground from under the screen's foot as the black ends, reaching the
  // wall's foot as the ground's time ends.
  if (story.build && bt >= B.ground[0] && story.build.near == null) {
    const near = (story.build.near = groundNear()),
      zw = RECESS + 0.006;
    FRONT.scan.value.set(B.ground[0], near, B.wall[0], GROUND);
    // the top as it will be seen when the front gets there: the camera nearer by then, the top lower in proportion
    const sd = view.sd || 1,
      zNow = camera.position.z,
      zEnd = zNow - (flight(B.wall[1], sd) - flight(bt, sd));
    const top = clamp(4 + ((wallSeen() - 4) * (zEnd - RECESS)) / Math.max(zNow - RECESS, 1) + 1.2, 6, WALL_TOP);
    FRONT.speed.value.set((near - zw) / (B.ground[1] - B.ground[0]), (top - GROUND) / (B.wall[1] - B.wall[0]));
    const zc = camera.position.z;
    FRONT.ground.value.set(zc, camera.position.y - GROUND, 0, 0);
    FRONT.ground.value.z = groundAngle(near);
    FRONT.ground.value.w = groundAngle(zw);
  } else if (!story.build || story.build.near == null) FRONT.scan.value.set(1e4, 0, 1e4, GROUND);
  if (parts) {
    const near = story.build ? story.build.near : null;
    const k =
      near == null
        ? 0
        : smooth(B.ground[0], B.ground[0] + 0.05, bt) * (1 - smooth(B.wall[1] - 0.04, B.wall[1] + 0.06, bt));
    SCAN.k.value = k;
    parts.scan.visible = k > 0.001;
    if (k > 0.001) {
      const zw = RECESS + 0.006,
        sp = FRONT.speed.value;
      if (bt < B.wall[0]) {
        const g = FRONT.ground.value,
          f = clamp((bt - B.ground[0]) / (B.wall[0] - B.ground[0]));
        const z = Math.max(zw, g.x - g.y / Math.tan(Math.max(g.z - (g.z - g.w) * f, 1e-4)));
        SCAN.a.value.set(-80, GROUND + 0.006, z);
        SCAN.b.value.set(80, GROUND + 0.006, z);
      } else {
        const y = Math.min(WALL_TOP, GROUND + sp.y * (bt - B.wall[0]));
        SCAN.a.value.set(-80, y, zw + 0.01);
        SCAN.b.value.set(80, y, zw + 0.01);
      }
    }
  }
  const rv = clamp((bt - B.reveal[0]) / (B.reveal[1] - B.reveal[0])),
    left = Math.pow(1 - rv, 1.35);
  const reach = story.build ? story.build.reach : null;
  BUILD.front.value = bt >= B.reveal[1] ? -1 : bt < B.reveal[0] || !reach ? 1e4 : reach.wall * left;
  BUILD.floor.value = bt >= B.reveal[1] ? -1 : bt < B.reveal[0] || !reach ? 1e4 : reach.ground * left;
  BUILD.band.value =
    bt > 1e8 ? 0 : smooth(B.reveal[0], B.reveal[0] + 0.05, bt) * (1 - smooth(B.reveal[1] - 0.08, B.reveal[1], bt));
  INK.ink.value = bt;
  // the red line goes as the joint's own light comes up in it, the two sides met
  INK.red.value = 1 - smooth(B.reveal[1] - 0.06, B.reveal[1] + 0.12, bt);
  // while nothing real is there the wet ground's mirror and the lamp's shadow are not drawn: nothing to show
  if (parts) {
    const real = bt >= B.reveal[0];
    parts.floor.visible = real;
    renderer.shadowMap.autoUpdate = real;
  }
  if (parts) {
    const on = bt < B.reveal[1] + 0.05;
    for (const m of parts.inks) m.visible = on;
  }
  if (story.built && bt >= B.end) {
    const f = story.built;
    story.built = null;
    f();
  }
  const keyOn = (POSTER === 'dark' ? 0 : 1) * smooth(B.reveal[0], B.reveal[0] + 0.45, bt);
  const opening = o >= 0;
  const surge = opening ? smooth(0, 0.09, o) * (1 - smooth(0.25, 0.8, o)) : 0; // the light answers
  const jolt = opening ? smooth(0.05, 0.12, o) : 0; // the slabs come loose
  const open = opening ? 0.012 * jolt + 0.988 * easeInOut(clamp((o - T.part[0]) / T.part[1])) : 0;
  const go = opening ? clamp((o - T.go[0]) / T.go[1]) : 0;
  const rush = easeIn(go, 2.6);
  const clear = opening ? easeInOut(clamp((o - T.clear[0]) / T.clear[1])) : 0;
  LIGHT.time.value = t;
  LIGHT.open.value = open;
  const gap = GAP + open * 2 * TRAVEL;
  LIGHT.gap.value = gap;
  const power = (LIGHT.power.value =
    (1 + 0.03 * breath(t) * live * (1 - surge)) * (1 + 0.9 * surge + 0.4 * open) * (1 - 0.5 * clear) * litB);

  const {
    door,
    slit,
    hole,
    sign,
    streak,
    fan,
    hazeMat,
    dust,
    grit,
    floor,
    key,
    hemi,
    reds,
    sill,
    spill,
    steel,
    stone,
  } = parts;
  door.L.position.x = -gap / 2;
  door.R.position.x = gap / 2;
  slit.scale.x = gap;
  slit.material.uniforms.uFade.value = 1 - smooth(0.0, 0.05, open);
  slit.visible = open < 0.05 && litB > 0; // and, as the door is built, only once its light strikes
  sign.material.color.setScalar(0.42 * power * (1 - smooth(0.0, 0.14, open)));
  // the light behind the door only once the door stands in front of it
  hole.material.uniforms.uPower.value =
    (0.7 + 0.3 * open) * (1 + 0.5 * surge) * smooth(B.reveal[0], B.reveal[0] + 0.25, bt);
  hole.material.uniforms.uClear.value = clear;
  streak.visible = opening && o < 0.6;
  streak.material.uniforms.uOn.value = opening ? smooth(0, 0.05, o) * Math.exp(-Math.max(o - 0.05, 0) * 7) : 0;

  // as the door opens the eye closes down on the light in the doorway: everything outside falls away into shadow
  const dim = 1 - 0.7 * smooth(0.02, 0.6, open);
  key.intensity = 330 * keyOn * dim;
  hemi.intensity = 0.3 * (0.25 + 0.75 * keyOn) * dim;
  steel.envMapIntensity = (1.5 * keyOn + 0.15 * power) * dim;
  stone.envMapIntensity = (1.25 * keyOn + 0.12 * power) * dim;
  // The red under the plinths' feet, only while there are plinths.
  parts.floor.material.uniforms.uPlinth.value = parts.flowers.length ? PLINTH_FLOOR * power : 0;
  hazeMat.uniforms.uKey.value = keyOn;
  dust.material.uniforms.uKey.value = keyOn;
  grit.material.uniforms.uKey.value = keyOn;
  grit.material.uniforms.uFall.value = opening ? Math.max(o - 0.05, 0) * 1.6 : -1;
  fan.material.uniforms.uNear.value = 1 - smooth(0.3, 0.8, go);
  const hug = 1 - 0.6 * smooth(0.0, 0.32, open); // open, less of the light lies on the door's own face
  LIGHT.glow.value = power * hug;
  for (const l of reds) l.intensity = 1.1 * l.userData.k * power * hug;
  sill.intensity = SILL * power * hug;
  spill.intensity = 42 * open * (1 - 0.6 * clear);
  const fu = floor.material.uniforms;
  fu.uTime.value = t;
  fu.uPower.value = power;
  fu.uOpen.value = open;
  fu.uKey.value = keyOn;

  // where we stand: barely moving, the pointer's small sway; then, on "yes", in through the doorway
  view.par.lerp(view.aim, 0.06);
  const v = view.v;
  const creep = 1 - 0.035 * smooth(3, 50, L);
  const s = stand(v.hero.yb * creep, v.hero.yt * creep, v.fov);
  const sway = 1 - smooth(0.12, 0.5, opening ? o : 0);
  const shake = opening
    ? Math.exp(-Math.max(o - 0.09, 0) * 9) * jolt * 0.03 +
      0.007 * Math.sin(Math.PI * clamp((o - T.part[0]) / T.part[1]))
    : 0;
  // After the key's film: the way in is the film's push carried on (from its speed, only quickening, as far as the
  // doorway).
  let dx = 0,
    dy = 0,
    way = rush,
    z = mix(s.d, THROUGH, rush),
    zf = 1;
  const dr0 = story.drift;
  view.sd = s.d;
  if (story.build && !dr0) z = s.d + flight(B.end, s.d) - flight(bt, s.d);
  const dr = story.drift;
  if (dr) {
    const u = Math.max(0, t - dr.t0),
      g = DRIFT * (1 - Math.exp(-u / DRIFT));
    dx = dr.vx * g;
    dy = dr.vy * g;
    const L = s.d - THROUGH,
      v0 = Math.min(dr.zoom * s.d, L / WAY),
      k = Math.min(u, WAY) / WAY;
    const D = u >= WAY ? L : v0 * u + (L - v0 * WAY) * Math.pow(k, WAY_P);
    z = s.d - D;
    way = D / L;
    zf = dr.zf;
  }
  camera.position.set(
    view.par.x * 0.7 * sway + Math.sin(t * 61) * shake + dx,
    mix(EYE + view.par.y * 0.3 * sway, 1.55, way) + Math.sin(t * 73 + 1) * shake + dy,
    z,
  );
  const lens = v.fov + 14 * easeIn(go, 1.6);
  camera.fov =
    zf === 1 ? lens : 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(lens) / 2) / zf));
  camera.updateProjectionMatrix();
  // The key's flight on an upright screen.
  const lift = story.build && !dr0 ? (LOOK_UP - s.lookY) * tall() * (1 - smooth(0, B.end, bt)) : 0;
  camera.lookAt(dx, mix(s.lookY, 1.55, way) + dy + lift, mix(0, INSIDE - 6, way));

  fx.bloom.strength = 0.42 + 0.3 * surge + 0.12 * open;
  const fu2 = fx.film.uniforms;
  fu2.uTime.value = t;
  fu2.uGrain.value = 0.04 * live;
  fu2.uBlur.value = 0.13 * smooth(0.25, 0.75, go);
  for (const p of [dust, grit])
    p.material.uniforms.uPx.value = (renderer.getPixelRatio() * Math.min(view.h, 1000)) / 800;

  if (opening) {
    // the question goes as the answer comes; at the end, the last of the picture
    gate.style.setProperty('--d3-ui', (1 - smooth(0, 0.18, o)).toFixed(3));
    canvas.style.opacity = (1 - smooth(T.fade[0], T.fade[1], o)).toFixed(3);
    if (o >= T.fade[1] && story.done) {
      const f = story.done;
      story.done = null;
      f();
    }
  }
}

/** The window: the poster shown for its shape (frames.js), cut to it as the page cuts it (cover: filling the
 *  window, centred). The camera takes the poster's own view and draws only the part of it the window shows. */
function resize() {
  const w = innerWidth,
    h = innerHeight,
    aw = w / h;
  view.w = w;
  view.h = h; // read here, not in every frame: reading it there forces a layout
  renderer.setSize(w, h, false);
  INK.px.value = renderer.getPixelRatio();
  INK.res.value.set(w * INK.px.value, h * INK.px.value);
  // the pen thinner on a small screen, where the door is drawn a third of a computer's size
  INK.w.value = clamp(Math.min(w, h) / 700, 0.6, 1);
  const f = cut ? FRAMES.find((x) => x.id === (aw <= 1 ? 'p' : 'w')) : frameFor(aw),
    ap = f.w / f.h;
  const crop = aw >= ap ? [0, (1 - ap / aw) / 2, 1, ap / aw] : [(1 - aw / ap) / 2, 0, aw / ap, 1];
  camera.aspect = ap;
  camera.setViewOffset(1000 * ap, 1000, crop[0] * 1000 * ap, crop[1] * 1000, crop[2] * 1000 * ap, crop[3] * 1000);
  if (fx) {
    fx.composer.setPixelRatio(renderer.getPixelRatio());
    fx.composer.setSize(w, h);
    fx.sceneRT.setSize(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    fx.film.uniforms.uAspect.value = ap;
    fx.film.uniforms.uCrop.value.set(...crop);
  }
  if (parts) layout();
}

function draw(t) {
  // the key's picture, once nothing of it is left, let go before the frame: letting go gives the renderer back its
  // own size, which clears the canvas
  let ov = story.overlay;
  if (ov && (t - story.build.t0) / SLOW > ov.end) {
    story.overlay = null;
    ov.dispose();
    ov = null;
  }
  update(t);
  fx.composer.render();
  // the key's picture breaking, drawn over the scene: the same camera's way, as far as its plane at T_PASS
  if (ov) {
    const bt = (t - story.build.t0) / SLOW,
      sd = view.sd || 1;
    ov.frame(bt, flight(bt, sd) / flight(T_PASS, sd));
  }
  const dr = story.drift;
  if (dr && dr.shown) {
    const f = dr.shown;
    dr.shown = null;
    f();
  }
}

async function start() {
  parts = await build();
  fx = post(innerWidth, innerHeight);
  resize();
  // The shaders, built before the first frame where the graphics driver can work on them side by side.
  renderer.setRenderTarget(fx.composer.readBuffer);
  for (const m of parts.inks) m.visible = true; // the build's ink too: it only shows after the key's flight
  await renderer.compileAsync(scene, camera);
  for (const m of parts.inks) m.visible = false;
  renderer.setRenderTarget(null);
  // Is it worth showing here? Three frames nobody sees, small ones, of the door standing lit.
  const gl = renderer.getContext(),
    px = new Uint8Array(4),
    full = renderer.getPixelRatio();
  renderer.setPixelRatio(0.3);
  resize();
  const frame = () => {
    const t = performance.now();
    draw(POSTER_T);
    gl.readPixels(
      gl.drawingBufferWidth >> 1,
      Math.round(gl.drawingBufferHeight * 0.69),
      1,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      px,
    );
    return performance.now() - t;
  };
  frame();
  const cost = Math.min(frame(), frame());
  renderer.setPixelRatio(full);
  resize();
  if (POSTER) {
    draw(POSTER_T);
    window.hlStill.drawn = true;
    return new Promise(() => {}); // the page goes no further
  }
  if (!forced()) {
    if (px[0] < 40) throw new Error('door: nothing is drawn here');
    if (cost > 60) throw new Error(`door: too slow here (${Math.round(cost)} ms for a small frame)`);
  }
  draw(POSTER_T);
  const clock = () => POSTER_T + (performance.now() / 1000 - story.t0); // the scene's own time
  // the picture leans with the pointer; on a touch screen, with a finger dragged across it, and settles back when it
  // lifts
  const onMove = (e) => view.aim.set((e.clientX / view.w - 0.5) * 2, -(e.clientY / view.h - 0.5) * 2);
  const onUp = (e) => {
    if (e.pointerType === 'touch') view.aim.set(0, 0);
  };
  const heard = [
    ['resize', resize],
    ['pointermove', onMove],
    ['pointerup', onUp],
    ['pointercancel', onUp],
  ];
  // The graphics card's pace, not the screen's: a frame is drawn only once the card has finished the one before (a
  // fence after each frame, looked at without waiting for it).
  const due = pacer();
  let raf = 0,
    fence = null,
    drawn = 0,
    since = 0,
    began = 0,
    pr = renderer.getPixelRatio(),
    held = false;
  const loop = (ms) => {
    raf = requestAnimationFrame(loop);
    if (document.hidden) {
      since = 0;
      return;
    }
    if (fence) {
      if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return;
      gl.deleteSync(fence);
      fence = null;
    }
    if (!due(ms, 60)) return;
    draw(clock());
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!began) began = ms;
    if (!since || ms - began < 1500) {
      since = ms;
      drawn = 0;
      return;
    }
    drawn++;
    if (ms - since > 1500) {
      if (story.yes < 0 && !story.build && (drawn * 1000) / (ms - since) < 40 && pr > 0.8) {
        pr = Math.max(0.75, pr * 0.82);
        renderer.setPixelRatio(pr);
        resize();
      }
      since = ms;
      drawn = 0;
    }
  };
  return {
    /** its renderer, for the key's flight drawn before the door comes alive: scenes/door/shatter.js */
    renderer,
    /** Comes alive: from the poster's own moment, framed and lit as it is. */
    run(o = {}) {
      cut = !!o.cut;
      story.t0 = performance.now() / 1000;
      resize();
      draw(clock());
      for (const [ev, fn] of heard) if (o.lean !== false || ev === 'resize') addEventListener(ev, fn);
      held = !!o.hold;
      if (!held) raf = requestAnimationFrame(loop);
    },
    /** The key's flight, from the press: the camera's one way in (flight), the picture breaking over the scene
     *  (o.overlay, scenes/door/shatter.js, its first frame now: box, the canvas on the screen; shown, the key's
     *  picture), a beat of black. */
    build(o = {}) {
      cut = true;
      story.t0 = performance.now() / 1000;
      story.build = { t0: POSTER_T };
      const done = new Promise((res) => {
        story.built = res;
      });
      LIGHT.extent.value = 1;
      resize();
      if (o.overlay) {
        story.overlay = o.overlay;
        o.overlay.start(o.box, o.shown);
      }
      draw(clock());
      for (const [ev, fn] of heard) if (ev === 'resize') addEventListener(ev, fn);
      held = false;
      raf = requestAnimationFrame(loop);
      return done;
    },
    get buildZoom() {
      return flightK() / SLOW;
    },
    /** "Yes": resolves once the picture has gone and the page is all there is. */
    open(o = {}) {
      canvas.style.transition = 'none';
      if (o.drift || o.shown) {
        const d = o.drift || {},
          v = view.v,
          s = stand(v.hero.yb, v.hero.yt, v.fov);
        const hh = 2 * s.d * Math.tan(THREE.MathUtils.degToRad(v.fov) / 2); // the frame's height on the door, metres
        const late = story.build ? Math.max(0, clock() - story.build.t0 - B.end * SLOW) : 0;
        story.drift = {
          t0: clock() - (o.lag || late),
          vx: -(d.x || 0) * hh * camera.aspect,
          vy: (d.y || 0) * hh,
          zoom: d.zoom || 0,
          zf: o.scale || 1,
          shown: o.shown || null,
        };
      }
      if (held) {
        held = false;
        raf = requestAnimationFrame(loop);
      }
      return new Promise((done) => {
        story.done = done;
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            story.yes = clock();
          }),
        );
      });
    },
    stop() {
      cancelAnimationFrame(raf);
      if (story.overlay) {
        story.overlay.dispose();
        story.overlay = null;
      }
      for (const [ev, fn] of heard) removeEventListener(ev, fn);
      try {
        if (fence) gl.deleteSync(fence);
        renderer.dispose();
        renderer.forceContextLoss();
      } catch {
        /* the graphics card has let it go already */
      }
      letGo();
      canvas.remove();
    },
  };
}
/** The scene, built and warm (scene.d.ts). */
export const ready = start();
