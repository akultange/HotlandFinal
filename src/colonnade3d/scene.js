// The artists' colonnade (ModelsColonnade.astro loads this only where a graphics card can draw it).
// The client on take three, the one turning pillar with her print pasted on it (2026-11-30): "i love this column…
// but everything feels very off, it's like elections: the images are small, the tabs are weird… try a completely
// different layout, maybe even 2-3 columns… and make it more VIP clubby". A print pasted on a post is a poster on a
// post: an election. So the one pillar becomes a colonnade, a pillar for each artist, standing in a file that goes
// away to the right into the dark of the club; and her portrait is set into her pillar, not pasted on it: a niche
// cut into the concrete, lined with the brandbook's bordeaux velvet (velvet lies only under what is precious), lit
// from inside by a lamp hidden along its top, her photograph on the velvet within a hairline of steel. A downlight
// grazes each pillar from the ceiling, its beam in the haze; the floor is the door's wet stone, showing it all again
// upside down; far behind, in the club's wall, its red seam.
// The camera stands square in front of the artist it is with, so her portrait is big and true (a rectangle on the
// screen, never foreshortened), with the next one or two further along the file beside her. As the page scrolls the
// camera walks the file to the next pillar; the one it leaves passes by on the left.
// start(canvas, { artists, lit, small, still }) -> a handle: set({ pos, intro, enter, leave }), run(on), resize(),
// render(), pick(x, y) -> the artist whose portrait is under the point (or -1), box(i) -> her portrait on the screen,
// hover(i) -> her second photograph comes in (-1: none), dispose(). `pos` counts artists (0: with the first; 1.5:
// half way from the second to the third), `intro` 0..1 across the colonnade's own stretch of scroll (the lamps
// strike, the camera walks in), `enter` and `leave` 0..1 as the section comes and goes.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import pillarC from '../column3d/assets/pillar-c.webp?url';
import pillarN from '../column3d/assets/pillar-n.webp?url';
import pillarO from '../column3d/assets/pillar-o.webp?url';
import floorM from '../door3d/assets/floor-m.webp?url';
import floorR from '../door3d/assets/floor-r.webp?url';
import hazeT from '../door3d/assets/haze.webp?url';
import wallC from '../door3d/assets/wall-c.webp?url';
import wallN from '../door3d/assets/wall-n.webp?url';
import wallO from '../door3d/assets/wall-o.webp?url';

