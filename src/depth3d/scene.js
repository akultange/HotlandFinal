// The artists stepping out of their portraits (ModelsDepth.astro loads this only where a graphics card can draw it).
// The client on the colonnade (take four): "the artist section was better before, it was 3D, now it's not 3D at all…
// try something else completely". What made the column read as 3D was the turning and the angle; the colonnade stood
// square in front of every picture. So: one portrait, big, on a panel of blackened steel that stands on a pivot in
// the dark like a pivoting door, seen from three quarters; and the artist stands out of her own picture. Each
// portrait is cut by macOS's own person segmentation (tools/artists3d: public/media/<photo>-mask.webp, red where she
// is, green the same blurred), so she stands a quarter of a metre in front of her room, her figure a little rounded
// toward us (the blurred mask lifts her middle), a rim of warm light round her, and where she stood in the picture
// her shadow is left. Her feet and her hair come out over the frame's edge. As the page scrolls the camera goes round
// her, so she moves against her room; between two artists the panel turns half round on its pivot, and the next
// artist is on its other face. The floor is the door's wet stone; the club's red seam stands far behind.
// start(canvas, { artists, lit, small, still }) -> a handle: set({ pos, orbit, intro, enter, leave, clear, mx, my }),
// run(on), resize(), render(), pick(x, y) -> the artist under the point (or -1), box() -> her portrait on the screen,
// dispose(). `pos` counts artists (0: the first facing us; 0.5: the panel half turned), `orbit` the same count
// without the holds (the camera goes round at the page's pace, even while she stands), `mx`, `my` the pointer.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import floorM from '../door3d/assets/floor-m.webp?url';
import floorR from '../door3d/assets/floor-r.webp?url';

