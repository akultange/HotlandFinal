// The corridor between the club's worlds (Corridor.astro loads this only where a graphics card can draw it).
// The club's concept, slide 10: "a corridor: a passage into a seamless space, a portal between worlds". So a corridor
// of the club's own stone (the door's concrete maps, dark), opening in a black wall as a tall slit of light (the logo's
// own shape) that the polished floor mirrors; inside, the logo's red slit set into its walls one after another, left
// and right, warm pools from the ceiling on the wet floor, and at its end a ceiling of white light falling through the
// haze. The page walks it: set(p), p from 0 before the threshold to 1 under the light, where the light grows until it
// takes the screen (the section then closes two dark leaves over it, down to a red slit, into the private rooms' dark).
// start(canvas, { small }) -> { set(p), run(on), resize(), dispose() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import wallC from '../door3d/assets/wall-c.webp?url';
import wallN from '../door3d/assets/wall-n.webp?url';
import wallO from '../door3d/assets/wall-o.webp?url';
import floorM from '../door3d/assets/floor-m.webp?url';
import hazeT from '../door3d/assets/haze.webp?url';
import { bitmap } from '../scripts/bitmap';
import { pacer, cardGuard } from '../scripts/pace';

const L = 30;      // its length, m
const W = 2.7;     // its width
const H = 3.3;     // its height
const PZ = -L + 2.6; // the light ceiling's middle
const Z0 = 7;        // where the guest stands at first: before the threshold, the corridor a slit of light ahead

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** The maps it fetches first, for the door's seconds (scripts/warm.ts): the very addresses start() asks for. */
export const maps = () => [wallC, wallN, wallO, floorM, hazeT];

