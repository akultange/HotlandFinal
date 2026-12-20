// The key's flight, shot 2 of the club's new loader (the art director's concept, 2026-12-20: «Расщепление» — her face
// and shoulders come apart in fragments and the camera flies on into the black). Pressed, the key's last frame, as it
// stands on the screen (the 18+ in its ring included), cracks from the key's ring outward, the cracks lit in the club's
// red; the pieces come loose, the nearest first, and fly out and towards us, turning, and the camera goes on through
// them into the black, dust passing in it. Then the door (AgeGate.astro).
// Drawn by the door scene's own renderer straight onto its canvas, before the door comes alive: one graphics context
// (a phone holds the door's hundred-odd MB already), nothing to download (the picture is the one on the screen).
// The pieces: the picture cut between points scattered round the key's ring (small pieces there, larger out at the
// edges), each corner shared exactly by its three cells, so that the picture is whole until it cracks; each a thin
// slab once loose (its sides catch the cracks' red light), its back dark. The cracks are lit only where there is
// something to see: on her face, her shoulders, the chain and the key, not on the black. All of the pieces' movement
// is worked out on the graphics card from the time; it only gets the order to draw them in (farthest first: the canvas
// has no depth buffer). The camera pushes in, faster and faster, its lens widening, through the pieces hanging in the
// air (about 0.8 to 1.1 s) and on into the black.
import * as THREE from 'three';

const RED = new THREE.Color(1.0, 0.05, 0.026);     // the club's deeper glow (scene.js)
const BLACK = new THREE.Color(0x070606);           // the key's ground (gate.css .gk)
const FOV = 30;                                    // the camera's lens at the start, degrees (it widens as it speeds up)
// the times, in seconds from the press
const CRACK = [0.03, 0.38];  // the cracks run from the key's ring (first) to the farthest piece (last)
const LOOSE = [0.09, 0.2];   // a piece comes loose this long after its crack reaches it (and up to the second figure more)
export const BLACK_AT = 1.3; // the screen is black from here (the page may take its scrollbar's strip back unseen)
export const END = 1.45;     // the door's turn

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeIn = (t, p) => Math.pow(clamp(t), p);
// (a fixed sequence, so that the pieces are the same every time)
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

/** The cells: points scattered round the key's ring, close together there and further apart out at the picture's edges
 *  (each a little further along the way out from the ring than across it: the way a pane breaks where it is struck),
 *  and the picture cut between them (Voronoi), each corner the centre of a circle through three neighbours (Delaunay),
 *  worked out once and shared by its three cells, so that the picture is whole until it cracks; cut to the picture
 *  (w x h pixels, y down). The corners of each cell run clockwise on the screen. */
