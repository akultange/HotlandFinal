// The key's flight, shot 2 of the club's new loader (the art director's concept, 2026-12-20: «Расщепление» — her face
// and shoulders come apart in fragments and the camera flies on), drawn over the door's scene by its own renderer as
// the camera starts on its one way in (scene.js, build and flight). Pressed, the key's last frame, as it stands on the
// screen (its 18+ included), breaks as a pane of thick dark glass struck at the key's ring: a small white flash there,
// a jolt and the camera pushed in a step; a shock runs out through the picture ahead of the cracks, bending it; white
// hairline cracks run out from the ring in long rays with rings of them round it, and the shards shift a hair as they
// break, so the picture no longer lines up across a crack; then they come away in a quick cascade from the ring out,
// each in a burst that dies away into a slow drift (the shot ramping from fast to slow), some at us, some falling back
// into the dark, all of them tumbling: their thickness and their bevels catch the lamp, a lamp high above the frame
// puts a glint on a shard as it turns up to it, the picture in each is bent by the glass and its colours part a hair, the
// ones nearest the lens go soft, glass dust glints out of the blow; and as each leaves its place its picture goes
// dark, so that by the end there is only black and the last glints, and the camera has gone on through (2026-12-21,
// Luka: "i dont like this transiton and crash effect ... this has to look more premium ... after that crash i think
// first frame must be darkness". It was a web of cracks glowing salmon and red, the ring crushed into black holes, the
// picture split down the middle and its halves sliding away under the door's drawing, and the backs of the pieces flat
// grey. Then, of the first glass: "aint that dynamic and feeels little off and cheap": the pieces slid apart flat, a
// black web opening between them, slow all the way, nothing catching the light). One graphics context (a phone holds the door's hundred-odd MB already), nothing to download (the picture is
// the one on the screen). All of the shards' movement is worked out on the graphics card from the time; it only gets
// the order to draw them in (farthest first: the canvas has no depth buffer).
import * as THREE from 'three';

const FOV = 52;                                    // the camera's lens: wide, so a shard coming at us or falling back shows it
// the times, in the door's seconds from the press (it plays them SLOW times slower, scene.js)
const HIT = 0.035;     // the blow
const RUN = 0.06;      // the cracks reach the farthest corner this long after it
const DARK = 0.27;     // a shard's picture gone this long after it comes away (whole for the first third of it)
const END = 0.6;       // nothing left to draw by then: black, the camera through

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// (a fixed sequence, so that the picture breaks the same way every time)
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

/** Where the cracks run: points about the blow (I), on rings growing half again each time and on rays out from it, so
 *  that the cells between them are the shards of a pane struck there: crushed small at the ring, long wedges out at the
 *  edges, the rays running unbroken from ring to ring; now and then a ray splitting further out. s: the base size. */
function seeds(I, far, s, upright, rand) {
  const K = upright ? 13 : 16;
  const off = rand() * 6.2832, base = [];
  for (let k = 0; k < K; k++) base.push(off + (k + (rand() - 0.5) * 0.6) * 6.2832 / K);
  const pts = [];
  let r = s * 0.6;
  for (let j = 0; r < far * 1.25 + 2.5 * s; j++, r *= 1.85 * (0.92 + 0.16 * rand())) {
    // (a ring of cracks all the way round only close to the blow; further out fewer and fewer of its pieces, so the
    // rays run on unbroken and the shards grow long, as a pane breaks)
    const keep = j < 2 ? 1 : j < 3 ? 0.7 : j < 4 ? 0.5 : 0.36;
    for (let k = 0; k < K; k++) {
      if (j === 0 && k % 2) continue;
      if (j > 0 && rand() > keep && r < far) continue;
      const a = base[k] + (rand() - 0.5) * 0.08, rr = r * (0.86 + 0.28 * rand());
      pts.push([I[0] + rr * Math.cos(a), I[1] + rr * Math.sin(a)]);
      if (j >= 3 && rand() < 0.25) {
        const a2 = (base[k] + base[(k + 1) % K] + (k === K - 1 ? 6.2832 : 0)) / 2 + (rand() - 0.5) * 0.14, r2 = r * (0.95 + 0.35 * rand());
        pts.push([I[0] + r2 * Math.cos(a2), I[1] + r2 * Math.sin(a2)]);
      }
    }
  }
  return pts;
}

