// The key's flight, shot 2 of the club's new loader (the art director's concept, 2026-12-20: «Расщепление» — her face
// and shoulders come apart in fragments and the camera flies on), drawn over the door's scene by its own renderer as
// the camera starts on its one way in (scene.js, build and flight). Pressed, the key's last frame, as it stands on the
// screen (its 18+ included), takes a blow at the key's ring: it jolts, a flash, and it breaks as glass breaks: cracks
// run out from the ring in long rays, rings of them round it, a split straight down the middle through the ring and
// the camera's way, white-hot as they run and left glowing red, the split burning longest (it is where the door's red
// line will be). The shards tilt a little as they break, so the picture no longer lines up across a crack and each
// takes the light its own way. Then the picture parts along the split, the shards beside it first and the rest after,
// each half away to its own side, heavy, turning slowly and falling, the crushed pieces at the ring bursting at us,
// and the camera goes on through the parting into the door's world (2026-12-20, Luka: "make cracks feel like it got
// broken, now its too cheap and reads like bees effect": the cells were a swarm of small even pieces, each outlined in
// red, flying every way; "i dont want this gallaxy": the dust in the black is gone, the door's world is behind it).
// One graphics context (a phone holds the door's hundred-odd MB already), nothing to download (the picture is the one
// on the screen). All of the shards' movement is worked out on the graphics card from the time; it only gets the
// order to draw them in (farthest first: the canvas has no depth buffer).
import * as THREE from 'three';

const RED = new THREE.Color(1.0, 0.05, 0.026);     // the club's deeper glow (scene.js)
const FOV = 30;                                    // the camera's lens (the door's own, framed for the screen, is kept)
// the times, in seconds from the press
const HIT = 0.03;      // the blow
const RUN = 0.16;      // the cracks reach the farthest corner this long after it
const END = 1.6;       // nothing left to draw by then: the camera is through

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// (a fixed sequence, so that the picture breaks the same way every time)
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

/** Where the cracks run: points about the blow (I), on rings growing half again each time and on rays out from it, so
 *  that the cells between them are the shards of a pane struck there: crushed small at the ring, long wedges out at the
 *  edges, the rays running unbroken from ring to ring; now and then a ray splitting further out. s: the base size. */
function seeds(I, far, s, upright, rand) {
  const K = upright ? 11 : 13;
  const off = rand() * 6.2832, base = [];
  for (let k = 0; k < K; k++) base.push(off + (k + (rand() - 0.5) * 0.6) * 6.2832 / K);
  const pts = [];
  let r = s * 0.7;
  for (let j = 0; r < far * 1.25 + 2.5 * s; j++, r *= 1.55 * (0.92 + 0.16 * rand())) {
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

/** The picture broken: the shards either side of the split (through I, along dir; n its normal, to the right), each
 *  half cut on its own, bounded by the split exactly (each half's points and their mirror images in the split), cut to
 *  the picture, and the corners along the split shared by both halves (each corner of one half put into the other's
 *  edges along it), so that the picture is whole, without a hairline, until it breaks. */
function fracture(w, h, I, dir, s, upright, rand) {
  const nx = -dir[1], ny = dir[0];
  const side = (p) => (p[0] - I[0]) * nx + (p[1] - I[1]) * ny;
  const far = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - I[0], y - I[1])));
  const all = seeds(I, far, s, upright, rand);
  // (two crushed pieces at the blow itself, one either side; none of them on the split)
  all.push([I[0] - nx * 0.3 * s, I[1] - ny * 0.3 * s], [I[0] + nx * 0.3 * s, I[1] + ny * 0.3 * s]);
  for (const p of all) { const d = side(p); if (Math.abs(d) < 0.08 * s) { const k = (d < 0 ? -0.08 : 0.08) * s - d; p[0] += nx * k; p[1] += ny * k; } }
  const halves = [];
  for (const sg of [-1, 1]) {
    const own = all.filter((p) => side(p) * sg > 0);
    const ghosts = own.map((p) => { const d = side(p); return [p[0] - 2 * d * nx, p[1] - 2 * d * ny]; });
    for (const c of cellsOf(own.concat(ghosts), own.length, w, h, s)) {
      const poly = clip(c, w, h);
      if (poly.length >= 3) halves.push({ poly, sg });
    }
  }
  // the corners on the split, shared: one point for each place along it
  const on = new Map(), key = (t) => Math.round(t * 1e4);
  const snap = (p) => {
    if (Math.abs(side(p)) > 1e-4 * s) return p;
    const t = (p[0] - I[0]) * dir[0] + (p[1] - I[1]) * dir[1], k = key(t);
    if (!on.has(k)) on.set(k, Object.assign([I[0] + t * dir[0], I[1] + t * dir[1]], { t }));
    return on.get(k);
  };
  for (const c of halves) c.poly = c.poly.map(snap);
  const ts = [...on.values()].sort((a, b) => a.t - b.t);
  for (const c of halves) {
    const out = [];
    for (let i = 0; i < c.poly.length; i++) {
      const p = c.poly[i], q = c.poly[(i + 1) % c.poly.length];
      out.push(p);
      if (p.t !== undefined && q.t !== undefined) {
        const lo = Math.min(p.t, q.t), hi = Math.max(p.t, q.t), mid = ts.filter((m) => m.t > lo + 1e-6 && m.t < hi - 1e-6);
        if (q.t < p.t) mid.reverse();
        out.push(...mid);
      }
    }
    c.poly = out;
  }
  return { halves, far };
}

