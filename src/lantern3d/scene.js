// The gallery's lantern (GalleryLantern.astro loads this only where a graphics card can draw it).
// The client on the film running sideways through its steel gate (2026-12-01): "redesign the gallery section, I want
// some perspective, parallax, not this flat thing… something more visually effective… webgl, 3d". So the same film,
// stood up as a loop round the club's own light: the gallery's pictures on a loop of half-frame 35 mm film (measured
// as the gate's film is, styles/filmstrip.css), turning round the brandbook's needle, the line of white-hot light
// with its red glow that is the L of the logo. The light comes from inside, as the brandbook has it: the pictures are
// transparencies lit from behind, the film's black base lets a deep red through, the sprocket holes are punched
// clean through and the light pours out of them and out of the loop's open top as rays into the haze.
// The loop hangs a little tilted in the dark. As the page scrolls it turns, and the camera rises round it, so it is
// seen first nearly level, then from above, into the light; a fast scroll sets the film rippling. The pointer moves
// nothing (2026-12-01, the client: "remove the hover effect on the gallery section"; until then it tilted the view and
// lifted the frame under it, a line of light round it): it only finds the frame a click would open.
// start(canvas, { photos, small, still }) -> a handle: set({ turn, p, vel, enter, leave, mx, my }), run(on),
// resize(), render(), pick(x, y) -> the picture under the point (or -1), hover(i), dispose(). `turn` counts frames
// (the loop has one frame per picture), `p` 0..1 as the section passes through the screen, `vel` the page's speed
// in screens a second, `enter`, `leave` 0..1 as the section comes and goes, `mx`, `my` the pointer, -1..1.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { bitmap as decoded } from '../scripts/bitmap';
import { pacer, cardGuard } from '../scripts/pace';
import floorM from '../door3d/assets/floor-m.webp?url';
import floorR from '../door3d/assets/floor-r.webp?url';
// (a phone's copy, half the width: tools/textures/phone.mjs)
import floorMp from '../door3d/assets/floor-m.phone.webp?url';

// ---------- measures ----------
// the film, as the real thing: 35 mm wide, upright frames 18 x 24 mm one every 19 mm (1 mm of black between two),
// four sprocket holes to a frame along both edges; drawn big, a frame a metre wide
const MM = 1 / 18;                        // a millimetre of film, in metres
const FILM = 35 * MM;                     // the film's width (the loop's height)
const NEEDLE_H = 3.4;                     // the needle: taller than the film, so it shows above and below the loop

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** The maps it fetches first, for the door's seconds (scripts/warm.ts): the very addresses start() asks for. */
export const maps = (small) => [small ? floorMp : floorM, floorR];

