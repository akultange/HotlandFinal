// The 18+ door as a place (AgeGate.astro loads this where a graphics card can draw it).
// Two concrete slabs thirteen metres tall set back in a wall, the club's sign burning in the joint between them, the
// name across them in steel, the club's flower standing either side, haze, a wet floor.
// The visitor first sees a picture of all this: a poster (tools/door3d/posters.mjs renders them from this scene, one
// per shape of window, ./frames.js; AgeGate.astro shows the right one at once, and the first time strikes the light on
// it). The scene takes the poster's place unseen once it is ready: framed as the poster is shown, lit as it is, at the
// same moment of its own time. Then it lives: the haze drifts, dust turns in the light, the light in the joint breathes
// as a lit room's lamps do, the picture leans with the pointer. Nothing passes behind the joint and the light never
// cuts out: it holds (see breath).
// "Yes" (open): the light surges in the joint, the slabs come loose and slide into the wall, and the club is behind
// them: the page itself, which is drawn behind this canvas and shows through the doorway (the doorway is a hole in the
// picture). At first it is hidden by the light pouring out; the light clears from the middle as we go in, and we go
// through. A little over a second. (The page begins at the answer, before the door moves: AgeGate.astro.)
// The pictures in ./assets are made by tools/door3d (textures.py: the concrete, the floor, the haze; raster.mjs: the
// club's sign from its own artwork).
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LOGO, FLOWER } from '../data/wordmark';
import { FRAMES, frameFor } from './frames.js';
import { bitmap } from '../scripts/bitmap';
import { pacer } from '../scripts/pace';
import slabC from './assets/slab-c.webp?url';
import slabN from './assets/slab-n.webp?url';
import slabO from './assets/slab-o.webp?url';
import wallC from './assets/wall-c.webp?url';
import wallN from './assets/wall-n.webp?url';
import wallO from './assets/wall-o.webp?url';
import floorM from './assets/floor-m.webp?url';
// (a phone's copies, half the width: tools/textures/phone.mjs)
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
const SLAB_W = 3.7, SLAB_H = 13, SLAB_D = 0.9, GAP = 0.07, RECESS = 0.5, TRAVEL = 2.95, GROUND = -0.17;
const LAND_Z = 1.9;                              // where the threshold's one step ends and the wet floor begins
const K = 3.36 / LOGO.landWidth;                 // metres per unit of the logo's outlines: LAND is 3.36 m long
const CAP = 705 * K;                             // a capital's height
const U = CAP / 47.4;                            // one unit of the club's logo artwork (a capital is 47.4 of them)
const INSIDE = -2.4;                             // how far behind the door's face the doorway's light (and the page) stands
const THROUGH = -0.6;                            // where going in ends: inside the doorway, the page filling the view
const RED = new THREE.Color(1.0, 0.05, 0.026); // (the club's deeper glow, 2026-12-15: warm, no pink; it was 1, .07, .11)
// The ground before the door (2026-12-09, Luka, of the floor under the question: "below it it's too dark, maybe
// brighten it with the red line's reflections", and on a computer "the middle is bright but left and right too dark";
// "don't make it so bright the text and buttons get hard to read"). The joint's red now lies on the ground as a lamp
// some metres wide would lay it: WASH, on the wet floor (its stone, its grain, less on its puddles) and on the landing
// (LAND_K of it); the floor mirrors more of the lit door where it is seen from above (MIRROR, at the foot of the
// picture, was 0.07); a lamp low over the threshold (SILL) lights the step under the joint; and the picture's
// vignette lies lighter on the ground than on the wall. The door itself is lit as it was.
const WASH = 0.07, MIRROR = 0.2, LAND_K = 0.8, SILL = 4;
const PLINTH_FLOOR = 0.4;                         // the plinths' line of red on the floor round their feet
// The scene's own clock starts here when it comes alive: the posters are drawn at this moment of it, so its first
// frame is theirs (the haze, the dust where they were).
const POSTER_T = 12;