/** The cells of the first n of the points P (the others only bound them): each corner the centre of a circle through
 *  three neighbours (Delaunay, a point at a time, Bowyer and Watson), worked out once and shared by its cells; in
 *  order round its point (clockwise on the screen, y down). Cells left open are left out (the points run on far
 *  enough past the picture that none of those reach into it). */
function cellsOf(P, n, w, h, s) {
  const N = P.length, Q = P.slice();
  const big = 40 * Math.max(w, h);
  Q.push([w / 2 - big, h / 2 - big], [w / 2 + big, h / 2 - big], [w / 2, h / 2 + big]);
  const tri = (a, b, c) => {
    const [ax, ay] = Q[a], [bx, by] = Q[b], [cx, cy] = Q[c];
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    return { a, b, c, o: [ux, uy], r2: (ax - ux) * (ax - ux) + (ay - uy) * (ay - uy) };
  };
  let tris = [tri(N, N + 1, N + 2)];
  for (let i = 0; i < N; i++) {
    const [px, py] = Q[i], keep = [], edges = new Map();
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
  const round = Array.from({ length: N }, () => []);
  for (const t of tris) {
    if (t.a >= N || t.b >= N || t.c >= N) { for (const v of [t.a, t.b, t.c]) if (v < N) round[v].open = true; continue; }
    round[t.a].push(t.o); round[t.b].push(t.o); round[t.c].push(t.o);
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const [px, py] = Q[i], ring = round[i];
    if (ring.open || ring.length < 3) continue;
    ring.sort((p, q) => Math.atan2(p[1] - py, p[0] - px) - Math.atan2(q[1] - py, q[0] - px));
    out.push(ring);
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

/** The picture broken: the cells of the points round the blow (I), cut to the picture. Their corners are the same
 *  arrays wherever two cells meet, so that the picture is whole, without a hairline, until it breaks. */
function fracture(w, h, I, s, upright, rand) {
  const far = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - I[0], y - I[1])));
  const all = seeds(I, far, s, upright, rand);
  // (a small piece at the blow itself)
  { const a = rand() * 6.2832, r = s * 0.22; all.push([I[0] + r * Math.cos(a), I[1] + r * Math.sin(a)]); }
  // (and a fence of points far out round it all, so that every cell that reaches into the picture is closed: an open
  // one would be left out, a hole in the picture before it has even broken)
  const n = all.length;
  for (let k = 0; k < 36; k++) { const a = (k / 36) * 6.2832; all.push([I[0] + 2.4 * far * Math.cos(a), I[1] + 2.4 * far * Math.sin(a)]); }
  const shards = [];
  for (const c of cellsOf(all, n, w, h, s)) { const poly = clip(c, w, h); if (poly.length >= 3) shards.push(poly); }
  return { shards, far };
}