// ---------- measures (metres) ----------
const PH = 2.0, PW = PH * 3 / 4;          // her photograph, 3:4, as big as a person
const CROP = { l: 0.035, r: 0.035, t: 0.045, b: 0.075 };   // the frame's window: the picture less this all round
const WIN_W = PW * (1 - CROP.l - CROP.r), WIN_H = PH * (1 - CROP.t - CROP.b);
const RIM = 0.085;                        // the steel round the window
const SLAB = 0.06;                        // the panel's thickness
const LIFT = 0.42;                        // the panel stands this far off the floor, on its pivot
const MID_Y = LIFT + RIM + WIN_H / 2;     // the window's middle
const OUT = 0.24;                         // how far she stands out of her picture
const ROUND = 0.12;                       // and how much more her middle than her edges

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export async function start(canvas, { artists, lit = '#ff2d2d', small = false, still = false }) {
  const N = artists.length;
  const Q = new URLSearchParams(location.search);
  const num = (k, d) => (Q.has(k) && Q.get(k) !== '' && !isNaN(+Q.get(k)) ? +Q.get(k) : d);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Q.has('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.NeutralToneMapping;

  const GROUND = new THREE.Color(0x0e0d0d);
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  scene.fog = new THREE.FogExp2(GROUND.getHex(), 0.045);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.2, 120);
  const RED = new THREE.Color(lit);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // ---------- her pictures: the photograph, and her mask (red: where she is; green: the same, blurred) ----------
  const loader = new THREE.TextureLoader();
  const pics = artists.map(() => ({ photo: null, mask: null, loading: false }));
  const tx = (t, srgb) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  /** Her mask as the shaders read it: red where she is (as Vision drew it), green the same blurred wide (her shadow on
   *  her picture, and how far her middle stands out). The blur is made here (shrunk and grown again, twice: soft and
   *  the same in every browser). */
  function twoMasks(im) {
    const w = im.naturalWidth, h = im.naturalHeight;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const sharpPx = x.getImageData(0, 0, w, h).data;
    const sm = document.createElement('canvas');
    const sw = Math.max(8, Math.round(w / 18)), sh = Math.max(8, Math.round(h / 18));
    sm.width = sw; sm.height = sh;
    const sx = sm.getContext('2d');
    sx.imageSmoothingQuality = 'high';
    sx.drawImage(im, 0, 0, sw, sh);
    x.imageSmoothingQuality = 'high';
    x.clearRect(0, 0, w, h);
    x.drawImage(sm, 0, 0, w, h);
    sx.clearRect(0, 0, sw, sh);
    sx.drawImage(c, 0, 0, sw, sh);
    x.clearRect(0, 0, w, h);
    x.drawImage(sm, 0, 0, w, h);
    const soft = x.getImageData(0, 0, w, h);
    for (let k = 0; k < soft.data.length; k += 4) { soft.data[k + 1] = soft.data[k]; soft.data[k] = sharpPx[k]; soft.data[k + 2] = 0; soft.data[k + 3] = 255; }
    x.putImageData(soft, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = aniso;
    return t;
  }
  const img = (src) => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  async function want(i) {
    const p = pics[i];
    if (!p || p.loading || p.photo) return;
    p.loading = true;
    const a = artists[i];
    const [photo, mask] = await Promise.all([loader.loadAsync(a.src).catch(() => null), a.mask ? img(a.mask).catch(() => null) : null]);
    p.photo = photo && tx(photo, true);
    p.mask = mask && twoMasks(mask);
  }
  const blank = new THREE.DataTexture(new Uint8Array([10, 10, 11, 255]), 1, 1); blank.needsUpdate = true;
  const noMask = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); noMask.needsUpdate = true;

  // ---------- the panel: blackened steel on a pivot; a portrait on each face ----------
  const panel = new THREE.Group();
  panel.position.set(0, 0, 0);
  scene.add(panel);
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x020203);
  const glowBall = (color, power, pos, size) => { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) })); m.position.set(...pos); envScene.add(m); };
  glowBall(0xfff0e4, 5, [-4, 8, 5], 1.8);
  glowBall(RED.getHex(), 3, [5, 2, -8], 1.2);
  glowBall(0x9aa6c0, 0.5, [0, 2, 10], 5);
  const env = pm.fromScene(envScene, 0.04).texture;
  const steel = new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 0.85, roughness: 0.36, envMap: env, envMapIntensity: 0.9 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(WIN_W + 2 * RIM, WIN_H + 2 * RIM, SLAB), steel);
  slab.position.y = MID_Y;
  panel.add(slab);
  // a hairline of steel round the window and round the plate, where the light catches its machined edges
  const hair = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.33, 0.35), toneMapped: true });
  const lines = (w, h, t, z) => {
    for (const [bw, bh, x, y] of [[w + t, t, 0, h / 2], [w + t, t, 0, -h / 2], [t, h, -w / 2, 0], [t, h, w / 2, 0]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.004), hair);
      b.position.set(x, MID_Y + y, z);
      panel.add(b);
    }
  };
  for (const z of [SLAB / 2 + 0.003, -SLAB / 2 - 0.003]) { lines(WIN_W + 0.012, WIN_H + 0.012, 0.005, z); lines(WIN_W + 2 * RIM - 0.006, WIN_H + 2 * RIM - 0.006, 0.004, z); }
  // the pivot: a steel pin from the floor to the panel's foot, and its socket in the stone
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, LIFT, 16), steel);
  pin.position.y = LIFT / 2;
  panel.add(pin);
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.02, 32), steel);
  socket.position.y = 0.01;
  scene.add(socket);

  // a face: her picture in the window (the room she has stepped out of, her shadow left in it) and her figure
  // standing out of it; `s` 1 for the face toward +z, -1 for the other
  const faceU = [];
  function face(s) {
    const g = new THREE.Group();
    g.rotation.y = s > 0 ? 0 : Math.PI;
    g.position.set(0, MID_Y, 0);
    panel.add(g);
    const u = {
      uPhoto: { value: blank }, uMask: { value: noMask }, uOn: { value: 0 }, uSee: { value: 1 }, uFogC: { value: GROUND }, uFogD: { value: 0.045 },
      uKey: { value: new THREE.Vector2(-0.62, 0.78) }, uWarm: { value: new THREE.Color(1.0, 0.86, 0.74) },
    };
    // the room: the window's share of the photograph; where she stood, a shadow (and her shadow cast down and right)
    const backGeo = new THREE.PlaneGeometry(WIN_W, WIN_H);
    {
      const uv = backGeo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, CROP.l + uv.getX(k) * (1 - CROP.l - CROP.r), CROP.b + uv.getY(k) * (1 - CROP.t - CROP.b));
    }
    const back = new THREE.Mesh(backGeo, new THREE.ShaderMaterial({
      uniforms: u, fog: false,
      vertexShader: /* glsl */`varying vec2 vUv; varying float vD; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`uniform sampler2D uPhoto, uMask; uniform float uOn, uSee, uFogD; uniform vec3 uFogC; varying vec2 vUv; varying float vD;
        void main() {
          vec3 c = texture2D(uPhoto, vUv).rgb;
          vec2 mk = texture2D(uMask, vUv).rg;
          float here = max(smoothstep(0.15, 0.6, mk.r), mk.g);
          vec2 th = texture2D(uMask, vUv + vec2(-0.035, 0.03)).rg;
          float thrown = max(smoothstep(0.15, 0.6, th.r) * 0.85, th.g);
          // (as near black as the screen shows: what's dim in light is bright on the screen, and 7% read as her ghost)
          c *= 1.0 - max(here * 0.995, thrown * 0.75);
          c *= mix(0.06, 1.0, uOn);
          c = mix(c, uFogC, 1.0 - exp(-uFogD * uFogD * vD * vD));
          gl_FragColor = vec4(c * uSee, 1.0);
        }`,
    }));
    back.position.z = SLAB / 2 + 0.002;
    g.add(back);
    // her figure: the whole photograph (she may reach past the window), only where she is; lifted toward us, its
    // middle more than its edges; a rim of warm light on the edges the light from above left catches
    const seg = small ? [36, 48] : [60, 80];
    const figGeo = new THREE.PlaneGeometry(PW, PH, seg[0], seg[1]);
    const fig = new THREE.Mesh(figGeo, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, fog: false,
      vertexShader: /* glsl */`uniform sampler2D uMask; varying vec2 vUv; varying float vD;
        void main() {
          vUv = uv;
          float soft = texture2D(uMask, uv).g;
          vec3 p = position + vec3(0.0, 0.0, ${OUT.toFixed(3)} + ${ROUND.toFixed(3)} * soft);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vD = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`uniform sampler2D uPhoto, uMask; uniform float uOn, uSee, uFogD; uniform vec3 uFogC, uWarm; uniform vec2 uKey; varying vec2 vUv; varying float vD;
        void main() {
          float m = texture2D(uMask, vUv).r;
          float a = smoothstep(0.42, 0.62, m);
          if (a < 0.01) discard;
          vec3 c = texture2D(uPhoto, vUv).rgb;
          // the rim: near her edge, on the side the light comes from
          vec2 px = vec2(0.008, 0.006);
          float rx0 = texture2D(uMask, vUv - vec2(px.x, 0.0)).r, rx1 = texture2D(uMask, vUv + vec2(px.x, 0.0)).r;
          float ry0 = texture2D(uMask, vUv - vec2(0.0, px.y)).r, ry1 = texture2D(uMask, vUv + vec2(0.0, px.y)).r;
          float edge = (1.0 - smoothstep(0.35, 0.9, min(min(rx0, rx1), min(ry0, ry1)))) * a;
          vec2 grad = vec2(rx1 - rx0, ry1 - ry0);
          float facing = clamp(dot(normalize(-grad + 1e-5), uKey), 0.0, 1.0);
          // (faint: a rim any brighter reads as a sticker's white stroke, a look the client turned down)
          c += uWarm * edge * (0.015 + 0.09 * facing) * uOn;
          c *= mix(0.06, 1.0, uOn);
          c = mix(c, uFogC, 1.0 - exp(-uFogD * uFogD * vD * vD));
          gl_FragColor = vec4(c * uSee, a * uSee);
        }`,
    }));
    // (the photograph's middle is the window's middle, less the crop's difference)
    fig.position.set(((CROP.r - CROP.l) * PW) / 2, ((CROP.t - CROP.b) * PH) / 2, SLAB / 2 + 0.002);
    fig.renderOrder = 6;
    g.add(fig);
    faceU.push({ s, u, group: g, back, fig, shows: -1 });
  }
  face(1); face(-1);

  // ---------- the room: the far wall with the club's red seam, the wet stone floor, haze ----------
  const BACK_Z = -9;
  const seamU = { uPower: { value: 0 }, uRed: { value: RED.clone() } };
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 16), new THREE.ShaderMaterial({
    uniforms: seamU, toneMapped: false, fog: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower; uniform vec3 uRed; varying vec2 vUv;
      void main() { float y = vUv.y; float a = smoothstep(0.0, 0.02, y) * (0.5 + 0.5 * exp(-pow((y - 0.12) / 0.14, 2.0)));
        float x = 1.0 - abs(vUv.x - 0.5) * 2.0; float hot = pow(x, 3.0);
        gl_FragColor = vec4((uRed * (1.6 + 3.0 * hot) + vec3(1.0, 0.85, 0.82) * hot * 1.6) * a * uPower, 1.0); }`,
  }));
  seam.position.set(0, 8, BACK_Z);
  scene.add(seam);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(8, 16), new THREE.ShaderMaterial({
    uniforms: seamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower; uniform vec3 uRed; varying vec2 vUv;
      void main() { float x = abs(vUv.x - 0.5) * 2.0; float a = exp(-x * 26.0) * 0.45 + exp(-x * 7.0) * 0.05;
        a *= smoothstep(0.0, 0.05, vUv.y) * (0.45 + 0.55 * exp(-pow((vUv.y - 0.14) / 0.2, 2.0)));
        gl_FragColor = vec4(uRed * a * uPower * 0.5, 1.0); }`,
  }));
  halo.position.set(0, 8, BACK_Z + 0.03);
  scene.add(halo);

  const [fm, fr] = await Promise.all([floorM, floorR].map((u) => loader.loadAsync(u)));
  for (const t of [fm, fr]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const floorU = { uTime: { value: 0 }, uPower: seamU.uPower, uKey: { value: 0 }, uRed: seamU.uRed, uSeam: { value: new THREE.Vector2(0, BACK_Z) }, uFog: { value: new THREE.Vector4(GROUND.r, GROUND.g, GROUND.b, 0.045) } };
  const floor = new Reflector(new THREE.PlaneGeometry(60, 60), {
    textureWidth: small ? 512 : 1024, textureHeight: small ? 512 : 1024, clipBias: 0.003,
    shader: {
      name: 'WetStone',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMask: { value: fm }, uRipple: { value: fr }, ...floorU },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main() { vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse, uMask, uRipple; uniform float uTime, uPower, uKey; uniform vec3 uRed; uniform vec2 uSeam; uniform vec4 uFog;
        varying vec4 vUv; varying vec3 vW;
        void main() {
          vec3 m = texture2D(uMask, vW.xz / 8.0).rgb;
          vec2 rip = (texture2D(uRipple, vW.xz / 2.3 + vec2(uTime * 0.004, uTime * 0.002)).rg - 0.5) * 2.0;
          float wet = smoothstep(0.1, 0.55, m.r);
          vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
          vec4 uv = vUv; uv.xy += rip * mix(0.035, 0.008, wet) * uv.w;
          vec3 refl = texture2DProj(tDiffuse, uv).rgb;
          float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.2);
          float mirror = mix(0.1, 0.85, fres) * mix(0.35, 1.0, wet) * (1.0 - 0.6 * m.g);
          vec2 s = vW.xz - uSeam;
          float redOn = exp(-abs(s.x) / (0.45 + max(s.y, 0.0) * 0.2)) * exp(-max(s.y, 0.0) * 0.12) * uPower * (0.5 + 0.5 * m.b);
          float pool = exp(-dot(vW.xz - vec2(-0.3, 0.9), vW.xz - vec2(-0.3, 0.9)) / 3.0) * uKey;
          vec3 col = vec3(0.006, 0.006, 0.007) * (0.6 + 0.8 * m.b) + uRed * redOn * 0.05 + vec3(0.04, 0.034, 0.03) * pool * (0.4 + 0.6 * m.b) + refl * mirror;
          float f = 1.0 - exp(-uFog.w * uFog.w * dist * dist);
          gl_FragColor = vec4(mix(col, uFog.rgb, f), 1.0);
        }`,
    },
  });
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // the light: a spot from high on the left in front, on the panel's steel and its pool on the floor; a cool edge
  // from behind; the seam's red on the wall
  const key = new THREE.SpotLight(0xfff0e2, 0, 30, 0.34, 0.9, 1.4);
  key.position.set(-3.2, 7.5, 4.5);
  key.target.position.set(0, MID_Y, 0);
  scene.add(key, key.target);
  const rim = new THREE.SpotLight(0x9da3ad, 0, 30, 0.5, 0.8, 1.5);
  rim.position.set(4, 5, -5);
  rim.target.position.set(0, MID_Y, 0);
  scene.add(rim, rim.target);
  const hemi = new THREE.HemisphereLight(0x1c2028, 0x070506, 0.15);
  scene.add(hemi);

  // dust in the spot's light
  const DUST = small ? 500 : 1000;
  const dpos = new Float32Array(DUST * 3), dseed = new Float32Array(DUST * 4);
  for (let i = 0; i < DUST; i++) {
    dpos.set([(hash(i * 1.7) - 0.5) * 7, hash(i * 2.9) * 5.5, (hash(i * 4.3) - 0.5) * 7], i * 3);
    dseed.set([hash(i * 7.1), hash(i * 8.3), hash(i * 9.7), hash(i * 11.9)], i * 4);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dg.setAttribute('seed', new THREE.BufferAttribute(dseed, 4));
  const dustU = { uTime: floorU.uTime, uPx: { value: 1 }, uKey: floorU.uKey, uLamp: { value: key.position.clone() }, uAim: { value: key.target.position.clone().sub(key.position).normalize() } };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: /* glsl */`attribute vec4 seed; uniform float uTime, uPx, uKey; uniform vec3 uLamp, uAim; varying vec3 vCol; varying float vA;
      void main() {
        vec3 p = position; float t = uTime * (0.02 + seed.x * 0.03);
        p.x += sin(t * 6.3 + seed.y * 6.3) * 0.35; p.z += cos(t * 5.0 + seed.w * 6.3) * 0.3;
        p.y = mod(p.y + 5.5 - uTime * 0.012 * (0.3 + seed.w), 5.5);
        vec3 d = normalize(p - uLamp);
        float cone = smoothstep(${Math.cos(0.42).toFixed(4)}, ${Math.cos(0.18).toFixed(4)}, dot(d, uAim)) * uKey;
        vCol = vec3(1.0, 0.93, 0.84) * cone * 1.2;
        vA = 0.3 + 0.7 * seed.w;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uPx * (0.8 + 1.6 * seed.y) * 9.0 / max(-mv.z, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`varying vec3 vCol; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol * smoothstep(1.0, 0.15, r) * vA, 1.0); }`,
  }));
  dust.frustumCulled = false;
  dust.renderOrder = 7;
  scene.add(dust);

  // ---------- post: bloom, then the film's look ----------
  let W = 1, H = 1;
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: num('msaa', small ? 2 : 4) });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uFade: { value: 1 }, uGround: { value: new THREE.Vector3(14 / 255, 13 / 255, 13 / 255) } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uTime, uAspect, uFade; uniform vec3 uGround; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec2 c = vUv - 0.5; float r2 = dot(c, c); vec2 off = c * r2 * 0.005;
        vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        vec2 v = c * vec2(min(uAspect, 1.0) * 0.5 + 0.5, 1.0);
        col *= mix(1.0, smoothstep(1.0, 0.3, length(v) * 1.1), 0.5);
        col += (hash(vUv * vec2(1920.0, 1080.0) + fract(uTime * 7.0) * 100.0) - 0.5) * 0.02 * (0.35 + 0.9 * (1.0 - dot(col, vec3(0.33))));
        float edge = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        gl_FragColor = vec4(mix(uGround, col, edge * (1.0 - uFade)), 1.0);
      }`,
  });
  composer.addPass(film);

  // ---------- framing ----------
  // The camera looks at the window's middle from three quarters, at a guest's height, a little under it; it goes
  // round the panel as the page scrolls (to one side for an artist, through the middle as the panel turns, to the
  // other side for the next), and the pointer takes it a few degrees further. A shift of the lens puts the panel
  // where the words leave room. ?d= ?fov= ?tx= ?ty= ?swing= to try others.
  const SHOTS = {
    wide: { d: num('d', 5.6), fov: num('fov', 30), tx: num('tx', 0.6), ty: num('ty', 0.5), swing: num('swing', 0.34), eye: 1.35, seam: 0.84 },
    tall: { d: num('d', 6.8), fov: num('fov', 36), tx: num('tx', 0.5), ty: num('ty', 0.42), swing: num('swing', 0.28), eye: 1.3, seam: 0.85 },
  };
  const look = new THREE.Vector3();
  function frame() {
    const s = W / H < 0.9 ? SHOTS.tall : SHOTS.wide;
    const e = still ? 1 : smooth(0, 1, st.intro);
    // the camera's way round: from one side of the panel to the other and back, an artist to each side
    const yaw = (still ? 0.22 : s.swing * Math.cos(Math.PI * shown.orbit)) + shown.mx * 0.12 + (1 - e) * 0.25;
    const pitch = 0.02 + shown.my * 0.05;
    const d = s.d + (1 - e) * 3.2;
    look.set(0, MID_Y, 0);
    camera.position.set(Math.sin(yaw) * d, s.eye + Math.sin(pitch) * d * 0.5 + (1 - e) * 0.3, Math.cos(yaw) * d);
    camera.lookAt(look);
    camera.fov = s.fov;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, (-(2 * clearTx(s) - 1) * W) / 2, ((1 - 2 * s.ty) * H) / 2, W, H);
    camera.updateMatrixWorld();
    // the seam keeps its place on the screen, far behind on the right
    const fx = 1 / (Math.tan((s.fov * Math.PI) / 360) * camera.aspect);
    v.set(0, 8, BACK_Z).applyMatrix4(camera.matrixWorldInverse);
    const wantX = (2 * s.seam - 1) - (2 * clearTx(s) - 1);
    const dx = (wantX * -v.z) / fx - v.x;
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    seam.position.set(dx / Math.max(right.x, 0.3), 8, BACK_Z);
    halo.position.set(seam.position.x, 8, BACK_Z + 0.03);
    floorU.uSeam.value.set(seam.position.x, BACK_Z);
  }
  /** On a computer the panel stands clear of the words on the left (st.clear: where they end, a share of the width). */
  function clearTx(s) {
    if (W / H < 0.9 || !st.clear) return s.tx;
    const fx = 1 / (Math.tan((s.fov * Math.PI) / 360) * (W / H));
    const half = ((WIN_W / 2 + RIM) / s.d) * fx * 0.5 * 1.15;   // the panel's half width on the screen, a share of it
    return Math.max(s.tx, st.clear + half);
  }
  const v = new THREE.Vector3();

  // ---------- state ----------
  const st = { pos: 0, orbit: 0, intro: 0, enter: 0, leave: 0, clear: 0, mx: 0, my: 0 };
  const shown = { pos: 0, orbit: 0, mx: 0, my: 0 };
  let running = false, raf = 0, lastT = 0, struck = false, flick = 0;
  const t0 = performance.now();
  function update(now) {
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
    lastT = now;
    const t = (now - t0) / 1000;
    const k = still ? 1 : 1 - Math.exp(-dt * 5.5);
    shown.pos += (st.pos - shown.pos) * k;
    shown.orbit += (st.orbit - shown.orbit) * k;
    shown.mx += (st.mx - shown.mx) * (still ? 1 : 1 - Math.exp(-dt * 2.5));
    shown.my += (st.my - shown.my) * (still ? 1 : 1 - Math.exp(-dt * 2.5));
    if (still) { shown.pos = Math.round(shown.pos); }
    // the panel turns half round per artist; each face carries the artist nearest the turn that faces it that way
    panel.rotation.y = Math.PI * shown.pos;
    const cur = Math.round(shown.pos);
    for (let d = -1; d <= 2; d++) want(cur + d);
    const camDir = camera.position.clone().setY(0).normalize();
    for (const f of faceU) {
      const sideIdx = f.s > 0 ? 0 : 1;
      let i = sideIdx + 2 * Math.round((shown.pos - sideIdx) / 2);
      i = Math.max(0, Math.min(N - 1, i));
      const p = pics[i];
      if (f.shows !== i || (p.photo && f.u.uPhoto.value !== p.photo)) {
        f.shows = i;
        f.u.uPhoto.value = p.photo || blank;
        f.u.uMask.value = p.mask || noMask;
      }
      // a face turned away from the camera shows nothing (the panel hides it; her figure, standing out, would show)
      const normal = new THREE.Vector3(0, 0, f.s).applyAxisAngle(new THREE.Vector3(0, 1, 0), panel.rotation.y);
      f.u.uSee.value = smooth(-0.02, 0.18, normal.dot(camDir));
    }
    // the light: the seam glows up as the section comes; the spot is struck as the camera arrives (it catches once
    // and holds); everything goes down as the section leaves
    const on = smooth(0.1, 0.8, st.enter) * (1 - 0.85 * smooth(0, 1, st.leave));
    if (!struck && st.intro > 0.08) { struck = true; flick = still ? 0 : 1; }
    if (struck && st.intro < 0.01 && st.enter < 0.05) struck = false;
    flick = Math.max(0, flick - dt * 1.2);
    const keyOn = (struck ? 1 : 0) * (flick > 0 ? 1 - 0.6 * Math.sin(flick * Math.PI) ** 2 : 1) * (1 - 0.9 * smooth(0, 1, st.leave));
    key.intensity = 220 * keyOn;
    rim.intensity = 40 * on;
    for (const f of faceU) f.u.uOn.value = Math.max(keyOn, 0.1 * on);
    seamU.uPower.value = on;
    floorU.uKey.value = keyOn;
    floorU.uTime.value = t;
    film.uniforms.uTime.value = t;
    film.uniforms.uFade.value = 1 - smooth(0, 0.6, st.enter) * (1 - smooth(0.4, 1, st.leave));
    frame();
  }
  function render(now = performance.now()) { update(now); composer.render(); }
  const loop = (now) => { raf = 0; if (!running) return; render(now); raf = requestAnimationFrame(loop); };
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setSize(W, H, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(W, H);
    bloom.resolution.set(W, H);
    film.uniforms.uAspect.value = W / H;
    dustU.uPx.value = renderer.getPixelRatio() * H / 800;
    frame();
  }
  await Promise.all([0, 1].map((i) => want(i)));
  resize();
  render();

  // ---------- picking: is the point on the portrait facing us, and where it is on the screen ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const facing = () => faceU.reduce((a, b) => (b.u.uSee.value > a.u.uSee.value ? b : a));
  return {
    set(s) { Object.assign(st, s); },
    run(on) {
      running = on;
      if (on && !raf) { lastT = 0; raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    resize,
    render,
    /** The artist whose portrait (or figure) is under the point (CSS px in the canvas), or -1. */
    pick(x, y) {
      ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const f = facing();
      return ray.intersectObjects([f.back, f.fig, slab], false).length ? f.shows : -1;
    },
    /** Her portrait (the window) as a box on the screen (CSS px in the canvas). */
    box() {
      const f = facing();
      f.back.updateWorldMatrix(true, false);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set((cx * WIN_W) / 2, (cy * WIN_H) / 2, 0).applyMatrix4(f.back.matrixWorld).project(camera);
        const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
    },
    dispose() {
      this.run(false);
      for (const p of pics) { p.photo?.dispose(); p.mask?.dispose(); }
      composer.dispose(); renderer.dispose();
    },
  };
}