const canvas = document.getElementById('d3-scene'), gate = canvas.parentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t, p = 2.4) => Math.pow(clamp(t), p);
const easeOut = (t, p = 3) => 1 - Math.pow(1 - clamp(t), p);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const small = Math.min(innerWidth, innerHeight) < 600;
// (a phone held upright, the door's poster for one included: the planters' feet, below)
const UPRIGHT = small && innerHeight > innerWidth;
const Q = new URLSearchParams(location.search);
// ?d3poster=lit|dark: one still frame of the door, kept on the canvas to be read back (tools/door3d/posters.mjs)
const POSTER = Q.get('d3poster');
// (for looking at it in a browser without a graphics card: ?msaa=0&refl=512 make each frame cheaper)
// (at an iPhone 14's 1.75x the door held 186 MB of graphics memory before its question was answered. Now only the
// door itself is multisampled (post(), SceneTo), as much as before, and on a phone the wet floor's rippled reflection
// is not, the lamp's shadow is 512 and the concrete is decoded at the size a phone shows it: the same picture, the
// letters' edges included. 2026-12-10, Luka: "if we bring back 3d loader how much more memory will it take?".
// ?msaa=, ?reflmsaa= and ?shadow= still set them)
const num = (k, d) => (Q.has(k) && Q.get(k) !== '' && !isNaN(+Q.get(k)) ? +Q.get(k) : d);
// (the posters, drawn by tools/door3d/posters.mjs at small sizes too, are drawn as before)
const phone = small && !POSTER;
const MSAA = num('msaa', small ? 2 : 4), REFL = num('refl', small ? 512 : 1024), REFL_MSAA = num('reflmsaa', phone ? 0 : 4);
const SHADOW = num('shadow', phone ? 512 : small ? 1024 : 2048), SLAB_PX = phone ? 384 : 0, ROOM_PX = phone ? 512 : 0;
// (alpha: where the picture is clear, the page behind the canvas shows: the doorway, once the door is open)
// (no depth buffer on the canvas itself: the door is drawn into the effects' buffers, which have their own)
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('msaa') || !!POSTER });
renderer.setPixelRatio(Q.has('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, small ? 1.75 : 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
const FOGC = new THREE.Color(0x020203);
const scene = new THREE.Scene();
scene.background = FOGC.clone();
scene.fog = new THREE.FogExp2(FOGC.getHex(), 0.019);
const camera = new THREE.PerspectiveCamera(34, 1, 0.3, 190);
camera.layers.enable(1);                           // (the drawing on a phone: seen, not mirrored, inkMesh)

// Light added to the picture adds colour only. The picture's alpha says where the page shows through, and light in
// the air in front of the doorway must not cover the page: it lies over it.
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };

// ---------- pictures ----------
// (decoded off the page's thread where the browser can (scripts/bitmap.ts), as the 3D rooms' are, and on a phone no
// wider than `width`: at a phone's distance the graphics card was reading the full-size maps' smaller copies anyway)
const loader = new THREE.TextureLoader();
const sources = [];
const tex = async (url, { srgb = false, repeat = false, width = 0 } = {}) => {
  const bm = await bitmap(url, { data: !srgb, width });
  let t;
  if (bm) { t = new THREE.Texture(bm); t.flipY = false; t.needsUpdate = true; }
  else t = await loader.loadAsync(url);
  const im = t.image;
  if (width && im && im.width > width) {
    const c = document.createElement('canvas');
    c.width = width; c.height = Math.round((im.height * width) / im.width);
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
// (once the door has opened, its pictures are let go with it, the decoded copies too: the module stays loaded for the
// visit, and with it every picture it still pointed at)
const letGo = () => {
  for (const t of sources) {
    const im = t.image;
    try { if (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) im.close(); else if (im && 'src' in im) im.src = ''; } catch { /* already gone */ }
    t.dispose();
  }
  sources.length = 0;
};

// ---------- small helpers for geometry ----------
/** A box given by its corners, its texture laid on by the metre (tile: the texture's size in metres). */
/** A geometry's texture coordinates set from its positions, face by face, so a texture lies on it at the world's scale
 *  (`tile` metres to one repeat) as on the walls. */
function worldUV(g, tile = [4.932, 5.2]) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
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
  const data = svgLoader.parse(`<svg xmlns="http://www.w3.org/2000/svg">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}
/** An extruded outline set upright: SVG's y runs down, the world's up, so the solid is mirrored and its faces turned back. */
function upright(geo, k) {
  geo.scale(k, -k, k);
  const flip = (attr) => { if (!attr) return; const a = attr.array, s = attr.itemSize; for (let i = 0; i < a.length; i += 3 * s) for (let j = 0; j < s; j++) { const t = a[i + s + j]; a[i + s + j] = a[i + 2 * s + j]; a[i + 2 * s + j] = t; } attr.needsUpdate = true; };
  if (geo.index) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } } else ['position', 'normal', 'uv'].forEach((n) => flip(geo.attributes[n]));
  geo.computeVertexNormals();
  // (a triangle with no area has no normal, and a normal of no length becomes an invalid number in the shader)
  const nm = geo.attributes.normal;
  for (let i = 0; i < nm.count; i++) if (!(Math.hypot(nm.getX(i), nm.getY(i), nm.getZ(i)) > 0.5)) nm.setXYZ(i, 0, 0, 1);
  return geo;
}
const QUAD_VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// ---------- the look of the light in the joint, shared by everything that shows it ----------
const LIGHT = { power: { value: 0 }, glow: { value: 0 }, extent: { value: 1 }, open: { value: 0 }, time: { value: 0 }, gap: { value: GAP }, foot: { value: 0.33 } };
const SQ = 'float sq(float v) { return v * v; }';

// ---------- the key's flight, one shot from the press to the doorway (the art director's concept, 2026-12-20: «2.
// Расщепление», her picture split into fragments, then «3. Бетонная стена с дверью — в черноте постепенно возводится
// наша бетонная стена с дверью, как при формировании мира в компьютерной игре; стилистика — рисованный комикс. Дверь
// открывается, камера движется внутрь», all of it one continuous movement of the camera; Luka the same evening: "one
// continuos mmovement of camera ... we stop few times", "i dont want this gallaxy", "more like asssasins creed, more
// detailed drawiing and more complex", and "we need middle red to apear and from middle it goes to reality ... u must
// have reveal from middle red line"). The camera starts moving with the press and never stops: through the picture as
// it breaks like a pane of glass (door3d/shatter.js, drawn over this scene), on through a beat of black, and the world
// is built in it as a comic's ink drawing, from the ground up (2026-12-21, Luka: "after that crash i think first frame
// must be darkness ... and that new computer/virtual/game like world must start from bottom, i mean ground must gets
// drawn and it must go to gates ... from bottom to top like its creating and syncing"): a line of light sweeps the
// ground from under the screen to the wall's foot, the ground's grid printed under it, and climbs the wall and the door
// to the top, everything at its height drawn as it passes (layout lines shooting out sideways, the outlines, every
// panel of the cast, its holes and pits, the hatching, the name in depth, fragments flying in to lock onto the wall),
// the finer marks a moment behind it; the real door then closes in from the screen's edges onto the red line, the
// joint's light struck as the two sides meet, and the door opens from that same line as the camera goes on in (open,
// drift).
// B: the moments, in seconds from the press (played SLOW times slower, below). crash: the picture breaking, black by
// its end (shatter.js END); ground: the line of light sweeping the ground from the screen's foot to the wall's;
// wall: climbing from the wall's foot to the top of the drawing (WALL_TOP), each stroke drawn as it reaches it (FRONT,
// INK_VS front()); reveal: the real door closing in from the screen's edges onto the red line, from both sides
// (BUILD.front: how far from the joint the door is still a drawing; BUILD.floor, the same for the ground, measured
// from the joint's foot), so that the next move, the door opening from that line, is the answer to it (2026-12-21,
// Luka: "reveal must start from edges to center where gates meet ... now it start from gates to edges ... feels like
// duplicate move"); light: the joint's own light struck as the two sides meet; end: the camera at its stand, still
// coming in at FLIGHT of its distance a second, and the door opens.
const B = { crash: [0, 0.6], ground: [0.54, 0.92], wall: [0.92, 1.58], reveal: [1.62, 2.24], light: [2.16, 2.42], end: 2.48 };
const WALL_TOP = 19.2;                             // the top of the drawing (the wall's panels run up to 19 m)
// (the front climbs to the top the camera sees as it sets out, if that is lower: none of its time spent off the screen)
// the camera's way (flight, below): from rest, up to its pace over FLIGHT_RAMP seconds, then on at that pace to its stand
// by B.end, and on into the opening at the same pace (FLIGHT x its distance a second)
const FLIGHT = 0.6, FLIGHT_RAMP = 0.42;
// (on a screen held upright the camera's stand is far back, so the tall picture holds the door, and coming in from
// twice that the door stood small at the top of the screen over a black floor: there it comes in from nearer and
// slower, FLIGHT_UP, and while it comes it looks up at the door's middle, LOOK_UP metres, settling on its own aim by
// the stand. 2026-12-21, Luka: "loader on phone sucks")
const FLIGHT_UP = 0.21, LOOK_UP = 6.0;
const tall = () => smooth(1.05, 0.62, camera.aspect);              // (0 wide, 1 a phone held upright)
const flightK = () => mix(FLIGHT, FLIGHT_UP, tall());
// (and all of it, from the press to the door opening, played SLOW times slower than its moments are written: B, the
// flight, the picture breaking, every stroke. 2026-12-21, Luka: "make everything slower its too fast to proceed and we
// have cool part there that user cant realise that fast". The opening itself keeps its own pace, carrying the
// flight's on)
const SLOW = 1.8;
export const T_PASS = 0.6;                         // (when the camera goes through the picture's plane: black by then)
const BUILD = { front: { value: -1 }, band: { value: 0 }, floor: { value: -1 } };
const INK = { ink: { value: 0 }, fade: { value: 1 }, red: { value: 1 }, px: { value: 1 }, w: { value: 1 }, res: { value: new THREE.Vector2(1, 1) } };
// The build's front, the line of light the world is drawn under (update sets it once the ground's start is known, from
// where the screen's foot meets the ground): scan x, when it sets out over the ground; y, the ground's near edge there
// (z, metres); z, when it reaches the wall's foot (the wall's start); w, the wall's foot (y); speed x, over the ground
// (metres a second, towards the wall); y, up the wall. Nothing is drawn while x is far off (the black after the crash).
// ground: the ground swept evenly on the screen, not evenly in metres (seen low, its far half is a few pixels): by the
// angle a point of it is seen at from where the camera stood as the front set out (x: its z, y: its height over the
// ground), from z, the angle at the screen's foot, to w, the angle at the wall's foot.
const FRONT = { scan: { value: new THREE.Vector4(1e4, 0, 1e4, GROUND) }, speed: { value: new THREE.Vector2(1, 1) }, ground: { value: new THREE.Vector4(30, 1.3, 0.3, 0.05) } };
const groundAngle = (z) => Math.atan(FRONT.ground.value.y / Math.max(FRONT.ground.value.x - z, 0.01));
// the front as it is seen: a line of light across the whole width where it is (a, b, world), made of pixels, as the
// screen's own: a row of them burning white-hot to red along the line, and behind it, where the world has just been
// printed, a trail of red pixels flickering out on a faint mesh, all in a soft red haze; as big on the screen whatever
// its distance (2026-12-21, Luka of the smooth line, with a reference of a figure dissolving into a glowing grid of
// pixels: "try making it pixelated/ pixels +- like in this reference but in our colors"). k, how much of it shows;
// cell, the pixels' size (device pixels, resize)
const SCAN = { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, k: { value: 0 }, cell: { value: 8 } };
function scanLine() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]), 2));
  g.setIndex([0, 1, 3, 0, 3, 2]);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uA: SCAN.a, uB: SCAN.b, uK: SCAN.k, uCell: SCAN.cell, uT: INK.ink, uPx: INK.px, uW: INK.w, uRes: INK.res },
    vertexShader: /* glsl */`
      attribute vec2 aQ;
      uniform vec3 uA, uB; uniform float uPx, uW; uniform vec2 uRes;
      varying float vD; varying vec2 vN;
      void main() {
        vec4 ca = projectionMatrix * viewMatrix * vec4(uA, 1.0), cb = projectionMatrix * viewMatrix * vec4(uB, 1.0);
        const float E = 0.05;
        if (ca.w < E && cb.w < E) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vD = 0.0; vN = vec2(0.0, 1.0); return; }
        if (ca.w < E) ca = mix(ca, cb, (E - ca.w) / (cb.w - ca.w));
        if (cb.w < E) cb = mix(cb, ca, (E - cb.w) / (ca.w - cb.w));
        vec2 dir = (cb.xy / cb.w - ca.xy / ca.w) * uRes;
        float len = length(dir);
        dir = len > 1e-4 ? dir / len : vec2(1.0, 0.0);
        vec4 c = aQ.x < 0.5 ? ca : cb;
        // (the band: a little ahead of the line, the way it is going, up the screen; its trail behind it)
        float d = (aQ.y > 0.0 ? 20.0 : -78.0) * uW * uPx;
        vN = vec2(-dir.y, dir.x);
        c.xy += vN * (2.0 * d / uRes) * c.w;
        gl_Position = c; vD = d;
      }`,
    fragmentShader: /* glsl */`
      uniform float uK, uCell, uT, uPx, uW; varying float vD; varying vec2 vN;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        // the screen's pixels, big: which one this is, and where in it
        vec2 g = gl_FragCoord.xy / uCell, id = floor(g), f = fract(g) - 0.5;
        // how far its middle is from the line, in pixels (ahead, more than 0; behind, less); the line's edge ragged,
        // each column of pixels a little ahead or behind, changing as it goes, as the reference's burning edge is
        float dn = (vD + dot((id + 0.5) * uCell - gl_FragCoord.xy, vN)) / uCell;
        float col0 = hash(vec2(id.x * 0.73, floor(uT * 14.0 + hash(vec2(id.x, 3.1)) * 2.0)));
        dn -= (col0 - 0.5) * 1.7;
        // (each pixel flickering at its own moments)
        float tick = floor(uT * 26.0 + hash(id + 7.13) * 4.0);
        float fl = hash(id + vec2(tick * 0.618, tick * 0.371));
        // the line: a row of pixels all lit, white-hot at their middles; behind it a thick band of them flickering,
        // thinning out into the trail; a few ahead
        float core = exp(-dn * dn * 1.1);
        float spray = dn < 0.0 ? exp(dn / 4.5) : exp(-dn / 0.6);
        float lit = step(fl, min(1.0, spray * 1.15)) * (1.0 - core);
        float sq = 1.0 - smoothstep(0.3, 0.44, max(abs(f.x), abs(f.y)));      // (the pixel, a dark gap round it)
        float pt = exp(-dot(f, f) * 16.0);                                       // (its hot middle)
        vec3 red = vec3(1.0, 0.07, 0.035), hot = vec3(1.0, 0.92, 0.86);
        float e = core * (0.9 + 0.8 * fl) + lit * spray * (0.3 + 0.8 * fl);
        vec3 col = mix(red, hot, clamp(core * 0.55 * fl, 0.0, 1.0)) * sq * e + hot * pt * (core * (0.6 + 0.6 * fl) + lit * spray * fl * 0.5);
        // the mesh they sit on, faint, along the trail
        col += red * smoothstep(0.42, 0.5, max(abs(f.x), abs(f.y))) * exp(min(dn, 0.0) / 2.6) * step(dn, 0.8) * 0.16;
        // and the line's own glow, soft
        float s = vD / (9.0 * uW * uPx);
        col += red * (exp(-s * s * 0.9) * 0.32 + exp(-s * s * 0.2) * 0.07);
        gl_FragColor = vec4(col * uK, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
  }));
  m.frustumCulled = false; m.renderOrder = 10; m.visible = false;
  return m;
}
// a line of ink, drawn as it goes: a quad along each stroke, as wide on the screen as its pen (pixels), drawn from its
// end the build's front reaches first, as the front passes along it (a level stroke runs out at once, from its first
// end), gone where the real door has come. Kinds: 0 a brush stroke (tapered, hatching and the cast's marks), 1 the
// ground's red grid, 2 the joint's red line, 3 a layout line (thin, its point bright, running out fast), 4 an outline
// (the pen's full width end to end), 5 a brush stroke on the ground. aD.x: how long after the front reaches it the
// stroke starts (the builder's order: the outlines at the front, the joints, then the marks and the hatching behind
// it); aK.y: the stroke's own random, for its flicker as it is drawn. A fragment flying in (SHARD) lands as the front
// passes the middle of its panel (aD.x: that height), aD.y after it sets out.
const INK_VS = /* glsl */`
  attribute vec3 aB; attribute vec2 aQ, aK; attribute vec4 aD;
  uniform float uInk, uPx, uW; uniform vec2 uRes; uniform vec4 uScan, uGround; uniform vec2 uSpeed;
  varying float vS, vA, vTip, vKind, vL, vP, vSeed, vT0, vDt; varying vec3 vW;
  #ifdef SHARD
  attribute vec3 aOff;
  varying float vFly;
  #endif
  // when the front reaches a point (world): the ground from its near edge to the wall's foot, then the wall and what
  // stands on it from its foot up; the door's reflections in the wet ground downwards, as the wall rises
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
    // (a level stroke runs out quickly from its first end: a layout line's bright point shooting out sideways, the
    // ground's grid printed across under the front; the rest at a pen's pace at least)
    float run = aK.x > 2.5 && aK.x < 3.5 ? 240.0 : (aK.x > 0.5 && aK.x < 1.5 ? 320.0 : 110.0);
    float t0 = min(ta, tb) + min(aD.x, 0.36) * 0.12, dt = max(max(abs(tb - ta), length(Bw - A) / run), 0.012);
    float p = clamp((uInk - t0) / dt, 0.0, 1.0);
    vec3 off = vec3(0.0);
    vec3 s0 = tb < ta ? aB : position, s1 = tb < ta ? position : aB;
    vT0 = t0; vDt = dt;
    #endif
    vec4 wa = modelMatrix * vec4(s0 + off, 1.0), wb = modelMatrix * vec4(mix(s0, s1, p) + off, 1.0);
    vec4 ca = projectionMatrix * viewMatrix * wa, cb = projectionMatrix * viewMatrix * wb;
    // (an end behind the lens is brought to it)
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
const INK_FS = /* glsl */`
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
    // (hot where the front has just passed, cooling behind it: the line of light printing the world as it goes)
    float here = vT0 + vDt * vL * vP;
    col *= 1.0 + (vKind > 0.5 && vKind < 1.5 ? 3.5 : 1.6) * exp(-max(uInk - here, 0.0) * 15.0);
    #endif
    #ifdef SHARD
    // (in flight: coming up out of nothing; arrived: a flash, and gone into the drawing)
    a *= smoothstep(-0.5, -0.32, vFly) * (1.0 - smoothstep(0.0, 0.16, vFly));
    col *= 1.0 + 2.5 * exp(-abs(vFly) * 22.0);
    #endif
    // gone where the real door has come (further from the joint than the front), just ahead of it; on the ground, as
    // the ground comes (from the joint's foot); the red line on its own, as the joint's light takes its place
    bool ground = (vKind > 0.5 && vKind < 1.5) || vKind > 4.5;
    float far = ground ? length(vec2(vW.x, max(vW.z - ${LAND_Z.toFixed(2)}, 0.0) * 0.8)) : abs(vW.x), lim = ground ? uFloor : uFront;
    float gone = vKind > 1.5 && vKind < 2.5 ? uRed : 1.0 - smoothstep(lim - 0.3, lim + 0.04, far);
    gl_FragColor = vec4(col * a * gone * uFade, 1.0);
  }`;
const inkUniforms = () => ({ uInk: INK.ink, uFade: INK.fade, uRed: INK.red, uPx: INK.px, uW: INK.w, uRes: INK.res, uFront: BUILD.front, uFloor: BUILD.floor, uScan: FRONT.scan, uSpeed: FRONT.speed, uGround: FRONT.ground,
  uInkCol: { value: new THREE.Color(0.93, 0.9, 0.85) }, uGridCol: { value: new THREE.Color(1.0, 0.1, 0.06) }, uRedCol: { value: new THREE.Color(1.0, 0.06, 0.03).multiplyScalar(2.4) } });
const INK_MAT = new THREE.ShaderMaterial({ uniforms: inkUniforms(), vertexShader: INK_VS, fragmentShader: INK_FS,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
const SHARD_MAT = new THREE.ShaderMaterial({ uniforms: inkUniforms(), vertexShader: INK_VS, fragmentShader: INK_FS, defines: { SHARD: 1 },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
/** Strokes ({ a, b, t0, dt, w, k, kind, off }: from a to b, w pixels wide, k bright, drawn as the build's front passes
 *  along them, t0 seconds behind it (INK_VS); a fragment's off: where it flies in from, t0 the height of its panel's
 *  middle, landing as the front passes it, dt seconds after it sets out) as one mesh. */
function inkMesh(list, shard = false) {
  const n = list.length, A = new Float32Array(n * 12), Bb = new Float32Array(n * 12), Qa = new Float32Array(n * 8), D = new Float32Array(n * 16), Ka = new Float32Array(n * 8);
  const O = shard ? new Float32Array(n * 12) : null;
  const idx = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6);
  list.forEach((st, i) => {
    const seed = st.seed ?? hash(i * 0.37 + 0.11);
    for (let k = 0; k < 4; k++) {
      const o = i * 4 + k;
      A.set(st.a, o * 3); Bb.set(st.b, o * 3);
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
  m.frustumCulled = false; m.renderOrder = 9; m.visible = false;
  // (on a phone the drawing is not in the wet ground's mirror: the mirror's camera sees layer 0 only, Reflector)
  if (small) m.layers.set(1);
  return m;
}
/** A material made only further from the joint than the front (BUILD.front, closing in on it from both sides), its
 *  edge lit in the joint's red as it comes, whatever else it already does. */
function built(mat) {
  const own = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  mat.onBeforeCompile = (sh, r) => {
    if (own) own.call(mat, sh, r);
    sh.uniforms.uFront = BUILD.front; sh.uniforms.uBand = BUILD.band;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBw;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvBw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBw; uniform float uFront, uBand;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (abs(vBw.x) < uFront) discard;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float inside = max(abs(vBw.x) - uFront, 0.0); totalEmissiveRadiance += vec3(1.0, 0.07, 0.035) * uBand * (4.0 * exp(-inside / 0.03) + 0.1 * exp(-inside / 0.3)); }');
  };
  mat.customProgramCacheKey = () => 'built3|' + (own ? own.toString() : '');
}
const PROFILE = /* glsl */`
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
    tex(phone ? slabCp : slabC, { srgb: true, width: SLAB_PX }), tex(phone ? slabNp : slabN, { width: SLAB_PX }), tex(phone ? slabOp : slabO, { width: SLAB_PX }),
    tex(phone ? wallCp : wallC, { srgb: true, repeat: true, width: ROOM_PX }), tex(phone ? wallNp : wallN, { repeat: true, width: ROOM_PX }), tex(phone ? wallOp : wallO, { repeat: true, width: ROOM_PX }),
    tex(phone ? floorMp : floorM, { repeat: true, width: ROOM_PX }), tex(floorR, { repeat: true }), tex(hazeT, { repeat: true }), tex(signT, { srgb: true }),
  ]);

  // ---- what polished things reflect: a dark room, a soft pale wall behind us, one cool lamp high on the left
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x010102);
  const glow = (color, power, pos, size) => { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) })); m.position.set(...pos); envScene.add(m); };
  glow(0xaab8d8, 0.62, [0, 3, 13], 8);
  glow(0xa9c2ff, 9, [-9, 9, 6], 2.6);
  glow(0xff2410, 5, [0, 1, -7], 1.5);
  const env = pm.fromScene(envScene, 0.04).texture;
  pm.dispose();

  // ---- concrete, steel, black stone
  // (the concrete is black, cast black and lit as black stone is lit: Gio, 2026-12-05, "almost black concrete, not a
  // grey one, it feels more premium", then "darker more, black concrete like this", the art director's graphite
  // basalt. Black is not a darker grey: the basalt is black in its hollows and graphite where the light catches it.
  // So the cast's colour is taken down to DARK of itself, nearly nothing (it was 0.2 that morning, and read as a dark
  // maroon veil); its relief is twice as deep as it was (the normals at 3.4 and 3.0, from 1.7 and 1.5); and it has a
  // little sheen (roughness at 0.72 of the cast's own), so where the lamp falls the grain shows as graphite and the
  // pores and joints as black, and the slab's own colour hardly counts at all. The red of the joint and the steel are
  // as they were. ?d3k= tries another DARK.)
  const DARK = Q.has('d3k') ? +Q.get('d3k') : 0.06;
  const concrete = (map, normalMap, orm, ns = 3.4) => new THREE.MeshStandardMaterial({ map, normalMap, aoMap: orm, roughnessMap: orm, roughness: 0.72, metalness: 0, normalScale: new THREE.Vector2(ns, ns), color: new THREE.Color().setScalar(DARK), envMap: env, envMapIntensity: 0.2 });
  const slabMatL = concrete(sc, sn, so);
  const turned = (t) => { const c = t.clone(); c.center.set(0.5, 0.5); c.rotation = Math.PI; c.needsUpdate = true; return c; };
  const slabMatR = concrete(turned(sc), turned(sn), turned(so), -3.4);       // the same cast, turned end for end
  const wallMat = concrete(wc, wn, wo, 3.0);
  wallMat.color.set(0xd2d4d8).multiplyScalar(DARK);
  // the landing before the door: the wall's concrete, with the joint's red lying on it as it lies on the wet floor
  // beyond (WASH, the floor's own), so the step is not a black band between the lit door and the lit floor
  const landMat = wallMat.clone();
  landMat.onBeforeCompile = (sh) => {
    sh.uniforms.uPower = LIGHT.power;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uPower;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float z = max(vWp.z - 0.5, 0.0); totalEmissiveRadiance += vec3(1.0, 0.05, 0.026) * exp(-abs(vWp.x) / (3.4 + z * 0.5)) * exp(-z * 0.05) * uPower * ${(WASH * LAND_K).toFixed(4)}; }`);
  };
  const steel = new THREE.MeshStandardMaterial({ color: 0xd6d9df, metalness: 1, roughness: 0.34, envMap: env, envMapIntensity: 0 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xb4b7c0, metalness: 1, roughness: 0.4, envMap: env, envMapIntensity: 0 });

  // ---- the two slabs, each with its half of the name
  const door = { L: new THREE.Group(), R: new THREE.Group() };
  const slabGeo = new THREE.BoxGeometry(SLAB_W, SLAB_H, SLAB_D);
  for (const [side, mat] of [['L', slabMatL], ['R', slabMatR]]) {
    const s = side === 'L' ? -1 : 1;
    const slab = new THREE.Mesh(slabGeo, mat);
    slab.position.set(s * (SLAB_W / 2), SLAB_H / 2, -SLAB_D / 2);
    slab.castShadow = slab.receiveShadow = true;
    door[side].add(slab);
    door[side].position.x = s * GAP / 2;
    scene.add(door[side]);
  }
  // the joint's light lying on the concrete either side of it: one unbroken fall of red along the whole height,
  // strongest at the edge, showing the concrete's own grain (a row of lamps would leave a row of pools)
  const GLOW_W = 2.6;
  for (const side of ['L', 'R']) {
    const R = side === 'R';
    const card = new THREE.Mesh(new THREE.PlaneGeometry(GLOW_W, SLAB_H), new THREE.ShaderMaterial({
      uniforms: { uPower: LIGHT.glow, uExtent: LIGHT.extent, uFoot: LIGHT.foot, uMap: { value: sc }, uFront: BUILD.front },
      vertexShader: QUAD_VS,
      fragmentShader: /* glsl */`
        uniform float uPower, uExtent, uFront; uniform sampler2D uMap; varying vec2 vUv;
        ${PROFILE}
        void main() {
          float d = ${R ? 'vUv.x' : '(1.0 - vUv.x)'} * ${GLOW_W.toFixed(2)};                 // metres from the joint
          if (d < uFront) discard;                                       // (only on concrete that is there)
          // (the glare at the edge as it was; what the stone gives back further out is less, as the stone is darker:
          // black concrete, the red keeping close to the joint rather than washing the whole door)
          // (2026-12-15, the club's deeper glow: the light held closer still and the stone further out left dark, so the red
          // reads deep and not washed over the door: the middle fall .36 → .2 over .5 m, the far one .085 → .03)
          float g = (0.85 * exp(-d / 0.16) + ${Math.sqrt(DARK).toFixed(3)} * (0.2 * exp(-d / 0.5) + 0.03 * exp(-d / 1.7))) * smoothstep(${GLOW_W.toFixed(2)}, ${(GLOW_W * 0.6).toFixed(2)}, d);
          float y = vUv.y, j = jointAt(y) * jointLit(y, uExtent);
          float grain = texture2D(uMap, vec2(1.0 - d / ${SLAB_W.toFixed(2)}, ${R ? '1.0 - y' : 'y'})).r;
          gl_FragColor = vec4(vec3(1.0, 0.032, 0.016) * g * j * (0.35 + 1.5 * grain) * uPower, 1.0);
        }`,
      ...ADD, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }));
    card.position.set((R ? 1 : -1) * GLOW_W / 2, SLAB_H / 2, 0.004);
    card.renderOrder = 1;
    door[side].add(card);
  }
  // the name: thin steel capitals standing off the concrete, HOT on the left slab, LAND on the right. The joint runs
  // hard against the L, as the sign does in the club's logo, and the T keeps the logo's own distance from it.
  const extrude = { depth: 96, bevelEnabled: true, bevelThickness: 10, bevelSize: 8, bevelOffset: -8, bevelSegments: 2, curveSegments: 10 };
  const lettering = (paths, x0) => {
    const m = new THREE.Mesh(upright(new THREE.ExtrudeGeometry(shapes(paths), extrude), K), steel);
    m.position.set(x0, 0, 0.04);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const EDGE = 0.014;                                        // the L's distance from its slab's edge
  const names = [lettering(LOGO.land, EDGE), lettering(LOGO.hot, EDGE - (LOGO.gap + LOGO.hotWidth) * K)];
  door.R.add(names[0]); door.L.add(names[1]);

  // ---- the wall the door is set back into, the landing in front of it and its steps
  const X = SLAB_W + GAP / 2;
  scene.add(block(-80, -X, GROUND - 0.4, 50, -1.3, RECESS, wallMat));
  scene.add(block(X, 80, GROUND - 0.4, 50, -1.3, RECESS, wallMat));
  scene.add(block(-X, X, SLAB_H, 50, -1.3, RECESS, wallMat));
  scene.add(block(-5.2, 5.2, GROUND - 0.3, 0, INSIDE - 0.1, LAND_Z, landMat));

  // ---- the club's flower, twice: dark steel, taller than two men, on a plinth either side of the door and turned
  // a little towards it, so the joint's light lies on its face. Off since the club's review call of 15 December («на
  // дверях мы убираем два лого по бокам»: they took the eye from the door); FLOWERS brings them back.
  const FLOWERS = false;
  const FLOWER_H = 3.9, PLINTH = 0.8, fk = FLOWER_H / 140.99;
  // (a plate of steel, its edge a fine bevel, and the pair a mirror of each other about the door, as flanking pieces
  // are. 2026-12-09, Luka of the left flower's right leaf: "this is a bug on the loader, go check and fix it". The
  // flower was cut thick, 5 deep with a bevel of 0.9 set back 0.9, so where a leaf turned its edge towards us the
  // plate's side showed as a black band, and the joint's red, caught on the bevel at the back, ran beside the leaf as
  // a loose red line; and the left flower, the same way round as the right, turned that leaf's bend to the joint so
  // the red broke off along it. Cut thinner with a finer bevel, the side all but goes and the red lies on the leaf's
  // own edge; turned about, the left flower meets the light as the right one does, and the red runs unbroken.)
  // (the plinth: a block of the wall's black concrete, its edges eased, floating a finger's breadth over the floor on a
  // shadow gap, a base set in under it, and in the gap a line of the joint's red, as the door's own light runs in its
  // joint: the line lies on the floor round the plinth's foot (the floor's uPl) and lights the plinth's first hand's
  // breadth, evenly along each face. Until 2026-12-09 a plain box of the wall's concrete, which, once the ground before
  // the door was lit, read as a black hole: "now this looks cheap, it's just black ... make it concrete or something
  // that will fit and will look premium")
  const SHADOW_GAP = 0.05;
  // (the plinth's foot lit by the line under it, evenly along each face, fading up its first hand's breadth)
  const plinthMat = wallMat.clone();
  plinthMat.onBeforeCompile = (sh) => {
    sh.uniforms.uPower = LIGHT.power;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uPower;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.05, 0.026) * exp(-max(vWp.y - ${(GROUND + SHADOW_GAP).toFixed(3)}, 0.0) / 0.18) * uPower * 0.2 * (0.6 + 0.8 * diffuseColor.g / max(${(DARK).toFixed(4)}, 0.001));`);
  };
  const plinthGeo = worldUV(new RoundedBoxGeometry(1.2, PLINTH - SHADOW_GAP, 0.8, 4, 0.025));
  const plinthBase = new THREE.BoxGeometry(1.06, SHADOW_GAP, 0.66);
  const gapMat = new THREE.MeshStandardMaterial({ color: 0x030304, roughness: 0.9 });
  // the line of light in the gap, the joint's red: the plinth floats on it, as the door's light runs in its joint
  const lineMat = new THREE.MeshBasicMaterial({ color: RED.clone().multiplyScalar(2.2) });
  // (on an upright phone the planters' foot line is 2 cm, not 8 mm, and they turn 13 degrees to the door, not 24: at a
  // phone's sharpness the 8 mm line came out a pixel or two tall and bent at the planter's front corner, jagged and
  // "not straight" (Luka, the evening of 2026-12-10). A desktop draws it sharp enough as it was, and keeps it. The
  // phone's poster is drawn at an upright phone's size, so it gets the same: tools/door3d/posters.mjs. ?gapline=, ?turn=)
  const LINE_H = num('gapline', UPRIGHT ? 0.02 : 0.008);
  const lineGeo = new THREE.BoxGeometry(1.1, LINE_H, 0.7);
  const lilyGeo = upright(new THREE.ExtrudeGeometry(shapes([FLOWER.d]), { depth: 2, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.45, bevelOffset: -0.45, bevelSegments: 3, curveSegments: 18 }), fk);
  const flowers = (FLOWERS ? [-1, 1] : []).map((s) => {
    const g = new THREE.Group();
    const lily = new THREE.Mesh(lilyGeo, stone);
    lily.position.set(-24 * fk, GROUND + PLINTH + FLOWER_H, -1 * fk);
    if (s < 0) { lily.scale.x = -1; lily.position.x = 24 * fk; }
    lily.castShadow = lily.receiveShadow = true;
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, GROUND + SHADOW_GAP + (PLINTH - SHADOW_GAP) / 2, 0);
    plinth.castShadow = plinth.receiveShadow = true;
    const base = new THREE.Mesh(plinthBase, gapMat);
    base.position.set(0, GROUND + SHADOW_GAP / 2, 0);
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.position.set(0, GROUND + LINE_H / 2, 0);
    g.add(lily, plinth, base, line);
    g.rotation.y = -s * num('turn', UPRIGHT ? 0.22 : 0.42);
    g.userData.side = s;
    scene.add(g);
    return g;
  });

  // ---- the light in the joint: a sheet in the gap itself while the door is shut
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(1, SLAB_H), new THREE.ShaderMaterial({
    uniforms: { uPower: LIGHT.power, uExtent: LIGHT.extent, uFoot: LIGHT.foot, uFade: { value: 1 } },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */`
      uniform float uPower, uExtent, uFade; varying vec2 vUv;
      ${PROFILE}
      void main() {
        float j = jointAt(vUv.y);
        // (the club's new glow, 2026-12-15: a deep red seam with a thin white-hot thread down its middle where it burns
        // hottest, so what blooms round it is red, not orange or peach)
        float across = pow(1.0 - abs(vUv.x * 2.0 - 1.0), 5.0);
        vec3 col = mix(vec3(1.0, 0.035, 0.018), vec3(1.0, 0.62, 0.5), j * j * across) * (0.9 + 2.6 * j * j) * jointLit(vUv.y, uExtent);
        gl_FragColor = vec4(col * uPower, uFade);
      }`,
    transparent: true, depthWrite: false, toneMapped: false, fog: false,
  }));
  slit.position.set(0, SLAB_H / 2, -0.05);
  slit.renderOrder = 2;
  scene.add(slit);

  // ---- behind the door: the doorway is a hole in the picture, and the page shows through it. Until the light in it
  // clears (uClear: from the middle, at eye height, outwards, its edge as ragged as smoke and burning hotter as it
  // thins) it is filled with the light inside, as if through heavy curtains. (Colour times cover, with the cover as
  // the picture's alpha: the picture is composed over the page that way.)
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShaderMaterial({
    uniforms: { uPower: { value: 1 }, uClear: { value: 0 }, uOpen: LIGHT.open, uTime: LIGHT.time, uHaze: { value: hz }, uFront: BUILD.front },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */`
      uniform float uPower, uClear, uOpen, uTime, uFront; uniform sampler2D uHaze; varying vec2 vUv;
      ${SQ}
      void main() {
        float x = (vUv.x - 0.5) * 16.0, y = vUv.y * 16.0;
        if (abs(x) < uFront) discard;                                    // (only behind door that is there)
        float drift = uTime * 0.004 + uOpen * 0.08;                       // (stirred as the door opens)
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
    toneMapped: false, fog: false,
  }));
  hole.position.set(0, 8, INSIDE);
  scene.add(hole);

  // the club's sign itself, its own artwork, as a card of light lying on the concrete where the name is (the steel
  // letters stand in front of it)
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(127.8 * U, 596.58 * U), new THREE.MeshBasicMaterial({ map: sg, ...ADD, toneMapped: false, fog: false }));
  sign.position.set((127.8 / 2 - 58.85) * U, 0, 0.022);
  sign.renderOrder = 5;
  scene.add(sign);

  // ---- the light answering "yes": a flash drawn across the door at the sign, as a lens draws a bright point
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(26, 1.4), new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 } },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */`
      uniform float uOn; varying vec2 vUv;
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0, y = abs(vUv.y - 0.5) * 2.0;
        float thin = exp(-y * y * 420.0), soft = exp(-y * y * 12.0);
        float a = (exp(-x * 3.4) * (thin + 0.07 * soft) + exp(-x * 16.0) * soft * 0.35) * uOn;
        vec3 col = mix(vec3(1.0, 0.05, 0.026), vec3(1.0, 0.74, 0.6), exp(-x * 7.0) * thin);
        gl_FragColor = vec4(col * a * 1.5, 1.0);
      }`,
    ...ADD, toneMapped: false, fog: false,
  }));
  streak.renderOrder = 8;
  streak.visible = false;
  scene.add(streak);

  // ---- the light in the air: sheets fanning out of the joint through the haze, each from its own slab's edge
  const fanN = small ? 22 : 34, fanL = 15;
  const fpos = [], fuv = [], fseed = [], fside = [], fidx = [];
  for (let i = 0; i < fanN; i++) {
    const a = THREE.MathUtils.degToRad(mix(9, 171, (i + 0.5) / fanN)), cx = Math.cos(a), cz = Math.sin(a), b = fpos.length / 3;
    fpos.push(0, 0, 0.02, fanL * cx, 0, 0.02 + fanL * cz, fanL * cx, SLAB_H, 0.02 + fanL * cz, 0, SLAB_H, 0.02);
    fuv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let k = 0; k < 4; k++) { fseed.push(hash(i * 3.7 + 1)); fside.push(cx > 0 ? 1 : -1); }
    fidx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3));
  fanGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
  fanGeo.setAttribute('seed', new THREE.Float32BufferAttribute(fseed, 1));
  fanGeo.setAttribute('side', new THREE.Float32BufferAttribute(fside, 1));
  fanGeo.setIndex(fidx);
  fanGeo.computeVertexNormals();
  const fan = new THREE.Mesh(fanGeo, new THREE.ShaderMaterial({
    uniforms: { uPower: LIGHT.power, uExtent: LIGHT.extent, uOpen: LIGHT.open, uTime: LIGHT.time, uGap: LIGHT.gap, uFoot: LIGHT.foot, uHaze: { value: hz }, uNear: { value: 1 } },
    vertexShader: /* glsl */`
      attribute float seed, side; uniform float uGap; varying vec2 vUv; varying float vSeed; varying vec3 vView, vNrm;
      void main() {
        vUv = uv; vSeed = seed;
        vec3 p = position; p.x += side * uGap * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vView = -mv.xyz; vNrm = normalMatrix * normal;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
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
    ...ADD, side: THREE.DoubleSide, toneMapped: false, fog: false,
  }));
  fan.renderOrder = 4;
  scene.add(fan);

  // ---- haze: sheets of slow mist between us and the door, lit cool by the lamp and red by the joint (thinning out
  // close by, so that going in we pass through it rather than through its sheets)
  const hazeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: LIGHT.time, uPower: LIGHT.power, uOpen: LIGHT.open, uHaze: { value: hz }, uKey: { value: 0 } },
    vertexShader: /* glsl */`varying vec3 vW; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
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
    ...ADD, toneMapped: false, fog: false,
  });
  for (const z of [1.4, 3.8, 6.4, 9.2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), hazeMat); m.position.set(0, 11, z); m.renderOrder = 3; scene.add(m); }

  // ---- dust in the air, each mote lit by where it is; and the dust the slabs shake down when they move
  const motes = (count, falling) => {
    const pos = new Float32Array(count * 3), seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      if (falling) { const top = hash(i * 1.3) < 0.6; pos.set([top ? mix(-X, X, hash(i * 2.1)) : (hash(i * 4.7) - 0.5) * 0.3, top ? SLAB_H - hash(i * 9.1) * 0.4 : mix(2, SLAB_H, hash(i * 3.3)), 0.05 + hash(i * 5.9) * 0.6], i * 3); }
      else pos.set([mix(-9, 9, hash(i * 1.7)), mix(GROUND, 11, Math.pow(hash(i * 2.9), 1.5)), mix(0.4, 12, hash(i * 4.3))], i * 3);
      seed.set([hash(i * 7.1), hash(i * 8.3), hash(i * 9.7), hash(i * 11.9)], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: LIGHT.time, uPower: LIGHT.power, uOpen: LIGHT.open, uFall: { value: -1 }, uPx: { value: 1 }, uKey: { value: 0 } },
      vertexShader: /* glsl */`
        attribute vec4 seed; uniform float uTime, uPower, uOpen, uFall, uPx, uKey; varying float vA; varying vec3 vCol;
        ${SQ}
        void main() {
          vec3 p = position; float life = 1.0;
          ${falling ? /* glsl */`
            float t = uFall - seed.x * 1.4;                             // each grain lets go in its own moment
            life = step(0.0, t) * step(0.0, uFall);
            float drop = 2.6 * t + 6.0 * (1.0 - exp(-t * 0.8)) * seed.y;
            p.y -= max(drop, 0.0); p.x += sin(t * 2.0 + seed.z * 6.3) * 0.12 * t; p.z += seed.w * 0.6 * t;
            life *= smoothstep(${GROUND.toFixed(2)}, ${(GROUND + 1.2).toFixed(2)}, p.y) * exp(-t * 0.35);
          ` : /* glsl */`
            float t = uTime * (0.02 + seed.x * 0.03);
            p.x += sin(t * 6.3 + seed.y * 6.3) * 0.5 + uTime * 0.012 * (seed.z - 0.3);
            p.y += sin(t * 4.1 + seed.z * 6.3) * 0.35 + uTime * 0.01 * (seed.w - 0.45);
            p.z += cos(t * 5.0 + seed.w * 6.3) * 0.4;
            p.y = mod(p.y - ${GROUND.toFixed(2)}, 11.5) + ${GROUND.toFixed(2)}; p.x = mod(p.x + 9.0, 18.0) - 9.0;
          `}
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float red = exp(-abs(p.x) / (1.4 + p.z * 0.3 + uOpen * 5.0)) * exp(-p.z * 0.1) * uPower;
          vec2 d = normalize(vec2(1.0, -0.95)); vec2 r = p.xy - vec2(-13.0, 19.0);
          float beam = exp(-sq(abs(r.x * d.y - r.y * d.x) / 3.6)) * uKey;
          vCol = vec3(1.0, 0.075, 0.04) * red * ${falling ? '2.6' : '1.1'} + vec3(0.62, 0.72, 0.95) * beam * ${falling ? '0.3' : '0.1'};
          vA = life * (0.3 + 0.7 * seed.w);
          gl_PointSize = uPx * (${falling ? '1.3 + 1.8' : '0.9 + 1.7'} * seed.y) * 13.0 / max(-mv.z, 1.5);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`varying float vA; varying vec3 vCol; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.2, r); gl_FragColor = vec4(vCol * a * vA, 1.0); }`,
      ...ADD, toneMapped: false, fog: false,
    }));
    m.frustumCulled = false; m.renderOrder = 7;
    scene.add(m);
    return m;
  };
  const dust = motes(small ? 600 : 1300, false);
  const grit = motes(small ? 300 : 620, true);

  // ---- the floor: wet stone. It shows the scene upside down, broken by its ripples and its joints, and takes the
  // joint's red on its own surface as well (where it mirrors the doorway once the page shows there, a faint warmth)
  const floor = new Reflector(new THREE.PlaneGeometry(170, 110), {
    textureWidth: REFL, textureHeight: REFL, clipBias: 0.003, multisample: REFL_MSAA,
    shader: {
      name: 'WetStone',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMask: { value: null }, uRipple: { value: null }, uTime: { value: 0 }, uPower: { value: 0 }, uOpen: { value: 0 }, uKey: { value: 0 }, uWash: { value: WASH }, uMirror: { value: MIRROR }, uPlinth: { value: 0 }, uPl: { value: new THREE.Vector4() }, uPlA: { value: 0 }, uFog: { value: new THREE.Vector4(FOGC.r, FOGC.g, FOGC.b, 0.019) }, uFloorR: { value: 1e4 }, uBand: { value: 0 } },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main() { vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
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
          // the door's glow as a lamp some metres wide (the slabs' red either side of the joint) washing the stone before
          // it, wide and low, so the floor reads out to the frame's edges
          float wash = exp(-abs(vW.x) / (3.4 + z * 0.5)) * exp(-z * 0.05) * uPower * (0.55 + 0.9 * m.b) * (1.0 - 0.3 * wet);
          // the line of red under each plinth, lying on the stone round its foot (uPl: the two plinths' x, z; uPlA: their turn)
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
          // (the key's flight: the ground made as the door is, closing in on the joint's foot)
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
  // (the reflector copies its uniforms: the build's own are put back, to move with it)
  floor.material.uniforms.uFloorR = BUILD.floor; floor.material.uniforms.uBand = BUILD.band;
  scene.add(floor);

  // ---- lamps
  const hemi = new THREE.HemisphereLight(0x1b2436, 0x0a0406, 0.3);
  scene.add(hemi);
  const key = new THREE.SpotLight(0xd6deee, 0, 80, 0.4, 1, 1.4);        // the one cool lamp, high on the left
  key.position.set(-9.5, 19, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(SHADOW, SHADOW);
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.camera.near = 6; key.shadow.camera.far = 50; key.shadow.radius = 4;
  scene.add(key, key.target);
  const reds = [0.4, 1.0, 0.4].map((k) => { const l = new THREE.PointLight(RED, 0, 4.5, 2.0); l.userData.k = k; scene.add(l); return l; });   // (for the steel: the letters' edges)
  // the joint's light on the threshold under it (SILL)
  const sill = new THREE.PointLight(RED, 0, 9, 1.5);
  sill.position.set(0, 0.9, 1.1);
  scene.add(sill);
  const spill = new THREE.PointLight(new THREE.Color(1, 0.14, 0.08), 0, 30, 1.5);    // the flood, once the door opens
  spill.position.set(0, 1.4, 4.2);
  scene.add(spill);

  // ---- the key's flight: the door as a comic's ink drawing before it is made (B, BUILD, FRONT; update). White ink on
  // the black, an inked page turned negative, built from the ground up under a line of light (the build's front,
  // INK_VS front()): the ground's red grid and its marks printed as the line sweeps it towards the wall, then, as it
  // climbs, the layout lines shooting out sideways at every level, the joint's red line rising, the slabs' and the
  // wall's outlines gone over twice, every panel of the cast where its textures have their joints (so the drawing's
  // joints become the real ones), each panel's tie holes, pits and now and then a crack, hatching converging on the
  // joint and heavier by it (its light will come from there), crossed close to it, a rim of short strokes along its
  // edges; the name in depth; the recess and the lintel ruled; the door's reflections in the wet ground, downwards as
  // the wall rises; and fragments flying in from about us to lock onto the panels as the line passes them (the world
  // forming as in a game). Each stroke flickers as it comes in. (The times the builder gives below order the strokes
  // at one height among themselves: how long after the front each one starts, the outlines first, the marks and the
  // hatching behind; when the front reaches a stroke is its moment.)
  let sd = 20261220;
  const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const jit = (v, j) => v + (rnd() - 0.5) * j;
  const PW = 4.932 / 4, PH = 5.2 / 2;               // the cast's panels: the joints in its textures, slab and wall alike
  const ZW = RECESS + 0.006, ZS = 0.006;            // the wall's face, the slabs' face (a hair in front of each)
  const at0 = () => 0;
  const ink = { L: [], R: [], wall: [], shards: [] };
  const seg = (list, a, b, t0, dt, w, k, kind = 0) => {
    list.push({ a, b, t0, dt, w, k, kind, seed: rnd() });
    // (an outline gone over twice, a hair apart and a moment later, as an inker's pen does)
    if (kind === 4 && w >= 1.8) { const o = () => (rnd() - 0.5) * 0.03; list.push({ a: a.map((v) => v + o()), b: b.map((v) => v + o()), t0: t0 + 0.05 + rnd() * 0.06, dt: dt * 0.9, w: w * 0.5, k: k * 0.65, kind, seed: rnd() }); }
  };
  // a stroke at a pen's pace (metres a second)
  const pen = (list, a, b, t0, v, w, k, kind) => seg(list, a, b, t0, Math.max(0.03, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / v), w, k, kind);
  // a small ring, drawn round (u, v on a face; map: the face's point in space)
  const ring = (list, u, v, r, n, t0, w, k, map) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832, a1 = ((i + 1) / n) * 6.2832;
      seg(list, map(u + r * Math.cos(a0), v + r * Math.sin(a0)), map(u + r * Math.cos(a1), v + r * Math.sin(a1)), t0 + i * 0.01, 0.025, w, k, 4);
    }
  };
  // hatching over a rectangle of a face (u across, v up): strokes at angle ang, gap apart, broken into dashes, each kept
  // as dens(u, v) says; when(u, v): its moment
  const hatch = (list, u0, u1, v0, v1, map, ang, gap, dens, when, w, k, len = [0.35, 1.1]) => {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const cs = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].map(([u, v]) => u * nx + v * ny);
    for (let c = Math.min(...cs) + gap * rnd(); c < Math.max(...cs); c += gap * (0.8 + 0.4 * rnd())) {
      // the line through c, cut to the rectangle
      const ts = [];
      const p0 = [c * nx, c * ny];
      if (Math.abs(dx) > 1e-6) for (const u of [u0, u1]) { const t = (u - p0[0]) / dx, v = p0[1] + t * dy; if (v >= v0 - 1e-6 && v <= v1 + 1e-6) ts.push(t); }
      if (Math.abs(dy) > 1e-6) for (const v of [v0, v1]) { const t = (v - p0[1]) / dy, u = p0[0] + t * dx; if (u >= u0 - 1e-6 && u <= u1 + 1e-6) ts.push(t); }
      if (ts.length < 2) continue;
      const ta = Math.min(...ts), tb = Math.max(...ts);
      let t = ta + rnd() * 0.2;
      while (t < tb) {
        const te = Math.min(tb, t + len[0] + rnd() * (len[1] - len[0]));
        const um = p0[0] + dx * (t + te) / 2, vm = p0[1] + dy * (t + te) / 2;
        if (te - t > 0.12 && rnd() < dens(um, vm)) {
          const a = map(jit(p0[0] + dx * t, 0.03), jit(p0[1] + dy * t, 0.03)), b = map(jit(p0[0] + dx * te, 0.03), jit(p0[1] + dy * te, 0.03));
          seg(list, a, b, when(um, vm), 0.07 + 0.08 * rnd(), w, k, 0);
        }
        t = te + 0.05 + rnd() * 0.25;
      }
    }
  };
  // a panel of the cast: its tie holes, its pits, now and then a hairline crack (u, v on its face)
  const panel = (list, u0, u1, v0, v1, map, when, rich) => {
    const pw = u1 - u0, ph = v1 - v0;
    for (const fu of [0.25, 0.75]) for (const fv of [0.22, 0.78]) {
      if (!rich && rnd() < 0.5) continue;
      ring(list, u0 + fu * pw, v0 + fv * ph, 0.034, rich ? 8 : 6, when + 0.12 + rnd() * 0.1, 1.05, 0.72, map);
    }
    const pits = rich ? (small ? 8 : 15) : (small ? 3 : 6);
    for (let i = 0; i < pits; i++) {
      const u = u0 + 0.06 * pw + 0.88 * pw * rnd(), v = v0 + 0.05 * ph + 0.9 * ph * Math.pow(rnd(), 0.8), l = 0.018 + 0.04 * rnd(), a = rnd() * 6.28;
      seg(list, map(u, v), map(u + l * Math.cos(a), v + l * Math.sin(a)), when + 0.15 + rnd() * 0.2, 0.03, 1.3, 0.55 + 0.3 * rnd(), 0);
    }
    if (rnd() < (rich ? 0.3 : 0.16)) {
      let u = u0 + pw * (0.15 + 0.7 * rnd()), v = v0 + ph * (0.15 + 0.7 * rnd()), a = rnd() * 6.28, t = when + 0.2 + rnd() * 0.15;
      const n = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const l = 0.08 + 0.17 * rnd(); a += (rnd() - 0.5) * 1.1;
        const u2 = clamp(u + l * Math.cos(a), u0 + 0.02, u1 - 0.02), v2 = clamp(v + l * Math.sin(a), v0 + 0.02, v1 - 0.02);
        seg(list, map(u, v), map(u2, v2), t, 0.04, 0.95, 0.6, 0);
        u = u2; v = v2; t += 0.04;
      }
    }
  };

  // a panel's light, as an inker lays it in white on the black: a band of close strokes along its edge towards the
  // joint (the light will come from there) and a few under its top, wider and closer the more light the panel takes
  // (L, 0 to 1); where it takes the most, close diagonals over the whole of it as well
  const light = (list, u0, u1, v0, v1, map, L, when) => {
    if (L < 0.06) return;
    const pw = u1 - u0, ph = v1 - v0, gap = (0.04 + 0.08 * (1 - L)) * (small ? 1.7 : 1), bw = pw * (0.12 + 0.5 * L);
    for (let u = u0 + 0.03; u < u0 + bw; u += gap * (0.75 + 0.5 * rnd())) {
      const f = (u - u0) / bw;
      const va = v0 + 0.05 * ph + rnd() * 0.12 * ph, vb = v1 - 0.05 * ph - (0.1 + 0.6 * f) * ph * rnd();
      if (vb - va > 0.15) seg(list, map(u, va), map(jit(u, 0.012), vb), when + f * 0.08 + rnd() * 0.06, 0.08, 1.05, 0.4 + 0.45 * L, 0);
    }
    for (let v = v1 - 0.03; v > v1 - ph * (0.04 + 0.12 * L); v -= gap * (0.8 + 0.4 * rnd())) {
      const ua = u0 + bw * 0.6 + rnd() * 0.1 * pw, ub = u1 - 0.05 * pw - rnd() * 0.3 * pw;
      if (ub - ua > 0.12) seg(list, map(ua, v), map(ub, jit(v, 0.01)), when + 0.06 + rnd() * 0.06, 0.07, 1.0, 0.3 + 0.3 * L, 0);
    }
    if (L > (small ? 0.8 : 0.6)) hatch(list, u0 + 0.02, u1 - 0.02, v0 + 0.02, v1 - 0.02, map, 1.05, 0.11 + 0.1 * (1 - L), () => 0.4 + 0.4 * L, () => when + 0.1 + rnd() * 0.08, 1.0, 0.3 + 0.2 * L, [0.3, 0.9]);
  };

  // the joint's red line, from about the key's height up the door and down to its foot, and its reflection in the wet
  // ground, broken by the ripples
  const RW = ink.wall, YI = 1.1;
  seg(RW, [0, YI, 0.012], [0, SLAB_H, 0.012], 0, 0, 4.6, 1.0, 2);
  seg(RW, [0, YI, 0.012], [0, 0, 0.012], 0, 0, 4.6, 1.0, 2);
  for (let i = 0; i < 12; i++) { const y = GROUND - 0.12 - i * 0.55; seg(RW, [0, y, 0.012], [0, y - 0.32 + i * 0.012, 0.012], 0.02, 0.05, 3.2, 0.42 * (1 - i / 13), 2); }

  // the layout lines: level lines running out from the joint across the wall, and a line shooting up at every edge and
  // joint as they reach it; on the ground, a red grid in step with the cast's panels, streaming out towards us
  const L0 = 0, LV = 46;
  const levels = [GROUND, 0, SLAB_H];
  for (let j = 1; j * PH < 19; j++) levels.push(j * PH);
  levels.forEach((y, i) => { for (const s of [-1, 1]) pen(RW, [0, y, ZW], [s * 28, y, ZW], L0 + 0.012 * i, LV, 1.0, 0.5, 3); });
  const uprights = [X, GAP / 2 + PW, GAP / 2 + 2 * PW];
  for (let k = 4; k * PW < 24; k++) uprights.push(k * PW);
  for (const x of uprights) for (const s of [-1, 1]) pen(RW, [s * x, GROUND - 0.6, x > X ? ZW : ZS], [s * x, 19, x > X ? ZW : ZS], L0 + x / LV + 0.02, 34, 1.0, 0.45, 3);
  const GY = GROUND + 0.004;
  for (let k = -26; k <= 26; k++) pen(RW, [k * PW, GY, LAND_Z], [k * PW, GY, 64], 0, 30, 1.0, k ? 0.3 : 0.5, 1);
  for (let j = 0; j <= 50; j++) for (const s of [-1, 1]) pen(RW, [0, GY, LAND_Z + j * PW], [s * (22 + j * 0.45), GY, LAND_Z + j * PW], 0, 40, 1.0, 0.26, 1);
  for (let i = 0, n = small ? 45 : 90; i < n; i++) {
    const z = LAND_Z + 0.4 + Math.pow(rnd(), 1.6) * 9, x = (rnd() - 0.5) * 2 * (1.5 + z * 0.75), l = 0.25 + 1.3 * rnd();
    seg(RW, [x, GY + 0.002, z], [x + l, GY + 0.002, z + (rnd() - 0.5) * 0.05], at0(x) + 0.3 + z * 0.03 + rnd() * 0.1, 0.08, 1.0, 0.22 + 0.25 * rnd(), 5);
  }

  // the slabs: outlines, the cast's joints, each panel's marks, hatching converging on the joint, a rim of light
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? -1 : 1, list = ink[side];
    const at = (u, v) => [sx * u, v, ZS];
    const t0 = at0(0);
    pen(list, at(0, 0), at(0, SLAB_H), t0, 30, 3.0, 1.15, 4);
    pen(list, at(SLAB_W, 0), at(SLAB_W, SLAB_H), at0(SLAB_W), 30, 3.0, 1.15, 4);
    pen(list, at(0, 0), at(SLAB_W, 0), t0 + 0.02, 14, 3.0, 1.15, 4);
    pen(list, at(0, SLAB_H), at(SLAB_W, SLAB_H), t0 + 0.3, 14, 2.6, 1.0, 4);
    for (const u of [PW, 2 * PW]) pen(list, at(u, 0), at(u, SLAB_H), at0(u) + 0.04, 26, 1.8, 0.88, 4);
    for (let j = 1; j * PH < SLAB_H - 0.01; j++) pen(list, at(0, j * PH), at(SLAB_W, j * PH), t0 + 0.06 + j * 0.035, 14, 1.8, 0.88, 4);
    for (let i = 0; i < 3; i++) for (let j = 0; j * PH < SLAB_H - 0.01; j++) {
      const v0 = j * PH, v1 = Math.min(SLAB_H, (j + 1) * PH), when = at0((i + 0.5) * PW) + 0.04 * j;
      panel(list, i * PW, (i + 1) * PW, v0, v1, at, when, true);
      // (the most light by the joint, at the name's height most of all, where the joint burns hottest)
      const L = 0.95 * Math.exp(-i * 0.8) * (0.72 + 0.28 * Math.exp(-((((v0 + v1) / 2 - 3.8) / 4.5) ** 2)));
      light(list, i * PW, (i + 1) * PW, v0, v1, at, L, when + 0.1);
    }
    // the joint's light running out over the slab: fine strokes from beside the red line, most of them short, most of
    // them about the name's height where the joint burns hottest
    for (let i = 0, n = small ? 28 : 80; i < n; i++) {
      const v = clamp(3.8 + (rnd() + rnd() + rnd() - 1.5) * 5.2, 0.15, SLAB_H - 0.15), u0 = 0.05 + 0.12 * rnd();
      const l = 0.4 + 2.9 * Math.pow(rnd(), 2.2), a = (rnd() - 0.5) * 0.09, u1 = Math.min(SLAB_W - 0.1, u0 + l);
      seg(list, at(u0, v), at(u1, v + (u1 - u0) * a), at0(0) + 0.12 + rnd() * 0.3, (u1 - u0) / 11, 1.0, 0.3 + 0.35 * rnd() * (1 - l / 3.4), 0);
    }
  }

  // the wall the door is set back into: the opening's edges, the recess ruled, the lintel, the foot; every panel's
  // joints out to the frame's edges and beyond, their crossings ticked; marks and hatching thinning out with distance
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
    for (let k = 4; k * PW < 23; k++) pen(W, [s * k * PW, GROUND, ZW], [s * k * PW, 19, ZW], at0(k * PW) + 0.04, 20, 1.6, 0.8, 4);
    for (let j = 1; j * PH < 19; j++) pen(W, [s * X, j * PH, ZW], [s * 23, j * PH, ZW], at0(X) + 0.06 + j * 0.02, 18, 1.6, 0.8, 4);
    for (let k = 4; k * PW < 16; k++) for (let j = 1; j * PH < 17; j++) {
      const x = s * k * PW, y = j * PH, t = at0(x) + 0.16;
      seg(W, [x - 0.09, y, ZW], [x + 0.09, y, ZW], t, 0.03, 1.0, 0.6, 4); seg(W, [x, y - 0.09, ZW], [x, y + 0.09, ZW], t, 0.03, 1.0, 0.6, 4);
    }
    for (let k = 3; (k + 1) * PW < 15; k++) for (let j = 0; (j + 1) * PH < 17.5; j++) {
      const ua = Math.max(X, k * PW), ub = (k + 1) * PW, near = ub < 10.5, map = (u, v) => [s * u, v, ZW];
      panel(W, ua, ub, j * PH, (j + 1) * PH, map, at0(ua) + 0.05, near);
      light(W, ua, ub, j * PH, (j + 1) * PH, map, 0.42 * Math.exp(-(ua - X) / 2.4), at0(ua) + 0.14);
    }
    // (above the door: the lintel's panels)
    for (let k = 0; k * PW < X; k++) pen(W, [s * k * PW, SLAB_H, ZW], [s * k * PW, 19, ZW], at0(k * PW) + 0.26, 16, 1.3, 0.72, 4);
  }
  for (let j = 6; j * PH < 19; j++) pen(W, [-X, j * PH, ZW], [X, j * PH, ZW], at0(0) + 0.3 + j * 0.02, 14, 1.3, 0.72, 4);
  for (let k = -3; k < 3; k++) for (let j = 5; (j + 1) * PH < 19; j++) {
    const ua = Math.max(-X, k * PW), ub = Math.min(X, (k + 1) * PW), map = (u, v) => [u, v, ZW];
    panel(W, ua, ub, j * PH, (j + 1) * PH, map, at0(Math.min(Math.abs(ua), Math.abs(ub))) + 0.3, true);
  }
  // the landing before the door: its edges, its stones' joints in step with the wall's
  for (const s of [-1, 1]) {
    pen(W, [0, 0.004, LAND_Z], [s * 5.2, 0.004, LAND_Z], at0(0) + 0.06, 14, 2.1, 0.95, 4);
    pen(W, [0, GY, LAND_Z + 0.004], [s * 5.2, GY, LAND_Z + 0.004], at0(0) + 0.08, 14, 1.5, 0.7, 4);
    pen(W, [s * 5.2, GY, LAND_Z + 0.004], [s * 5.2, 0.004, LAND_Z + 0.004], at0(5.2) + 0.04, 4, 1.5, 0.8, 4);
    pen(W, [s * 5.2, 0.004, LAND_Z], [s * 5.2, 0.004, RECESS], at0(5.2) + 0.08, 8, 1.5, 0.8, 4);
    for (let k = 1; k * PW < 5.2; k++) pen(W, [s * k * PW, 0.004, RECESS], [s * k * PW, 0.004, LAND_Z], at0(k * PW) + 0.12, 8, 1.0, 0.55, 4);
  }
  pen(W, [-5.2, 0.004, 1.2], [5.2, 0.004, 1.2], at0(0) + 0.14, 16, 1.0, 0.5, 4);
  // the door's edges in the wet ground, broken
  for (const x of [GAP / 2, GAP / 2 + PW, GAP / 2 + 2 * PW, GAP / 2 + SLAB_W, X]) for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const y = GROUND - 0.15 - i * 0.62;
    seg(W, [s * x, y, ZS], [s * x, y - 0.3, ZS], at0(x) + 0.2 + i * 0.03, 0.05, 1.2, 0.3 * (1 - i / 8), 0);
  }

  // the name in depth: each steel capital's face outlined, its back finer, the edges between where its corners turn
  const nameInk = names.map((n) => {
    const eg = new THREE.EdgesGeometry(n.geometry, 30), pa = eg.attributes.position, list = [];
    let zt = -Infinity, zb = Infinity;
    for (let i = 0; i < pa.count; i++) { zt = Math.max(zt, pa.getZ(i)); zb = Math.min(zb, pa.getZ(i)); }
    const ox = n.position.x + n.parent.position.x, depth = zt - zb;
    for (let i = 0; i < pa.count; i += 2) {
      const a = [pa.getX(i), pa.getY(i), pa.getZ(i) + 0.002], b = [pa.getX(i + 1), pa.getY(i + 1), pa.getZ(i + 1) + 0.002];
      const front = a[2] > zt - 0.004 && b[2] > zt - 0.004, back = a[2] < zb + 0.004 && b[2] < zb + 0.004, side = Math.abs(a[2] - b[2]) > 0.6 * depth;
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

  // the cast's panels slotting in, as a game builds its world: a panel's outline coming in from a little in front of
  // the wall and a little further out, settling onto it as the drawing reaches it, flashing as it lands
  const SH = ink.shards;
  const slot = (x0, x1, y0, y1, z, s) => {
    const e = 0.03, off = [s * 0.1 * (x0 + x1) / 2, 0.06, 1.1 + 0.9 * rnd()];
    const a = [s * (x0 + e), y0 + e, z], b = [s * (x1 - e), y0 + e, z], c = [s * (x1 - e), y1 - e, z], d = [s * (x0 + e), y1 - e, z];
    // (all four sides land together, as the front passes the panel's middle: t0 carries that height, INK_VS)
    const dt = 0.22 + 0.1 * rnd(), mid = (y0 + y1) / 2, seed = rnd();
    for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) SH.push({ a: p, b: q, t0: mid, dt, w: 1.5, k: 1.0, kind: 4, off, seed });
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) if (rnd() < 0.75) slot(GAP / 2 + i * PW, GAP / 2 + (i + 1) * PW, j * PH, (j + 1) * PH, ZS + 0.003, s);
    for (let k = 3; (k + 1) * PW < 10.5; k++) for (let j = 0; j < 4; j++) if (rnd() < (small ? 0.35 : 0.55)) slot(Math.max(X, k * PW), (k + 1) * PW, j * PH, (j + 1) * PH, ZW + 0.003, s);
  }

  const inks = [inkMesh(ink.L), inkMesh(ink.R), inkMesh(ink.wall), inkMesh(ink.shards, true), ...nameInk];
  door.L.add(inks[0]); door.R.add(inks[1]); scene.add(inks[2], inks[3]);
  // and the line of light they are drawn under
  const scan = scanLine();
  scene.add(scan);
  // and what is drawn is made only as far from the joint as the real door has spread
  for (const m of [slabMatL, slabMatR, wallMat, landMat, plinthMat, steel, stone, gapMat, sign.material]) built(m);

  return { door, names, slit, hole, sign, streak, fan, hazeMat, dust, grit, floor, key, hemi, reds, sill, spill, steel, stone, flowers, inks, scan };
}