export async function start(canvas, { photos, small = false, still = false, onHover = () => {}, calm = null }) {
  const N = photos.length;
  const Q = new URLSearchParams(location.search);
  const num = (k, d) => (Q.has(k) && Q.get(k) !== '' && !isNaN(+Q.get(k)) ? +Q.get(k) : d);
  const R = (N * 19 * MM) / (2 * Math.PI);  // the loop's radius: one frame per picture all the way round
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  // (2026-12-01: about two and a half million pixels at most, whatever the screen: a large or dense display draws no
  // more than a laptop does)
  // (2026-12-01, speed: at most 1.6 million pixels and 1.25 to the CSS pixel, the room's haze, grain and bloom don't
  // ask for more; and fewer where the graphics card can't keep up: quality, lowered by the loop below)
  let quality = 1;
  const budget = () => (Q.has('dpr') ? +Q.get('dpr') : quality * Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(1.6e6 / Math.max(1, (canvas.clientWidth || 1) * (canvas.clientHeight || 1)))));
  renderer.setPixelRatio(budget());
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const GROUND = new THREE.Color(0x0e0d0d);   // the page's own black, so the picture's edges meet the page
  const scene = new THREE.Scene();
  scene.background = GROUND.clone();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.3, 120);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // ---------- the pictures: one layer each of a texture array, cut to the frame's 3:4 ----------
  const img = (src) => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const LW = small ? 360 : 480, LH = (LW * 4) / 3;
  const layers = new Uint8Array(LW * LH * 4 * N);
  // (each photograph decoded away from the page's own thread, then cut to its frame one at a time, the page given a
  // moment between: decoded and cut all at once, the eighteen held a phone's page up for most of a second, just after
  // the 18+ answer; 2026-12-10, the phone speed audit. Where a browser can't, the pictures as they were)
  const bitmap = (src) => (typeof createImageBitmap === 'function'
    ? fetch(src, { priority: 'low' }).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status))))).then((b) => createImageBitmap(b))
    : Promise.reject(new Error('no bitmaps'))).catch(() => img(src));
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  // (what sends much up to the graphics card or builds what draws waits for a calm moment, a step to a frame: the page
  // still, or the room about to be seen (scripts/place.ts calm(), given by GalleryLantern.astro); 2026-12-10)
  const quiet = calm || breathe;
  const loaded = await Promise.all(photos.map((p) => bitmap(p.src).catch(() => null)));
  {
    const c = document.createElement('canvas');
    c.width = LW; c.height = LH;
    const x = c.getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < loaded.length; i++) {
      const im = loaded[i];
      if (i) await breathe();
      x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, LW, LH);
      if (im) {
        // cut to the frame's shape round the middle, a little nearer the top (where the faces are)
        const ar = LW / LH, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        let sw = iw, sh = ih, sx = 0, sy = 0;
        if (iw / ih > ar) { sw = ih * ar; sx = (iw - sw) / 2; } else { sh = iw / ar; sy = (ih - sh) * 0.38; }
        x.drawImage(im, sx, sy, sw, sh, 0, 0, LW, LH);
        im.close?.();
      }
      layers.set(x.getImageData(0, 0, LW, LH).data, i * LW * LH * 4);
    }
  }
  const pics = new THREE.DataArrayTexture(layers, LW, LH, N);
  pics.format = THREE.RGBAFormat;
  pics.type = THREE.UnsignedByteType;
  pics.colorSpace = THREE.SRGBColorSpace;
  pics.generateMipmaps = true;
  pics.minFilter = THREE.LinearMipmapLinearFilter;
  pics.magFilter = THREE.LinearFilter;
  pics.anisotropy = aniso;
  pics.needsUpdate = true;
  // (the eighteen sent up to the graphics card at a calm moment, not in the room's first frame, where they froze a
  // phone's scroll for a fifth of a second; at once, as one: three.js makes a texture anew whenever its settings
  // change, so it can't be sent a picture at a time with its smaller sizes made only once, 2026-12-10)
  await quiet(true);
  renderer.initTexture(pics);

  // the film's edge print, as developed film shows it in amber: the frame's number under each frame, the film's name
  // over every fourth (the gate's film carries the same: GalleryFilmStrip.astro)
  const edge = (() => {
    const fw = Math.floor(Math.min(4096, renderer.capabilities.maxTextureSize) / N), bh = 18;
    const c = document.createElement('canvas');
    c.width = fw * N; c.height = bh * 2;
    const x = c.getContext('2d');
    // in the page's label face and weight (the type on trial may have changed them: styles/type.css), drawn again
    // once that face has arrived
    const css = getComputedStyle(document.documentElement);
    const font = `${css.getPropertyValue('--label-wght').trim() || 400} ${Math.round(bh * 0.72)}px ${css.getPropertyValue('--f-label').trim() || '"Tenor Sans", "Helvetica Neue", Arial, sans-serif'}`;
    const draw = () => {
      x.clearRect(0, 0, c.width, c.height);
      x.fillStyle = '#fff';
      x.textBaseline = 'middle';
      x.font = font;
      for (let i = 0; i < N; i++) {
        x.fillText(String(i + 1).padStart(2, '0'), i * fw + fw * 0.44, bh * 1.5);
        x.fillText('▸', i * fw + fw * 0.08, bh * 1.5);
        if (i % 4 === 1) { x.save(); x.letterSpacing = '2px'; x.fillText('HOTLAND 400', i * fw + fw * 0.12, bh * 0.5); x.restore(); }
      }
    };
    draw();
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = aniso;
    document.fonts?.load(font, 'HOTLAND 0123456789').then(() => { draw(); t.needsUpdate = true; }, () => {});
    return t;
  })();

  // ---------- the loop of film ----------
  const RED = new THREE.Color('#ff3b30');
  const filmU = {
    uPics: { value: pics }, uEdge: { value: edge }, uN: { value: N }, uLamp: { value: 0 }, uTime: { value: 0 }, uFlut: { value: 0 },
    uKey: { value: new THREE.Vector3(-0.5, 0.75, 0.45).normalize() }, uRed: { value: RED },
    uAxis: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uFog: { value: GROUND }, uFogD: { value: 0.045 },
  };
  const filmMat = new THREE.ShaderMaterial({
    uniforms: filmU, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      uniform float uTime, uFlut;
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main() {
        vUv = uv;
        vec3 p = position;
        float th = atan(p.x, p.z);
        // the film ripples when the page is scrolled fast: a wave running round the loop lifts it and bends it out
        float w = sin(th * 4.0 - uTime * 3.2) * uFlut;
        p.y += w * 0.16;
        p.xz *= 1.0 + 0.025 * sin(th * 7.0 + uTime * 2.1) * uFlut;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vW = world.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */`
      precision highp sampler2DArray;
      uniform sampler2DArray uPics; uniform sampler2D uEdge;
      uniform float uN, uLamp, uTime, uFogD;
      uniform vec3 uKey, uRed, uAxis, uUp, uFog;
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      void main() {
        float s = vUv.x * uN;
        float fi = floor(s), f = fract(s);
        float xm = f * 19.0, ym = vUv.y * 35.0;            // where on the film, in millimetres
        // the sprocket holes, four to a frame along both edges, punched clean through
        float hx = mod(xm, 4.75) - 2.375;
        float hole = min(rbox(vec2(hx, ym - 2.85), vec2(1.4, 1.0), 0.42), rbox(vec2(hx, ym - 32.15), vec2(1.4, 1.0), 0.42));
        if (hole < 0.0) discard;
        vec3 V = normalize(cameraPosition - vW);
        bool outside = gl_FrontFacing;
        vec3 N = normalize(outside ? vN : -vN);
        float facing = abs(dot(N, V));
        // the picture in the frame: 18 x 24 mm, 0.5 mm in from the frame's line, 5.5 mm in from the film's edge
        vec2 iu = vec2((xm - 0.5) / 18.0, (ym - 5.5) / 24.0);
        float pic = step(0.0, iu.x) * step(iu.x, 1.0) * step(0.0, iu.y) * step(iu.y, 1.0);
        float layer = mod(fi, uN);
        vec3 tex = texture(uPics, vec3(clamp(iu.x, 0.0, 1.0), 1.0 - clamp(iu.y, 0.0, 1.0), layer)).rgb;
        // the light from the needle on the loop's axis: what a guest outside sees is the picture lit from behind, most
        // where the film faces them; the far side of the loop is seen from inside, its pictures' faces lit, mirrored
        vec3 toAxis = uAxis + uUp * dot(vW - uAxis, uUp) - vW;
        float near = 1.0 / (1.0 + 0.04 * dot(toAxis, toAxis));
        float lamp = uLamp * near * (outside ? 1.0 : 0.5);
        vec3 through = tex * lamp * mix(0.3, 1.15, pow(facing, 0.6));
        // the base: black, a deep red where the light comes through it
        vec3 base = vec3(0.005, 0.004, 0.004) + uRed * 0.01 * lamp * pow(facing, 0.5);
        vec3 col = mix(base, through, pic);
        // the edge print, amber, in the bands between the holes and the pictures
        float band = step(4.0, ym) * step(ym, 5.2) + step(29.8, ym) * step(ym, 31.0);
        if (band > 0.0) {
          float v = ym < 17.5 ? (ym - 4.0) / 1.2 * 0.5 : 0.5 + (ym - 29.8) / 1.2 * 0.5;
          float ink = texture(uEdge, vec2((mod(fi, uN) + f) / uN, v)).a;
          col += vec3(1.0, 0.52, 0.22) * ink * 0.55 * lamp * float(outside);
        }
        // the gloss of the base outside: the light from above on the left, the club's red as a rim
        vec3 H = normalize(V + uKey);
        float nh = max(dot(N, H), 0.0);
        float spec = (pow(nh, 60.0) * 0.55 + pow(nh, 8.0) * 0.05) * (outside ? 1.0 : 0.2);
        float rim = pow(1.0 - facing, 4.0);
        col += vec3(1.0, 0.96, 0.92) * spec * (1.0 - 0.75 * pic) + uRed * rim * 0.05 * uLamp;
        // the haze takes what is further away
        float d = length(cameraPosition - vW);
        col = mix(col, uFog, 1.0 - exp(-uFogD * uFogD * d * d));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const SEG = small ? 220 : 420;
  const filmGeo = new THREE.CylinderGeometry(R, R, FILM, SEG, 1, true);
  const film = new THREE.Mesh(filmGeo, filmMat);
  const spin = new THREE.Group();          // the loop turning
  spin.add(film);
  const hang = new THREE.Group();          // the loop hanging a little tilted in the dark, the needle its axis
  hang.add(spin);
  scene.add(hang);

  // ---------- the needle: the logo's line of light, white-hot at its core, the logo's own red round it ----------
  const needleU = { uPower: { value: 0 }, uTime: { value: 0 } };
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, NEEDLE_H, 12, 1, true), new THREE.ShaderMaterial({
    uniforms: needleU, toneMapped: false,
    vertexShader: /* glsl */`varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower; varying float vY;
      void main() { float h = ${(NEEDLE_H / 2).toFixed(3)}; float a = vY > 0.0 ? smoothstep(h, h * 0.45, vY) : 1.0;
        gl_FragColor = vec4(vec3(1.0, 0.945, 0.835) * 4.2 * a * uPower, 1.0); }`,
  }));
  // (2026-12-01, Luka: "that light in the centre is extra": the needle and its glow are no longer shown; the loop's
  // pictures keep their light from within, and the floor its pool, so its uniforms stay)
  // its glow: the logo's gradient, #fff1d5 at the core, #ff6c62, #d46165, #250409 at the edge (always facing the
  // camera round the needle's axis)
  const glowMat = new THREE.ShaderMaterial({
    uniforms: needleU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform float uPower; varying vec2 vUv;
      void main() { float x = abs(vUv.x - 0.5) * 2.0; float y = abs(vUv.y - 0.5) * 2.0;
        float a = exp(-x * 34.0) * 0.9 + exp(-x * 9.0) * 0.26 + exp(-x * 3.0) * 0.04;
        a *= vUv.y > 0.5 ? smoothstep(1.0, 0.45, y) : smoothstep(1.0, 0.82, y);
        vec3 c = mix(vec3(1.0, 0.424, 0.384), vec3(0.83, 0.38, 0.4), smoothstep(0.05, 0.4, x));
        c = mix(vec3(1.0, 0.945, 0.835), c, smoothstep(0.0, 0.06, x));
        gl_FragColor = vec4(c * a * uPower * 0.75, 1.0); }`,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, NEEDLE_H * 1.25).translate(0, NEEDLE_H * 0.12, 0), glowMat);
  glow.renderOrder = 3;
  if (Q.has('needle')) { scene.add(core); scene.add(glow); }

  // ---------- the haze: dust in the light, brightest near the needle ----------
  const DUST = small ? 500 : 1100;
  const dpos = new Float32Array(DUST * 3), dseed = new Float32Array(DUST * 4);
  for (let i = 0; i < DUST; i++) {
    const a = hash(i * 1.7) * Math.PI * 2, r = Math.sqrt(hash(i * 2.9)) * 7.5;
    dpos.set([Math.cos(a) * r, (hash(i * 4.3) - 0.5) * 6, Math.sin(a) * r], i * 3);
    dseed.set([hash(i * 7.1), hash(i * 8.3), hash(i * 9.7), hash(i * 11.9)], i * 4);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dg.setAttribute('seed', new THREE.BufferAttribute(dseed, 4));
  const dustU = { uTime: needleU.uTime, uPx: { value: 1 }, uPower: needleU.uPower };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: /* glsl */`attribute vec4 seed; uniform float uTime, uPx, uPower; varying vec3 vCol; varying float vA;
      void main() {
        vec3 p = position; float t = uTime * (0.02 + seed.x * 0.03);
        p.x += sin(t * 6.3 + seed.y * 6.3) * 0.4; p.z += cos(t * 5.0 + seed.w * 6.3) * 0.4;
        p.y = mod(p.y + 3.0 + uTime * 0.03 * (0.3 + seed.w), 6.0) - 3.0;
        float r2 = dot(p.xz, p.xz);
        float lit = 0.32 / (1.0 + r2 * 0.05) + 0.04;
        vCol = vec3(1.0, 0.93, 0.86) * lit * uPower;
        vA = 0.25 + 0.75 * seed.w;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uPx * (0.8 + 1.6 * seed.y) * 9.0 / max(-mv.z, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`varying vec3 vCol; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol * smoothstep(1.0, 0.15, r) * vA, 1.0); }`,
  }));
  dust.frustumCulled = false;
  dust.renderOrder = 5;
  if (!Q.has('nodust')) scene.add(dust);

  // ---------- the floor: the door's wet stone, black, at the needle's foot; the loop, its pictures and the needle shown
  // again in it, broken by ripples; the needle's red lying on it in a streak toward us ----------
  // (decoded off the page's thread and sent up each at a calm moment, as the other rooms' pictures are: scripts/bitmap.ts)
  const loader = new THREE.TextureLoader();
  const floorTex = async (url) => {
    const bm = await decoded(url, { data: true });
    let t;
    if (bm) { t = new THREE.Texture(bm); t.flipY = false; t.needsUpdate = true; } else t = await loader.loadAsync(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  // (a phone fetches the floor's half-size copy: it lies far off and at a slant, where the card reads its smaller copies
  // anyway; the audit's fix 3, 2026-12-10)
  const [fm, fr] = await Promise.all([small ? floorMp : floorM, floorR].map(floorTex));
  for (const t of [fm, fr]) { await quiet(); renderer.initTexture(t); }
  const floorU = { uTime: needleU.uTime, uPower: needleU.uPower, uFog: { value: new THREE.Vector4(GROUND.r, GROUND.g, GROUND.b, 0.05) } };
  const floor = new Reflector(new THREE.PlaneGeometry(80, 80), {
    // (the floor is barely in sight now the camera stands level, and its ripples break the picture anyway: half the
    // reflection's pixels, 2026-12-01)
    textureWidth: small ? 384 : 640, textureHeight: small ? 384 : 640, clipBias: 0.003,
    shader: {
      name: 'WetStone',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMask: { value: fm }, uRipple: { value: fr }, ...floorU },
      vertexShader: /* glsl */`
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main() { vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse, uMask, uRipple; uniform float uTime, uPower; uniform vec4 uFog;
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
          // the lamp's pool on the stone under the loop (white: the needle that threw a red streak here is gone)
          float r2 = dot(vW.xz, vW.xz);
          vec3 col = vec3(0.006, 0.006, 0.007) * (0.6 + 0.8 * m.b) + vec3(0.018, 0.017, 0.016) * exp(-r2 * 0.1) * uPower + refl * mirror;
          float f = 1.0 - exp(-uFog.w * uFog.w * dist * dist);
          gl_FragColor = vec4(mix(col, uFog.rgb, f), 1.0);
        }`,
    },
  });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -NEEDLE_H / 2;
  if (!Q.has('nofloor')) scene.add(floor);

  // ---------- post: the light's rays, bloom, then the film's own look (edges falling off, grain, a breath of fringe) --
  let W = 1, H = 1;
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: num('msaa', 2) });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // rays: what is brightest (the needle, the light through the holes, over the loop's rim) drawn out away from the
  // needle in the haze
  const RAYS = small ? 28 : 44;
  const rays = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uLight: { value: new THREE.Vector2(0.5, 0.5) }, uPower: { value: 0 }, uDensity: { value: num('rd', 0.5) }, uDecay: { value: num('rdecay', 0.962) }, uCut: { value: num('rcut', 0.72) }, uGain: { value: num('rgain', 1.5) } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform vec2 uLight; uniform float uPower, uDensity, uDecay, uCut, uGain; varying vec2 vUv;
      void main() {
        vec3 base = texture2D(tDiffuse, vUv).rgb;
        vec2 delta = (vUv - uLight) * uDensity / ${RAYS.toFixed(1)};
        vec2 uv = vUv; float illum = 1.0; vec3 acc = vec3(0.0);
        for (int i = 0; i < ${RAYS}; i++) {
          uv -= delta;
          vec3 s = texture2D(tDiffuse, uv).rgb;
          acc += max(s - uCut, 0.0) * illum;
          illum *= uDecay;
        }
        gl_FragColor = vec4(base + acc * (1.0 / ${RAYS.toFixed(1)}) * uGain * uPower * vec3(1.0, 0.8, 0.72), 1.0);
      }`,
  });
  if (Q.has('rays')) composer.addPass(rays);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), num('bloom', 0.42), 0.5, 0.92);
  if (!Q.has('nobloom')) composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const filmPass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uGrain: { value: 0.022 }, uFade: { value: 1 }, uShift: { value: 0 }, uGround: { value: new THREE.Vector3(14 / 255, 13 / 255, 13 / 255) } },
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uTime, uAspect, uGrain, uFade, uShift; uniform vec3 uGround; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec2 c = vUv - 0.5; float r2 = dot(c, c);
        // (the fringe widens with the page's speed: the picture smears a little as it rushes past)
        vec2 off = c * r2 * (0.006 + uShift);
        vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        vec2 v = c * vec2(min(uAspect, 1.0) * 0.5 + 0.5, 1.0);
        col *= mix(1.0, smoothstep(1.0, 0.3, length(v) * 1.1), 0.5);
        float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime * 7.0) * 100.0) - 0.5;
        col += g * uGrain * (0.35 + 0.9 * (1.0 - dot(col, vec3(0.33))));
        // the page's black at the top and the foot, so the picture rises out of the page and sinks back into it
        float edge = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        col = mix(uGround, col, edge * (1.0 - uFade));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  composer.addPass(filmPass);

  // ---------- framing ----------
  // The camera looks at the loop's middle and stands round it at a distance; as the section passes up the screen it
  // rises (from nearly level to well above, looking down into the light), and goes a little way round with it; the
  // pointer tilts it a few degrees more. A shift of the lens puts the loop where the words leave room: on a computer
  // right of the middle, on a phone under the words. ?d= ?fov= ?tx= ?ty= ?tilt= to try others.
  const SHOTS = {
    // (close since 2026-12-01, the client: "2-3x bigger": the near frames two thirds of the screen tall, the loop
    // larger than the screen, its far side seen across the light above them)
    // (2026-12-01, Luka: "something feels off": seen from above, the loop's far side ran in a busy band behind the
    // heading. Now nearly level the whole way, so the far side stays behind the near frames, and a little lower)
    wide: { d: num('d', 7.4), fov: num('fov', 30), tx: num('tx', 0.5), ty: num('ty', 0.67), el: [num('el0', 0), num('el1', 0.03)] },
    tall: { d: num('d', 7.2), fov: num('fov', 40), tx: num('tx', 0.5), ty: num('ty', 0.5), el: [num('el0', 0.035), num('el1', 0.08)] },
  };
  // (its top leaning a hair away, so from nearly level the far side keeps behind the near frames)
  hang.rotation.set(num('tilt', -0.02), 0, num('roll', -0.03));
  const look = new THREE.Vector3();
  const lightAt = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function frame() {
    const s = W / H < 0.9 ? SHOTS.tall : SHOTS.wide;
    const el = mix(s.el[0], s.el[1], smooth(0, 1, shown.p));
    const az = 0;   // (square on to the frame in front: the pointer no longer takes the camera round)
    camera.position.set(Math.sin(az) * Math.cos(el) * s.d, Math.sin(el) * s.d, Math.cos(az) * Math.cos(el) * s.d);
    look.set(0, 0, 0);
    camera.lookAt(look);
    camera.fov = s.fov;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, (-(2 * s.tx - 1) * W) / 2, ((1 - 2 * s.ty) * H) / 2, W, H);
    camera.updateMatrixWorld();
    // the glow plane turns round the needle to face the camera
    hang.updateMatrixWorld();
    const local = camera.position;
    glow.rotation.set(0, Math.atan2(local.x, local.z), 0);
    glow.scale.x = W / H < 0.9 ? 0.55 : 1;
    // the rays come from the needle's middle, where it is on the screen
    lightAt.set(0, 0, 0).project(camera);
    rays.uniforms.uLight.value.set(lightAt.x * 0.5 + 0.5, lightAt.y * 0.5 + 0.5);
  }

  // ---------- state ----------
  const st = { turn: 0, p: 0, vel: 0, enter: 0, leave: 0, mx: 0, my: 0 };
  const shown = { turn: 0, p: 0, vel: 0, mx: 0, my: 0 };
  let hoverI = -1, running = false, raf = 0, lastT = 0, struck = false, flick = 0, movedAt = -1e9;
  let pointer = null;   // where the pointer is over the canvas (CSS px), or null
  const t0 = performance.now();

  function update(now) {
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
    lastT = now;
    const t = (now - t0) / 1000;
    // everything follows the page with a little weight
    const k = still ? 1 : 1 - Math.exp(-dt * 5);
    // (when the page stops, the nearest frame glides round to stand square in the middle of the screen)
    const settle = !still && now - movedAt > 220 ? Math.round(st.turn) : st.turn;
    shown.turn += (settle - shown.turn) * (now - movedAt > 220 ? 1 - Math.exp(-dt * 3.2) : k);
    shown.p += (st.p - shown.p) * k;
    shown.mx += (st.mx - shown.mx) * (still ? 1 : 1 - Math.exp(-dt * 3));
    shown.my += (st.my - shown.my) * (still ? 1 : 1 - Math.exp(-dt * 3));
    shown.vel += (Math.abs(st.vel) - shown.vel) * (1 - Math.exp(-dt * (Math.abs(st.vel) > shown.vel ? 8 : 2.2)));
    spin.rotation.y = (-(shown.turn + 0.5) * 2 * Math.PI) / N;   // (+ half a frame: at a whole turn a frame's middle is in front)
    // the needle is struck as the section comes (it catches, falters once, holds) and goes down as it leaves
    if (!struck && st.enter > 0.3) { struck = true; flick = still ? 0 : 1; }
    if (struck && st.enter < 0.02) struck = false;
    flick = Math.max(0, flick - dt * 1.4);
    const sputter = flick > 0 ? (hash(Math.floor(t * 22)) > 0.42 + 0.5 * (1 - flick) ? 1 : 0.2) : 1;
    const on = (struck ? 1 : 0) * sputter * smooth(0.15, 0.7, st.enter) * (1 - 0.85 * smooth(0, 1, st.leave));
    needleU.uPower.value = on;
    needleU.uTime.value = t;
    filmU.uLamp.value = on * 1.35;
    filmU.uTime.value = t;
    filmU.uFlut.value = still ? 0 : Math.min(1.3, shown.vel * 0.55);
    rays.uniforms.uPower.value = on;
    filmPass.uniforms.uTime.value = t;
    filmPass.uniforms.uShift.value = still ? 0 : Math.min(0.02, shown.vel * 0.006);
    filmPass.uniforms.uFade.value = 1 - smooth(0, 0.55, st.enter) * (1 - smooth(0.45, 1, st.leave));
    hang.updateMatrixWorld();
    filmU.uAxis.value.set(0, 0, 0);
    filmU.uUp.value.set(0, 1, 0);
    frame();
    // the frame under the pointer, now that the loop and the camera have moved (they go on moving under a still
    // pointer after the page stops)
    const i = pointer ? pickAt(pointer.x, pointer.y) : -1;
    if (i !== hoverI) { hoverI = i; onHover(i); }
  }

  function render(now = performance.now()) { update(now); if (Q.has('nopost')) renderer.render(scene, camera); else composer.render(); }
  // (when the page and the loop have stopped, only the haze and the grain drift: the films' own rate is enough, so the
  // page's own scrolling keeps the rest of the machine; anything that moves brings it back to about 75 a second.
  // Asked by the clock, not by the screen's refreshes, and only once the card has finished the frame before:
  // scripts/pace.ts. 2026-12-10, the speed audit: a 165 Hz laptop drew this room 82 times a second at rest)
  const due = pacer(), gpu = cardGuard(renderer.getContext());
  let busyUntil = 0, sig = '', every = 1, lastDrawn = 0, slowSum = 0, slowN = 0;
  const loop = (now) => {
    raf = 0;
    if (!running) return;
    const s2 = `${st.turn.toFixed(3)}|${st.p.toFixed(3)}|${st.enter.toFixed(3)}|${st.leave.toFixed(3)}|${shown.turn.toFixed(3)}|${shown.vel.toFixed(2)}|${flick > 0}`;
    if (s2 !== sig) { sig = s2; busyUntil = now + 500; }
    // (about 75 a second while it moves, 28 when still; a third of that while another room has the screen)
    const moving = now <= busyUntil;
    const drew = gpu.ready() && due(now, (moving ? 75 : 28) / every);
    if (drew) { render(now); gpu.sent(); }
    // (where the frames come slower than about forty a second while it moves, it draws with fewer pixels, a step
    // at a time, never under 0.55 of its budget; the measure starts again after each step. Measured between the
    // frames drawn, while it moves alone on the screen)
    if (!moving || every > 1 || Q.has('dpr')) lastDrawn = 0;
    else if (drew) {
      if (lastDrawn && now - lastDrawn < 250) { slowSum += now - lastDrawn; slowN++; }
      lastDrawn = now;
      if (slowN >= 45) {
        if (slowSum / slowN > 25 && quality > 0.56) { quality = Math.max(0.55, quality * 0.85); resize(); }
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
    bloom.resolution.set(W, H);
    filmPass.uniforms.uAspect.value = W / H;
    dustU.uPx.value = renderer.getPixelRatio() * H / 800;
    frame();
  }
  // (the scene's shaders compiled before its first frame, in parallel where the browser can: a room no longer
  // stalls the page's scrolling the moment it first draws; 2026-12-01, speed)
  try { await renderer.compileAsync(scene, camera); } catch { /* compiled at the first frame instead */ }
  // (the first frame builds the effects' programs and the floor's mirror: at a calm moment too)
  await quiet(true);
  resize();
  render();

  // ---------- picking: which picture is under a point ----------
  function pickAt(x, y) {
    ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(film, false)[0];
    if (!hit || !hit.uv) return -1;
    const ym = hit.uv.y * 35;
    if (ym < 5.5 || ym > 29.5) return -1;
    const s = hit.uv.x * N;
    const xm = (s - Math.floor(s)) * 19;
    if (xm < 0.5 || xm > 18.5) return -1;
    return ((Math.floor(s) % N) + N) % N;
  }
  return {
    /** Drive it: turn (frames), p (0..1 through the screen), vel, enter and leave (0..1), mx and my (-1..1). */
    set(s) { if ((s.turn !== undefined && s.turn !== st.turn) || (s.vel && Math.abs(s.vel) > 0.01)) movedAt = performance.now(); Object.assign(st, s); },
    /** Draw only while it can be seen. */
    /** Draw at its full pace (1), or at an n-th of it while another room has more of the screen (scripts/turns.ts). */
    pace(n) { every = Math.max(1, n | 0); },
    run(on) {
      running = on;
      if (on && !raf) { lastT = 0; raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    },
    resize,
    render,
    /** The picture whose frame is under the point (CSS px in the canvas), or -1. */
    pick: pickAt,
    /** Where the pointer is over the canvas (CSS px), or null when it leaves: onHover(i) says which frame is under it
     *  (-1: none), for the cursor; nothing in the room answers it. */
    point(x, y) { pointer = x == null ? null : { x, y }; },
    dispose() {
      this.run(false);
      pics.dispose(); edge.dispose();
      gpu.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