const VS = /* glsl */`
  uniform float uTime, uScale, uThick, uNear0, uNear1, uDist;
  uniform vec2 uCenter, uShake, uHit;
  attribute vec3 aP;      // where this corner stands in the whole picture (picture pixels, y up, from its middle)
  attribute float aEdge;  // 0 on a shard's rim, 1 at its middle (its face only)
  attribute vec3 aC;      // the shard's middle
  attribute vec4 aT;      // when it cracks, when it comes away (seconds), the picture's brightness there, a random
  attribute vec4 aV;      // its way (x, y, a unit), its burst that way, its speed towards us (back, if less than 0)
  attribute vec4 aR;      // the axis it tumbles about once away, how fast
  attribute vec4 aF;      // which face: 0 the picture, 1 a side, 2 the back; the side's outward normal (x, y)
  attribute vec4 aS;      // the axis it shifts about as it cracks (x, y), how far, how fast it falls (pixels a second²)
  varying vec2 vUv, vRest; varying float vEdge, vApart, vFace, vLum, vFade, vSettle, vAway, vBlur; varying vec3 vN, vPos;
  mat3 turn(vec3 a, float t) {
    float c = cos(t), s = sin(t), k = 1.0 - c;
    return mat3(c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
                a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
                a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
  }
  void main() {
    float since = uTime - aT.x, u = max(0.0, uTime - aT.y);
    float settle = smoothstep(0.0, 0.03, since), apart = smoothstep(0.0, 0.04, u);
    vec3 p; mat3 R = mat3(1.0);
    if (since > 0.0) {
      R = turn(normalize(vec3(aS.xy, 0.0)), aS.z * settle);
      if (u > 0.0) R = turn(aR.xyz, aR.w * u) * R;
      vec3 local = vec3(position.xy, position.z * uThick * settle);
      // its flight: a burst out from the blow that dies away fast, then a slow drift on the same way (the shot
      // ramping from fast to slow), towards us or back into the dark and faster as it goes, falling a little
      const float TAU = 0.06;
      float fly = TAU * (1.0 - exp(-u / TAU)) + (0.1 + 0.16 * aT.w) * u;
      p = aC + vec3(aV.xy * aV.z * fly, aV.w * u * (1.0 + 1.6 * u)) + vec3(0.0, -0.5 * aS.w * u * u, 0.0) + R * local;
    } else p = aP;                                     // (whole: exactly where the picture has it)
    p.xy += uShake;
    vec4 mv = modelViewMatrix * vec4(p.xy * uScale + uCenter, p.z * uScale, 1.0);
    gl_Position = projectionMatrix * mv;
    vPos = mv.xyz;
    vec3 n = aF.x < 0.5 ? vec3(0.0, 0.0, 1.0) : (aF.x < 1.5 ? vec3(aF.zw, 0.0) : vec3(0.0, 0.0, -1.0));
    vN = normalize(R * n);
    vUv = uv; vRest = aP.xy; vEdge = aEdge; vFace = aF.x; vLum = aT.z; vApart = apart; vSettle = settle; vAway = u;
    vFade = smoothstep(uNear0, uNear1, -mv.z);          // (gone before it reaches the lens)
    // (the lens focused on the picture's plane: a shard well this side of it soft, one far behind it a little soft)
    float z = -mv.z;
    vBlur = clamp((uDist - z) / (uDist * 0.55), 0.0, 1.0) + 0.45 * clamp((z - uDist) / (uDist * 1.4), 0.0, 1.0);
  }`;