function cells(w, h, s, ring, rand) {
  const [ix, iy] = ring;
  const R = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - ix, y - iy)));
  const G = 1.3;
  const pull = (x, y) => {
    const dx = x - ix, dy = y - iy, r = Math.hypot(dx, dy);
    if (r < 1e-6) return [ix, iy];
    const k = (R * Math.pow(r / R, G)) / r;
    return [ix + dx * k, iy + dy * k];
  };
  const ph = [0, 0, 0, 0].map(() => rand() * 6.283);
  const warp = (x, y) => [x + 0.3 * s * Math.sin(x / (2.7 * s) + ph[0]) * Math.cos(y / (3.1 * s) + ph[1]), y + 0.3 * s * Math.sin(y / (2.9 * s) + ph[2]) * Math.cos(x / (3.3 * s) + ph[3])];
  // the points: a grid shaken hard, warped, drawn in towards the ring; those well outside the picture left out
  const m = 2.5 * s * 1.3, pts = [];
  const n0 = Math.ceil((R + 3 * s) / s);
  for (let r = -n0; r <= n0; r++) for (let c = -n0; c <= n0; c++) {
    const [x, y] = warp(ix + (c + (rand() - 0.5) * 0.9) * s, iy + (r + (rand() - 0.5) * 0.9) * s);
    const q = pull(x, y);
    if (q[0] > -m && q[0] < w + m && q[1] > -m && q[1] < h + m) pts.push(q);
  }
  const N = pts.length;
  // Delaunay, a point at a time (Bowyer and Watson), inside a triangle far larger than everything
  const P = pts.slice();
  const big = 40 * Math.max(w, h);
  P.push([w / 2 - big, h / 2 - big], [w / 2 + big, h / 2 - big], [w / 2, h / 2 + big]);
  const tri = (a, b, c) => {
    const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c];
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    return { a, b, c, o: [ux, uy], r2: (ax - ux) * (ax - ux) + (ay - uy) * (ay - uy) };
  };
  let tris = [tri(N, N + 1, N + 2)];
  for (let i = 0; i < N; i++) {
    const [px, py] = P[i], keep = [], edges = new Map();
    for (const t of tris) {
      const dx = px - t.o[0], dy = py - t.o[1];
      if (dx * dx + dy * dy < t.r2) {
        for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
          const k = u < v ? u * 1e6 + v : v * 1e6 + u;
          if (edges.has(k)) edges.delete(k); else edges.set(k, [u, v]);
        }
      } else keep.push(t);
    }
    for (const [u, v] of edges.values()) keep.push(tri(u, v, i));
    tris = keep;
  }
  // each point's cell: the centres of its triangles, in order round it
  const round = Array.from({ length: N }, () => []);
  for (const t of tris) {
    if (t.a >= N || t.b >= N || t.c >= N) { for (const v of [t.a, t.b, t.c]) if (v < N) round[v].open = true; continue; }
    round[t.a].push(t.o); round[t.b].push(t.o); round[t.c].push(t.o);
  }
  const out = [];
  for (let i = 0; i < N; i++) {
    const [px, py] = P[i], ring_ = round[i];
    if (ring_.open || ring_.length < 3 || px < -2 * s || px > w + 2 * s || py < -2 * s || py > h + 2 * s) continue;
    ring_.sort((p, q) => Math.atan2(p[1] - py, p[0] - px) - Math.atan2(q[1] - py, q[0] - px));
    const poly = clip(ring_, w, h);
    if (poly.length < 3) continue;
    let area = 0;
    for (let j = 0; j < poly.length; j++) { const p = poly[j], q = poly[(j + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }
    if (Math.abs(area) < 4) continue;
    out.push(poly);
  }
  return out;
}
/** A polygon cut to the picture's rectangle (Sutherland and Hodgman). Points inside are kept as they are, the very
 *  same arrays, so that cells still share their corners exactly. */
function clip(poly, w, h) {
  const sides = [[(p) => p[0] >= 0, (p, q) => cutX(p, q, 0)], [(p) => p[0] <= w, (p, q) => cutX(p, q, w)], [(p) => p[1] >= 0, (p, q) => cutY(p, q, 0)], [(p) => p[1] <= h, (p, q) => cutY(p, q, h)]];
  for (const [inside, cut] of sides) {
    const next = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], pi = inside(p), qi = inside(q);
      if (pi) next.push(p);
      if (pi !== qi) next.push(cut(p, q));
    }
    poly = next;
    if (!poly.length) break;
  }
  return poly;
}
const cutX = (p, q, x) => [x, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])];
const cutY = (p, q, y) => [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];

const VS = /* glsl */`
  uniform float uTime, uScale, uThick, uNear0, uNear1;
  uniform vec2 uCenter;
  attribute vec3 aP;      // where this corner stands in the whole picture (picture pixels, y up, from its middle)
  attribute float aEdge;  // 0 on a piece's rim, 1 at its middle (its face only)
  attribute vec3 aC;      // the piece's middle (picture pixels, y up, from the picture's middle)
  attribute vec4 aT;      // crack, loose (seconds), the picture's brightness there, a random
  attribute vec4 aV;      // the way out (x, y), its speed out, its speed towards us (picture pixels a second)
  attribute vec4 aR;      // the axis it turns about, how fast
  attribute vec4 aF;      // which face: 0 the picture, 1 a side, 2 the back; the side's outward normal (x, y)
  varying vec2 vUv; varying float vEdge, vCrack, vApart, vFace, vLum, vFade; varying vec3 vN;
  mat3 turn(vec3 a, float t) {
    float c = cos(t), s = sin(t), k = 1.0 - c;
    return mat3(c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
                a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
                a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
  }
  void main() {
    float u = max(0.0, uTime - aT.y);                 // since it came loose
    float apart = smoothstep(0.0, 0.14, u);
    vec3 p;
    mat3 R = mat3(1.0);
    if (u > 0.0) {
      // out from the key's ring and towards us, slowly at first, then faster and faster; turning faster and faster
      float go = u + 1.25 * u * u;
      R = turn(aR.xyz, aR.w * u * (0.35 + u));
      vec3 local = vec3(position.xy, position.z * uThick * apart);
      p = aC + vec3(aV.xy * aV.z * go, aV.w * (0.55 * u + 1.15 * u * u)) + R * local;
    } else p = aP;                                     // (whole: exactly where the picture has it)
    vec4 mv = modelViewMatrix * vec4(p.xy * uScale + uCenter, p.z * uScale, 1.0);
    gl_Position = projectionMatrix * mv;
    vec3 n = aF.x < 0.5 ? vec3(0.0, 0.0, 1.0) : (aF.x < 1.5 ? vec3(aF.zw, 0.0) : vec3(0.0, 0.0, -1.0));
    vN = normalize(R * n);
    vUv = uv; vEdge = aEdge; vFace = aF.x; vLum = aT.z; vApart = apart;
    float since = uTime - aT.x;                        // since its crack
    vCrack = step(0.0, since) * smoothstep(0.0, 0.05, since) * (0.38 + 0.62 * exp(-max(since, 0.0) * 3.5));
    vFade = smoothstep(uNear0, uNear1, -mv.z);          // (gone before it reaches the lens)
  }`;
