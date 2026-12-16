// The artists' column, opened (ModelsRupture.astro loads this only where a graphics card can draw it).
// The client after the colonnade and the portraits on a pivoting panel: "still hate the artist section; we liked the
// concrete 3D model… do something else using that 3D column". So the column of take three is back, the same pillar in
// the same room (the formwork concrete, the wall far behind with the club's red seam, the wet floor, the haze, the
// lamp), and nothing is pasted on it any more: the artist is inside it. The brandbook's one gesture, the rupture, is
// its way of showing her: a crack of the needle's red runs down the face toward us, the pillar splits along it, its
// two halves part, and in the light that comes out of it her portrait stands, big, in the column's heart, the red
// along the broken edges either side of her. Between two artists the halves close, the column turns half round (the
// turning the client liked), and it opens again on the next.
// start(canvas, { artists, lit, small, still }) -> a handle: set({ pos, intro, enter, leave, clear }), run(on),
// resize(), render(), pick(x, y) -> the artist under the point (or -1), front() -> her portrait on the screen,
// dispose(). `pos` counts artists (0: the first, the column open; 0.5: closed and half turned to the next).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bitmap } from '../scripts/bitmap';
import { pacer, cardGuard } from '../scripts/pace';
import pillarC from '../column3d/assets/pillar-c.webp?url';
import pillarN from '../column3d/assets/pillar-n.webp?url';
import pillarO from '../column3d/assets/pillar-o.webp?url';
import floorM from '../door3d/assets/floor-m.webp?url';
import floorR from '../door3d/assets/floor-r.webp?url';
import hazeT from '../door3d/assets/haze.webp?url';
import wallC from '../door3d/assets/wall-c.webp?url';
import wallN from '../door3d/assets/wall-n.webp?url';
import wallO from '../door3d/assets/wall-o.webp?url';
// (a phone's copies, half the width: tools/textures/phone.mjs)
import pillarCp from '../column3d/assets/pillar-c.phone.webp?url';
import pillarNp from '../column3d/assets/pillar-n.phone.webp?url';
import pillarOp from '../column3d/assets/pillar-o.phone.webp?url';
import floorMp from '../door3d/assets/floor-m.phone.webp?url';
import wallCp from '../door3d/assets/wall-c.phone.webp?url';
import wallNp from '../door3d/assets/wall-n.phone.webp?url';
import wallOp from '../door3d/assets/wall-o.phone.webp?url';

/** The maps it fetches first, for the door's seconds (scripts/warm.ts): the very addresses start() asks for. */
export const maps = (small) => (small
  ? [pillarCp, pillarNp, pillarOp, floorMp, floorR, hazeT, wallCp, wallNp, wallOp]
  : [pillarC, pillarN, pillarO, floorM, floorR, hazeT, wallC, wallN, wallO]);