const FS = /* glsl */`
  uniform sampler2D uMap; uniform vec3 uLight, uLamp; uniform vec2 uHit, uRes; uniform float uTime, uHitT, uFrontV, uDark, uW;
  varying vec2 vUv, vRest; varying float vEdge, vApart, vFace, vLum, vFade, vSettle, vAway, vBlur; varying vec3 vN, vPos;
  void main() {
    vec3 col; float a = vFade;
    float lum = smoothstep(0.04, 0.4, vLum);
    vec2 fromHit = vRest - uHit; float d = length(fromHit);
    // the crack's front, running out from the blow: when it passed here
    float since = uTime - (uHitT + d / uFrontV), cracked = step(0.0, since);
    // its light going as it leaves its place, into the dark (glints last a little longer)
    float dark = 1.0 - smoothstep(uDark * 0.3, uDark, vAway), glow = 1.0 - smoothstep(uDark * 0.5, uDark * 1.6, vAway);
    // (and the whole pane a shade darker once it is struck, the cracks the brightest thing in it)
    float dim = mix(1.0, 0.82, smoothstep(uHitT, uHitT + 0.05, uTime));
    vec3 V = reflect(vec3(0.0, 0.0, -1.0), vN);
    // the lamp's glint: a lamp near us (uLamp, where the camera is), so the glint is a spot that runs across a shard's
    // face as it turns, not the whole face lit at once
    vec3 hv = normalize(normalize(uLamp - vPos) + normalize(-vPos));
    float nh = max(dot(vN, hv), 0.0), spec = pow(nh, 260.0) * 2.4 + pow(nh, 60.0) * 0.07;
    // (what the glass shows of the room as it turns: a long soft light above, its streak crossing the shard's face as
    // the shard turns through it; and the glass brighter seen edge on)
    float sy = gl_FragCoord.y / uRes.y, sx = gl_FragCoord.x / uRes.x;
    float env = exp(-pow((V.y * 1.5 - V.x * 0.6 + sy * 0.9 - sx * 0.25 - 0.85) * 6.0, 2.0)) * 0.3 * smoothstep(0.08, 0.3, length(V.xy)) * vSettle * glow * (0.25 + 0.75 * dark);
    float fres = pow(1.0 - abs(vN.z), 2.5) * vSettle * glow;
    float bias = -0.7 + vBlur * 4.5;
    if (vFace < 0.5) {
      // the blow's shock: a ring of the picture bent outwards, running just ahead of the cracks and dying away
      float b = uTime - uHitT, rr = b * uFrontV * 1.1;
      float wave = exp(-pow((d - rr) / 36.0, 2.0)) * step(0.0, b) * (1.0 - smoothstep(0.0, 0.12, b));
      vec2 rad = d > 0.5 ? fromHit / d : vec2(0.0);
      // thick glass: the picture shifted where the shard has turned, its colours parting a hair at the turn
      vec2 tilt = vN.xy * vSettle;
      vec2 shift = tilt * 0.014 + rad * wave * 10.0 / uW;
      float ca = length(tilt) * 0.005 + wave * 3.0 / uW;
      vec2 cd = length(tilt) > 1e-3 ? normalize(tilt) : rad;
      vec3 tex = vec3(texture2D(uMap, vUv + shift + cd * ca, bias).r, texture2D(uMap, vUv + shift, bias).g, texture2D(uMap, vUv + shift - cd * ca, bias).b);
      float px = vEdge / max(fwidth(vEdge), 1e-6);    // how far from the rim, in the screen's pixels
      float lit = clamp(1.0 + 1.5 * dot(vN.xy, uLight.xy), 0.3, 1.6);
      col = tex * lit * dark * dim * (1.0 + 0.4 * wave) + vec3(0.96, 0.97, 1.0) * (spec * vSettle * glow + env + fres * 0.22);
      // (its rim, lit once it is away: the glass's bevel)
      col += vec3(0.85, 0.88, 0.92) * (1.0 - smoothstep(0.5, 2.2, px)) * (0.3 + 0.7 * pow(max(dot(vN, uLight), 0.0), 2.0)) * vApart * glow * 0.9;
      // the crack: a white hairline where it runs, bright as it opens, gone as the shards come apart
      float hair = (1.0 - smoothstep(0.35, 1.25, px)) * cracked * (0.7 * exp(-since * 26.0) + 0.22) * (1.0 - vApart);
      col += vec3(0.93, 0.95, 1.0) * hair * (0.3 + 0.7 * lum);
      // the blow: a small white flash at the ring
      col += vec3(1.0, 0.97, 0.92) * exp(-d / 22.0) * exp(-max(b, 0.0) * 22.0) * step(0.0, b) * 1.6;
      a *= mix(1.0, smoothstep(0.0, 1.1, px), vApart);   // (its rim smoothed once it is away)
    } else if (vFace < 1.5) {
      // a shard's edge: the glass's thickness, a silver sliver catching the lamp as it tumbles
      float glint = pow(max(dot(vN, uLight), 0.0), 7.0);
      col = (vec3(0.85, 0.88, 0.92) * (glint * 1.05 + 0.07) + vec3(0.012)) * glow;
    } else {
      // its back: the picture seen through the glass from behind, darker, catching the lamp now and then
      col = texture2D(uMap, vUv, bias).rgb * 0.3 * dark + vec3(0.01) + vec3(0.85, 0.88, 0.92) * (spec * 0.6 * glow + env * 0.7 + fres * 0.3);
    }
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }`;
// the glass dust: specks thrown out of the blow, glinting, at us and away
const DUST_VS = /* glsl */`
  attribute vec4 aV;      // its way (x, y), its speed that way, its speed towards us (picture pixels a second)
  attribute vec4 aT;      // when it is thrown, how long it lasts, its size (pixels), a random
  uniform float uTime, uScale, uPx; uniform vec2 uCenter, uHit;
  varying float vA, vSeed;
  void main() {
    float u = uTime - aT.x;
    if (u < 0.0 || u > aT.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; return; }
    vec3 p = vec3(uHit + aV.xy * aV.z * u, aV.w * u) + vec3(0.0, -400.0 * u * u, 0.0);
    vec4 mv = modelViewMatrix * vec4(p.xy * uScale + uCenter, p.z * uScale, 1.0);
    gl_Position = projectionMatrix * mv;
    float life = u / aT.y;
    vA = (1.0 - life) * smoothstep(0.0, 0.06, life);
    gl_PointSize = aT.z * uPx * clamp(1500.0 / max(-mv.z, 1.0), 0.6, 4.0) * 0.6;
    vSeed = aT.w;
  }`;
const DUST_FS = /* glsl */`
  uniform float uTime; varying float vA, vSeed;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float r2 = dot(q, q), tw = 0.55 + 0.45 * sin(uTime * 140.0 + vSeed * 50.0);
    gl_FragColor = vec4(vec3(1.0, 0.98, 0.94) * exp(-r2 * 30.0) * vA * tw, 1.0);
  }`;