const FS = /* glsl */`
  uniform sampler2D uMap; uniform vec3 uRed, uLight;
  varying vec2 vUv; varying float vEdge, vCrack, vApart, vFace, vLum, vFade; varying vec3 vN;
  void main() {
    vec3 col; float a = vFade;
    float lum = smoothstep(0.05, 0.4, vLum);             // (the cracks light what there is to see: nothing on the black)
    if (vFace < 0.5) {
      vec3 tex = texture2D(uMap, vUv, -0.7).rgb;          // (as sharp as the page draws it, shrunk on a phone)
      float px = vEdge / max(fwidth(vEdge), 1e-6);    // how far from the rim, in the screen's pixels
      float line = 1.0 - smoothstep(0.55, 1.9, px), halo = exp(-px * 0.2);
      // lit as it turns; exactly the picture while it faces us
      float lit = 1.0 + 0.4 * (dot(vN, uLight) - uLight.z);
      float spec = pow(max(dot(reflect(-uLight, vN), vec3(0.0, 0.0, 1.0)), 0.0), 28.0) * 0.5 * vApart;
      col = tex * lit + spec * vLum + uRed * vCrack * lum * (1.5 * line + 0.35 * halo);
      // (the black dress's pieces go darker as they come apart, so the eye stays with her face, the key and the red:
      // Luka's recording, 2026-12-20, a clutter of grey pieces)
      col *= mix(1.0, mix(0.3, 1.0, lum), vApart);
      a *= mix(1.0, smoothstep(0.0, 1.1, px), vApart);   // (its rim smoothed once it is apart)
    } else if (vFace < 1.5) {
      float glint = pow(max(dot(vN, uLight), 0.0), 6.0);
      col = vec3(0.035) * (0.4 + lum) + uRed * (0.3 + 1.2 * vCrack) * lum + glint * 0.3 * vLum;
    } else {
      col = vec3(0.03) * (0.6 + 0.6 * max(dot(vN, uLight), 0.0)) * (0.35 + 0.65 * lum);
    }
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }`;
const DUST_VS = /* glsl */`
  uniform float uPx, uD, uFade; attribute float aSize, aTone; varying float vA, vTone;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float depth = -mv.z;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPx * uD / max(depth, 1.0);
    vA = smoothstep(0.008 * uD, 0.05 * uD, depth) * (1.0 - smoothstep(2.6 * uD, 3.4 * uD, depth)) * uFade
         * pow(min(1.0, depth / (0.12 * uD)), 0.8);       // (dimmer as it grows, passing the lens)
    vTone = aTone;
  }`;
const DUST_FS = /* glsl */`
  uniform vec3 uRed; varying float vA, vTone;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = (1.0 - smoothstep(0.2, 1.0, r)) * vA;
    vec3 c = vTone < 0.0 ? uRed * 0.6 : vec3(0.85, 0.8, 0.76) * vTone;
    gl_FragColor = vec4(c * a, 1.0);
    #include <colorspace_fragment>
  }`;

/**
 * Makes the pieces ready (at the key's rest, while nothing is asked of the page): the picture with its 18+, the cells,
 * the shaders built and the picture on the graphics card. img: the key's last frame on the page; age: its 18+; stage:
 * the key's picture box (for the 18+'s place on the picture).
 */