// ---------- post: bloom, then the film's own look (edges falling off, grain, a breath of colour fringing) ----------
// Every pass keeps the picture's alpha (where the page shows through) as it is.
// (the door itself is drawn, multisampled, into a buffer of its own; the passes after it only ever draw flat pictures,
// so the composer's two buffers need neither multisampling nor depth. The same edges, the letters' and the flowers'
// included, without paying for them three times over. 2026-12-10)
class SceneTo extends RenderPass {
  constructor(sc, cam, target) { super(sc, cam); this.target = target; }
  render(r, writeBuffer, readBuffer, delta, mask) { super.render(r, writeBuffer, this.target, delta, mask); }
}
function post(w, h) {
  const sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: MSAA });
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new SceneTo(scene, camera, sceneRT));
  // one invalid or boundless value anywhere in the picture and the bloom spreads it into a black block: stop it here
  // (it reads the door's own buffer: 'tScene' is no uniform, so the composer never points tDiffuse anywhere else)
  const guard = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; varying vec2 vUv;
      float ok(float v, float hi) { return (v >= 0.0 && v <= hi) ? v : (v > hi ? hi : 0.0); }
      void main() { vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(ok(c.r, 48.0), ok(c.g, 48.0), ok(c.b, 48.0), ok(c.a, 1.0)); }`,
  }, 'tScene');
  guard.uniforms.tDiffuse.value = sceneRT.texture;
  composer.addPass(guard);
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.42, 0.4, 1.0);
  // (the bloom's buffers only ever hold flat pictures: no depth buffer each, which three.js gives them by default)
  for (const t of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) t.depthBuffer = false;
  // (its glow is added to the colour as three.js adds it, and leaves the alpha alone)
  Object.assign(bloom.blendMaterial, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  bloom.blendMaterial.needsUpdate = true;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // uCrop: the part of the poster's frame this window shows (see resize), so the film's look sits on the picture as
  // it does on the poster. uBlur: going in fast, the picture streams out from the middle.
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uGrain: { value: 0 }, uVig: { value: 1 }, uBlur: { value: 0 }, uCrop: { value: new THREE.Vector4(0, 0, 1, 1) } },
    vertexShader: QUAD_VS,
    fragmentShader: /* glsl */`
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
        // (lighter on the ground, the foot of the picture, than on the wall)
        vec2 v = c * vec2(min(uAspect, 1.0) * 0.5 + 0.5, mix(1.0, 0.55, smoothstep(-0.1, -0.42, c.y)));
        float vig = mix(1.0, smoothstep(0.95, 0.25, length(v) * 1.15), 0.7 * uVig);
        col *= vig;
        a = 1.0 - (1.0 - a) * vig;                       // (the page seen through the doorway darkens with the picture)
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
  const land = smooth(0.75, 1.35, aspect);                     // 0: a phone held upright; 1: a wide window
  const fov = mix(44, 34, land);
  const Wf = mix(8.9, 14.4, land);                             // how wide a piece of the wall the view shows
  const Hf = Math.max(mix(8.5, 7.8, land), Wf / aspect);
  const hero = { yb: -mix(0.3, 0.235, land) * Hf, yt: 0 };
  hero.yt = hero.yb + Hf;
  const nameY = clamp(hero.yb + mix(0.665, 0.72, land) * Hf, 3.6, 7.4);
  return { land, fov, hero, nameY };
}
function stand(yb, yt, fov) {
  const f = THREE.MathUtils.degToRad(fov);
  let lo = 2, hi = 300;
  for (let i = 0; i < 40; i++) { const d = (lo + hi) / 2; if (Math.atan((yt - EYE) / d) - Math.atan((yb - EYE) / d) > f) lo = d; else hi = d; }
  const d = (lo + hi) / 2, pitch = (Math.atan((yt - EYE) / d) + Math.atan((yb - EYE) / d)) / 2;
  return { d, lookY: EYE + d * Math.tan(pitch) };
}

