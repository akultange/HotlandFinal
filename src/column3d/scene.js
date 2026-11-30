// The artists' column (ModelsColumn.astro loads this only where a graphics card can draw it).
// Gio's idea (2026-11-30): a concrete column, turning as the page scrolls, carrying the artists. One square pillar,
// 1.6 m a side, cast in the same formwork concrete as the 18+ door's slabs (tools/column3d/textures.py), stands in
// the dark of the same place: a wall far behind it with the club's red seam of light in a joint, a wet stone floor
// that shows it all upside down, haze, dust in the lamp. On each of its four faces an artist's print is pasted, torn
// out of the newspaper as every picture on the site is (the six tears of styles/cut.css), her photograph framed on
// her eyes as everywhere else (data/artists.ts). A warm lamp stands on the face that looks at us; as the page
// scrolls the pillar turns, a quarter turn per artist, the next face coming round from the right into the light.
// Four faces carry seven artists (or twenty-seven): a face takes the artist it will show while it is turned away.
// Under the pointer the print in the light shows her second photograph; a click opens her story (the page's).
//
// The section's first stretch of scroll is the column's own: the camera stands back and sees all of it, from its
// foot in the wet floor to where it goes up into the dark, the room round it, the seam; the lamp is struck, and the
// camera walks in to the first artist. At the end the light goes down as the page moves on.
// start(canvas, { artists, lit, small, still }) -> a handle: set({ turn, intro, enter, leave, drift }), run(on),
// resize(), pick(x, y), front(), hover(on), dispose(). `turn` counts artists (0 = the first in front, 1.5 = halfway
// to the third...), `intro` 0..1 across the column's own stretch, `enter` 0..1 as the section comes up, `leave`
// 0..1 as it goes, `drift` 0..1 across the artists' part.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { TEARS } from './tears.js';
import pillarC from './assets/pillar-c.webp?url';
import pillarN from './assets/pillar-n.webp?url';
import pillarO from './assets/pillar-o.webp?url';
import paperN from './assets/paper-n.webp?url';
import floorM from '../door3d/assets/floor-m.webp?url';
import floorR from '../door3d/assets/floor-r.webp?url';
import hazeT from '../door3d/assets/haze.webp?url';
import wallC from '../door3d/assets/wall-c.webp?url';
import wallN from '../door3d/assets/wall-n.webp?url';
import wallO from '../door3d/assets/wall-o.webp?url';

// ---------- measures (metres) ----------
const S = 1.6;                       // the pillar's side
const TALL = 16;                     // its height: its top is never in the picture
const PW = 1.14, PH = PW * 4 / 3;    // a print, 3:4 as every portrait on the site
const PY = 1.86;                     // the height of a print's middle: eye level, a little above
const BACK_Z = -7.2;                 // the wall behind
const SEAM_X = 3.7;                  // the red seam in it, well right of the pillar
const TEX_W = 768, TEX_H = 1024;     // a print's picture
const KEY_ANGLE = 0.32;              // the lamp's cone (half its angle), all of it penumbra: no edge to its pool, only a
                                     // fall from the print up into the dark