// ---------- measures (metres) ----------
const S = 1.6;                       // the pillar's side
const TALL = 16;                     // its height: its top is never in the picture
const PW = 1.42, PH = PW * 4 / 3;    // her portrait, 3:4 as every portrait on the site
const PY = 1.95;                     // the height of its middle
const GAP = 1.92;                    // how far the halves part
const BACK_Z = -7.2;                 // the wall behind
const SEAM_X = 4.6;                  // the red seam in it, well right of the pillar
const KEY_ANGLE = 0.32;              // the lamp's cone (half its angle), all of it penumbra
const REST = -0.15;                  // the column at rest stands a little turned: a side shows, the opening is deep

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export async function start(canvas, { artists, lit = '#e3160b', small = false, still = false, calm = null }) {
  const N = artists.length;
  const Q = new URLSearchParams(location.search);
  const num = (k, d) => (Q.has(k) && Q.get(k) !== '' && !isNaN(+Q.get(k)) ? +Q.get(k) : d);
  // (only the room itself is multisampled, as much as before (post below, SceneTo); the effects' buffers after it hold
  // flat pictures and are not, and on a phone neither is the wet floor's rippled reflection. Drawn without any
  // multisampling the frame's thin red rim around her portrait went, and the edges stepped (Luka, 2026-12-10: "this is
  // kinda visible"). ?msaa= and ?reflmsaa= still set them)
  const MSAA = num('msaa', small ? 2 : 4), REFL = num('refl', small ? 512 : 768), REFL_MSAA = num('reflmsaa', small ? 0 : 4);
  // (nor a depth buffer on the canvas itself: the room is drawn into the effects' buffers, which have their own, and
  // only the last flat pass reaches the canvas)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  // (2026-12-01, Luka: "everything must be faster, smoother": the canvas is held to about two and a half million
  // pixels whatever the screen, so a large or dense display draws no more than a laptop does)
  // (2026-12-01, speed: at most 1.6 million pixels and 1.25 to the CSS pixel, the room's haze, grain and bloom don't
  // ask for more; and fewer where the graphics card can't keep up: quality, lowered by the loop below)
  // (2026-12-03, Gio: "images are bad quality on the artist section". Held to that budget all the time, her portrait
  // on a sharp screen was drawn with about a third of the screen's pixels and stretched. So it is the budget while the
  // page scrolls the room; once the page has stood still for half a second the room is drawn at the screen's own
  // sharpness, up to 2 to the CSS pixel and about five million pixels in all, turns included, unless this graphics
  // card has already been too slow (quality under 1). The first frame of a scroll goes back to the light budget.)
  let quality = 1, sharp = false, sharpOk = true;
  const budget = () => {
    if (Q.has('dpr')) return +Q.get('dpr');
    const dpr = devicePixelRatio || 1, area = Math.max(1, (canvas.clientWidth || 1) * (canvas.clientHeight || 1));
    return sharp ? Math.min(dpr, 2, Math.sqrt(5.2e6 / area)) : quality * Math.min(dpr, 1.25, Math.sqrt(1.6e6 / area));
  };
  renderer.setPixelRatio(budget());
  renderer.shadowMap.enabled = true;
  // (the lamp's shadow is drawn again only when the column moves: still, it is the same picture every frame)
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const GROUND = new THREE.Color(0x0e0d0d);
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  scene.fog = new THREE.FogExp2(GROUND.getHex(), 0.052);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.3, 120);
  const RED = new THREE.Color(lit);
  // (the red the room's lights throw: the glow's own colour from the club's palette, #CC130C, which falls to #960C08
  // and #5C0804 at its edges (Levonika's file, the review call of 15 December); the crack itself keeps the brighter red
  // of its edge, white-hot in the middle)
  const GLOW = new THREE.Color(0xcc130c);

  // ---------- pictures ----------
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  // (each picture decoded off the page's thread (scripts/bitmap.ts) and sent up to the graphics card in a task of its
  // own, the page given a moment between: decoded and sent up all at once in the room's first frame, they held a
  // phone's page up for over a second as it scrolled toward the column; 2026-12-10, the phone speed audit)
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  const tex = async (url, { srgb = false, repeat = false, width = 0 } = {}) => {
    const bm = await bitmap(url, { data: !srgb, width });
    let t;
    if (bm) { t = new THREE.Texture(bm); t.flipY = false; t.needsUpdate = true; }
    else t = await loader.loadAsync(url);
    // (a browser that decoded it wider than asked, or without bitmaps at all: made the size it is drawn at here)
    const im = t.image;
    if (width && im && im.width > width) {
      const c = document.createElement('canvas');
      c.width = width; c.height = Math.round((im.height * width) / im.width);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      if (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) im.close();
      t.image = c;
      t.needsUpdate = true;
    }
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    return t;
  };
  // (once a picture is on the graphics card the page lets go of its decoded copy: kept, the room's pictures were held
  // a second time, some 60 MB of the page's own memory, the very memory a phone's Safari counts before it reloads)
  const send = (t) => {
    renderer.initTexture(t);
    const im = t.image;
    if (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) im.close();
  };
  // (on a phone each map is the size a phone's screen can show of it: the column's at half its width, the wall's and
  // the floor's at 512. At that distance the graphics card reads the smaller copies of the full-size maps anyway, so
  // the room looks the same, with a quarter of the memory. Since 2026-12-10 (the audit's fix 3) a phone fetches the
  // half-size files themselves, made by tools/textures/phone.mjs: 1.2 MB less to download; the widths stay as a guard)
  const PILLAR_W = small ? 608 : 0, ROOM_W = small ? 512 : 0;
  const M = small
    ? { pc: pillarCp, pn: pillarNp, po: pillarOp, fm: floorMp, wc: wallCp, wn: wallNp, wo: wallOp }
    : { pc: pillarC, pn: pillarN, po: pillarO, fm: floorM, wc: wallC, wn: wallN, wo: wallO };
  const [pc, pn, po, fm, fr, hz, wc, wn, wo] = await Promise.all([
    tex(M.pc, { srgb: true, repeat: true, width: PILLAR_W }), tex(M.pn, { repeat: true, width: PILLAR_W }), tex(M.po, { repeat: true, width: PILLAR_W }),
    tex(M.fm, { repeat: true, width: ROOM_W }), tex(floorR, { repeat: true }), tex(hazeT, { repeat: true }),
    tex(M.wc, { srgb: true, repeat: true, width: ROOM_W }), tex(M.wn, { repeat: true, width: ROOM_W }), tex(M.wo, { repeat: true, width: ROOM_W }),
  ]);
  // (each sent up, and the room's light below made, at a calm moment, a step to a frame: the page still, or the room
  // about to be seen (scripts/place.ts calm(), given by ModelsRupture.astro); 2026-12-10)
  const quiet = calm || breathe;
  for (const t of [pc, pn, po, fm, fr, hz, wc, wn, wo]) { await quiet(); send(t); }
  await quiet(true);
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x010102);
  const glow = (color, power, pos, size) => { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) })); m.position.set(...pos); envScene.add(m); };
  glow(0xfff0e4, 6, [-4, 9, 8], 2.2);
  glow(0x9aa6c0, 0.5, [0, 3, 14], 7);
  glow(RED.getHex(), 5, [SEAM_X, 2, BACK_Z], 1.4);
  const env = pm.fromScene(envScene, 0.04).texture;
  // (the generator's own working buffers let go once the light is made: 9 MB it held for nothing)
  pm.dispose();
  envScene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  await breathe();

  // ---------- the column, in two halves ----------
  // The pillar's own concrete (pillar-c/n/o: two faces side by side, repeating upward every 4.8 m), split down the
  // middle of the face toward us and of the one behind: two halves, each half the face wide and the column deep, that
  // close into one column and part to show what is inside. Each half: its share of the front and the back, its outer
  // side, and its broken inner face (the same stone), lit from inside when it opens.
  const pillar = new THREE.Group();
  scene.add(pillar);
  // (2026-12-16, Luka, from Darya: black concrete that stands out from the page's own black concrete: the stone dark,
  // and sealed, a clear coat over it that takes the lamp and the red as a sheen, where the page's stone is raw and
  // matte; the light as it was)
  // (on a phone the camera stands close and the column's red-lit inner face fills the screen: the coat made it a slab of
  // red light, "glowing sticks" again (2026-12-16, Luka: "on phone it feels worse than we had"). There the stone stays
  // matte, as it was, a step darker, and its red as much as it was)
  const concrete = small
    ? new THREE.MeshStandardMaterial({ map: pc, normalMap: pn, aoMap: po, roughnessMap: po, roughness: 1, metalness: 0, color: 0xa4a4a8, normalScale: new THREE.Vector2(1.6, 1.6), envMap: env, envMapIntensity: 0.22 })
    : new THREE.MeshPhysicalMaterial({ map: pc, normalMap: pn, aoMap: po, roughnessMap: po, roughness: 0.55, metalness: 0, color: 0x727276, normalScale: new THREE.Vector2(1.6, 1.6), envMap: env, envMapIntensity: 1.3, clearcoat: 0.85, clearcoatRoughness: 0.42 });
  concrete.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.34, vY)) * (0.6 + 0.4 * smoothstep(0.0, 0.05, vY));\ndiffuseColor.rgb *= mix(1.0, 0.3, smoothstep(3.2, 6.6, vY));');
  };
  const plane = (w, h, uv) => {
    const g = new THREE.PlaneGeometry(w, h);
    const p = g.attributes.position, t = g.attributes.uv;
    for (let k = 0; k < p.count; k++) { const [u, v] = uv(p.getX(k), p.getY(k)); t.setXY(k, u, v); }
    g.setAttribute('uv1', g.attributes.uv.clone());
    return g;
  };
  const strip = (u0, x) => u0 + 0.5 * (x + S / 2) / S;   // a face's strip of the picture, x across the face
  function half(sgn) {
    const x0 = sgn < 0 ? -S / 2 : 0, x1 = sgn < 0 ? 0 : S / 2, cx = (x0 + x1) / 2, w = S / 2;
    return mergeGeometries([
      plane(w, TALL, (lx, ly) => [strip(0, cx + lx), (TALL / 2 + ly) / 4.8]).translate(cx, TALL / 2, S / 2),
      plane(w, TALL, (lx, ly) => [strip(0, -(cx + lx)), (TALL / 2 + ly) / 4.8 + 0.37]).rotateY(Math.PI).translate(cx, TALL / 2, -S / 2),
      plane(S, TALL, (lx, ly) => [strip(0.5, lx), (TALL / 2 + ly) / 4.8 + 0.18]).rotateY((sgn * Math.PI) / 2).translate((sgn * S) / 2, TALL / 2, 0),
      plane(S, TALL, (lx, ly) => [strip(0.5, lx) + 0.11, (TALL / 2 + ly) / 4.8 + 0.53]).rotateY((-sgn * Math.PI) / 2).translate(0, TALL / 2, 0),
    ]);
  }
  const halves = [-1, 1].map((sgn) => {
    const m = new THREE.Mesh(half(sgn), concrete);
    m.castShadow = m.receiveShadow = true;
    m.userData.sgn = sgn;
    pillar.add(m);
    return m;
  });
  // the rupture: a line of the needle's light down the broken edge of each half, on the face toward us and the one
  // behind; closed, the two lines are one crack down the column's face
  const rupU = { uPower: { value: 0 }, uOpen: { value: 0 }, uRed: { value: RED.clone() } };
  const rupMat = new THREE.ShaderMaterial({
    uniforms: rupU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower, uOpen; uniform vec3 uRed; varying vec2 vUv;
      void main() { float x = abs(vUv.x - 0.5) * 2.0; float y = vUv.y;
        float core = exp(-x * 40.0), bloom = exp(-x * 7.0) * 0.35;
        float a = (core + bloom) * smoothstep(0.0, 0.01, y) * (1.0 - smoothstep(0.18, 0.5, y));
        vec3 c = mix(uRed * 2.2, vec3(1.0, 0.92, 0.86) * 2.6, core * 0.6);
        gl_FragColor = vec4(c * a * uPower * mix(1.0, 1.6, uOpen), 1.0); }`,
  });
  for (const h of halves) for (const z of [S / 2 + 0.006, -S / 2 - 0.006]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 12), rupMat);
    l.position.set(0, 6, z);
    if (z < 0) l.rotation.y = Math.PI;
    l.renderOrder = 5;
    h.add(l);
  }

  // ---------- her portrait in the column's heart: one face toward each side of the opening ----------
  const blank = new THREE.DataTexture(new Uint8Array([8, 8, 9, 255]), 1, 1); blank.needsUpdate = true;
  const pics = artists.map(() => ({ tex: null, loading: false }));
  blank.colorSpace = THREE.SRGBColorSpace;
  // (2026-12-01, Luka: "when I press next, the transition must be smoother": a portrait went up to the graphics card
  // the first time its face turned toward us, in the middle of the turn, and the frame stalled there. Now each one
  // is cut to the size it is seen at and sent up as soon as it arrives, long before its turn.)
  const PIC_W = small ? 640 : 1024;
  async function want(i) {
    const p = pics[i];
    if (!p || p.tex || p.loading) return;
    p.loading = true;
    try {
      // (cut to PIC_W by tex(), however the browser decodes; its decoded copy let go once it is up: send())
      const t = await tex(artists[i].src, { srgb: true, width: PIC_W });
      send(t);
      p.tex = t;
    } catch { /* (no picture: the dark stays) */ }
  }
  const steel = new THREE.MeshStandardMaterial({ color: 0x2c2f32, metalness: 1, roughness: 0.32, envMap: env, envMapIntensity: 0.8 });
  const faces = [1, -1].map((s) => {
    const g = new THREE.Group();
    g.rotation.y = s > 0 ? 0 : Math.PI;
    g.position.set(0, PY, 0);
    pillar.add(g);
    const u = { map: null, uLight: { value: 0 } };
    const mat = new THREE.MeshBasicMaterial({ map: blank, fog: true });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uLight = u.uLight;
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform float uLight;')
        // (read from the portrait's own full-size copy, not blended with its smaller ones: drawn a little smaller
        // than her photo, as it mostly is, she stays sharp; 2026-12-03, "images are bad quality")
        .replace('#include <map_fragment>', `${THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -0.7 )')}\ndiffuseColor.rgb *= mix(0.03, 1.0, uLight);`);
    };
    mat.customProgramCacheKey = () => 'heart';
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), mat);
    pic.position.z = 0.012;
    g.add(pic);
    const E = 0.012;
    for (const [w, h, x, y] of [[PW + 2 * E, E, 0, PH / 2 + E / 2], [PW + 2 * E, E, 0, -PH / 2 - E / 2], [E, PH, -PW / 2 - E / 2, 0], [E, PH, PW / 2 + E / 2, 0]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, E), steel);
      b.position.set(x, y, 0.012);
      g.add(b);
    }
    return { s, g, pic, mat, u, shows: -1 };
  });
  // the light inside: warm from her portrait onto the broken faces either side, the red of the rupture low down
  const heart = new THREE.PointLight(0xffdcc8, 0, 3.2, 2);
  heart.position.set(0, PY, 0);
  pillar.add(heart);
  const heartRed = new THREE.PointLight(GLOW, 0, 4, 1.6);
  heartRed.position.set(0, 0.5, 0);
  pillar.add(heartRed);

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
      void main() { float x = abs(vUv.x - 0.5) * 2.0; float y = vUv.y; float a = exp(-x * 22.0) * 0.45 + exp(-x * 6.0) * 0.06 + exp(-x * 1.8) * 0.012;
        a *= smoothstep(0.0, 0.06, y) * (0.5 + 0.5 * exp(-pow((y - 0.18) / 0.22, 2.0)));
        gl_FragColor = vec4(uRed * a * uPower * 0.55, 1.0); }`,
  }));
  halo.position.set(SEAM_X, 7, BACK_Z + 0.04);
  scene.add(halo);

  // the floor: wet stone (the door's), showing the pillar, the prints and the seam upside down, broken by ripples
  const floor = new Reflector(new THREE.PlaneGeometry(60, 40), {
    textureWidth: REFL, textureHeight: REFL, clipBias: 0.003, multisample: REFL_MSAA,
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
  // (the Reflector makes its material with copies of the shader's uniforms, and a copied texture is sent up to the
  // graphics card on its own, at the first frame: by then the stone's decoded picture had been let go (send()), so
  // from 2026-12-10 morning (897ea79) the wet floor's mask and ripples went up empty. It is given the very textures
  // already on the card instead. Found in the phone audit's replay, 2026-12-10)
  floor.material.uniforms.uMask.value = fm;
  floor.material.uniforms.uRipple.value = fr;
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -4);
  scene.add(floor);

  // ---------- the light ----------
  // the lamp: warm white, high in front on the left, narrow, on the face that looks at us; it throws the pillar's
  // shadow back across the floor
  const key = new THREE.SpotLight(0xfff0e2, 0, 30, KEY_ANGLE, 1.0, 1.6);
  key.position.set(-1.3, 9.8, 4.4);
  key.target.position.set(0.05, PY - 0.1, 0.4);
  key.castShadow = true;
  // (a phone's lamp shadow at 512: all penumbra, it looks the same as at 1024, for a quarter of the memory; ?shadow=)
  const SHADOW = num('shadow', small ? 512 : 2048);
  key.shadow.mapSize.set(SHADOW, SHADOW);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.camera.near = 3; key.shadow.camera.far = 20; key.shadow.radius = 3;
  scene.add(key, key.target);
  // the seam's light: red on the faces turned toward it, and the edge of the one in front
  const reds = [[SEAM_X - 0.1, 0.9, BACK_Z + 0.6, 1.0], [SEAM_X - 0.1, 3.0, BACK_Z + 0.6, 0.8], [SEAM_X - 0.6, 1.8, -2.4, 0.55]].map(([x, y, z, k]) => { const l = new THREE.PointLight(GLOW, 0, 14, 1.6); l.position.set(x, y, z); l.userData.k = k; scene.add(l); return l; });
  // the club's red from the right, low: on the face that comes round next, and grazing the edge of the one in front
  const side = new THREE.SpotLight(GLOW, 0, 24, 0.42, 0.85, 1.6);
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
  // (the room drawn, multisampled, into a buffer of its own; the passes after it draw flat pictures only, so the
  // composer's two buffers need neither multisampling nor depth: the same edges, without paying for them three times)
  class SceneTo extends RenderPass {
    constructor(sc, cam, target) { super(sc, cam); this.target = target; }
    render(r, writeBuffer, readBuffer, delta, mask) { super.render(r, writeBuffer, this.target, delta, mask); }
  }
  const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: MSAA });
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new SceneTo(scene, camera, sceneRT));
  // (it reads the room's own buffer: 'tScene' is no uniform, so the composer never points tDiffuse anywhere else)
  const guard = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; varying vec2 vUv;
      float ok(float v) { return (v >= 0.0 && v <= 48.0) ? v : (v > 48.0 ? 48.0 : 0.0); }
      void main() { vec3 c = texture2D(tDiffuse, vUv).rgb; gl_FragColor = vec4(ok(c.r), ok(c.g), ok(c.b), 1.0); }`,
  }, 'tScene');
  guard.uniforms.tDiffuse.value = sceneRT.texture;
  composer.addPass(guard);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.45, 0.92);
  // (the bloom's buffers only ever hold flat pictures: no depth buffer each, which three.js gives them by default)
  for (const t of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) t.depthBuffer = false;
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
  // The camera stands level at a guest's height and looks straight into the room, the lens shifted so the column
  // stands right of the words (st.clear: where they end) and her portrait's middle is a little over the screen's;
  // as the colonnade's own stretch begins it walks in from further back. ?d= ?fov= ?ty= to try others.
  const SHOTS = {
    wide: { d: num('d', 6.4), fov: num('fov', 29), tx: num('tx', 0.6), ty: num('ty', 0.47), eye: 1.45, pull: num('pull', 3.4) },
    tall: { d: num('d', 7.6), fov: num('fov', 36), tx: num('tx', 0.5), ty: num('ty', 0.4), eye: 1.45, pull: num('pull', 3.2) },
  };
  const look = new THREE.Vector3();
  function frame() {
    const s = W / H < 0.9 ? SHOTS.tall : SHOTS.wide;
    const e = still ? 1 : 1 - Math.pow(1 - clamp(st.intro), 3);
    const out = smooth(0, 1, st.leave);
    // close while the column stands open on her; stepping back while it closes and turns, so the whole column is seen
    // standing in its room, and in again as it opens on the next
    const d = s.d + (1 - e) * 6 + (still ? 0 : (1 - opened) * s.pull);
    camera.position.set(-0.35 * (1 - e), s.eye - (1 - e) * 0.3 + (still ? 0 : (1 - opened) * 0.35) + out * 0.5, d);
    look.set(camera.position.x, camera.position.y, camera.position.z - 1);
    camera.lookAt(look);
    camera.fov = s.fov;
    camera.aspect = W / H;
    // the lens: the column's middle (its portrait's) at (tx, ty), clear of the words on a computer
    const fy = 1 / Math.tan((s.fov * Math.PI) / 360), fx = fy / camera.aspect;
    let tx = s.tx;
    if (st.clear > 0 && W / H >= 0.9) tx = Math.max(tx, st.clear + ((S / 2 + GAP / 2) / (s.d - S / 2)) * fx * 0.5);
    const dz = camera.position.z;
    const nx = ((0 - camera.position.x) / dz) * fx, ny = ((PY - camera.position.y) / dz) * fy;
    camera.setViewOffset(W, H, (-(2 * tx - 1 - nx) * W) / 2, ((1 - 2 * s.ty - ny) * H) / 2, W, H);
    camera.updateMatrixWorld();
  }

  // ---------- state ----------
  const st = { pos: 0, intro: 0, enter: 0, leave: 0, clear: 0, direct: false };
  const shown = { pos: 0 };
  let running = false, raf = 0, lastT = 0, struck = false, flick = 0, opened = 1, lastOpen = -1;
  const t0 = performance.now();
  const camDir = new THREE.Vector3();

  function update(now) {
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
    lastT = now;
    const t = (now - t0) / 1000;
    // (a slider drives it with its own eased values, `direct`: shown as given; the page's scroll was eased here)
    const k = still || st.direct ? 1 : 1 - Math.exp(-dt * 6);
    shown.pos += (st.pos - shown.pos) * k;
    if (Math.abs(st.pos - shown.pos) < 1e-4) shown.pos = st.pos;
    const p = still ? Math.round(shown.pos) : shown.pos;
    const i0 = Math.floor(p), f = p - i0;
    // open with her; between two artists closed and turned half round; open again with the next. During the
    // column's own stretch it opens as the camera arrives
    const open = (1 - smooth(0.02, 0.32, f) + smooth(0.68, 0.98, f)) * smooth(0.45, 0.9, st.intro);
    opened = 1 - smooth(0.02, 0.32, f) + smooth(0.68, 0.98, f);
    // (the column closes, turns and opens as one movement: the turn begins a moment before the halves meet and the
    // opening a moment before the turn ends, 2026-12-01: "the transition must be smoother")
    // (it turns the way the hand goes: on to the next artist its face toward us moves to the left, as a finger or the
    // → key slides it; 2026-12-01, Luka: "change the spin direction of this concrete column". It turned the other
    // way, against the finger.)
    const ry = REST - Math.PI * (i0 + smooth(0.26, 0.74, f));
    if (ry !== pillar.rotation.y || open !== lastOpen) renderer.shadowMap.needsUpdate = true;
    lastOpen = open;
    pillar.rotation.y = ry;
    for (const h of halves) h.position.x = h.userData.sgn * (open * GAP) / 2;
    // each face of the opening carries the artist nearest the turn that brings it toward us
    for (let d = -1; d <= 2; d++) if (i0 + d >= 0 && i0 + d < N) want(i0 + d);
    for (const fc of faces) {
      const side = fc.s > 0 ? 0 : 1;
      const i = Math.max(0, Math.min(N - 1, side + 2 * Math.round((p - side) / 2)));
      const tx = pics[i].tex || blank;
      if (fc.shows !== i || fc.mat.map !== tx) { fc.shows = i; fc.mat.map = tx; }
    }
    // the lights: the seam glows up as the section comes; the lamp is struck once it is here; the crack glows from
    // the start and burns brighter as it opens; the light inside comes with the opening
    const on = smooth(0.1, 0.8, st.enter) * (1 - 0.85 * smooth(0, 1, st.leave));
    if (!struck && st.intro > 0.06) { struck = true; flick = still ? 0 : 1; }
    if (struck && st.intro < 0.01 && st.enter < 0.05) struck = false;
    flick = Math.max(0, flick - dt * 1.6);
    const sputter = flick > 0 ? (hash(Math.floor(t * 22)) > 0.45 + 0.5 * (1 - flick) ? 1 : 0.18) : 1;
    const keyOn = (struck ? 1 : 0) * smooth(0.04, 0.3, st.intro) * sputter * (1 - 0.9 * smooth(0, 1, st.leave));
    key.intensity = 120 * keyOn;
    side.intensity = (small ? 34 : 39) * on; // (the glow's deeper red: a touch more of it on a computer, as much light as the brighter red gave)
    rim.intensity = 60 * on;
    hemi.intensity = 0.25 * (0.3 + 0.7 * on);
    for (const l of reds) l.intensity = (small ? 5 : 5.7) * l.userData.k * on;
    rupU.uPower.value = on;
    rupU.uOpen.value = open;
    heart.intensity = 3.6 * open * on;
    heartRed.intensity = (small ? 1.4 : 1.6) * open * on;
    for (const fc of faces) fc.u.uLight.value = open * on;
    seamU.uPower.value = on;
    seamU.uTime.value = t;
    floor.material.uniforms.uKey.value = keyOn;
    beamU.uPower.value = keyOn;
    dustU.uKey.value = keyOn;
    film.uniforms.uTime.value = t;
    film.uniforms.uFade.value = 1 - smooth(0, 0.6, st.enter) * (1 - smooth(0.4, 1, st.leave));
    frame();
  }

  // (drawn: said on the canvas, for whoever reads its picture as it is drawn (the wall's light, scripts/pictures.ts): its
  // drawing isn't kept once the page shows it)
  const DRAWN = new Event('hl:drawn');
  function render(now = performance.now()) { update(now); composer.render(); canvas.dispatchEvent(DRAWN); }
  // (when nothing has moved for a moment, only the haze and the grain drift: the films' own rate is enough, and the
  // page's own scrolling keeps the rest of the machine; anything that moves brings it back to about 75 a second.
  // Asked by the clock, not by the screen's refreshes, and only once the card has finished the frame before:
  // scripts/pace.ts. 2026-12-10, the speed audit: a 165 Hz laptop drew this room 82 times a second at rest)
  const due = pacer(), gpu = cardGuard(renderer.getContext());
  let busyUntil = 0, sig = '', every = 1, lastDrawn = 0, slowSum = 0, slowN = 0, scrollSig = '', scrolledAt = 0;
  const loop = (now) => {
    raf = 0; if (!running) return;
    const s2 = `${st.pos.toFixed(4)}|${st.intro.toFixed(3)}|${st.enter.toFixed(3)}|${st.leave.toFixed(3)}|${shown.pos.toFixed(4)}|${flick > 0}`;
    if (s2 !== sig) { sig = s2; busyUntil = now + 500; }
    // (sharp once the page has stood still for half a second; light from the first frame it scrolls the room. Its
    // size changed, the canvas is drawn at once: a resized canvas is blank until it is)
    const s3 = `${st.intro.toFixed(3)}|${st.enter.toFixed(3)}|${st.leave.toFixed(3)}`;
    if (s3 !== scrollSig) { scrollSig = s3; scrolledAt = now; }
    const want = sharpOk && quality === 1 && now - scrolledAt > 500;
    // (about 75 a second while it moves, 28 when still; a third of that while another room has the screen)
    const moving = now <= busyUntil;
    const switched = want !== sharp;
    let drew = false;
    if (switched) { sharp = want; resize(); render(now); drew = true; slowSum = 0; slowN = 0; }
    else if (gpu.ready() && due(now, (moving ? 75 : 28) / every)) { render(now); drew = true; }
    if (drew) gpu.sent();
    // (where the frames come slower than about forty a second while it moves, it draws with fewer pixels, a step
    // at a time, never under 0.55 of its budget; the measure starts again after each step. Drawn sharp, slow frames
    // only end the sharp drawing for this visit: the light budget is measured on its own frames. The frame after a
    // change of size isn't counted, nor a room sharing the screen. Measured between the frames drawn)
    if (!moving || switched || every > 1 || Q.has('dpr')) lastDrawn = 0;
    else if (drew) {
      if (lastDrawn && now - lastDrawn < 250) { slowSum += now - lastDrawn; slowN++; }
      lastDrawn = now;
      if (slowN >= 45) {
        if (slowSum / slowN > 25) {
          if (sharp) sharpOk = false;
          else if (quality > 0.56) { quality = Math.max(0.55, quality * 0.85); resize(); }
        }
        slowSum = 0; slowN = 0;
      }
    }
    raf = requestAnimationFrame(loop);
  };
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setPixelRatio(budget());
    renderer.setSize(W, H, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(W, H);
    sceneRT.setSize(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
    bloom.resolution.set(W, H);
    film.uniforms.uAspect.value = W / H;
    dustU.uPx.value = renderer.getPixelRatio() * H / 800;
    frame();
  }
  // (the scene's shaders compiled before its first frame, in parallel where the browser can: a room no longer
  // stalls the page's scrolling the moment it first draws; 2026-12-01, speed)
  try { await renderer.compileAsync(scene, camera); } catch { /* compiled at the first frame instead */ }
  await Promise.all([0, 1].map((i) => want(i)));
  await quiet(true);
  resize();
  render();

  // ---------- picking: her portrait, and where it is on the screen ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const v = new THREE.Vector3();
  const facing = () => {
    camera.getWorldDirection(camDir);
    return faces.reduce((a, b) => {
      const na = new THREE.Vector3(0, 0, 1).applyQuaternion(a.g.getWorldQuaternion(new THREE.Quaternion())).dot(camDir);
      const nb = new THREE.Vector3(0, 0, 1).applyQuaternion(b.g.getWorldQuaternion(new THREE.Quaternion())).dot(camDir);
      return nb < na ? b : a;
    });
  };
  // (every portrait fetched in turn once the room is up, so a jump across the troupe never opens on a dark face)
  artists.forEach((_, i) => setTimeout(() => quiet().then(() => want(i)), 1200 + i * 250));
  return {
    /** Drive it: pos (artists, fractional between two), intro, enter, leave (0..1), clear (share of the width the words
     *  take); `direct: true` shows pos as given, unsmoothed (the slider eases it itself). */
    set(s) { Object.assign(st, s); },
    /** Draw at its full pace (1), or at an n-th of it while another room has more of the screen (scripts/turns.ts). */
    pace(n) { every = Math.max(1, n | 0); },
    run(on) {
      running = on;
      if (on && !raf) { lastT = 0; raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    resize,
    render,
    /** The artist whose portrait is under the point (CSS px in the canvas), or -1 (the column closed: none). */
    pick(x, y) {
      ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const f = facing();
      const hit = ray.intersectObjects([f.pic, ...halves], false)[0];
      return hit && hit.object === f.pic ? f.shows : -1;
    },
    /** Her portrait as a box on the screen (CSS px in the canvas). */
    front() {
      const f = facing();
      f.pic.updateWorldMatrix(true, false);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set((cx * PW) / 2, (cy * PH) / 2, 0).applyMatrix4(f.pic.matrixWorld).project(camera);
        const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
    },
    dispose() {
      this.run(false);
      for (const p of pics) p.tex?.dispose();
      gpu.dispose(); composer.dispose(); sceneRT.dispose(); renderer.dispose();
    },
  };
}