export async function start(canvas, { small = false, calm = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  // (the pixels it may draw: the screen's own sharpness up to 1.5, and no more than about two million in all; fewer on
  // a phone)
  // (?corrdpr= sets it: tools/corridor/frames.mjs draws the phone's frames sharper than a phone could, and shrinks them)
  const want = +(new URLSearchParams(location.search).get('corrdpr') || 0);
  const budget = () => want || Math.min(devicePixelRatio || 1, small ? 1.3 : 1.5, Math.sqrt((small ? 1.2e6 : 2.2e6) / Math.max(1, (canvas.clientWidth || 1) * (canvas.clientHeight || 1))));
  renderer.setPixelRatio(budget());
  renderer.toneMapping = THREE.NeutralToneMapping;
  const GROUND = new THREE.Color(0x050505);
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  scene.fog = new THREE.FogExp2(GROUND.getHex(), 0.042);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 80);

  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  // (decoded off the page's thread and sent up to the graphics card one at a time, a breath between, as the artists'
  // column does: rupture3d/scene.js; 2026-12-10, the phone speed audit)
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  const tex = async (url, { srgb = false, rx = 1, ry = 1 } = {}) => {
    const bm = await bitmap(url, { data: !srgb });
    let t;
    if (bm) { t = new THREE.Texture(bm); t.flipY = false; t.needsUpdate = true; }
    else t = await loader.loadAsync(url);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = aniso;
    return t;
  };
  const rx = L / 3.3;
  const [wc, wn, wo, fm, hz] = await Promise.all([
    tex(wallC, { srgb: true, rx }), tex(wallN, { rx }), tex(wallO, { rx }), tex(floorM), tex(hazeT),
  ]);
  // (each sent up at a calm moment, a step to a frame: the page still, or the corridor about to be seen
  // (scripts/place.ts calm(), given by Corridor.astro); and so is its first frame, below; 2026-12-10)
  const quiet = calm || breathe;
  for (const t of [wc, wn, wo, fm, hz]) { await quiet(); renderer.initTexture(t); }

  // ---------- the stone: two walls, the ceiling, the end ----------
  const stone = new THREE.MeshStandardMaterial({ map: wc, normalMap: wn, aoMap: wo, roughnessMap: wo, roughness: 1, metalness: 0, color: 0x5c5c5c, normalScale: new THREE.Vector2(1.5, 1.5) });
  const wallGeo = new THREE.PlaneGeometry(L, H);
  wallGeo.setAttribute('uv1', wallGeo.attributes.uv.clone());
  const left = new THREE.Mesh(wallGeo, stone);
  left.rotation.y = Math.PI / 2;
  left.position.set(-W / 2, H / 2, -L / 2);
  const right = new THREE.Mesh(wallGeo, stone);
  right.rotation.y = -Math.PI / 2;
  right.position.set(W / 2, H / 2, -L / 2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 1 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, -L / 2);
  const endStone = stone.clone();
  endStone.map = wc.clone(); endStone.map.repeat.set(1, 1); endStone.map.needsUpdate = true;
  const end = new THREE.Mesh(new THREE.PlaneGeometry(W, H), endStone);
  end.position.set(0, H / 2, -L);
  scene.add(left, right, ceil, end);
  // (the threshold: a wall of black stone the corridor opens in)
  const outer = new THREE.Shape([new THREE.Vector2(-16, -0.6), new THREE.Vector2(16, -0.6), new THREE.Vector2(16, 14), new THREE.Vector2(-16, 14)]);
  outer.holes.push(new THREE.Path([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(-W / 2, H), new THREE.Vector2(W / 2, H), new THREE.Vector2(W / 2, 0)]));
  const front = new THREE.Mesh(new THREE.ShapeGeometry(outer), new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 1 }));
  scene.add(front);

  // ---------- the floor: polished, wet in places, mirroring the lights ----------
  const POOLS = small ? [-5.5, -14] : [-4.4, -10.2, -16, -21.2];
  const floor = new Reflector(new THREE.PlaneGeometry(12, L + Z0 + 3), {
    textureWidth: small ? 256 : 640, textureHeight: small ? 256 : 640, clipBias: 0.003,
    shader: {
      name: 'CorridorStone',
      uniforms: {
        color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMask: { value: fm },
        uPools: { value: [...POOLS, 99, 99, 99, 99].slice(0, 4) }, uPortal: { value: 1 }, uPZ: { value: PZ },
      },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main() { vUv = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse; uniform sampler2D uMask; uniform float uPools[4], uPortal, uPZ; varying vec4 vUv; varying vec3 vW;
        void main() {
          vec3 m = texture2D(uMask, vW.xz / 3.6).rgb;               // r: how wet, g: joints, b: grain
          vec2 off = (vec2(m.g, m.b) - 0.5) * 0.018;
          vec3 refl = texture2DProj(tDiffuse, vec4(vUv.xy + off * vUv.w, vUv.zw)).rgb;
          float wet = 0.32 + 0.68 * smoothstep(0.2, 0.8, m.r);
          float dry = 1.0 - 0.55 * smoothstep(0.2, 0.8, m.r);
          vec3 base = vec3(0.010, 0.009, 0.009) * (0.6 + 0.8 * m.b);
          // (inside the corridor only: the warm pools under the ceiling's lamps, and the white one under the light)
          float inside = step(abs(vW.x), 1.36) * step(vW.z, 0.0);
          base *= 0.3 + 0.7 * inside;                                 // (before the threshold the floor sinks into the dark)
          float pool = 0.0;
          for (int k = 0; k < 4; k++) { vec2 d = vec2(vW.x, vW.z - uPools[k]) / vec2(1.05, 1.25); pool += exp(-dot(d, d)); }
          vec2 dp = vec2(vW.x / 1.25, (vW.z - uPZ) / 2.1);
          base += inside * (vec3(1.0, 0.84, 0.7) * pool * 0.032 + vec3(0.9, 0.94, 1.0) * exp(-dot(dp, dp)) * 0.16 * uPortal) * (0.55 + 0.6 * m.b) * dry;
          float seam = smoothstep(0.86, 0.96, m.g) * 0.5;            // the slabs' joints, darker
          gl_FragColor = vec4((base + refl * wet * 0.62) * (1.0 - seam), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (Z0 + 3 - L) / 2);
  scene.add(floor);

  // ---------- the logo's red slit, set into the walls one after another ----------
  const RED = new THREE.Color('#ff2338');
  const slitMat = new THREE.MeshBasicMaterial({ color: RED.clone().multiplyScalar(3.4), toneMapped: false });
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.84, 0.82).multiplyScalar(5), toneMapped: false });
  const slitGeo = new THREE.BoxGeometry(0.03, 1.95, 0.03);
  const coreGeo = new THREE.BoxGeometry(0.009, 1.75, 0.036);
  const N = small ? 8 : 10;
  const reds = [];
  for (let k = 0; k < N; k++) {
    const side = k % 2 ? 1 : -1;
    const z = -1.9 - k * ((L - 8) / (N - 1));
    for (const [g, m] of [[slitGeo, slitMat], [coreGeo, coreMat]]) {
      const s = new THREE.Mesh(g, m);
      s.position.set(side * (W / 2 - 0.016), 1.52, z);
      scene.add(s);
    }
    if (reds.length < (small ? 4 : 8) && (!small || k % 2 === 0)) {
      const pl = new THREE.PointLight(RED, 5.2, 3.4, 2);
      pl.position.set(side * (W / 2 - 0.22), 1.52, z);
      scene.add(pl);
      reds.push(pl);
    }
  }

  // ---------- warm pools from the ceiling, their fittings small and bright ----------
  const fitMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.86, 0.68).multiplyScalar(3), toneMapped: false });
  for (const z of POOLS) {
    const sp = new THREE.SpotLight(0xffd2a0, 26, 6.5, 0.52, 0.95, 2);
    sp.position.set(0, H - 0.06, z);
    sp.target.position.set(0, 0, z - 0.2);
    scene.add(sp, sp.target);
    const fit = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), fitMat);
    fit.rotation.x = Math.PI / 2;
    fit.position.set(0, H - 0.004, z);
    scene.add(fit);
  }

  // ---------- the end: a ceiling of white light, falling through the haze ----------
  const boxMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.92, 0.95, 1), toneMapped: false, fog: false });
  const lightbox = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.36, 3.6), boxMat);
  lightbox.rotation.x = Math.PI / 2;
  lightbox.position.set(0, H - 0.004, PZ);
  scene.add(lightbox);
  const portal = new THREE.SpotLight(0xe9efff, 120, 15, 0.95, 1, 1.6);
  portal.position.set(0, H - 0.05, PZ);
  portal.target.position.set(0, 0, PZ);
  scene.add(portal, portal.target);
  const coneU = { uPower: { value: 0.5 }, uTime: { value: 0 }, uHaze: { value: hz } };
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 1.6, H, 48, 1, true),
    new THREE.ShaderMaterial({
      uniforms: coneU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform float uPower, uTime; uniform sampler2D uHaze; varying vec2 vUv;
        void main() {
          float h = texture2D(uHaze, vec2(vUv.x * 2.0 + uTime * 0.02, vUv.y * 0.6 - uTime * 0.015)).r;
          float a = pow(clamp(vUv.y, 0.0, 1.0), 1.5) * (0.35 + 0.9 * h) * uPower;   // (clamped: below zero, pow is NaN, and bloom spreads it over the screen)
          gl_FragColor = vec4(vec3(0.86, 0.91, 1.0) * a * 0.2, 1.0);
        }`,
    }),
  );
  cone.position.set(0, H / 2, PZ);
  scene.add(cone);
  scene.add(new THREE.HemisphereLight(0x2a2c33, 0x050505, 0.35));

  // ---------- the film: bloom, then the output ----------
  // (tools/corridor/frames.mjs, ?corrframes: drawn at the phone's own sharpness, so its glow spreads as the phone's
  // does, but multisampled, so its edges come out smoother than a phone draws them live)
  const framesMode = new URLSearchParams(location.search).has('corrframes');
  const composer = framesMode
    ? new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
    : new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.72, 0.58, 0.84);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        vec2 q = vUv - 0.5;
        c.rgb *= 1.0 - 0.55 * smoothstep(0.18, 0.62, length(q * vec2(1.0, 0.8)));
        float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
        float g = hash(gl_FragCoord.xy + floor(uTime * 24.0) * 61.7) - 0.5;
        c.rgb += g * 0.05 * smoothstep(0.0, 0.12, lum) * (1.0 - 0.7 * lum);
        // (the rooms' black is the floor: nothing goes darker, so the corridor's edges are black on black with the
        // rooms round it, global.css «The house lights»; the night's photographs carry the same floor)
        c.rgb = max(c.rgb, vec3(14.0, 13.0, 13.0) / 255.0);
        gl_FragColor = c;
      }`,
  });
  composer.addPass(film);

  // ---------- walking ----------
  // (on a phone, 2026-12-05, Gio: "on mobile the tunnel starts kinda late … goes away too slow": the guest stands
  // nearer the threshold, so the corridor fills more of a tall screen from the first frame; sets off at the first
  // scroll instead of easing in; and the light takes the screen sooner, as the section's end does, Corridor.astro)
  const from = small ? 5 : Z0;
  const walk = small ? (t) => 1 - Math.pow(1 - t, 1.5) : inOut;
  const [nearA, nearB, expA, expB] = small ? [0.45, 0.93, 0.8, 0.93] : [0.5, 1, 0.78, 1];
  let p = 0, shown = 0, running = false, raf = 0, placed = false;
  const t0 = performance.now();
  function update(now) {
    shown += (p - shown) * 0.14;
    if (Math.abs(p - shown) < 1e-4) shown = p;
    const z = mix(from, -L + 7.4, walk(shown));
    // (a guest's eyes, the step's slight rise and fall, a breath of sway)
    camera.position.set(Math.sin(z * 0.33) * 0.045, 1.62 + Math.sin(z * 2.1) * 0.011, z);
    camera.lookAt(0, 1.5, z - 9);
    const near = smooth(nearA, nearB, shown);
    boxMat.color.setRGB(0.92, 0.95, 1).multiplyScalar(2.3 + near * 4.5);
    portal.intensity = 110 + near * 300;
    coneU.uPower.value = 0.45 + near * 1.0;
    coneU.uTime.value = (now - t0) / 1000;
    film.uniforms.uTime.value = coneU.uTime.value;
    floor.material.uniforms.uPortal.value = 1 + near * 2.5;
    renderer.toneMappingExposure = 1 + smooth(expA, expB, shown) * 1.6;
  }
  function render(now = performance.now()) { update(now); composer.render(); }
  // (about 75 frames a second while the walk moves; once it has stood for half a second, 28, as the other rooms do:
  // only the cones' haze and the grain drift then. 2026-12-10, the phone speed audit: it drew every frame at rest.
  // Asked by the clock, not by the screen's refreshes, and only once the card has finished the frame before:
  // scripts/pace.ts. 2026-12-10, the speed audit: a 165 Hz laptop drew it 82 times a second at rest)
  const due = pacer(), gpu = cardGuard(renderer.getContext());
  let sig = '', busyUntil = 0;
  const loop = (now) => {
    raf = 0; if (!running) return;
    const s2 = `${p.toFixed(5)}|${shown.toFixed(5)}`;
    if (s2 !== sig) { sig = s2; busyUntil = now + 500; }
    if (gpu.ready() && due(now, now <= busyUntil ? 75 : 28)) { render(now); gpu.sent(); }
    raf = requestAnimationFrame(loop);
  };
  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(budget());
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 66 : 52;
    camera.updateProjectionMatrix();
  }
  try { await renderer.compileAsync(scene, camera); } catch { /* compiled at the first frame instead */ }
  await quiet(true);
  resize();
  render();

  // (?corrframes: the walk drawn a frame at a time for tools/corridor/frames.mjs, which makes the phone's corridor:
  // shot(s, t) stands the guest at s (0 at the mouth, 1 under the light, no easing), the haze and grain at t seconds,
  // and gives back the frame as drawn)
  if (framesMode) {
    window.__corr = {
      shot(s, t) {
        p = shown = clamp(s); placed = true;
        update(t0 + t * 1000);
        composer.render();
        return canvas.toDataURL('image/png');
      },
      size: () => [canvas.width, canvas.height],
    };
  }

  return {
    // (the first place it is given is taken at once: should the 3D come late, it opens where the guest already is,
    // not by flying down the corridor from its mouth)
    set(v) { p = clamp(v); if (!placed) { placed = true; shown = p; } },
    run(on) {
      running = !!on;
      if (running && !raf) raf = requestAnimationFrame(loop);
      if (!running && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    resize,
    dispose() { running = false; cancelAnimationFrame(raf); gpu.dispose(); composer.dispose(); renderer.dispose(); },
  };
}