const REST = -0.4;                   // the pillar at rest stands a little turned, the next face showing on the right

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export async function start(canvas, { artists, lit = '#ff2d2d', small = false, still = false }) {
  const N = artists.length;
  const Q = new URLSearchParams(location.search);
  const MSAA = Q.has('msaa') ? +Q.get('msaa') : small ? 2 : 4, REFL = Q.has('refl') ? +Q.get('refl') : small ? 512 : 1024;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('msaa') });
  renderer.setPixelRatio(Q.has('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  // the page's own black, so the picture's edges meet the page without a seam
  const GROUND = new THREE.Color(0x0e0d0d);
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  scene.fog = new THREE.FogExp2(GROUND.getHex(), 0.052);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.3, 120);
  const RED = new THREE.Color(lit);                       // the light of the hour (red; amber after four)

  // ---------- pictures ----------
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = async (url, { srgb = false, repeat = false } = {}) => {
    const t = await loader.loadAsync(url);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    return t;
  };
  const [pc, pn, po, paper, fm, fr, hz, wc, wn, wo] = await Promise.all([
    tex(pillarC, { srgb: true, repeat: true }), tex(pillarN, { repeat: true }), tex(pillarO, { repeat: true }), tex(paperN, { repeat: true }),
    tex(floorM, { repeat: true }), tex(floorR, { repeat: true }), tex(hazeT, { repeat: true }),
    tex(wallC, { srgb: true, repeat: true }), tex(wallN, { repeat: true }), tex(wallO, { repeat: true }),
  ]);

  // ---- what polished things reflect: a dark room, one warm lamp high in front, the red seam behind
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x010102);
  const glow = (color, power, pos, size) => { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) })); m.position.set(...pos); envScene.add(m); };
  glow(0xfff0e4, 6, [-4, 9, 8], 2.2);
  glow(0x9aa6c0, 0.5, [0, 3, 14], 7);
  glow(RED.getHex(), 5, [SEAM_X, 2, BACK_Z], 1.4);
  const env = pm.fromScene(envScene, 0.04).texture;

  // ---------- the pillar ----------
  // four faces and nothing more (its top and its foot are out of the picture or in the floor); each face its own
  // strip of the two-face picture (pillar-c/n/o: faces 0 and 2 take its left half, 1 and 3 its right), the picture
  // repeating upward every 4.8 m, the pour joints at the same heights round the pillar
  const pillar = new THREE.Group();
  scene.add(pillar);
  const concrete = new THREE.MeshStandardMaterial({ map: pc, normalMap: pn, aoMap: po, roughnessMap: po, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(1.6, 1.6), envMap: env, envMapIntensity: 0.22 });
  // (a damp band at the foot, where the wet floor wicks up into the stone)
  concrete.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.34, vY)) * (0.6 + 0.4 * smoothstep(0.0, 0.05, vY));\ndiffuseColor.rgb *= mix(1.0, 0.3, smoothstep(2.9, 6.2, vY));');
    // (and higher up the stone takes less and less of the lamp, so the pillar goes up into the dark)
  };
  const faces = [];
  for (let f = 0; f < 4; f++) {
    const g = new THREE.PlaneGeometry(S, TALL, 1, 1);
    const uv = g.attributes.uv;
    const u0 = f % 2 ? 0.5 : 0, v1 = TALL / 4.8;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * 0.5, uv.getY(i) * v1 + (f > 1 ? 0.37 : 0));
    g.setAttribute('uv1', g.attributes.uv.clone());
    const m = new THREE.Mesh(g, concrete);
    m.position.y = TALL / 2;
    // face 0 looks at us; 1 is on the right; 2 behind; 3 on the left (the pillar turns them round, right to left)
    const a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][f];
    m.rotation.y = a;
    m.position.x = Math.sin(a) * S / 2;
    m.position.z = Math.cos(a) * S / 2;
    m.castShadow = m.receiveShadow = true;
    pillar.add(m);
    faces.push({ mesh: m, angle: a, shows: -999, print: null });
  }

  // ---------- the prints ----------
  // Each artist's print is drawn once, into a picture: the paper torn along one of the site's six tears, its white
  // fibre between the paper's edge and the printed picture's, her photograph framed on her eyes, a breath of the
  // paste's stain; and (on a computer) the same for her second photograph, which the pointer brings in.
  const blank = new THREE.DataTexture(new Uint8Array([10, 10, 11, 0]), 1, 1);
  blank.needsUpdate = true;
  const tears = TEARS.map((t) => ({ out: new Path2D(t.out), in: new Path2D(t.in) }));
  const torn = document.documentElement.classList.contains('torn');
  const prints = artists.map(() => ({ main: null, hot: null, loading: false }));
  const img = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const fibre = (() => {   // the paper's own grain, once
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'); const d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = 228 + Math.floor(hash(i * 0.37) * 22); d.data[i] = v; d.data[i + 1] = v - 2; d.data[i + 2] = v - 7; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return c;
  })();
  function draw(photo, i, frame) {
    const c = document.createElement('canvas');
    c.width = TEX_W; c.height = TEX_H;
    const x = c.getContext('2d');
    const t = tears[i % tears.length];
    x.save(); x.scale(TEX_W / 1000, TEX_H / 1000);
    if (torn) {
      x.fillStyle = x.createPattern(fibre, 'repeat');
      x.fill(t.out);                                     // the paper
      x.clip(t.in);                                      // the printed picture inside its own tear
    } else {
      // (HotlandFinal: clean-cut, as every frame on the site is now; the tears wait behind html.torn, cut.css) a
      // print on black stock, a hair of the stock showing round the picture
      x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, 1000, 1000);
      x.beginPath(); x.rect(12, 10, 976, 980); x.clip();
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (photo) {
      // framed as the site frames her: her eyes at (ox, oy) of the print, the photo zoomed z about them
      const z = frame ? frame.z : 1, ox = frame ? frame.ox : 0.5, oy = frame ? frame.oy : 0.5, ex = frame ? frame.x : 0.5, ey = frame ? frame.y : 0.5;
      x.filter = 'contrast(1.06) saturate(0.92)';
      x.drawImage(photo, (ox - z * ex) * TEX_W, (oy - z * ey) * TEX_H, z * TEX_W, z * TEX_H);
      x.filter = 'none';
    } else { x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, TEX_W, TEX_H); }
    x.restore();
    if (!torn) {
      // a hairline of steel round the clean print
      x.strokeStyle = 'rgba(167,174,179,0.32)'; x.lineWidth = Math.max(1, TEX_W / 600);
      x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, TEX_W - x.lineWidth, TEX_H - x.lineWidth);
    }
    // the paste: a faint stain soaked through here and there, darker at the bottom where it ran
    x.globalCompositeOperation = 'source-atop';
    for (let k = 0; k < (torn ? 5 : 0); k++) {
      const cx = hash(i * 9.1 + k) * TEX_W, cy = (0.35 + 0.65 * hash(i * 3.7 + k * 1.3)) * TEX_H, r = (0.12 + 0.2 * hash(i + k * 7.7)) * TEX_W;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(70,58,38,0.10)'); g.addColorStop(1, 'rgba(70,58,38,0)');
      x.fillStyle = g; x.fillRect(0, 0, TEX_W, TEX_H);
    }
    x.globalCompositeOperation = 'source-over';
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = aniso;
    return tx;
  }
  async function want(i) {
    const p = prints[i];
    if (p.main || p.loading || p.failed) return;
    p.loading = true;
    const a = artists[i];
    try {
      const [m, h] = await Promise.all([img(a.src), a.hot && !small ? img(a.hot).catch(() => null) : null]);
      p.main = draw(m, i, a.frame && { ...a.frame.a, ox: a.frame.ox, oy: a.frame.oy });
      if (h) p.hot = draw(h, i, a.frame && a.frame.b ? { ...a.frame.b, ox: a.frame.ox, oy: a.frame.oy } : a.frame && { ...a.frame.a, ox: a.frame.ox, oy: a.frame.oy });
      dirty = true;
    } catch { p.loading = false; p.failed = true; }
  }
  // the print's surface: the paper's relief under the lamp, a little sheen where the paste is still wet; and her
  // second photograph mixed in under the pointer
  const printGeo = new THREE.PlaneGeometry(PW, PH, 1, 1);
  const pr = printGeo.attributes.uv;
  printGeo.setAttribute('uv1', pr.clone());
  for (const fc of faces) {
    const mat = new THREE.MeshStandardMaterial({ map: blank, normalMap: paper, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.66, metalness: 0, alphaTest: 0.5, envMap: env, envMapIntensity: 0.18 });
    mat.normalMap = paper.clone(); mat.normalMap.repeat.set(PW / 0.6, PH / 0.6); mat.normalMap.wrapS = mat.normalMap.wrapT = THREE.RepeatWrapping;
    const u = { uHot: { value: 0 }, uMap2: { value: blank } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D uMap2; uniform float uHot;')
        .replace('#include <map_fragment>', /* glsl */`
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, texture2D( uMap2, vMapUv ).rgb, uHot );
          diffuseColor *= sampledDiffuseColor;`);
    };
    mat.customProgramCacheKey = () => 'print';
    const m = new THREE.Mesh(printGeo, mat);
    m.position.set(0, PY - TALL / 2, 0.004);
    m.rotation.z = (hash(faces.indexOf(fc) * 5.3) - 0.5) * 0.035;   // pasted by hand: a little off true
    m.receiveShadow = true;
    fc.mesh.add(m);
    fc.print = { mesh: m, mat, u };
  }

  // ---------- the room ----------
  // the wall far behind: the door's wall concrete, almost lost in the dark; the club's seam of red light in a joint
  const wallMat = new THREE.MeshStandardMaterial({ map: wc, normalMap: wn, aoMap: wo, roughnessMap: wo, roughness: 1, normalScale: new THREE.Vector2(1.4, 1.4), color: 0x9a9ca0, envMap: env, envMapIntensity: 0.1 });
  for (const t of [wc, wn, wo]) t.repeat.set(40 / 4.932, 20 / 5.2);
  const wallGeo = new THREE.PlaneGeometry(40, 20);
  wallGeo.setAttribute('uv1', wallGeo.attributes.uv.clone());
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.set(0, 10, BACK_Z);
  wall.receiveShadow = true;
  scene.add(wall);
  const seamU = { uPower: { value: 0 }, uTime: { value: 0 }, uRed: { value: RED.clone() } };
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 14), new THREE.ShaderMaterial({
    uniforms: seamU, toneMapped: false, fog: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower, uTime; uniform vec3 uRed; varying vec2 vUv;
      void main() { float y = vUv.y; float a = smoothstep(0.0, 0.03, y) * (0.55 + 0.45 * exp(-pow((y - 0.16) / 0.16, 2.0)));
        float x = 1.0 - abs(vUv.x - 0.5) * 2.0; float hot = pow(x, 3.0);
        gl_FragColor = vec4((uRed * (1.6 + 3.0 * hot) + vec3(1.0, 0.85, 0.82) * hot * 1.8) * a * uPower, 1.0); }`,
  }));
  seam.position.set(SEAM_X, 7, BACK_Z + 0.02);
  scene.add(seam);
  // its glow on the wall either side of it
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(7, 14), new THREE.ShaderMaterial({
    uniforms: seamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower; uniform vec3 uRed; varying vec2 vUv;
      void main() { float x = abs(vUv.x - 0.5) * 2.0; float y = vUv.y; float a = exp(-x * 14.0) * 0.5 + exp(-x * 3.5) * 0.14 + exp(-x * 1.2) * 0.03;
        a *= smoothstep(0.0, 0.06, y) * (0.5 + 0.5 * exp(-pow((y - 0.18) / 0.22, 2.0)));
        gl_FragColor = vec4(uRed * a * uPower * 0.55, 1.0); }`,
  }));
  halo.position.set(SEAM_X, 7, BACK_Z + 0.04);
  scene.add(halo);

  // the floor: wet stone (the door's), showing the pillar, the prints and the seam upside down, broken by ripples
  const floor = new Reflector(new THREE.PlaneGeometry(60, 40), {
    textureWidth: REFL, textureHeight: REFL, clipBias: 0.003,
    shader: {
      name: 'WetStone',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMask: { value: fm }, uRipple: { value: fr }, uTime: seamU.uTime, uPower: seamU.uPower, uKey: { value: 0 }, uRed: seamU.uRed, uFog: { value: new THREE.Vector4(GROUND.r, GROUND.g, GROUND.b, 0.052) }, uSeam: { value: new THREE.Vector2(SEAM_X, BACK_Z) } },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main() { vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse, uMask, uRipple; uniform float uTime, uPower, uKey; uniform vec3 uRed; uniform vec4 uFog; uniform vec2 uSeam;
        varying vec4 vUv; varying vec3 vW;
        void main() {
          vec3 m = texture2D(uMask, vW.xz / 8.0).rgb;                       // r: how wet, g: joints, b: grain
          vec2 rip = (texture2D(uRipple, vW.xz / 2.3 + vec2(uTime * 0.004, uTime * 0.002)).rg - 0.5) * 2.0;
          float wet = smoothstep(0.1, 0.55, m.r);
          vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
          vec4 uv = vUv; uv.xy += rip * mix(0.04, 0.01, wet) * uv.w;
          vec3 refl = texture2DProj(tDiffuse, uv).rgb;
          vec4 uv2 = vUv; uv2.xy += rip.yx * mix(0.07, 0.016, wet) * uv2.w;
          refl = mix(refl, texture2DProj(tDiffuse, uv2).rgb, 0.4);
          float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.4);
          float mirror = mix(0.08, 0.9, fres) * mix(0.3, 1.0, wet) * (1.0 - 0.7 * m.g);
          // the stone itself: nearly black; the seam's red lying on it in a long streak toward us
          vec2 s = vW.xz - uSeam;
          float redOn = exp(-abs(s.x) / (0.5 + max(s.y, 0.0) * 0.25)) * exp(-max(s.y, 0.0) * 0.18) * uPower * (0.5 + 0.5 * m.b);
          // and the lamp's pool round the pillar's foot
          float pool = exp(-dot(vW.xz - vec2(-0.2, 1.4), vW.xz - vec2(-0.2, 1.4)) / 5.0) * uKey;
          vec3 col = vec3(0.007, 0.007, 0.008) * (0.55 + 0.9 * m.b) + uRed * redOn * 0.05 + vec3(0.03, 0.026, 0.022) * pool * (0.4 + 0.6 * m.b) * (1.0 - 0.5 * wet) + refl * mirror;
          // where the pillar stands on it, the stone is in its shadow (round, so it holds as the pillar turns)
          col *= 0.35 + 0.65 * smoothstep(0.0, 0.9, length(vW.xz) - ${(S * 0.56).toFixed(3)});
          col *= 1.0 - 0.35 * m.g;
          float f = 1.0 - exp(-uFog.w * uFog.w * dist * dist);
          gl_FragColor = vec4(mix(col, uFog.rgb, f), 1.0);
        }`,
    },
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -4);
  scene.add(floor);

  // ---------- the light ----------
  // the lamp: warm white, high in front on the left, narrow, on the face that looks at us; it throws the pillar's
  // shadow back across the floor
  const key = new THREE.SpotLight(0xfff0e2, 0, 30, KEY_ANGLE, 1.0, 1.6);
  key.position.set(-1.3, 9.8, 4.4);
  key.target.position.set(Math.sin(REST) * S / 2 + 0.05, PY - 0.15, Math.cos(REST) * S / 2);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.camera.near = 3; key.shadow.camera.far = 20; key.shadow.radius = 3;
  scene.add(key, key.target);
  // the seam's light: red on the faces turned toward it, and the edge of the one in front
  const reds = [[SEAM_X - 0.1, 0.9, BACK_Z + 0.6, 1.0], [SEAM_X - 0.1, 3.0, BACK_Z + 0.6, 0.8], [SEAM_X - 0.6, 1.8, -2.4, 0.55]].map(([x, y, z, k]) => { const l = new THREE.PointLight(RED, 0, 14, 1.6); l.position.set(x, y, z); l.userData.k = k; scene.add(l); return l; });
  // the club's red from the right, low: on the face that comes round next, and grazing the edge of the one in front
  const side = new THREE.SpotLight(RED, 0, 24, 0.42, 0.85, 1.6);
  side.position.set(4.6, 2.6, 3.4);
  side.target.position.set(0.3, 2.0, 0);
  scene.add(side, side.target);
  // a cool edge from behind on the left, so the pillar's far side doesn't sink into the black
  const rim = new THREE.SpotLight(0xa9b8d6, 0, 30, 0.5, 0.7, 1.6);
  rim.position.set(-4.2, 6.5, -4.6);
  rim.target.position.set(0, 2.2, 0);
  scene.add(rim, rim.target);
  const hemi = new THREE.HemisphereLight(0x1c2028, 0x070506, 0.25);
  scene.add(hemi);

  // the lamp's beam in the haze: a cone of light from the lamp to the print, faint, drifting with the haze
  const beamLen = key.position.distanceTo(key.target.position);
  const beamGeo = new THREE.ConeGeometry(Math.tan(KEY_ANGLE * 0.55) * beamLen, beamLen, 48, 1, true);
  beamGeo.translate(0, -beamLen / 2, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beamU = { uPower: { value: 0 }, uHaze: { value: hz }, uTime: seamU.uTime, uLen: { value: beamLen } };
  const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
    uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform float uPower, uTime, uLen; uniform sampler2D uHaze; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main() { float along = clamp(vP.z / uLen, 0.0, 1.0);
        float edge = pow(abs(dot(vN, vV)), 1.6);                       // brightest through the middle of the cone
        float haze = texture2D(uHaze, vec2(vP.x * 0.18 + uTime * 0.01, vP.y * 0.12 - uTime * 0.006)).r;
        float a = edge * (0.25 + 0.75 * along) * smoothstep(1.0, 0.82, along) * (0.4 + 1.2 * haze);
        gl_FragColor = vec4(vec3(1.0, 0.93, 0.85) * a * 0.05 * uPower, 1.0); }`,
  }));
  beam.position.copy(key.position);
  beam.lookAt(key.target.position);
  scene.add(beam);

  // dust in the air: bright only where the lamp's cone passes, red near the seam
  const DUST = small ? 500 : 1100;
  const dpos = new Float32Array(DUST * 3), dseed = new Float32Array(DUST * 4);
  for (let i = 0; i < DUST; i++) {
    dpos.set([mix(-3.2, 3.2, hash(i * 1.7)), mix(0, 6.5, hash(i * 2.9)), mix(-3, 5.5, hash(i * 4.3))], i * 3);
    dseed.set([hash(i * 7.1), hash(i * 8.3), hash(i * 9.7), hash(i * 11.9)], i * 4);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dg.setAttribute('seed', new THREE.BufferAttribute(dseed, 4));
  const dustU = { uTime: seamU.uTime, uPx: { value: 1 }, uKey: { value: 0 }, uPower: seamU.uPower, uRed: seamU.uRed, uLamp: { value: key.position.clone() }, uAim: { value: key.target.position.clone().sub(key.position).normalize() } };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: /* glsl */`attribute vec4 seed; uniform float uTime, uPx, uKey, uPower; uniform vec3 uRed, uLamp, uAim; varying vec3 vCol; varying float vA;
      void main() {
        vec3 p = position; float t = uTime * (0.02 + seed.x * 0.03);
        p.x += sin(t * 6.3 + seed.y * 6.3) * 0.35 + uTime * 0.01 * (seed.z - 0.4);
        p.y += sin(t * 4.1 + seed.z * 6.3) * 0.25 - uTime * 0.012 * (0.3 + seed.w);
        p.z += cos(t * 5.0 + seed.w * 6.3) * 0.3;
        p.y = mod(p.y, 6.5); p.x = mod(p.x + 3.2, 6.4) - 3.2;
        vec3 d = normalize(p - uLamp);
        float cone = smoothstep(${Math.cos(KEY_ANGLE * 1.25).toFixed(4)}, ${Math.cos(KEY_ANGLE * 0.55).toFixed(4)}, dot(d, uAim)) * uKey;
        float red = exp(-length(p.xz - vec2(${SEAM_X.toFixed(2)}, -2.0)) / 1.6) * uPower;
        vCol = vec3(1.0, 0.93, 0.84) * cone * 1.3 + uRed * red * 0.35;
        vA = 0.3 + 0.7 * seed.w;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uPx * (0.8 + 1.6 * seed.y) * 9.0 / max(-mv.z, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`varying vec3 vCol; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol * smoothstep(1.0, 0.15, r) * vA, 1.0); }`,
  }));
  dust.frustumCulled = false;
  dust.renderOrder = 5;
  scene.add(dust);

  // ---------- post: bloom, then the film's own look (the door's: edges falling off, grain, a breath of fringe) ----------
  let W = 1, H = 1;
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: MSAA });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; varying vec2 vUv;
      float ok(float v) { return (v >= 0.0 && v <= 48.0) ? v : (v > 48.0 ? 48.0 : 0.0); }
      void main() { vec3 c = texture2D(tDiffuse, vUv).rgb; gl_FragColor = vec4(ok(c.r), ok(c.g), ok(c.b), 1.0); }`,
  }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.45, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uGrain: { value: 0.035 }, uFade: { value: 0 }, uGround: { value: new THREE.Color(0x0e0d0d) } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uTime, uAspect, uGrain, uFade; uniform vec3 uGround; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec2 c = vUv - 0.5; float r2 = dot(c, c);
        vec2 off = c * r2 * 0.006;
        vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        col = col * col * (3.0 - 2.0 * col) * 0.5 + col * 0.5;
        vec2 v = c * vec2(min(uAspect, 1.0) * 0.5 + 0.5, 1.0);
        col *= mix(1.0, smoothstep(0.95, 0.25, length(v) * 1.1), 0.6);
        float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime * 7.0) * 100.0) - 0.5;
        col += g * uGrain * (0.35 + 0.9 * (1.0 - dot(col, vec3(0.33))));
        // the page's black at the top and the foot, so the picture rises out of the page and sinks back into it
        float edge = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        col = mix(uGround, col, edge * (1.0 - uFade));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  composer.addPass(film);

  // ---------- framing ----------
  // a computer: the pillar a little right of the middle (the words stand on the left), seen from just under eye
  // level so it towers; a phone: the pillar in the middle, the print in the upper part, the words under it
  const look = new THREE.Vector3();
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // where the camera stands: wide, for the column's own stretch; close, for the artists (and the two blended)
  const SHOTS = {
    wide: { pos: [-0.9, 0.95, 12.8], look: [0.15, 3.1, 0], fov: 33, shift: -2.4 },
    near: { pos: [-0.45, 1.12, 8.6], look: [0.1, 1.98, 0], fov: 27, shift: -3.4 },
    wideTall: { pos: [-0.4, 0.95, 12.5], look: [0.05, 3.4, 0], fov: 46, shift: 0 },
    nearTall: { pos: [-0.25, 1.15, 8.1], look: [0.05, 2.08, 0], fov: 39, shift: 0 },
  };
  function frame() {
    const tallScreen = W / H < 0.9;
    const a = tallScreen ? SHOTS.wideTall : SHOTS.wide, b = tallScreen ? SHOTS.nearTall : SHOTS.near;
    const e = ease(clamp(st.intro)), d = st.drift, out = smooth(0, 1, st.leave);
    const sway = still ? 0 : Math.sin(d * Math.PI) * 0.22;
    camera.position.set(mix(a.pos[0], b.pos[0], e) + sway, mix(a.pos[1], b.pos[1], e) + out * 0.6, mix(a.pos[2], b.pos[2], e) - 0.5 * d * e);
    look.set(mix(a.look[0], b.look[0], e), mix(a.look[1], b.look[1], e) + out * 1.2, 0);
    camera.lookAt(look);
    camera.fov = mix(a.fov, b.fov, e);
    camera.filmGauge = 35;
    camera.filmOffset = mix(a.shift, b.shift, e);      // (lens shift: the pillar right of the middle, still square on)
    camera.updateProjectionMatrix();
  }

  // ---------- state ----------
  const st = { turn: 0, intro: 0, enter: 0, leave: 0, drift: 0 };
  const shown = { turn: 0 };
  let hot = 0, hotTo = 0, running = false, raf = 0, dirty = true, lastT = 0, flick = 0, struck = false;
  const t0 = performance.now();

  /** The artist a face carries: the one nearest the turn that comes round to that face (the line loops). */
  function assign(turn) {
    for (let f = 0; f < 4; f++) {
      const k = f + 4 * Math.round((turn - f) / 4);          // the step nearest the turn that faces f shows
      const i = ((k % N) + N) % N;
      const fc = faces[f];
      const p = prints[i];
      if (!p.main) want(i);
      const tex1 = p.main || blank, tex2 = p.hot || p.main || blank;
      if (fc.shows !== i || fc.print.mat.map !== tex1) {
        fc.shows = i;
        fc.print.mat.map = tex1;
        fc.print.u.uMap2.value = tex2;
      }
    }
    // the ones about to come round are loaded before they are needed
    for (let d = -2; d <= 2; d++) want((((Math.round(turn) + d) % N) + N) % N);
  }

  function update(now) {
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
    lastT = now;
    const t = (now - t0) / 1000;
    // the pillar follows the page with a little weight, never behind by much
    const k = still ? 1 : 1 - Math.exp(-dt * 7.5);
    shown.turn += (st.turn - shown.turn) * k;
    if (Math.abs(st.turn - shown.turn) < 1e-4) shown.turn = st.turn;
    pillar.rotation.y = REST - shown.turn * Math.PI / 2;
    assign(shown.turn);
    hot += (hotTo - hot) * (1 - Math.exp(-dt * 6));
    const front = faces[((Math.round(shown.turn) % 4) + 4) % 4];
    for (const fc of faces) fc.print.u.uHot.value = fc === front ? hot : 0;

    // the lights: the seam glows up as the section comes; the lamp is struck once it is here (a flicker, the first
    // time), and both dim as it goes
    const on = smooth(0.1, 0.8, st.enter) * (1 - 0.85 * smooth(0, 1, st.leave));
    if (!struck && st.intro > 0.06) { struck = true; flick = still ? 0 : 1; }
    flick = Math.max(0, flick - dt * 1.6);
    const sputter = flick > 0 ? (hash(Math.floor(t * 22)) > 0.45 + 0.5 * (1 - flick) ? 1 : 0.18) : 1;
    const keyOn = (struck ? 1 : 0) * smooth(0.04, 0.3, st.intro) * sputter * (1 - 0.9 * smooth(0, 1, st.leave));
    key.intensity = 380 * keyOn;
    side.intensity = 34 * on;
    rim.intensity = 60 * on;
    hemi.intensity = 0.25 * (0.3 + 0.7 * on);
    for (const l of reds) l.intensity = 9 * l.userData.k * on;
    seamU.uPower.value = on;
    seamU.uTime.value = t;
    floor.material.uniforms.uKey.value = keyOn;
    beamU.uPower.value = keyOn;
    dustU.uKey.value = keyOn;
    film.uniforms.uTime.value = t;
    film.uniforms.uFade.value = 1 - smooth(0, 0.6, st.enter) * (1 - smooth(0.4, 1, st.leave));
    frame();
  }

  function render(now = performance.now()) { update(now); composer.render(); dirty = false; }
  const loop = (now) => {
    raf = 0;
    if (!running) return;
    render(now);
    raf = requestAnimationFrame(loop);
  };

  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setSize(W, H, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(W, H);
    bloom.resolution.set(W, H);
    camera.aspect = W / H;
    film.uniforms.uAspect.value = W / H;
    dustU.uPx.value = renderer.getPixelRatio() * H / 800;
    frame();
    dirty = true;
  }
  resize();
  assign(0);
  render();

  // ---------- picking: where on the screen the print in the light is, and whether the pointer is on it ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const frontFace = () => faces[((Math.round(shown.turn) % 4) + 4) % 4];
  const corners = [[-PW / 2, -PH / 2], [PW / 2, -PH / 2], [PW / 2, PH / 2], [-PW / 2, PH / 2]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  return {
    /** Drive it: turn (artists), enter and leave (0..1), drift (0..1 across the pinned part). */
    set(s) { Object.assign(st, s); dirty = true; },
    /** Draw only while it can be seen. */
    run(on) {
      running = on;
      if (on && !raf) { lastT = 0; raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    resize,
    render,
    /** Is the point (CSS px in the canvas) on the print in the light? */
    pick(x, y) {
      ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObject(frontFace().print.mesh, false).length > 0;
    },
    /** The print in the light, as a box on the screen (CSS px in the canvas): her story's portrait flies from there. */
    front() {
      const m = frontFace().print.mesh;
      m.updateWorldMatrix(true, false);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const c of corners) {
        const p = c.clone().applyMatrix4(m.matrixWorld).project(camera);
        const x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
    },
    /** The pointer is on the print in the light: her second photograph comes in. */
    hover(on) { hotTo = on ? 1 : 0; },
    dispose() {
      this.run(false);
      for (const p of prints) { p.main?.dispose(); p.hot?.dispose(); }
      composer.dispose(); renderer.dispose();
    },
  };
}