/** How far out the camera sees, now: on the wall's face, the furthest from the joint; on the ground, the furthest from
 *  the joint's foot (as the ground's reveal measures it). Where the reveal starts closing in from, a metre beyond. */
/** Where the ground starts for the build's front: the nearest of it the camera sees now, where the foot of the screen
 *  meets it (z, metres). */
function groundNear() {
  const o = camera.position, v = new THREE.Vector3(0, -1, 0.5).unproject(camera).sub(o).normalize();
  const z = v.y < -1e-3 ? o.z + v.z * ((GROUND - o.y) / v.y) : o.z - 4;
  return Math.max(Math.min(z, o.z - 1), RECESS + 6);
}
/** How high on the wall the top of the screen is now (metres), for the front to climb no higher than it is seen. */
function wallSeen() {
  const o = camera.position, v = new THREE.Vector3(0, 1, 0.5).unproject(camera).sub(o).normalize();
  return v.z < -1e-3 ? o.y + v.y * ((RECESS - o.z) / v.z) : WALL_TOP;
}

function reachNow() {
  const o = camera.position, v = new THREE.Vector3();
  let wall = 4, ground = 4;
  for (const [nx, ny] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1]]) {
    v.set(nx, ny, 0.5).unproject(camera).sub(o).normalize();
    if (v.z < -1e-3) { const t = (RECESS - o.z) / v.z; wall = Math.max(wall, Math.abs(o.x + v.x * t)); }
    if (v.y < -1e-3) { const t = (GROUND - o.y) / v.y; ground = Math.max(ground, Math.hypot(o.x + v.x * t, Math.max(o.z + v.z * t - LAND_Z, 0) * 0.8)); }
  }
  return { wall: wall + 1, ground: ground + 1 };
}