// ---------- measures (metres) ----------
const S = 1.4;                        // a pillar's side
const FRONT = S / 2;                  // its face, from its middle
const TALL = 16;                      // its height: its top is never in the picture
const PW = 1.04, PH = PW * 4 / 3;     // her portrait, 3:4 as every portrait on the site
const MAT = 0.06;                     // the velvet showing round it
const NW = PW + 2 * MAT, NH = PH + 2 * MAT;   // the niche
const ND = 0.17;                      // how deep it is cut
const NY = 1.9;                       // the height of its middle
const EDGE = 0.011;                   // the steel round her photograph
const LAMP_ANGLE = 0.62;              // a pillar's uplight: its cone (half the angle), all of it penumbra

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export async function start(canvas, { artists, lit = '#ff2d2d', small = false, still = false }) {
  const N = artists.length;
  const Q = new URLSearchParams(location.search);
  const num = (k, d) => (Q.has(k) && Q.get(k) !== '' && !isNaN(+Q.get(k)) ? +Q.get(k) : d);
  // (the file: from one pillar to the next, on to the right and further back; ?cx= ?cz= to try others)
  const STEP = { x: num('cx', 2.6), z: num('cz', -5.0) };
  // (the camera's height: a little over her niche's middle, so the wet floor shows between the pillars further on;
  // a pillar's light: an uplight set in the floor just in front of its face, grazing the stone up into the dark)
  const EYE = num('eye', 2.05), LAMP_OUT = num('lout', 0.42), LAMP_REACH = num('lreach', 4.4);
  const at = (i) => ({ x: i * STEP.x, z: i * STEP.z });
  const MSAA = num('msaa', small ? 2 : 4), REFL = num('refl', small ? 512 : 1024);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('msaa') });
  renderer.setPixelRatio(Q.has('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  // the page's own black, so the picture's edges meet the page without a seam
  const GROUND = new THREE.Color(0x0e0d0d);
  const FOG = num('fog', 0.03);
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  scene.fog = new THREE.FogExp2(GROUND.getHex(), FOG);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.3, 160);
  const RED = new THREE.Color(lit);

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
  const [pc, pn, po, fm, fr, hz, wc, wn, wo] = await Promise.all([
    tex(pillarC, { srgb: true, repeat: true }), tex(pillarN, { repeat: true }), tex(pillarO, { repeat: true }),
    tex(floorM, { repeat: true }), tex(floorR, { repeat: true }), tex(hazeT, { repeat: true }),
    tex(wallC, { srgb: true, repeat: true }), tex(wallN, { repeat: true }), tex(wallO, { repeat: true }),
  ]);

  // ---- what polished things reflect: a dark room, warm lamps high in front, the red seam far behind
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x010102);
  const glow = (color, power, pos, size) => { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) })); m.position.set(...pos); envScene.add(m); };
  glow(0xfff0e4, 5, [-3, 9, 6], 2);
  glow(0xffe6d2, 3, [4, 8, -2], 1.4);
  glow(0x9aa6c0, 0.4, [0, 3, 14], 7);
  glow(RED.getHex(), 4, [6, 2, -12], 1.4);
  const env = pm.fromScene(envScene, 0.04).texture;

  // ---------- the pillars ----------
  // Each is cast in the formwork concrete of the 18+ door's slabs (the column's own picture, pillar-c/n/o: two faces
  // side by side, repeating upward every 4.8 m), each face its strip of it, every pillar from its own height in the
  // pour so no two are alike. Its face toward us has her niche cut in it.
  const texU = (u0, x) => u0 + 0.5 * (x + 0.8) / 1.6;      // (the picture's faces are 1.6 m wide; ours are narrower)
  /** A w x h rectangle in its own plane (facing +z), its UVs from its own points. */
  const plane = (w, h, uv, sx = 1, sy = 1) => {
    const g = new THREE.PlaneGeometry(w, h, sx, sy);
    const p = g.attributes.position, t = g.attributes.uv;
    for (let k = 0; k < p.count; k++) { const [u, v] = uv(p.getX(k), p.getY(k)); t.setXY(k, u, v); }
    return g;
  };
  const withUv1 = (g) => { g.setAttribute('uv1', g.attributes.uv.clone()); return g; };
  const NX0 = -NW / 2, NX1 = NW / 2, NY0 = NY - NH / 2, NY1 = NY + NH / 2, NZ = FRONT - ND;

  // the lamp in the niche: a strip of light hidden just behind its top lip, the length of the niche, shining down
  // and back. How much of it falls on a point of the niche is baked into the point (aGlow, 0..1), and the velvet's
  // and the stone's own colour carry it (the material adds diffuse x glow as light of its own): brightest under the
  // strip and falling off toward the foot, the sill lit from above, the sides grazed, the lip's underside in shadow
  const glowAt = (x, y, z, n) => {
    const fall = 0.2 + 0.8 * Math.exp(-(NY1 - y) / 0.62);
    const corners = 1 - 0.3 * Math.pow(Math.abs(x) / (NW / 2), 3);
    const deep = clamp((FRONT - z) / ND);
    if (n[1] > 0.5) return 0.42 * (0.7 + 0.3 * deep) * corners;          // the sill
    if (n[1] < -0.5) return 0.05;                                        // the lip's underside
    if (Math.abs(n[0]) > 0.5) return 0.72 * fall * (0.75 + 0.25 * deep); // the sides
    return fall * corners;                                               // the velvet at the back
  };
  const baked = (g, place, n) => {
    // (after `place` has put the piece where it goes in the pillar: its points are in the pillar's own space)
    place(g);
    const p = g.attributes.position;
    const a = new Float32Array(p.count);
    for (let k = 0; k < p.count; k++) a[k] = glowAt(p.getX(k), p.getY(k), p.getZ(k), n);
    g.setAttribute('aGlow', new THREE.BufferAttribute(a, 1));
    return g;
  };

  function pillarGeometry(i) {
    const vo = hash(i * 3.17 + 0.5) * 0.8, uf = i % 2 ? 0.5 : 0;     // where in the pour this one was cast
    const front = (x0, x1, y0, y1) => plane(x1 - x0, y1 - y0, (lx, ly) => [texU(uf, (x0 + x1) / 2 + lx), ((y0 + y1) / 2 + ly) / 4.8 + vo])
      .translate((x0 + x1) / 2, (y0 + y1) / 2, FRONT);
    const side = (a, u0) => plane(S, TALL, (lx, ly) => [texU(u0, lx), (TALL / 2 + ly) / 4.8 + vo + 0.31])
      .rotateY(a).translate(Math.sin(a) * FRONT, TALL / 2, Math.cos(a) * FRONT);
    const stone = mergeGeometries([
      front(-FRONT, NX0, 0, TALL), front(NX1, FRONT, 0, TALL), front(NX0, NX1, 0, NY0), front(NX0, NX1, NY1, TALL),
      side(Math.PI / 2, 0.5 - uf), side(Math.PI, uf), side(-Math.PI / 2, 0.5 - uf),
    ].map(withUv1));
    // the niche's four sides, cut through the same stone (its picture carried on round the corner)
    const r = (w, h, uv) => plane(w, h, uv, 2, 10);
    const reveal = mergeGeometries([
      baked(r(ND, NH, (lx, ly) => [texU(uf, NX0 + 0.04 + lx), (NY + ly) / 4.8 + vo]), (g) => g.rotateY(Math.PI / 2).translate(NX0, NY, FRONT - ND / 2), [1, 0, 0]),
      baked(r(ND, NH, (lx, ly) => [texU(uf, NX1 - 0.04 + lx), (NY + ly) / 4.8 + vo]), (g) => g.rotateY(-Math.PI / 2).translate(NX1, NY, FRONT - ND / 2), [-1, 0, 0]),
      baked(plane(NW, ND, (lx, ly) => [texU(uf, lx), (NY1 + ly) / 4.8 + vo], 10, 2), (g) => g.rotateX(Math.PI / 2).translate(0, NY1, FRONT - ND / 2), [0, -1, 0]),
      baked(plane(NW, ND, (lx, ly) => [texU(uf, lx), (NY0 + ly) / 4.8 + vo], 10, 2), (g) => g.rotateX(-Math.PI / 2).translate(0, NY0, FRONT - ND / 2), [0, 1, 0]),
    ].map(withUv1));
    const velvet = baked(plane(NW, NH, (lx, ly) => [lx / NW + 0.5, ly / NH + 0.5], 12, 16), (g) => g.translate(0, NY, NZ), [0, 0, 1]);
    // the hairline of steel round her photograph, standing a little off the velvet
    const zf = NZ + 0.012;
    const bar = (w, h, x, y) => new THREE.BoxGeometry(w, h, EDGE * 1.6).translate(x, y, zf);
    const edge = mergeGeometries([
      bar(PW + 2 * EDGE, EDGE, 0, NY + PH / 2 + EDGE / 2), bar(PW + 2 * EDGE, EDGE, 0, NY - PH / 2 - EDGE / 2),
      bar(EDGE, PH, -PW / 2 - EDGE / 2, NY), bar(EDGE, PH, PW / 2 + EDGE / 2, NY),
    ]);
    const photo = plane(PW, PH, (lx, ly) => [lx / PW + 0.5, ly / PH + 0.5]).translate(0, NY, zf + EDGE * 0.8);
    // the strip itself, a line of warm light just inside the lip (seen from below, as a guest stands)
    const strip = new THREE.BoxGeometry(NW - 0.04, 0.006, 0.01).translate(0, NY1 - 0.005, FRONT - 0.05);
    return { stone, reveal, velvet, edge, photo, strip };
  }

  // the stone: the door's concrete, a damp band at its foot where the wet floor wicks up, and higher up less and
  // less of the lamps, so each pillar goes up into the dark
  const darkUp = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.34, vY)) * (0.6 + 0.4 * smoothstep(0.0, 0.05, vY));\ndiffuseColor.rgb *= mix(1.0, 0.2, smoothstep(2.8, 6.0, vY)) * 0.72;');
  };
  const concrete = new THREE.MeshStandardMaterial({ map: pc, normalMap: pn, aoMap: po, roughnessMap: po, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(1.5, 1.5), envMap: env, envMapIntensity: 0.08 });
  concrete.onBeforeCompile = darkUp;
  // the niche's stone and its velvet carry the hidden lamp's light (aGlow) as light of their own, as much as that
  // pillar's lamp is lit (uOn)
  const glowing = (mat, k, key) => {
    const u = { uOn: { value: 0 } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vGlow; uniform float uOn;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.74) * vGlow * uOn * ${k.toFixed(2)};`);
    };
    mat.customProgramCacheKey = () => key;
    return u;
  };
  const VELVET = new THREE.Color('#3e0005');

  const pillars = [];
  const photoGeo = [];
  for (let i = 0; i < N; i++) {
    const g = pillarGeometry(i);
    const p = at(i);
    const group = new THREE.Group();
    group.position.set(p.x, 0, p.z);
    scene.add(group);
    const stone = new THREE.Mesh(g.stone, concrete);
    const revMat = concrete.clone();
    revMat.normalScale = new THREE.Vector2(1.1, 1.1);
    const revU = glowing(revMat, num('rev', 0.9), 'reveal');
    const prev = revMat.onBeforeCompile;
    revMat.onBeforeCompile = (sh, r) => { darkUp(sh); prev(sh, r); };
    const reveal = new THREE.Mesh(g.reveal, revMat);
    const velMat = new THREE.MeshPhysicalMaterial({ color: VELVET, roughness: 0.92, metalness: 0, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color('#9c3a46'), envMap: env, envMapIntensity: 0.12 });
    const velU = glowing(velMat, num('vel', 0.55), 'velvet');
    const velvet = new THREE.Mesh(g.velvet, velMat);
    const edge = new THREE.Mesh(g.edge, new THREE.MeshStandardMaterial({ color: 0x2c2f32, metalness: 1, roughness: 0.34, envMap: env, envMapIntensity: 0.6 }));
    // her photograph: as it is, not lit by the room (the client: "regular, no darkening"); only the niche's own lamp
    // falls off a little toward its foot, and the haze takes a far one a little, as it takes everything far
    const phU = { map: { value: null }, uMap2: { value: null }, uHot: { value: 0 }, uOn: { value: 0 } };
    const phMat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: blank() });
    phMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uMap2: phU.uMap2, uHot: phU.uHot, uOn: phU.uOn });
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D uMap2; uniform float uHot, uOn;')
        .replace('#include <map_fragment>', /* glsl */`
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, texture2D( uMap2, vMapUv ).rgb, uHot );
          sampledDiffuseColor.rgb *= mix( 0.86, 1.0, smoothstep( 0.0, 0.95, vMapUv.y ) ) * mix( 0.04, 1.0, uOn );
          diffuseColor *= sampledDiffuseColor;`)
        .replace('#include <fog_fragment>', /* glsl */`
          #ifdef USE_FOG
            float fogFactor = ( 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth ) ) * 0.6;
            gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
          #endif`);
    };
    phMat.customProgramCacheKey = () => 'portrait';
    const photo = new THREE.Mesh(g.photo, phMat);
    photo.userData.i = i;
    photoGeo.push(photo);
    phU.uMap2.value = phMat.map;
    const stripMat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false, fog: false });
    const strip = new THREE.Mesh(g.strip, stripMat);
    group.add(stone, reveal, velvet, edge, photo, strip);
    pillars.push({ group, photo, phMat, phU, revU, velU, stripMat, main: null, hot: null, loading: false, failed: false, struck: false, flick: 0, on: 0 });
  }
  function blank() { const t = new THREE.DataTexture(new Uint8Array([8, 8, 9, 255]), 1, 1); t.needsUpdate = true; return t; }

  // her photographs: the first as it is (the whole 3:4 picture), the second framed on hers, so that her eyes are
  // where the first has them and her face as big (data/artists.ts `eyes`), and nothing jumps when it comes in
  const img = (src) => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const asTex = (source) => { const t = new THREE.Texture(source); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  function framedHot(photo, a, b) {
    const c = document.createElement('canvas');
    c.width = photo.naturalWidth; c.height = photo.naturalHeight;
    const x = c.getContext('2d');
    const least = Math.max(1, a.x / b.x, (1 - a.x) / (1 - b.x), a.y / b.y, (1 - a.y) / (1 - b.y));
    const z = Math.max(a.face / b.face, least);
    x.drawImage(photo, (a.x - z * b.x) * c.width, (a.y - z * b.y) * c.height, z * c.width, z * c.height);
    return asTex(c);
  }
  async function want(i, hot = false) {
    const p = pillars[i];
    if (!p || p.failed) return;
    if (!p.main && !p.loading) {
      p.loading = true;
      try { p.main = asTex(await img(artists[i].src)); p.phMat.map = p.main; p.phU.uMap2.value = p.main; }
      catch { p.failed = true; }
      p.loading = false;
    }
    if (hot && p.main && !p.hot && !p.hotLoading && artists[i].hot) {
      p.hotLoading = true;
      try {
        const h = await img(artists[i].hot);
        const [a, b] = artists[i].eyes || [];
        p.hot = a && b ? framedHot(h, a, b) : asTex(h);
        p.phU.uMap2.value = p.hot;
      } catch { /* (no second photograph: the first stays) */ }
    }
  }

  // ---------- the room ----------
  // the club's wall far behind the last pillar: the door's wall concrete, almost lost in the dark, and its red seam
  // of light in a joint. The seam keeps its place on the screen as the camera walks (far enough to be the end of the
  // room, wherever one stands in it); the wall itself is too far and too dark to show that it doesn't move.
  const last = at(N - 1);
  const BACK_Z = last.z - num('back', 22);
  const wallMat = new THREE.MeshStandardMaterial({ map: wc, normalMap: wn, aoMap: wo, roughnessMap: wo, roughness: 1, normalScale: new THREE.Vector2(1.4, 1.4), color: 0x8a8c90, envMap: env, envMapIntensity: 0.08 });
  for (const t of [wc, wn, wo]) t.repeat.set(140 / 4.932, 30 / 5.2);
  const wallGeo = new THREE.PlaneGeometry(140, 30);
  wallGeo.setAttribute('uv1', wallGeo.attributes.uv.clone());
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.set(last.x / 2, 15, BACK_Z);
  scene.add(wall);
  const seamU = { uPower: { value: 0 }, uTime: { value: 0 }, uRed: { value: RED.clone() } };
  const SEAM_H = 18;
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.09, SEAM_H), new THREE.ShaderMaterial({
    uniforms: seamU, toneMapped: false, fog: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower, uTime; uniform vec3 uRed; varying vec2 vUv;
      void main() { float y = vUv.y; float a = smoothstep(0.0, 0.02, y) * (0.5 + 0.5 * exp(-pow((y - 0.12) / 0.14, 2.0)));
        float x = 1.0 - abs(vUv.x - 0.5) * 2.0; float hot = pow(x, 3.0);
        gl_FragColor = vec4((uRed * (1.6 + 3.0 * hot) + vec3(1.0, 0.85, 0.82) * hot * 1.6) * a * uPower, 1.0); }`,
  }));
  seam.position.set(0, SEAM_H / 2, BACK_Z + 0.02);
  scene.add(seam);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(12, SEAM_H), new THREE.ShaderMaterial({
    uniforms: seamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower; uniform vec3 uRed; varying vec2 vUv;
      void main() { float x = abs(vUv.x - 0.5) * 2.0; float y = vUv.y; float a = exp(-x * 26.0) * 0.45 + exp(-x * 7.0) * 0.05 + exp(-x * 2.2) * 0.012;
        a *= smoothstep(0.0, 0.05, y) * (0.45 + 0.55 * exp(-pow((y - 0.14) / 0.2, 2.0)));
        gl_FragColor = vec4(uRed * a * uPower * 0.5, 1.0); }`,
  }));
  halo.position.set(0, SEAM_H / 2, BACK_Z + 0.04);
  scene.add(halo);
  // its light: red on the wall either side and on the far edges of the pillars turned to it
  const reds = [[0, 1.0, 1.4, 1.0], [0, 3.4, 1.4, 0.7]].map(([x, y, dz, k]) => { const l = new THREE.PointLight(RED, 0, 26, 1.5); l.position.set(x, y, BACK_Z + dz); l.userData.k = k; scene.add(l); return l; });

  // the uplights: one in the floor at the foot of each pillar, grazing its face from below, so the stone is brightest
  // at its foot and goes up into the dark (as the pillars stand in the client's own picture of the corridor); only
  // the ones near the camera are real lights (a few, handed on along the file as it walks), the rest of the file is
  // left to its niches' own light and its fixtures' glow
  const SPAN = small ? 1 : 2;                          // how many pillars ahead of hers stand lit, besides hers
  const K = SPAN + 3;                                  // the lamps: hers, the ones ahead, one coming on, one going off
  const lampPos = (i) => { const p = at(i); return new THREE.Vector3(p.x, 0.06, p.z + FRONT + LAMP_OUT); };
  const lampAim = (i) => { const p = at(i); return new THREE.Vector3(p.x, LAMP_REACH, p.z + FRONT - 0.04); };
  const lamps = Array.from({ length: K }, () => {
    const l = new THREE.SpotLight(0xffe9d8, 0, 16, LAMP_ANGLE, 1.0, 1.35);
    scene.add(l, l.target);
    return l;
  });
  const rim = new THREE.SpotLight(0x9da3ad, 0, 40, 0.55, 0.8, 1.5);
  scene.add(rim, rim.target);
  const hemi = new THREE.HemisphereLight(0x1c2028, 0x070506, 0.2);
  scene.add(hemi);

  // each uplight's fixture, a small warm lens in the wet floor; and its beam in the haze, up along the face
  const beamU = [];
  const beams = [];
  for (let i = 0; i < N; i++) {
    const a = lampPos(i), b = lampAim(i);
    const len = a.distanceTo(b);
    const geo = new THREE.ConeGeometry(Math.tan(LAMP_ANGLE * 0.32) * len, len, 40, 1, true);
    geo.translate(0, -len / 2, 0);
    geo.rotateX(-Math.PI / 2);
    const u = { uPower: { value: 0 }, uHaze: { value: hz }, uTime: seamU.uTime, uLen: { value: len } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
      vertexShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec3 vV;
        void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`uniform float uPower, uTime, uLen; uniform sampler2D uHaze; varying vec3 vP; varying vec3 vN; varying vec3 vV;
        void main() { float along = clamp(vP.z / uLen, 0.0, 1.0);
          float edge = pow(abs(dot(vN, vV)), 1.6);
          float haze = texture2D(uHaze, vec2(vP.x * 0.2 + uTime * 0.01, vP.y * 0.12 - uTime * 0.006)).r;
          float a = edge * (0.2 + 0.8 * along) * smoothstep(1.0, 0.8, along) * (0.4 + 1.2 * haze);
          gl_FragColor = vec4(vec3(1.0, 0.93, 0.85) * a * 0.012 * uPower, 1.0); }`,
    }));
    m.position.copy(a);
    m.lookAt(b);
    m.renderOrder = 4;
    scene.add(m);
    beams.push(m);
    beamU.push(u);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.055, 24), new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
    lens.rotation.x = -Math.PI / 2;
    lens.position.set(a.x, 0.004, a.z);
    scene.add(lens);
    u.lens = lens.material;
  }

  // the floor: wet stone (the door's), showing the colonnade and the seam upside down, broken by ripples; a pool of
  // light at the foot of each lit pillar, the seam's red lying on it in a long streak toward us
  const floor = new Reflector(new THREE.PlaneGeometry(200, 200), {
    textureWidth: REFL, textureHeight: REFL, clipBias: 0.003,
    shader: {
      name: 'WetStone',
      uniforms: {
        color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMask: { value: fm }, uRipple: { value: fr },
        uTime: seamU.uTime, uPower: seamU.uPower, uRed: seamU.uRed, uFog: { value: new THREE.Vector4(GROUND.r, GROUND.g, GROUND.b, FOG) },
        uSeam: { value: new THREE.Vector2(0, BACK_Z) }, uPools: { value: Array.from({ length: K }, () => new THREE.Vector3()) },
        uFeet: { value: Array.from({ length: 32 }, (_, i) => { const p = at(Math.min(i, N - 1)); return new THREE.Vector2(p.x, p.z); }) },
      },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main() { vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse, uMask, uRipple; uniform float uTime, uPower; uniform vec3 uRed; uniform vec4 uFog; uniform vec2 uSeam;
        uniform vec3 uPools[${K}]; uniform vec2 uFeet[32];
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
          vec2 s = vW.xz - uSeam;
          float redOn = exp(-abs(s.x) / (0.5 + max(s.y, 0.0) * 0.2)) * exp(-max(s.y, 0.0) * 0.12) * uPower * (0.5 + 0.5 * m.b);
          float pool = 0.0;
          for (int k = 0; k < ${K}; k++) { vec2 d = vW.xz - uPools[k].xy; pool += (exp(-dot(d, d) / 0.5) * 1.6 + exp(-dot(d, d) / 3.0) * 0.4) * uPools[k].z; }
          vec3 col = vec3(0.007, 0.007, 0.008) * (0.55 + 0.9 * m.b) + uRed * redOn * 0.05 + vec3(0.03, 0.026, 0.022) * pool * (0.4 + 0.6 * m.b) * (1.0 - 0.5 * wet) + refl * mirror;
          // where a pillar stands on it, the stone is in its shadow
          float shade = 1.0;
          for (int k = 0; k < ${Math.min(N, 32)}; k++) { shade *= 0.4 + 0.6 * smoothstep(0.0, 0.8, length(vW.xz - uFeet[k]) - ${(S * 0.6).toFixed(3)}); }
          col *= shade * (1.0 - 0.35 * m.g);
          float f = 1.0 - exp(-uFog.w * uFog.w * dist * dist);
          gl_FragColor = vec4(mix(col, uFog.rgb, f), 1.0);
        }`,
    },
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(last.x / 2, 0, last.z / 2);
  scene.add(floor);

  // dust in the air: bright only where a downlight's cone passes. It hangs in the room (it doesn't travel with the
  // camera): a box of it is kept round where the camera is, each mote wrapping to the box's far side as it leaves
  const DUST = small ? 700 : 1600;
  const BOX = new THREE.Vector3(11, 7, 13);
  const dpos = new Float32Array(DUST * 3), dseed = new Float32Array(DUST * 4);
  for (let i = 0; i < DUST; i++) {
    dpos.set([hash(i * 1.7) * BOX.x, hash(i * 2.9) * BOX.y, hash(i * 4.3) * BOX.z], i * 3);
    dseed.set([hash(i * 7.1), hash(i * 8.3), hash(i * 9.7), hash(i * 11.9)], i * 4);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dg.setAttribute('seed', new THREE.BufferAttribute(dseed, 4));
  const dustU = {
    uTime: seamU.uTime, uPx: { value: 1 }, uBox: { value: BOX }, uFrom: { value: new THREE.Vector3() },
    uLamp: { value: Array.from({ length: K }, () => new THREE.Vector3()) }, uAim: { value: Array.from({ length: K }, () => new THREE.Vector3(0, -1, 0)) }, uOn: { value: new Array(K).fill(0) },
  };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: /* glsl */`attribute vec4 seed; uniform float uTime, uPx; uniform vec3 uBox, uFrom; uniform vec3 uLamp[${K}], uAim[${K}]; uniform float uOn[${K}];
      varying vec3 vCol; varying float vA;
      void main() {
        vec3 p = position; float t = uTime * (0.02 + seed.x * 0.03);
        p.x += sin(t * 6.3 + seed.y * 6.3) * 0.35 + uTime * 0.01 * (seed.z - 0.4);
        p.y += sin(t * 4.1 + seed.z * 6.3) * 0.25 - uTime * 0.012 * (0.3 + seed.w);
        p.z += cos(t * 5.0 + seed.w * 6.3) * 0.3;
        p = uFrom + mod(p - uFrom, uBox);
        float lit = 0.0;
        for (int k = 0; k < ${K}; k++) {
          vec3 d = normalize(p - uLamp[k]);
          lit += smoothstep(${Math.cos(LAMP_ANGLE * 0.9).toFixed(4)}, ${Math.cos(LAMP_ANGLE * 0.3).toFixed(4)}, dot(d, uAim[k])) * uOn[k] * exp(-length(p - uLamp[k]) * 0.35);
        }
        vCol = vec3(1.0, 0.93, 0.84) * lit * 1.3;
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.5, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uGrain: { value: 0.022 }, uFade: { value: 0 }, uGround: { value: new THREE.Color(0x0e0d0d) } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uTime, uAspect, uGrain, uFade; uniform vec3 uGround; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec2 c = vUv - 0.5; float r2 = dot(c, c);
        vec2 off = c * r2 * 0.005;
        vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        vec2 v = c * vec2(min(uAspect, 1.0) * 0.5 + 0.5, 1.0);
        col *= mix(1.0, smoothstep(0.98, 0.3, length(v) * 1.1), 0.5);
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
  // The camera stands level and looks straight down the room, so the pillars stand upright and her portrait is a
  // true rectangle; a shift of the lens (as an architect's camera has) puts her where the words leave room for her:
  // on a computer a little left of the middle, the file going on to the right; on a phone in the upper middle, her
  // words under her. ?d= ?fov= ?tx= ?ty= ?side= to try others.
  const SHOTS = {
    wide: { d: num('d', 5.4), fov: num('fov', 25), tx: num('tx', 0.455), ty: num('ty', 0.5), side: num('side', 0.5), seam: num('seam', 0.7), pull: num('pull', 3.4) },
    tall: { d: num('d', 5.8), fov: num('fov', 31), tx: num('tx', 0.5), ty: num('ty', 0.4), side: num('side', 0), seam: num('seam', 0.9), pull: num('pull', 3) },
  };
  const focus = new THREE.Vector3();
  function frame(p = shown.pos) {
    const s = W / H < 0.9 ? SHOTS.tall : SHOTS.wide;
    const e = still ? 1 : ease(clamp(st.intro));
    const out = smooth(0, 1, st.leave);
    // where she stands: her portrait's middle (between two pillars while the camera walks)
    focus.set(p * STEP.x, NY, p * STEP.z + NZ);
    // between two artists the camera steps back as it walks (the whole colonnade in the picture, the next pillars
    // standing in their light on the wet floor) and comes in again to the next one
    const arc = still ? 0 : Math.sin(Math.PI * (p - Math.floor(p)));
    const back = (1 - e) * 6.5 + arc * s.pull, side = s.side - (1 - e) * 0.9;
    camera.position.set(focus.x + side, EYE + (1 - e) * 0.35 + arc * 0.25 + out * 0.5, focus.z + s.d + back);
    camera.rotation.set(0, 0, 0);
    camera.fov = s.fov;
    camera.aspect = W / H;
    camera.clearViewOffset();
    // the lens shifted so her portrait's middle is at (tx, ty) of the screen, however far back the camera stands;
    // on a computer never so far left that her pillar comes under the words (st.clear: where they end, a share of
    // the screen's width; measured with the camera where it stands with her, so it doesn't shift as it walks in)
    const fy = 1 / Math.tan((s.fov * Math.PI) / 360), fx = fy / camera.aspect;
    let tx = s.tx;
    if (st.clear > 0 && W / H >= 0.9) tx = Math.max(tx, st.clear - (fx / 2) * ((-s.side - FRONT) / (s.d - ND) + s.side / s.d));
    const dz = camera.position.z - focus.z;
    const nx = ((focus.x - camera.position.x) / dz) * fx, ny = ((focus.y - camera.position.y) / dz) * fy;
    const sx = 2 * tx - 1 - nx, sy = 1 - 2 * s.ty - ny;
    camera.setViewOffset(W, H, (-sx * W) / 2, (sy * H) / 2, W, H);
    camera.updateMatrixWorld();
    // the seam: in the wall at the end of the room, seen through the gap between her pillar and the next one (where
    // that gap is on the screen with the camera standing with her: the same for every artist, so it keeps its place
    // as the camera walks; ?seam= puts it elsewhere, a share of the screen's width)
    const rest = 2 * tx - 1 + (s.side / s.d) * fx;                       // (the lens's shift with the camera at rest)
    const right = ((FRONT - s.side) / (s.d - ND)) * fx + rest;
    const nextL = STEP.x - FRONT - s.side, nextZ = s.d - ND - STEP.z;
    const left = Math.min(nextL / nextZ, nextL / (nextZ + S)) * fx + rest;
    const seamN = Q.has('seam') ? 2 * s.seam - 1 : left > right ? (right + left) / 2 : 2 * s.seam - 1;
    const wz = camera.position.z - BACK_Z;
    const seamX = camera.position.x + ((seamN - sx) / fx) * wz;
    seam.position.x = halo.position.x = seamX;
    for (const l of reds) l.position.x = seamX;
    floor.material.uniforms.uSeam.value.set(seamX, BACK_Z);
  }

  // ---------- state ----------
  const st = { pos: 0, intro: 0, enter: 0, leave: 0, clear: 0 };
  const shown = { pos: 0 };
  let hotI = -1, running = false, raf = 0, lastT = 0;
  const t0 = performance.now();
  const lampVec = new THREE.Vector3();

  function update(now) {
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
    lastT = now;
    const t = (now - t0) / 1000;
    // the camera follows the page with a little weight, never far behind
    const k = still ? 1 : 1 - Math.exp(-dt * 6.5);
    shown.pos += (st.pos - shown.pos) * k;
    if (Math.abs(st.pos - shown.pos) < 1e-4) shown.pos = st.pos;
    const p = shown.pos;
    const cur = Math.round(p);
    // the pictures near the camera are fetched before they are needed (and her second one under the pointer)
    for (let d = -1; d <= 3; d++) want(cur + d);
    if (hotI >= 0) want(hotI, true);

    // the lights: the seam glows up as the section comes; the niches' lamps are struck one after another down the
    // file as the colonnade's own stretch begins (each catching, faltering once, holding); everything goes down as
    // the section goes
    const on = smooth(0.1, 0.8, st.enter) * (1 - 0.85 * smooth(0, 1, st.leave));
    const down = 1 - 0.9 * smooth(0, 1, st.leave);
    pillars.forEach((pl, i) => {
      const at_ = still ? 0.02 : 0.06 + 0.075 * Math.min(Math.max(i - Math.floor(p), 0), 6);
      if (!pl.struck && st.intro > at_) { pl.struck = true; pl.flick = still ? 0 : 1; }
      if (pl.struck && st.intro < 0.01 && st.enter < 0.05) { pl.struck = false; }
      pl.flick = Math.max(0, pl.flick - dt * 1.5);
      const sputter = pl.flick > 0 ? (hash(Math.floor(t * 24) + i * 13.1) > 0.4 + 0.55 * (1 - pl.flick) ? 1 : 0.15) : 1;
      pl.on = (pl.struck ? 1 : 0) * sputter * down;
      pl.revU.uOn.value = pl.on;
      pl.velU.uOn.value = pl.on;
      pl.stripMat.color.setRGB(1.3, 1.0, 0.74).multiplyScalar(pl.on);
      pl.phU.uOn.value = Math.max(pl.on, 0.12 * on);
      pl.phU.uHot.value += ((hotI === i ? 1 : 0) - pl.phU.uHot.value) * (1 - Math.exp(-dt * 6));
    });
    // the downlights near the camera: hers, the ones ahead of her, the one coming on ahead and the one going off
    // behind (a lamp passed on to the far end of the window is dark at that moment, so nothing jumps)
    const base = Math.floor(p) - 1;
    lamps.forEach((l, j) => {
      const i = base + j;
      const w = i < 0 || i >= N ? 0 : clamp(i - p + 1) * clamp(p + SPAN + 1 - i);
      const pl = pillars[i];
      const power = w * (pl ? pl.on : 0);
      if (i >= 0 && i < N) { l.position.copy(lampPos(i)); l.target.position.copy(lampAim(i)); }
      l.intensity = num('lamp', 30) * power;
      floor.material.uniforms.uPools.value[j].set(l.position.x, l.position.z + 0.25, power);
      dustU.uLamp.value[j].copy(l.position);
      dustU.uAim.value[j].copy(lampVec.copy(l.target.position).sub(l.position).normalize());
      dustU.uOn.value[j] = power;
    });
    beamU.forEach((u, i) => {
      const w = clamp(i - p + 1) * clamp(p + SPAN + 1 - i);
      u.uPower.value = w * pillars[i].on;
      u.lens.color.setRGB(2.4, 1.9, 1.4).multiplyScalar(0.25 + 0.75 * pillars[i].on);
    });
    rim.intensity = num('rim', 14) * on;
    rim.position.set(p * STEP.x - 6, 7, p * STEP.z - 6);
    rim.target.position.set(p * STEP.x + 1, 2, p * STEP.z);
    hemi.intensity = 0.12 * (0.3 + 0.7 * on);
    for (const l of reds) l.intensity = num('red', 5) * l.userData.k * on;
    seamU.uPower.value = on;
    seamU.uTime.value = t;
    film.uniforms.uTime.value = t;
    film.uniforms.uFade.value = 1 - smooth(0, 0.6, st.enter) * (1 - smooth(0.4, 1, st.leave));
    frame(p);
    dustU.uFrom.value.set(focus.x - 4, 0, focus.z - 8);
  }

  function render(now = performance.now()) { update(now); composer.render(); }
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
    film.uniforms.uAspect.value = W / H;
    dustU.uPx.value = renderer.getPixelRatio() * H / 800;
    frame();
  }
  resize();
  await Promise.all([0, 1, 2].map((i) => want(i)));
  render();

  // ---------- picking: whose portrait is under a point, and where hers is on the screen ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const corners = [[-PW / 2, -PH / 2], [PW / 2, -PH / 2], [PW / 2, PH / 2], [-PW / 2, PH / 2]];
  const v = new THREE.Vector3();
  function box(i) {
    const pl = pillars[i];
    if (!pl) return null;
    pl.group.updateWorldMatrix(true, false);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [cx, cy] of corners) {
      v.set(cx, NY + cy, NZ + 0.02).applyMatrix4(pl.group.matrixWorld).project(camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    return { left: x0, top: y0, width: x1 - x0, height: y1 - y0, behind: v.z > 1 };
  }
  return {
    /** Drive it: pos (artists), intro, enter and leave (0..1). */
    set(s) { Object.assign(st, s); },
    /** Draw only while it can be seen. */
    run(on) {
      running = on;
      if (on && !raf) { lastT = 0; raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    resize,
    render,
    /** The artist whose portrait is under the point (CSS px in the canvas), or -1. */
    pick(x, y) {
      ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(photoGeo, false)[0];
      return hit ? hit.object.userData.i : -1;
    },
    /** Her portrait as a box on the screen (CSS px in the canvas), where the camera stands now. */
    box,
    /** Where the camera is along the file now (it follows the page with a little weight). */
    shown: () => shown.pos,
    /** The pointer is on her portrait: her second photograph comes in (-1: none). */
    hover(i) { hotI = i; },
    dispose() {
      this.run(false);
      for (const p of pillars) { p.main?.dispose(); p.hot?.dispose(); }
      composer.dispose(); renderer.dispose();
    },
  };
}