/**
 * Makes the shards ready (at the key's rest, while nothing is asked of the page): the picture with its 18+, the
 * cracks, the shaders built and the picture on the graphics card. img: the key's last frame on the page; age: its
 * 18+; box: the door's canvas on the screen (its middle is where the camera goes through).
 */
export async function prepare(renderer, { img, age, box }) {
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
  // the key's ring: where the blow lands (the 18+ stands in it)
  const ring = age && ir.width ? (() => { const ar = age.getBoundingClientRect(); return [(ar.left + ar.width / 2 - ir.left) * k, (ar.top + ar.height / 2 - ir.top) * k]; })() : [W * 0.5, H * (upright ? 0.69 : 0.61)];
  // how bright the picture is round each shard (a small copy, read back)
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
  const S = W / (upright ? 13 : 23);
  const { shards, far } = fracture(W, H, ring, S, upright, rand);
  const frontV = far / RUN;

  // the shards, one buffer: per shard its face (a fan from its middle), its sides and its back
  const pos = [], uv = [], aP = [], aEdge = [], aC = [], aT = [], aV = [], aR = [], aF = [], aS = [];
  const pieces = [];
  let vtx = 0;
  const index = [];
  for (const poly of shards) {
    let cx = 0, cy = 0, area = 0, rin = Infinity;
    for (let j = 0; j < poly.length; j++) {
      const p = poly[j], q = poly[(j + 1) % poly.length];
      cx += p[0]; cy += p[1]; area += p[0] * q[1] - q[0] * p[1];
      rin = Math.min(rin, Math.hypot(p[0] - ring[0], p[1] - ring[1]));
    }
    cx /= poly.length; cy /= poly.length; area = Math.abs(area) / 2;
    if (area < 4) continue;
    const lum = clamp(bright(cx, cy) * 1.6);
    const rc = Math.hypot(cx - ring[0], cy - ring[1]), f = clamp(rc / far);
    const crack = HIT + rin / frontV + rand() * 0.004;
    const size = Math.sqrt(area);
    // (y up from here on, from the picture's middle)
    const rad = [(cx - ring[0]) / (rc || 1), -(cy - ring[1]) / (rc || 1)];
    // its way: out from the blow, a little off it
    const wa = Math.atan2(rad[1], rad[0]) + (rand() - 0.5) * 0.35, way = [Math.cos(wa), Math.sin(wa)];
    let loose, out, toward, spin;
    if (rc < 1.5 * S) {
      // at the blow: punched out at once, bursting out and at us, tumbling fast
      loose = crack + 0.01 + 0.02 * rand();
      out = 1800 + 1400 * rand(); toward = 800 + 1200 * rand(); spin = 3 + 4 * rand();
    } else {
      // the rest after them, outwards from the ring in a quick cascade: a burst out from the blow, some coming at us,
      // some falling back into the dark, each tumbling its own way (the big ones slower), falling a little
      loose = crack + 0.02 + 0.12 * Math.pow(f, 0.9) + 0.03 * rand();
      out = (1100 + 1300 * rand()) * (0.55 + 0.6 * (1 - f));
      toward = (-500 + 1700 * rand()) * (1.1 - 0.6 * f);
      spin = (1.0 + 2.6 * rand()) * clamp(Math.sqrt(S / size), 0.5, 1.6);
    }
    spin *= rand() < 0.5 ? -1 : 1;
    let ax = rand() - 0.5, ay = rand() - 0.5, az = (rand() - 0.5) * 0.35;
    const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    const ta = rand() * 6.2832, tilt = 0.02 + 0.04 * rand(), fall = 300 + 500 * rand();
    const C = [cx - W / 2, H / 2 - cy, 0];
    const seed = rand();
    const start = index.length;
    const push = (x, y, z, edge, face, fnx, fny) => {
      pos.push(x - cx, cy - y, z);
      uv.push(x / W, 1 - y / H);
      aP.push(x - W / 2, H / 2 - y, 0);
      aEdge.push(edge);
      aC.push(...C);
      aT.push(crack, loose, lum, seed);
      aV.push(way[0], way[1], out, toward);
      aR.push(ax, ay, az, spin);
      aF.push(face, 0, fnx, fny);
      aS.push(Math.cos(ta), Math.sin(ta), tilt, fall);
      return vtx++;
    };
    // the face (the rim runs clockwise as the camera sees it: each triangle taken the other way round, to face it)
    const midv = push(cx, cy, 0, 1, 0, 0, 0);
    const rim = poly.map((p) => push(p[0], p[1], 0, 0, 0, 0, 0));
    for (let i = 0; i < rim.length; i++) index.push(midv, rim[(i + 1) % rim.length], rim[i]);
    // the back (seen only once it turns over)
    const bmid = push(cx, cy, -1, 1, 2, 0, 0);
    const brim = poly.map((p) => push(p[0], p[1], -1, 0, 2, 0, 0));
    for (let i = 0; i < brim.length; i++) index.push(bmid, brim[i], brim[(i + 1) % brim.length]);
    // the sides
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      let fx = q[1] - p[1], fy = q[0] - p[0];                // (outward, y up: the rim runs clockwise)
      const fl = Math.hypot(fx, fy) || 1; fx /= fl; fy /= fl;
      const a = push(p[0], p[1], 0, 0, 1, fx, fy), b = push(q[0], q[1], 0, 0, 1, fx, fy);
      const c = push(q[0], q[1], -1, 0, 1, fx, fy), d = push(p[0], p[1], -1, 0, 1, fx, fy);
      index.push(a, b, c, a, c, d);
    }
    pieces.push({ start, count: index.length - start, loose, toward });
  }
  const geo = new THREE.BufferGeometry();
  const f32 = (a, n) => new THREE.Float32BufferAttribute(a, n);
  geo.setAttribute('position', f32(pos, 3)); geo.setAttribute('uv', f32(uv, 2));
  geo.setAttribute('aP', f32(aP, 3)); geo.setAttribute('aEdge', f32(aEdge, 1)); geo.setAttribute('aC', f32(aC, 3));
  geo.setAttribute('aT', f32(aT, 4)); geo.setAttribute('aV', f32(aV, 4)); geo.setAttribute('aR', f32(aR, 4)); geo.setAttribute('aF', f32(aF, 4)); geo.setAttribute('aS', f32(aS, 4));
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
      uTime: { value: 0 }, uScale: { value: 1 }, uCenter: { value: new THREE.Vector2() }, uThick: { value: Math.max(W, H) * 0.0045 }, uDist: { value: 1 }, uW: { value: W },
      uNear0: { value: 10 }, uNear1: { value: 60 }, uMap: { value: tex },
      uLight: { value: new THREE.Vector3(-0.35, 0.55, 0.76).normalize() }, uShake: { value: new THREE.Vector2() },
      uHit: { value: new THREE.Vector2(ring[0] - W / 2, H / 2 - ring[1]) },
      uHitT: { value: HIT }, uFrontV: { value: frontV }, uDark: { value: DARK }, uRes: { value: new THREE.Vector2(1, 1) },
      uLamp: { value: new THREE.Vector3() },
    },
    vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  // the glass dust: specks out of the blow, most of them at us, a few lasting long enough to glint past the shards
  const nd = upright ? 200 : 300, dV = new Float32Array(nd * 4), dT = new Float32Array(nd * 4);
  for (let i = 0; i < nd; i++) {
    const a = rand() * 6.2832, sp = (160 + 900 * Math.pow(rand(), 1.6)) * (upright ? 0.8 : 1);
    dV.set([Math.cos(a), Math.sin(a), sp, 300 + 2600 * rand()], i * 4);
    dT.set([HIT + rand() * 0.04, 0.08 + 0.3 * Math.pow(rand(), 1.4), 2.5 + 6.5 * Math.pow(rand(), 2.2), rand()], i * 4);
  }
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(nd * 3), 3));
  dgeo.setAttribute('aV', new THREE.Float32BufferAttribute(dV, 4)); dgeo.setAttribute('aT', new THREE.Float32BufferAttribute(dT, 4));
  dgeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
  const dmat = new THREE.ShaderMaterial({
    uniforms: { uTime: mat.uniforms.uTime, uScale: mat.uniforms.uScale, uCenter: mat.uniforms.uCenter, uHit: mat.uniforms.uHit, uPx: { value: 1 } },
    vertexShader: DUST_VS, fragmentShader: DUST_FS, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dgeo, dmat);
  dust.frustumCulled = false; dust.renderOrder = 1;
  const scene = new THREE.Scene();
  scene.add(mesh, dust);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1e6);
  // (built now, where the graphics driver can work on them unhurried, and the picture put on the card)
  renderer.initTexture(tex);
  try { await renderer.compileAsync(scene, camera); } catch { renderer.compile(scene, camera); }

  let saved = null, d = 1;
  const depthOf = new Float32Array(pieces.length);
  const sorted = pieces.map((_, i) => i);

  return {
    /** (nothing is left to draw after this many seconds) */
    end: END,
    /** Ready for the first frame: the key's last frame exactly as the page shows it (box: the door's canvas on the
     *  screen; shown: the picture's own box there, the key's picture). The renderer as sharp as the page draws it. */
    start(box, shown) {
      saved = { pr: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()) };
      // (on a phone twice its pixels, not three times: as sharp to the eye on a picture that is breaking, and the canvas
      // has less than half the pixels to fill while the door is drawn under the pieces. 2026-12-21)
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Math.min(innerWidth, innerHeight) < 600 ? 2 : 3));
      renderer.setSize(box.width, box.height, false);
      dmat.uniforms.uPx.value = renderer.getPixelRatio();
      renderer.getDrawingBufferSize(mat.uniforms.uRes.value);
      // the picture as the page draws it: covering its box, centred (gate.css .gk-rest img)
      const cw = W * Math.max(shown.width / W, shown.height / H);
      const cx = shown.left + shown.width / 2, cy = shown.top + shown.height / 2;
      camera.aspect = box.width / box.height;
      d = box.height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
      camera.fov = FOV; camera.near = d * 0.01; camera.far = d * 9; camera.position.set(0, 0, d); camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      mat.uniforms.uScale.value = cw / W;
      mat.uniforms.uCenter.value.set(cx - (box.left + box.width / 2), (box.top + box.height / 2) - cy);
      // (a shard coming at us fades as it nears the lens, gone before it would fill the screen)
      mat.uniforms.uNear0.value = d * 0.06; mat.uniforms.uNear1.value = d * 0.45;
    },
    /** One frame, t seconds after the press, over the door's (drawn just before, on the same canvas); k: how far the
     *  camera has come towards the picture's plane (1 there, on beyond it), on the door's own way (scene.js, flight). */
    frame(t, k) {
      const u = mat.uniforms;
      u.uTime.value = t;
      // the blow: a jolt, dying away fast, and the camera pushed in a step by it
      const b = t - HIT, e = b > 0 ? Math.exp(-b * 24) : 0;
      u.uShake.value.set(Math.sin(b * 71) * 3.5 * e, Math.cos(b * 59) * 2.5 * e);
      const punch = b > 0 ? 0.035 * (1 - Math.exp(-b * 40)) * Math.exp(-b * 6) : 0;
      const z = d * (1 - k) - d * punch;
      camera.position.z = z;
      u.uDist.value = Math.max(z, d * 0.05);
      // (the lamp coming round slowly as they fall, so the glints run across the pieces)
      const la = 2.3 + t * 3.2;
      u.uLight.value.set(Math.cos(la) * 0.5, 0.3 + Math.sin(la) * 0.45, 0.78).normalize();
      // (high above the frame, so the whole pane never shows its reflection: only a shard turned up to it glints)
      u.uLamp.value.set(Math.cos(la * 0.8) * 1.4 * d, (1.55 + 0.25 * Math.sin(la * 0.8)) * d, -0.1 * d);
      // the order to draw them in: the farthest first (once any has come loose)
      const s = u.uScale.value;
      for (let i = 0; i < pieces.length; i++) {
        const w = Math.max(0, t - pieces[i].loose);
        depthOf[i] = z - pieces[i].toward * w * (1 + 1.6 * w) * s;
      }
      sorted.sort((a, c) => depthOf[c] - depthOf[a]);
      let o = 0;
      for (const i of sorted) { const p = pieces[i]; order.set(idx.subarray(p.start, p.start + p.count), o); o += p.count; }
      geo.index.needsUpdate = true;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = auto;
    },
    /** The renderer given back to the door as it was, and the shards let go of. */
    dispose() {
      if (saved) {
        renderer.setPixelRatio(saved.pr);
        renderer.setSize(saved.size.x, saved.size.y, false);
        saved = null;
      }
      geo.dispose(); mat.dispose(); tex.dispose(); dgeo.dispose(); dmat.dispose();
      pic.width = pic.height = 0;
    },
  };
}