const VS = /* glsl */`
  uniform float uTime, uScale, uThick, uNear0, uNear1;
  uniform vec2 uCenter, uShake, uHit;
  attribute vec3 aP;      // where this corner stands in the whole picture (picture pixels, y up, from its middle)
  attribute float aEdge;  // 0 on a shard's rim, 1 at its middle (its face only)
  attribute vec3 aC;      // the shard's middle
  attribute vec4 aT;      // when it cracks, when it comes loose (seconds), the picture's brightness there, a random
  attribute vec4 aV;      // its way (x, y, a unit), its speed that way, its speed towards us (picture pixels a second)
  attribute vec4 aR;      // the axis it turns about once loose, how fast
  attribute vec4 aF;      // which face: 0 the picture, 1 a side, 2 the back; the side's outward normal (x, y)
  attribute vec4 aS;      // the axis it tilts about as it cracks (x, y), how far, how fast it falls (pixels a second²)
  varying vec2 vUv, vRest; varying float vEdge, vApart, vFace, vLum, vFade, vSettle; varying vec3 vN;
  mat3 turn(vec3 a, float t) {
    float c = cos(t), s = sin(t), k = 1.0 - c;
    return mat3(c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
                a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
                a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
  }
  void main() {
    float since = uTime - aT.x, u = max(0.0, uTime - aT.y);
    float settle = smoothstep(0.0, 0.05, since), apart = smoothstep(0.0, 0.1, u);
    vec3 p; mat3 R = mat3(1.0);
    if (since > 0.0) {
      R = turn(normalize(vec3(aS.xy, 0.0)), aS.z * settle);
      if (u > 0.0) R = turn(aR.xyz, aR.w * u * (1.0 + 0.7 * u)) * R;
      vec3 local = vec3(position.xy, position.z * uThick * settle);
      vec2 away = normalize(aC.xy - uHit + vec2(0.001, 0.0));
      p = aC + vec3(away * 2.2 * settle + aV.xy * aV.z * (u + 0.8 * u * u), aV.w * u) + vec3(0.0, -0.5 * aS.w * u * u, 0.0) + R * local;
    } else p = aP;                                     // (whole: exactly where the picture has it)
    p.xy += uShake;
    vec4 mv = modelViewMatrix * vec4(p.xy * uScale + uCenter, p.z * uScale, 1.0);
    gl_Position = projectionMatrix * mv;
    vec3 n = aF.x < 0.5 ? vec3(0.0, 0.0, 1.0) : (aF.x < 1.5 ? vec3(aF.zw, 0.0) : vec3(0.0, 0.0, -1.0));
    vN = normalize(R * n);
    vUv = uv; vRest = aP.xy; vEdge = aEdge; vFace = aF.x; vLum = aT.z; vApart = apart; vSettle = settle;
    vFade = smoothstep(uNear0, uNear1, -mv.z);          // (gone before it reaches the lens)
  }`;