/** The key's flight: how far the camera has come by t seconds from the press (stand: its distance at its stand). From
 *  rest, up to its pace (FLIGHT of that distance a second) over FLIGHT_RAMP seconds, smoothly, then on at that pace. */
function flight(t, stand) {
  const V = flightK() * stand, R = FLIGHT_RAMP, x = clamp(t / R);
  return t < R ? V * R * (x * x * x - x * x * x * x / 2) : V * R / 2 + V * (t - R);
}

// ---------- the story, as functions of time ----------
// drift: the camera's movement as the key's film of the flight hands over (open, below), carried on and dying away
const story = { t0: 0, yes: -1, done: null, drift: null, build: null, built: null, overlay: null };
/** The key's flight (the club's notes 1.5, K07: after the key, the camera flies to the door, then it opens) is a film
 *  (AgeGate.astro): one shot from her lips to the door, ending on the door as this scene frames it, a little nearer
 *  (the page pushes in on the film over its last second). The scene then takes over in the same frame, the camera
 *  still pushing in at the film's pace and only quickening from there, straight through the opening door: one
 *  movement, never stopping (2026-12-13, Luka: "here we still freeze for half a second and than rush in ... we need one
 *  continuos movement ... that feel like we got in without stoping"). On a wide screen the film's camera also drifts a
 *  little to the right and up as it arrives: that goes on too, dying away over DRIFT seconds. */