export async function prepare(renderer, { img, age }) {
  if (!img.complete || !img.naturalWidth) await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight, upright = H > W;
  // the picture as it stands, its 18+ drawn into it as the page sets it (gate.css .gk-age)
  const pic = document.createElement('canvas');
  pic.width = W; pic.height = H;
  const g = pic.getContext('2d');
  g.drawImage(img, 0, 0, W, H);
  const ir = img.getBoundingClientRect(), k = W / ir.width;
  if (age && ir.width) {
    const cs = getComputedStyle(age), ar = age.getBoundingClientRect();
    const fs = parseFloat(cs.fontSize) * k;
    try { await document.fonts.load(`400 ${Math.round(fs)}px ${cs.fontFamily}`); } catch { /* the page's fallback face */ }
    g.font = `400 ${fs}px ${cs.fontFamily}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    try { g.letterSpacing = `${(0.02 * fs).toFixed(2)}px`; } catch { /* (not everywhere) */ }
    const x = (ar.left + ar.width / 2 - ir.left) * k, y = (ar.top + ar.height / 2 - ir.top) * k;
    // its two shadows alone (the letters drawn far off, their shadows thrown back onto the place), then the letters once
    g.fillStyle = '#fff';
    const off = 4 * W;
    for (const [c, b] of [['rgba(0,0,0,.7)', 8], ['rgba(0,0,0,.9)', 2]]) { g.shadowColor = c; g.shadowBlur = b * k; g.shadowOffsetX = off; g.fillText('18+', x - off, y); }
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0;
    g.fillText('18+', x, y);
  }
  // the key's ring: where the cracks start (the 18+ stands in it)
  const ring = age && ir.width ? (() => { const ar = age.getBoundingClientRect(); return [(ar.left + ar.width / 2 - ir.left) * k, (ar.top + ar.height / 2 - ir.top) * k]; })() : [W * 0.5, H * (upright ? 0.69 : 0.61)];
  // how bright the picture is round each piece (a small copy, read back)
  const sw = 96, sh = Math.round((sw * H) / W), small = document.createElement('canvas');
  small.width = sw; small.height = sh;
  const sg = small.getContext('2d', { willReadFrequently: true });
  sg.drawImage(pic, 0, 0, sw, sh);
  const px = sg.getImageData(0, 0, sw, sh).data;
  const bright = (x, y) => {
    let s = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const X = clamp(Math.round((x / W) * sw) + i, 0, sw - 1), Y = clamp(Math.round((y / H) * sh) + j, 0, sh - 1), o = (Y * sw + X) * 4;
      s += (0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]) / 255; n++;
    }
    return s / n;
  };

  const rand = rng(upright ? 20261221 : 20261220);
  const polys = cells(W, H, Math.round(W / (upright ? 16.5 : 29)), ring, rand);
  const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - ring[0], y - ring[1])));

  // the pieces, one buffer: per piece its face (a fan from its middle), its sides and its back
  const pos = [], uv = [], aP = [], aEdge = [], aC = [], aT = [], aV = [], aR = [], aF = [];
  const pieces = [];
  let vtx = 0;
  const index = [];
  for (const poly of polys) {
    let cx = 0, cy = 0;
    for (const p of poly) { cx += p[0]; cy += p[1]; }
    cx /= poly.length; cy /= poly.length;
    const dx = cx - ring[0], dy = cy - ring[1], dist = Math.hypot(dx, dy) || 1;
    const lum = clamp(bright(cx, cy) * 1.6);
    const crack = CRACK[0] + (CRACK[1] - CRACK[0]) * Math.pow(dist / far, 0.85) + (rand() - 0.5) * 0.03;
    const loose = crack + LOOSE[0] + LOOSE[1] * rand();
    // out from the ring (a little off it), its speed; towards us mostly, a quarter of them away
    const ang = Math.atan2(-dy, dx) + (rand() - 0.5) * 0.6;
    // (out from the ring, not far: they stay about the camera's way; towards us, those nearest the ring fastest, so that
    // they pass the lens first, the rest hanging in the air for the camera to go through)
    const near = 1 - dist / far;
    const out = (40 + 160 * rand()) * (0.6 + 0.6 * near);
    const toward = (rand() < 0.7 ? 1 : -0.6) * (80 + 320 * rand()) * (1 + 1.5 * near * near);
    let ax = rand() - 0.5, ay = rand() - 0.5, az = (rand() - 0.5) * 0.4;
    const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    const spin = (0.9 + 2.8 * rand()) * (rand() < 0.5 ? -1 : 1);
    const C = [cx - W / 2, H / 2 - cy, 0];
    const seed = rand();
    const start = index.length;
    const push = (x, y, z, edge, face, nx, ny) => {
      pos.push(x - cx, cy - y, z);
      uv.push(x / W, 1 - y / H);
      aP.push(x - W / 2, H / 2 - y, 0);
      aEdge.push(edge);
      aC.push(...C);
      aT.push(crack, loose, lum, seed);
      aV.push(Math.cos(ang), Math.sin(ang), out, toward);
      aR.push(ax, ay, az, spin);
      aF.push(face, 0, nx, ny);
      return vtx++;
    };
    // the face (the rim runs clockwise as the camera sees it: each triangle taken the other way round, to face it)
    const mid = push(cx, cy, 0, 1, 0, 0, 0);
    const rim = poly.map((p) => push(p[0], p[1], 0, 0, 0, 0, 0));
    for (let i = 0; i < rim.length; i++) index.push(mid, rim[(i + 1) % rim.length], rim[i]);
    // the back (seen only once it turns over)
    const bmid = push(cx, cy, -1, 1, 2, 0, 0);
    const brim = poly.map((p) => push(p[0], p[1], -1, 0, 2, 0, 0));
    for (let i = 0; i < brim.length; i++) index.push(bmid, brim[i], brim[(i + 1) % brim.length]);
    // the sides
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      let nx = q[1] - p[1], ny = q[0] - p[0];                // (outward, y up: the rim runs clockwise)
      const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const a = push(p[0], p[1], 0, 0, 1, nx, ny), b = push(q[0], q[1], 0, 0, 1, nx, ny);
      const c = push(q[0], q[1], -1, 0, 1, nx, ny), d = push(p[0], p[1], -1, 0, 1, nx, ny);
      index.push(a, b, c, a, c, d);
    }
    pieces.push({ start, count: index.length - start, loose, toward });
  }
  const geo = new THREE.BufferGeometry();
  const f32 = (a, n) => new THREE.Float32BufferAttribute(a, n);
  geo.setAttribute('position', f32(pos, 3)); geo.setAttribute('uv', f32(uv, 2));
  geo.setAttribute('aP', f32(aP, 3)); geo.setAttribute('aEdge', f32(aEdge, 1)); geo.setAttribute('aC', f32(aC, 3));
  geo.setAttribute('aT', f32(aT, 4)); geo.setAttribute('aV', f32(aV, 4)); geo.setAttribute('aR', f32(aR, 4)); geo.setAttribute('aF', f32(aF, 4));
  const idx = vtx > 65535 ? new Uint32Array(index) : new Uint16Array(index);
  const order = new idx.constructor(idx.length);
  order.set(idx);
  geo.setIndex(new THREE.BufferAttribute(order, 1).setUsage(THREE.DynamicDrawUsage));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);       // (never culled: it moves on the card)

  const tex = new THREE.CanvasTexture(pic);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uScale: { value: 1 }, uCenter: { value: new THREE.Vector2() }, uThick: { value: Math.max(W, H) * 0.004 },
      uNear0: { value: 10 }, uNear1: { value: 60 }, uMap: { value: tex }, uRed: { value: RED.clone() },
      uLight: { value: new THREE.Vector3(-0.35, 0.55, 0.76).normalize() },
    },
    vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;

  // the dust in the black behind the picture (placed at the start, for the screen's size)
  const N = upright ? 420 : 760;
  const dpos = new Float32Array(N * 3), dsize = new Float32Array(N), dtone = new Float32Array(N);
  for (let i = 0; i < N; i++) { dsize[i] = 1.4 + 3 * rand() * rand(); dtone[i] = rand() < 0.16 ? -1 : 0.25 + 0.4 * rand(); }
  const dseed = Array.from({ length: N }, () => [rand() * 2 - 1, rand() * 2 - 1, rand()]);
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dgeo.setAttribute('aSize', new THREE.BufferAttribute(dsize, 1));
  dgeo.setAttribute('aTone', new THREE.BufferAttribute(dtone, 1));
  dgeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
  const dmat = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 1 }, uD: { value: 1 }, uFade: { value: 1 }, uRed: { value: RED.clone() } },
    vertexShader: DUST_VS, fragmentShader: DUST_FS, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dgeo, dmat);
  dust.frustumCulled = false;
  dust.renderOrder = 0;

  const scene = new THREE.Scene();
  scene.add(dust, mesh);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1e6);
  // (built now, where the graphics driver can work on them unhurried, and the picture put on the card)
  renderer.initTexture(tex);
  try { await renderer.compileAsync(scene, camera); } catch { renderer.compile(scene, camera); }

  let raf = 0, saved = null, d = 1, t0 = 0, black = false;
  const depthOf = new Float32Array(pieces.length);
  const sorted = pieces.map((_, i) => i);
  /** One frame, t seconds after the press. */
  const draw = (t) => {
    mat.uniforms.uTime.value = t;
    // the camera: a breath of a push, then faster and faster, through the picture's plane at about 1.1 s, the lens
    // widening as it goes
    const z = d * (1 - 0.06 * t - 2.0 * Math.pow(Math.max(0, (t - 0.15) / 1.3), 2.2));   // (unclamped: it keeps on)
    camera.position.z = z;
    const fov = FOV + 28 * easeIn((t - 0.4) / 0.85, 1.8);
    if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // the order to draw them in: the farthest first (once any has come loose)
    if (t > CRACK[0] + LOOSE[0]) {
      const s = mat.uniforms.uScale.value;
      for (let i = 0; i < pieces.length; i++) {
        const u = Math.max(0, t - pieces[i].loose);
        depthOf[i] = z - pieces[i].toward * (0.55 * u + 1.15 * u * u) * s;
      }
      sorted.sort((a, b) => depthOf[b] - depthOf[a]);
      let o = 0;
      for (const i of sorted) { const p = pieces[i]; order.set(idx.subarray(p.start, p.start + p.count), o); o += p.count; }
      geo.index.needsUpdate = true;
    }
    // the dust, then nothing: the last frames are black for the door to come out of
    dmat.uniforms.uFade.value = 1 - smooth(BLACK_AT - 0.12, END - 0.06, t);
    renderer.setClearColor(BLACK.clone().lerp(new THREE.Color(0x020203), smooth(0.9, BLACK_AT, t)), 1);
    renderer.render(scene, camera);
  };

  return {
    /** The first frame, now: the key's last frame exactly as the page shows it (box: the scene's canvas on the screen;
     *  shown: the picture's own box there, the key's picture). */
    start(box, shown) {
      saved = { pr: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()), clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), target: renderer.getRenderTarget() };
      renderer.setRenderTarget(null);
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 3));   // (the picture as sharp as the page has it)
      renderer.setSize(box.width, box.height, false);
      // the picture as the page draws it: covering its box, centred (gate.css .gk-rest img)
      const cw = W * Math.max(shown.width / W, shown.height / H);
      const cx = shown.left + shown.width / 2, cy = shown.top + shown.height / 2;
      camera.aspect = box.width / box.height;
      d = box.height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
      camera.fov = FOV; camera.near = d * 0.02; camera.far = d * 9; camera.position.set(0, 0, d); camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      mat.uniforms.uScale.value = cw / W;
      mat.uniforms.uCenter.value.set(cx - (box.left + box.width / 2), (box.top + box.height / 2) - cy);
      mat.uniforms.uNear0.value = d * 0.012; mat.uniforms.uNear1.value = d * 0.06;
      // the dust: through the black behind the picture, as far as the camera goes and a little wider than its view
      for (let i = 0; i < N; i++) {
        const [a, b, c] = dseed[i], zz = -d * (0.1 + 3.1 * c), spread = 1 + 0.55 * (-zz / d);
        dpos.set([a * box.width * 0.62 * spread, b * box.height * 0.62 * spread, zz], i * 3);
      }
      dgeo.attributes.position.needsUpdate = true;
      dmat.uniforms.uD.value = d; dmat.uniforms.uPx.value = renderer.getPixelRatio();
      draw(0);
    },
    /** On from the first frame: black (the screen is black from here) and end (the door's turn), called once each. */
    play({ onBlack, onEnd } = {}) {
      t0 = performance.now();
      const tick = () => {
        const t = (performance.now() - t0) / 1000;
        draw(Math.min(t, END));
        if (!black && t >= BLACK_AT) { black = true; onBlack?.(); }
        if (t >= END) { raf = 0; onEnd?.(); return; }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    },
    /** The renderer given back to the door as it was, and the pieces let go of. */
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (saved) {
        renderer.setPixelRatio(saved.pr);
        renderer.setSize(saved.size.x, saved.size.y, false);
        renderer.setClearColor(saved.clear, saved.alpha);
        renderer.setRenderTarget(saved.target);
        saved = null;
      }
      geo.dispose(); mat.dispose(); tex.dispose(); dgeo.dispose(); dmat.dispose();
      pic.width = pic.height = 0;
    },
  };
}