const FS = /* glsl */`
  uniform sampler2D uMap; uniform vec3 uRed, uLight; uniform vec2 uHit, uSplit; uniform float uTime, uHitT, uFrontV;
  varying vec2 vUv, vRest; varying float vEdge, vApart, vFace, vLum, vFade, vSettle; varying vec3 vN;
  void main() {
    vec3 col; float a = vFade;
    float lum = smoothstep(0.04, 0.4, vLum);
    // the crack's front, running out from the blow: when it passed here
    float d = length(vRest - uHit), since = uTime - (uHitT + d / uFrontV), cracked = step(0.0, since);
    float onSplit = 1.0 - smoothstep(1.5, 4.0, abs(dot(vRest - uHit, uSplit)));
    if (vFace < 0.5) {
      vec3 tex = texture2D(uMap, vUv, -0.7).rgb;          // (as sharp as the page draws it, shrunk on a phone)
      float px = vEdge / max(fwidth(vEdge), 1e-6);    // how far from the rim, in the screen's pixels
      float line = 1.0 - smoothstep(0.45, 1.5, px), halo = exp(-px * 0.32);
      // each shard takes the lamp its own way once it tilts (exactly the picture while whole); a glint on the glass
      float lit = clamp(1.0 + 2.2 * dot(vN.xy, uLight.xy), 0.15, 1.8);
      float spec = pow(max(dot(reflect(-uLight, vN), vec3(0.0, 0.0, 1.0)), 0.0), 30.0) * 0.55 * vSettle;
      col = tex * lit + spec * (0.25 + 0.75 * vLum);
      // the crack: white-hot as it runs, a red glow left in it, the split down the middle burning longest; none once
      // the shard is loose (no outlined pieces flying about)
      float run = exp(-since * 12.0);
      float glow = cracked * (run + 0.09 + 0.6 * onSplit) * (1.0 - vApart);
      vec3 hot = mix(uRed, vec3(1.0, 0.74, 0.6), exp(-since * 18.0));
      col += hot * glow * (line * 1.5 + halo * 0.2 * (run + onSplit)) * (0.12 + 0.88 * lum) * (1.0 + 1.2 * onSplit);
      // the blow: a flash at the ring
      float b = uTime - uHitT;
      col += vec3(1.0, 0.62, 0.48) * exp(-d / 26.0) * exp(-max(b, 0.0) * 16.0) * step(0.0, b) * 2.2;
      a *= mix(1.0, smoothstep(0.0, 1.1, px), vApart);   // (its rim smoothed once it is loose)
    } else if (vFace < 1.5) {
      // a shard's edge: glass catching the lamp, red while its crack is hot
      float glint = pow(max(dot(vN, uLight), 0.0), 4.0);
      col = vec3(0.5, 0.52, 0.55) * glint * (0.25 + 0.75 * lum) + vec3(0.03) + uRed * exp(-max(since, 0.0) * 6.0) * 0.8 * lum;
    } else {
      col = vec3(0.02) * (0.6 + 0.6 * max(dot(vN, uLight), 0.0));
    }
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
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
  // where the camera goes through the picture: the canvas's middle, in the picture's pixels (it covers its box)
  const sc = Math.max(ir.width / W, ir.height / H) || 1, ox = ir.left + ir.width / 2 - (W * sc) / 2, oy = ir.top + ir.height / 2 - (H * sc) / 2;
  const mid = box ? [(box.left + box.width / 2 - ox) / sc, (box.top + box.height / 2 - oy) / sc] : [W / 2, H / 2];
  // the split: straight up and down, where the camera goes through (the door's red line will stand there), as long as
  // that is near the ring; else through the ring
  const splitX = Math.abs(mid[0] - ring[0]) < 0.08 * W ? mid[0] : ring[0];
  const dir = [0, -1];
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
  const S = W / (upright ? 16.5 : 29);
  const { halves, far } = fracture(W, H, [splitX, ring[1]], dir, S, upright, rand);
  const frontV = far / RUN;
  const nx = -dir[1], ny = dir[0];

  // the shards, one buffer: per shard its face (a fan from its middle), its sides and its back
  const pos = [], uv = [], aP = [], aEdge = [], aC = [], aT = [], aV = [], aR = [], aF = [], aS = [];
  const pieces = [];
  let vtx = 0;
  const index = [];
  for (const { poly, sg: sideOf } of halves) {
    let cx = 0, cy = 0, area = 0, rin = Infinity;
    for (let j = 0; j < poly.length; j++) {
      const p = poly[j], q = poly[(j + 1) % poly.length];
      cx += p[0]; cy += p[1]; area += p[0] * q[1] - q[0] * p[1];
      rin = Math.min(rin, Math.hypot(p[0] - ring[0], p[1] - ring[1]));
    }
    cx /= poly.length; cy /= poly.length; area = Math.abs(area) / 2;
    if (area < 4) continue;
    const lum = clamp(bright(cx, cy) * 1.6);
    const rc = Math.hypot(cx - ring[0], cy - ring[1]), sd = Math.abs((cx - ring[0]) * nx + (cy - ring[1]) * ny);
    const crack = HIT + rin / frontV + rand() * 0.012;
    const size = Math.sqrt(area);
    // (y up from here on, from the picture's middle)
    const rad = [(cx - ring[0]) / (rc || 1), -(cy - ring[1]) / (rc || 1)];
    let loose, way, out, toward, spin;
    if (rc < 2.4 * 0.55 * S) {
      // crushed at the blow: off at once, bursting out and at us, spinning
      loose = crack + 0.02 + 0.05 * rand();
      way = rad; out = 380 + 600 * rand(); toward = 700 + 900 * rand(); spin = 3 + 3 * rand();
    } else {
      // the rest: the halves parting along the split, the shards beside it first; each away to its own side (and a
      // little away from the blow), heavy, turning slowly, falling
      loose = crack + 0.05 + 0.34 * Math.pow(clamp(sd / (0.45 * W)), 0.8) + 0.06 * rand();
      const lx = sideOf * nx + 0.35 * rad[0], ly = -sideOf * ny + 0.35 * rad[1], ll = Math.hypot(lx, ly) || 1;
      way = [lx / ll, ly / ll];
      out = (260 + 380 * rand()) * (0.7 + 0.6 * Math.exp(-sd / (0.2 * W)));
      toward = (rand() - 0.3) * 260;
      spin = clamp(((0.35 + 1.1 * rand()) * S) / size * 1.6, 0.25, 3.2) * (rand() < 0.5 ? -1 : 1);
    }
    let ax = rand() - 0.5, ay = rand() - 0.5, az = (rand() - 0.5) * 0.35;
    const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    const ta = rand() * 6.2832, tilt = 0.015 + 0.03 * rand(), fall = 900 + 700 * rand();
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
      uTime: { value: 0 }, uScale: { value: 1 }, uCenter: { value: new THREE.Vector2() }, uThick: { value: Math.max(W, H) * 0.0022 },
      uNear0: { value: 10 }, uNear1: { value: 60 }, uMap: { value: tex }, uRed: { value: RED.clone() },
      uLight: { value: new THREE.Vector3(-0.35, 0.55, 0.76).normalize() }, uShake: { value: new THREE.Vector2() },
      uHit: { value: new THREE.Vector2(ring[0] - W / 2, H / 2 - ring[1]) }, uSplit: { value: new THREE.Vector2(nx, -ny) },
      uHitT: { value: HIT }, uFrontV: { value: frontV },
    },
    vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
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
      // the picture as the page draws it: covering its box, centred (gate.css .gk-rest img)
      const cw = W * Math.max(shown.width / W, shown.height / H);
      const cx = shown.left + shown.width / 2, cy = shown.top + shown.height / 2;
      camera.aspect = box.width / box.height;
      d = box.height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
      camera.fov = FOV; camera.near = d * 0.01; camera.far = d * 9; camera.position.set(0, 0, d); camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      mat.uniforms.uScale.value = cw / W;
      mat.uniforms.uCenter.value.set(cx - (box.left + box.width / 2), (box.top + box.height / 2) - cy);
      mat.uniforms.uNear0.value = d * 0.012; mat.uniforms.uNear1.value = d * 0.06;
    },
    /** One frame, t seconds after the press, over the door's (drawn just before, on the same canvas); k: how far the
     *  camera has come towards the picture's plane (1 there, on beyond it), on the door's own way (scene.js, flight). */
    frame(t, k) {
      const u = mat.uniforms;
      u.uTime.value = t;
      // the blow: a jolt, dying away fast
      const b = t - HIT, e = b > 0 ? Math.exp(-b * 13) : 0;
      u.uShake.value.set(Math.sin(b * 71) * 6 * e, Math.cos(b * 59) * 4 * e);
      const z = d * (1 - k);
      camera.position.z = z;
      // the order to draw them in: the farthest first (once any has come loose)
      const s = u.uScale.value;
      for (let i = 0; i < pieces.length; i++) {
        const w = Math.max(0, t - pieces[i].loose);
        depthOf[i] = z - pieces[i].toward * w * s;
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
      geo.dispose(); mat.dispose(); tex.dispose();
      pic.width = pic.height = 0;
    },
  };
}