const DRIFT = 0.45;
// the way in from the film: as far as the doorway (THROUGH) in WAY seconds, from the film's speed, quickening as WAY_P
const WAY = 1.1, WAY_P = 2.6;
// (while the film plays, the scene frames itself as one of the film's two cuts: as the 16:9 door for any screen wider
// than tall, as the upright door for any other; the posters' other shapes are not filmed)
let cut = false;
const view = { par: new THREE.Vector2(), aim: new THREE.Vector2(), v: null, footY: 0, w: 1280, h: 800, sd: 0 };
/** The light in the joint, breathing as a lit room's lamps do: a few per cent either way, slowly and a little unevenly
 *  (-1 to 1). Nothing else moves it. Until 2026-12-09 a shadow crossed its foot every two seconds or so (someone
 *  passing inside) and a bass beat pulsed in it: the shadow read as a fault ("that black frame ... feels like a bug");
 *  a day of cuts, a strobe and the bass swelling made it a techno club ("we need a solid one, it's a prestigious
 *  gentlemen's club"); and a slower passer-by, a soft shadow at the light's foot, still read as a stain ("tf is this
 *  shadow"). So the light holds. */
const breath = (t) => 0.7 * Math.sin(2 * Math.PI * t / 6.4) + 0.3 * Math.sin(2 * Math.PI * t / 2.9 + 1.3);

let parts, fx;

/** Everything whose place depends on the picture's shape: the name's height on the door, the flowers. */
function layout() {
  const v = view.v = views(camera.aspect);
  const footY = view.footY = v.nameY - CAP / 2;
  LIGHT.foot.value = footY / SLAB_H;
  const { names, sign, reds, key, flowers, streak } = parts;
  for (const n of names) n.position.y = footY - 5 * K;
  sign.position.y = footY + (304.5 - 596.58 / 2) * U;
  streak.position.set(0, footY, 0.45);
  [footY - 1.7, footY + 0.25, footY + 2.1].forEach((y, i) => reds[i].position.set(0, y, 0.55));
  key.target.position.set(0.4, footY + 0.9, 0);
  // the flowers stand as far out as the view allows
  const h = stand(v.hero.yb, v.hero.yt, v.fov), half = Math.tan(THREE.MathUtils.degToRad(v.fov) / 2) * camera.aspect;
  const fz = 2.9, fxm = Math.min(4.9, (h.d - fz) * half - 1.15);
  for (const f of flowers) f.position.set(f.userData.side * fxm, 0, fz);
  const fl = parts.floor.material.uniforms;
  fl.uPl.value.set(-fxm, fz, fxm, fz); fl.uPlA.value = 0.42;
}

/** The opening, second by second from "yes". */
const T = {
  part: [0.14, 0.68], // the slabs, once loose (0.05 to 0.12), slide into the wall: start, length
  go: [0.18, 0.92],   // we go in: start, length
  clear: [0.34, 0.62], // the light in the doorway clears from the middle: start, length
  fade: [1.0, 1.2],   // the last of the picture (the light in the air) goes
};

function update(t) {
  const L = t - POSTER_T;                                           // since the scene came alive
  const o = story.yes < 0 ? -1 : t - story.yes;                     // since "yes"
  // what a poster leaves out comes in slowly once the scene has taken its place: grain, the light's breath
  const live = POSTER ? 0 : smooth(0, 2.5, L);
  // the key's flight (B): since the press; with none, long since over
  const bt = story.build ? (t - story.build.t0) / SLOW : 1e9;
  const litB = smooth(B.light[0], B.light[1], bt);
  // the real door closing in from the screen's edges onto the red line, from both sides, slowing as the two meet
  // there: from as far out as the camera sees at its start (reach), the wall's and the ground's each
  if (story.build && bt >= B.reveal[0] && !story.build.reach) story.build.reach = reachNow();
  // the build's front: setting out over the ground from under the screen's foot as the black ends, reaching the wall's
  // foot as the ground's time ends, climbing to the top of the drawing by the wall's end (FRONT, INK_VS front())
  if (story.build && bt >= B.ground[0] && story.build.near == null) {
    const near = story.build.near = groundNear(), zw = RECESS + 0.006;
    FRONT.scan.value.set(B.ground[0], near, B.wall[0], GROUND);
    // (the top as it will be seen when the front gets there: the camera nearer by then, the top lower in proportion)
    const sd = view.sd || 1, zNow = camera.position.z, zEnd = zNow - (flight(B.wall[1], sd) - flight(bt, sd));
    const top = clamp(4 + (wallSeen() - 4) * (zEnd - RECESS) / Math.max(zNow - RECESS, 1) + 1.2, 6, WALL_TOP);
    FRONT.speed.value.set((near - zw) / (B.ground[1] - B.ground[0]), (top - GROUND) / (B.wall[1] - B.wall[0]));
    const zc = camera.position.z;
    FRONT.ground.value.set(zc, camera.position.y - GROUND, 0, 0);
    FRONT.ground.value.z = groundAngle(near); FRONT.ground.value.w = groundAngle(zw);
  } else if (!story.build || story.build.near == null) FRONT.scan.value.set(1e4, 0, 1e4, GROUND);
  if (parts) {
    const near = story.build ? story.build.near : null;
    const k = near == null ? 0 : smooth(B.ground[0], B.ground[0] + 0.05, bt) * (1 - smooth(B.wall[1] - 0.04, B.wall[1] + 0.06, bt));
    SCAN.k.value = k;
    parts.scan.visible = k > 0.001;
    if (k > 0.001) {
      const zw = RECESS + 0.006, sp = FRONT.speed.value;
      if (bt < B.wall[0]) {
        const g = FRONT.ground.value, f = clamp((bt - B.ground[0]) / (B.wall[0] - B.ground[0]));
        const z = Math.max(zw, g.x - g.y / Math.tan(Math.max(g.z - (g.z - g.w) * f, 1e-4)));
        SCAN.a.value.set(-80, GROUND + 0.006, z); SCAN.b.value.set(80, GROUND + 0.006, z);
      }
      else { const y = Math.min(WALL_TOP, GROUND + sp.y * (bt - B.wall[0])); SCAN.a.value.set(-80, y, zw + 0.01); SCAN.b.value.set(80, y, zw + 0.01); }
    }
  }
  const rv = clamp((bt - B.reveal[0]) / (B.reveal[1] - B.reveal[0])), left = Math.pow(1 - rv, 1.35);
  const reach = story.build ? story.build.reach : null;
  BUILD.front.value = bt >= B.reveal[1] ? -1 : bt < B.reveal[0] || !reach ? 1e4 : reach.wall * left;
  BUILD.floor.value = bt >= B.reveal[1] ? -1 : bt < B.reveal[0] || !reach ? 1e4 : reach.ground * left;
  BUILD.band.value = bt > 1e8 ? 0 : smooth(B.reveal[0], B.reveal[0] + 0.05, bt) * (1 - smooth(B.reveal[1] - 0.08, B.reveal[1], bt));
  INK.ink.value = bt;
  // (the red line goes as the joint's own light comes up in it, the two sides met)
  INK.red.value = 1 - smooth(B.reveal[1] - 0.06, B.reveal[1] + 0.12, bt);
  // (while nothing real is there the wet ground's mirror and the lamp's shadow are not drawn: nothing to show)
  if (parts) { const real = bt >= B.reveal[0]; parts.floor.visible = real; renderer.shadowMap.autoUpdate = real; }
  if (parts) { const on = bt < B.reveal[1] + 0.05; for (const m of parts.inks) m.visible = on; }
  if (story.built && bt >= B.end) { const f = story.built; story.built = null; f(); }
  const keyOn = (POSTER === 'dark' ? 0 : 1) * smooth(B.reveal[0], B.reveal[0] + 0.45, bt);
  const opening = o >= 0;
  const surge = opening ? smooth(0, 0.09, o) * (1 - smooth(0.25, 0.8, o)) : 0;          // the light answers
  const jolt = opening ? smooth(0.05, 0.12, o) : 0;                                      // the slabs come loose
  const open = opening ? 0.012 * jolt + 0.988 * easeInOut(clamp((o - T.part[0]) / T.part[1])) : 0;
  const go = opening ? clamp((o - T.go[0]) / T.go[1]) : 0;
  const rush = easeIn(go, 2.6);
  const clear = opening ? easeInOut(clamp((o - T.clear[0]) / T.clear[1])) : 0;
  LIGHT.time.value = t;
  LIGHT.open.value = open;
  const gap = GAP + open * 2 * TRAVEL;
  LIGHT.gap.value = gap;
  const power = LIGHT.power.value = (1 + 0.03 * breath(t) * live * (1 - surge)) * (1 + 0.9 * surge + 0.4 * open) * (1 - 0.5 * clear) * litB;

  const { door, slit, hole, sign, streak, fan, hazeMat, dust, grit, floor, key, hemi, reds, sill, spill, steel, stone } = parts;
  door.L.position.x = -gap / 2; door.R.position.x = gap / 2;
  slit.scale.x = gap;
  slit.material.uniforms.uFade.value = 1 - smooth(0.0, 0.05, open);
  slit.visible = open < 0.05 && litB > 0;          // (and, as the door is built, only once its light strikes)
  sign.material.color.setScalar(0.42 * power * (1 - smooth(0.0, 0.14, open)));
  // (the light behind the door only once the door stands in front of it)
  hole.material.uniforms.uPower.value = (0.7 + 0.3 * open) * (1 + 0.5 * surge) * smooth(B.reveal[0], B.reveal[0] + 0.25, bt);
  hole.material.uniforms.uClear.value = clear;
  streak.visible = opening && o < 0.6;
  streak.material.uniforms.uOn.value = opening ? smooth(0, 0.05, o) * Math.exp(-Math.max(o - 0.05, 0) * 7) : 0;

  // (as the door opens the eye closes down on the light in the doorway: everything outside falls away into shadow)
  const dim = 1 - 0.7 * smooth(0.02, 0.6, open);
  key.intensity = 330 * keyOn * dim;
  hemi.intensity = 0.3 * (0.25 + 0.75 * keyOn) * dim;
  steel.envMapIntensity = (1.5 * keyOn + 0.15 * power) * dim;
  stone.envMapIntensity = (1.25 * keyOn + 0.12 * power) * dim;
  // (the red under the plinths' feet, only while there are plinths: the flowers are off since 15 December)
  parts.floor.material.uniforms.uPlinth.value = parts.flowers.length ? PLINTH_FLOOR * power : 0;
  hazeMat.uniforms.uKey.value = keyOn;
  dust.material.uniforms.uKey.value = keyOn; grit.material.uniforms.uKey.value = keyOn;
  grit.material.uniforms.uFall.value = opening ? Math.max(o - 0.05, 0) * 1.6 : -1;
  fan.material.uniforms.uNear.value = 1 - smooth(0.3, 0.8, go);
  const hug = 1 - 0.6 * smooth(0.0, 0.32, open);                   // open, less of the light lies on the door's own face
  LIGHT.glow.value = power * hug;
  for (const l of reds) l.intensity = 1.1 * l.userData.k * power * hug;
  sill.intensity = SILL * power * hug;
  spill.intensity = 42 * open * (1 - 0.6 * clear);
  const fu = floor.material.uniforms;
  fu.uTime.value = t; fu.uPower.value = power; fu.uOpen.value = open; fu.uKey.value = keyOn;

  // where we stand: barely moving, the pointer's small sway; then, on "yes", in through the doorway
  view.par.lerp(view.aim, 0.06);
  const v = view.v;
  const creep = 1 - 0.035 * smooth(3, 50, L);
  const s = stand(v.hero.yb * creep, v.hero.yt * creep, v.fov);
  const sway = 1 - smooth(0.12, 0.5, opening ? o : 0);
  const shake = opening ? Math.exp(-Math.max(o - 0.09, 0) * 9) * jolt * 0.03 + 0.007 * Math.sin(Math.PI * clamp((o - T.part[0]) / T.part[1])) : 0;
  // after the key's film: the way in is the film's push carried on (from its speed, only quickening, as far as the
  // doorway), and its drift sideways and up dying away (a truck: the camera and the point it looks at move together);
  // the lens as near as the film had come (Zf: the page's push on the film, as a narrower lens, the same picture)
  let dx = 0, dy = 0, way = rush, z = mix(s.d, THROUGH, rush), zf = 1;
  const dr0 = story.drift;
  // (the key's flight: the one way in, from the press on, through its stand at B.end and on until the opening takes
  // it over at the same pace, open)
  view.sd = s.d;
  if (story.build && !dr0) z = s.d + flight(B.end, s.d) - flight(bt, s.d);
  const dr = story.drift;
  if (dr) {
    const u = Math.max(0, t - dr.t0), g = DRIFT * (1 - Math.exp(-u / DRIFT));
    dx = dr.vx * g; dy = dr.vy * g;
    const L = s.d - THROUGH, v0 = Math.min(dr.zoom * s.d, L / WAY), k = Math.min(u, WAY) / WAY;
    const D = u >= WAY ? L : v0 * u + (L - v0 * WAY) * Math.pow(k, WAY_P);
    z = s.d - D; way = D / L; zf = dr.zf;
  }
  camera.position.set(
    view.par.x * 0.7 * sway + Math.sin(t * 61) * shake + dx,
    mix(EYE + view.par.y * 0.3 * sway, 1.55, way) + Math.sin(t * 73 + 1) * shake + dy,
    z);
  const lens = v.fov + 14 * easeIn(go, 1.6);
  camera.fov = zf === 1 ? lens : 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(lens) / 2) / zf));
  camera.updateProjectionMatrix();
  // (the key's flight on an upright screen: looking up at the door's middle while far, settled on the stand's aim by
  // B.end, no faster at the end than at the start, so the opening takes the aim on as it is)
  const lift = story.build && !dr0 ? (LOOK_UP - s.lookY) * tall() * (1 - smooth(0, B.end, bt)) : 0;
  camera.lookAt(dx, mix(s.lookY, 1.55, way) + dy + lift, mix(0, INSIDE - 6, way));

  fx.bloom.strength = 0.42 + 0.3 * surge + 0.12 * open;
  const fu2 = fx.film.uniforms;
  fu2.uTime.value = t;
  fu2.uGrain.value = 0.04 * live;
  fu2.uBlur.value = 0.13 * smooth(0.25, 0.75, go);
  for (const p of [dust, grit]) p.material.uniforms.uPx.value = renderer.getPixelRatio() * Math.min(view.h, 1000) / 800;

  if (opening) {
    // the question goes as the answer comes; at the end, the last of the picture
    gate.style.setProperty('--d3-ui', (1 - smooth(0, 0.18, o)).toFixed(3));
    canvas.style.opacity = (1 - smooth(T.fade[0], T.fade[1], o)).toFixed(3);
    if (o >= T.fade[1] && story.done) { const f = story.done; story.done = null; f(); }
  }
}

/** The window: the poster shown for its shape (frames.js), cut to it as the page cuts it (cover: filling the window,
 *  centred). The camera takes the poster's own view and draws only the part of it the window shows. */
function resize() {
  const w = innerWidth, h = innerHeight, aw = w / h;
  view.w = w; view.h = h;                        // (read here, not in every frame: reading it there forces a layout)
  renderer.setSize(w, h, false);
  INK.px.value = renderer.getPixelRatio(); INK.res.value.set(w * INK.px.value, h * INK.px.value);
  // (the pen thinner on a small screen, where the door is drawn a third of a computer's size)
  INK.w.value = clamp(Math.min(w, h) / 700, 0.6, 1);
  // (the line's pixels: 8 of the page's pixels on a computer, 6 on a phone)
  SCAN.cell.value = Math.max(3, Math.round((6 + 2 * (INK.w.value - 0.6) / 0.4) * INK.px.value));
  const f = cut ? FRAMES.find((x) => x.id === (aw <= 1 ? 'p' : 'w')) : frameFor(aw), ap = f.w / f.h;
  const crop = aw >= ap ? [0, (1 - ap / aw) / 2, 1, ap / aw] : [(1 - aw / ap) / 2, 0, aw / ap, 1];
  camera.aspect = ap;
  camera.setViewOffset(1000 * ap, 1000, crop[0] * 1000 * ap, crop[1] * 1000, crop[2] * 1000 * ap, crop[3] * 1000);
  if (fx) {
    fx.composer.setPixelRatio(renderer.getPixelRatio()); fx.composer.setSize(w, h);
    fx.sceneRT.setSize(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    fx.film.uniforms.uAspect.value = ap; fx.film.uniforms.uCrop.value.set(...crop);
  }
  if (parts) layout();
}

function draw(t) {
  // (the key's picture, once nothing of it is left, let go before the frame: letting go gives the renderer back its
  // own size, which clears the canvas)
  let ov = story.overlay;
  if (ov && (t - story.build.t0) / SLOW > ov.end) { story.overlay = null; ov.dispose(); ov = null; }
  update(t);
  fx.composer.render();
  // (the key's picture breaking, drawn over the scene: the same camera's way, as far as its plane at T_PASS)
  if (ov) {
    const bt = (t - story.build.t0) / SLOW, sd = view.sd || 1;
    ov.frame(bt, flight(bt, sd) / flight(T_PASS, sd));
  }
  const dr = story.drift;
  if (dr && dr.shown) { const f = dr.shown; dr.shown = null; f(); }
}

async function start() {
  parts = await build();
  fx = post(innerWidth, innerHeight);
  resize();
  // The shaders, built before the first frame where the graphics driver can work on them side by side, without
  // holding up the page (bound to the picture the scene is drawn into: a material is built for where it draws).
  renderer.setRenderTarget(fx.composer.readBuffer);
  for (const m of parts.inks) m.visible = true;      // (the build's ink too: it only shows after the key's flight)
  await renderer.compileAsync(scene, camera);
  for (const m of parts.inks) m.visible = false;
  renderer.setRenderTarget(null);
  // Is it worth showing here? Three frames nobody sees, small ones, of the door standing lit. The first finishes
  // building (the film's own passes, the lamp's shadow); the other two are timed, and a point on the joint is read
  // back from the last. A browser drawing without a graphics card takes a second or more over such a frame (and would
  // take ten over a full one), and one that cannot draw this kind of picture leaves that point black: either way
  // this fails and AgeGate.astro keeps the poster. (?door=3d in the address shows the scene regardless.)
  const gl = renderer.getContext(), px = new Uint8Array(4), full = renderer.getPixelRatio();
  renderer.setPixelRatio(0.3); resize();
  const frame = () => { const t = performance.now(); draw(POSTER_T); gl.readPixels(gl.drawingBufferWidth >> 1, Math.round(gl.drawingBufferHeight * 0.69), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  frame();
  const cost = Math.min(frame(), frame());
  renderer.setPixelRatio(full); resize();
  if (POSTER) {
    // a poster: one frame, kept on the canvas for tools/door3d/posters.mjs
    draw(POSTER_T);
    document.documentElement.dataset.d3poster = 'ready';
    return { renderer, get buildZoom() { return flightK() / SLOW; }, run() {}, build: () => Promise.resolve(), open: () => Promise.resolve(), stop() {} };
  }
  if (Q.get('door') !== '3d') {
    if (px[0] < 40) throw new Error('door3d: nothing is drawn here');
    if (cost > 60) throw new Error(`door3d: too slow here (${Math.round(cost)} ms for a small frame)`);
  }
  draw(POSTER_T);
  // (for tools: ?d3debug stops the scene's own clock, and window.__door3d.at(s) draws the moment s seconds into its
  // life, or into the opening once "yes" has been pressed)
  let manual = Q.has('d3debug') ? 0 : -1;
  const clock = () => (manual >= 0 ? POSTER_T + manual : POSTER_T + (performance.now() / 1000 - story.t0));   // the scene's own time
  if (manual >= 0) window.__door3d = { at(s) { manual = (story.yes >= 0 ? story.yes - POSTER_T : 0) + s; draw(clock()); } };
  // (?d3probe: the scene's parts, to switch them off one at a time while looking for what costs what)
  if (Q.has('d3probe')) window.__d3probe = { renderer, scene, camera, fx, parts };
  // the picture leans with the pointer; on a touch screen, with a finger dragged across it, and settles back when it lifts
  const onMove = (e) => view.aim.set((e.clientX / view.w - 0.5) * 2, -(e.clientY / view.h - 0.5) * 2);
  const onUp = (e) => { if (e.pointerType === 'touch') view.aim.set(0, 0); };
  const heard = [['resize', resize], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp]];
  // The graphics card's pace, not the screen's: a frame is drawn only once the card has finished the one before (a
  // fence after each frame, looked at without waiting for it). Drawn at the screen's pace, frames piled up on a fast
  // screen or a slow card, and every second or so the browser held the whole page still until the card had caught up
  // (a quarter of a second at a time, on a 165 Hz screen with a card needing 5 to 7 ms a frame).
  // (and kept smooth on a weaker card: drawing fewer than 40 frames a second, it draws fewer pixels)
  // (and no more than about 60 frames a second, by the clock: as fast as the card could finish them, a 165 Hz laptop
  // drew the door 165 times a second while its visitor read the question, its card at full power the whole time.
  // 55 a second there, 60 on a 60 Hz screen as before: scripts/pace.ts. 2026-12-10, the speed audit)
  const due = pacer();
  let raf = 0, fence = null, drawn = 0, since = 0, began = 0, pr = renderer.getPixelRatio(), held = false;
  const loop = (ms) => {
    raf = requestAnimationFrame(loop);
    if (document.hidden) { since = 0; return; }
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
    if (!since || ms - began < 1500) { since = ms; drawn = 0; return; }
    drawn++;
    if (ms - since > 1500) {
      if (story.yes < 0 && !story.build && drawn * 1000 / (ms - since) < 40 && pr > 0.8) { pr = Math.max(0.75, pr * 0.82); renderer.setPixelRatio(pr); resize(); }
      since = ms; drawn = 0;
    }
  };
  return {
    /** (its renderer, for the key's flight drawn before the door comes alive: door3d/shatter.js) */
    renderer,
    /** Comes alive: from the poster's own moment, framed and lit as it is. For the key's flight (AgeGate.astro): cut,
     *  framed as the film's last frame (16:9 or upright); lean: false, not leaning with the pointer (the film does not);
     *  hold: one frame drawn now, so that everything it needs is on the card, and no more until open(). */
    run(o = {}) {
      cut = !!o.cut;
      story.t0 = performance.now() / 1000;
      // (the window may have changed since the scene was made ready)
      resize(); draw(clock());
      for (const [ev, fn] of heard) if (o.lean !== false || ev === 'resize') addEventListener(ev, fn);
      held = !!o.hold;
      if (manual < 0 && !held) raf = requestAnimationFrame(loop);
    },
    /** The key's flight, from the press: the camera's one way in (flight), the picture breaking over the scene
     *  (o.overlay, door3d/shatter.js, its first frame now: box, the canvas on the screen; shown, the key's picture), a
     *  beat of black, the door drawn in a comic's ink from the ground up and made real from the screen's edges in to its
     *  red line (B, FRONT, BUILD). Resolves at B.end,
     *  the camera at its stand and still coming in at buildZoom of its distance a second, for open() to carry on (drift:
     *  { zoom: buildZoom }). Framed as the flight's cut, not leaning with the pointer. */
    build(o = {}) {
      cut = true;
      story.t0 = performance.now() / 1000;
      story.build = { t0: POSTER_T };
      const done = new Promise((res) => { story.built = res; });
      LIGHT.extent.value = 1;
      resize();
      if (o.overlay) { story.overlay = o.overlay; o.overlay.start(o.box, o.shown); }
      draw(clock());
      for (const [ev, fn] of heard) if (ev === 'resize') addEventListener(ev, fn);
      held = false;
      if (manual < 0) raf = requestAnimationFrame(loop);
      return done;
    },
    get buildZoom() { return flightK() / SLOW; },
    /** "Yes": resolves once the picture has gone and the page is all there is. The opening's clock starts two frames
     *  on: the answer's own work on the page (AgeGate.astro) is done in the first, so none of its moments are skipped.
     *  drift: the movement the key's film hands over (per second: zoom, how much the picture grows; x and y, how far it
     *  moves, in the frame's widths and heights), carried on as the camera's own; scale: how much nearer than the poster
     *  the film has come (the page's push on it); lag: how long ago the film arrived; shown: called once the first frame
     *  with it is drawn, for the film to go from then. */
    open(o = {}) {
      canvas.style.transition = 'none';
      if (o.drift || o.shown) {
        const d = o.drift || {}, v = view.v, s = stand(v.hero.yb, v.hero.yt, v.fov);
        const hh = 2 * s.d * Math.tan(THREE.MathUtils.degToRad(v.fov) / 2);      // the frame's height on the door, metres
        // (the picture moving left is the camera moving right; down, the camera rising; growing, the camera coming in.
        // By the clock, from the film's arrival, lag seconds ago: the film goes on moving under the scene for a moment,
        // in step with it, AgeGate.astro)
        // (after the key's flight: from the moment it passed its stand, B.end, so the way in goes on unbroken)
        const late = story.build ? Math.max(0, clock() - story.build.t0 - B.end * SLOW) : 0;
        story.drift = { t0: clock() - (o.lag || late), vx: -(d.x || 0) * hh * camera.aspect, vy: (d.y || 0) * hh, zoom: d.zoom || 0, zf: o.scale || 1, shown: o.shown || null };
      }
      if (held) { held = false; if (manual < 0) raf = requestAnimationFrame(loop); }
      return new Promise((done) => { story.done = done; requestAnimationFrame(() => requestAnimationFrame(() => { story.yes = clock(); })); });
    },
    stop() { cancelAnimationFrame(raf); if (story.overlay) { story.overlay.dispose(); story.overlay = null; } for (const [ev, fn] of heard) removeEventListener(ev, fn); try { if (fence) gl.deleteSync(fence); renderer.dispose(); renderer.forceContextLoss(); } catch {} letGo(); canvas.remove(); },
  };
}
/** The scene, built and warm: its three handles. */
export const ready = start();
