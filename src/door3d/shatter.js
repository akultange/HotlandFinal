// The key's flight, shot 2 of the club's new loader (the art director's concept, 2026-12-20: «Расщепление» — her face
// and shoulders come apart in fragments and the camera flies on), drawn over the door's scene by its own renderer as
// the camera starts on its one way in (scene.js, build and flight). Pressed, she breaks as porcelain does, and only she:
// the dark behind her stays whole (2026-12-21, Luka: "not everything cracks but that girl to crack and her face and her
// arms, not background behind her ... i want that crack like plate cracks not center on button and partly consistent
// everywhere no one point of force but instead spread crack and than i want camera to move forward into that cracks >
// to darkness"; then, of its frames, "make it more dynamic", and "try adding red in that cracks cause next we starting
// building new universe, and it kinda feels off comparing with this black and white monotone"). Cracks snap out from a
// few places over her at once, the camera jolted and knocked in a step, and race across her face, her dress and her
// shoulders, each new one branching off one already there and stopping where it meets another, as a plate's do, until
// she is crazed all over: lines of red light from inside her (a fine red web on her black dress), a white-hot spark
// at each running end. Each piece pops a little out of her plane as its last crack closes round it, most towards us,
// and tilts, so the pieces move apart as the camera comes in and catch the light each its own way; chips pop out, at
// us or back into the dark, throwing porcelain dust and red embers; then the shell loosens, every crack opening onto a
// deep red glow inside her, the broken edges lit red. The key and its chain let go and fall, spinning, and the camera,
// quickening, turning a little, goes into the crack on her chin: the pieces round it burst apart, nearest first, past
// us and falling back, tumbling, their glaze catching a lamp high above, and the red inside her dies away as the
// door's line of light comes up beyond her, the last of the pieces going clear over it: one shot, no black between.
// (Before, all of it broke as a pane of dark glass struck at the key's ring, 2026-12-21; before that a web of cracks
// glowing red.) Her outline, the key with its chain and her face under them come from tools/key/crack.py
// (key-crack-<cut>.png, key-crack-under-<cut>.webp, fetched as the key comes to rest); the picture is the one on the
// screen. One graphics context (a phone holds the door's hundred-odd MB already). All of the pieces' movement is worked
// out on the graphics card from the time; it only gets the order to draw them in (farthest first: no depth buffer).
import * as THREE from 'three';

const FOV = 52;                                    // the camera's lens: wide, so a piece coming at us or falling back shows it
// the times, in the door's seconds from the press (it plays them SLOW times slower, scene.js)
const CRACK = 0.008;   // the first cracks start (others where they are, a little after, CRACK_SPREAD)
const CRACK_SPREAD = 0.035;
const RUN = 0.05;      // how long a crack takes to run the frame's length
const STRESS = 0.05;   // how long the strain takes to spread over all of her from the few places it starts (CRACK_SPREAD)
const OPEN = 0.13;     // the shell loosening: the cracks open onto the dark
const KEY_T = 0.12;    // the key and its chain let go
const DIVE = 0.19;     // the pieces round the crack the camera goes into start to part
const DIVE_V = 3200;   // how fast the parting spreads out from it (frame pixels a second)
const PASS = 0.42;     // the camera at her plane, into the crack: the world beyond it showing through by then
const END = 0.5;       // nothing left to draw by then (the red inside her gone)
// (all of the above played STRETCH times slower again: the door's seconds are t / STRETCH here, so that she breaks
// slower and longer and fills what was a third of a second of black before the door's world was drawn: the door's
// line of light (scene.js B.ground) now comes up while the last of her flies past, the camera going on from her crack
// straight into it. scene.js T_PASS = PASS x STRETCH. 2026-12-21, Luka: "there is for a second fully black screen and
// it feels off like im getting lost ... make that crack animation slower / longer so we will fill that darkness and
// that red line and new universe will feel more like one coninuos shot")
const STRETCH = 1.6;
// for each cut (w: 1920 x 1080, p: 1080 x 1920; tools/key/crack.py): the box of her face filled in under the key and
// chain (frame pixels: x, y, width, height), the crack the camera goes into (the cracks' corner nearest this point on
// her chin), the place the chain hangs from (it turns about it as it falls) and the key's ring (nothing starts there)
const CUT = {
  w: { under: [866, 222, 196, 804], aim: [962, 468], hang: [950, 270], ring: [964, 655] },
  p: { under: [442, 350, 192, 1370], aim: [541, 572], hang: [525, 400], ring: [538, 1330] },
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const NO = [0, 0, 0, 0];
// (a fixed sequence, so that she breaks the same way every time)
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const cross = (ax, ay, bx, by) => ax * by - ay * bx;

/** Her crazing, as a plate's: her box cut again and again by straight cracks, the biggest piece of her first, each cut
 *  across the piece's long way, a little off its middle and its square, so that every new crack runs from one already
 *  there to another and stops on it (T-junctions), until every piece of her is about s across. The pieces share their
 *  corners (a corner put on an edge is put on the piece across it too), so that she is whole, without a hairline,
 *  until she breaks. A crack with both ends on her box's edge starts at a point of her along it (her own first cracks);
 *  a third of the others start where they are rather than off the crack they branch from, at the point of them the
 *  strain reaches first. m(x, y): her, 0 to 1; strain(x, y): when the strain reaches a point of her (timing). */
function craze(W, H, m, s, rand, strain) {
  // her box
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) if (m(x, y) > 0.08) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 <= x0) { x0 = 0; y0 = 0; x1 = W; y1 = H; }
  x0 = Math.max(0, x0 - 12); y0 = Math.max(0, y0 - 12); x1 = Math.min(W, x1 + 12); y1 = Math.min(H, y1 + 12);
  const cracks = [];
  const pieces = [{ v: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], e: [-1, -1, -1, -1] }];
  const areaOf = (v) => { let a = 0; for (let i = 0; i < v.length; i++) { const p = v[i], q = v[(i + 1) % v.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  // how much of her a piece holds (sampled on a grid of g pixels)
  const herIn = (v) => {
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const p of v) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
    const g = Math.max(4, Math.min(16, Math.sqrt((bx1 - bx0) * (by1 - by0)) / 14));
    let n = 0, sum = 0;
    for (let y = by0 + g / 2; y < by1; y += g) for (let x = bx0 + g / 2; x < bx1; x += g) {
      let inside = true;
      for (let i = 0; i < v.length && inside; i++) { const p = v[i], q = v[(i + 1) % v.length]; if (cross(q[0] - p[0], q[1] - p[1], x - p[0], y - p[1]) < 0) inside = false; }
      if (inside) { n++; sum += m(x, y); }
    }
    return n ? sum / n : m((bx0 + bx1) / 2, (by0 + by1) / 2);
  };
  const weigh = (P) => { P.area = areaOf(P.v); P.her = herIn(P.v); P.w = P.area * P.her * (0.75 + 0.5 * rand()); };
  weigh(pieces[0]);
  // a corner x put on the edge a -> b of every other piece that has it (as b -> a)
  const share = (a, b, x, not) => {
    for (const Q of pieces) {
      if (Q === not) continue;
      const n = Q.v.length;
      for (let k = 0; k < n; k++) if (Q.v[k] === b && Q.v[(k + 1) % n] === a) { Q.v.splice(k + 1, 0, x); Q.e.splice(k + 1, 0, Q.e[k]); return; }
    }
  };
  const want = s * s, most = 260;
  for (let guard = 0; guard < 2000 && pieces.length < most; guard++) {
    let P = null;
    for (const Q of pieces) if (!P || Q.w > P.w) P = Q;
    if (!P || P.area * P.her < want * 0.9) break;
    // its long way (the spread of its corners)
    let cx = 0, cy = 0;
    for (const p of P.v) { cx += p[0]; cy += p[1]; }
    cx /= P.v.length; cy /= P.v.length;
    let sxx = 0, syy = 0, sxy = 0;
    for (const p of P.v) { const dx = p[0] - cx, dy = p[1] - cy; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    const along = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const ext = Math.sqrt(Math.max(sxx, syy) / P.v.length) * 2;
    let done = false;
    for (let tries = 0; tries < 12 && !done; tries++) {
      const ang = along + Math.PI / 2 + (rand() - 0.5) * 1.1;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const o = (rand() - 0.5) * 0.55 * ext;
      const px = cx + Math.cos(along) * o, py = cy + Math.sin(along) * o;
      const n = P.v.length, side = P.v.map((q) => cross(dx, dy, q[0] - px, q[1] - py));
      const hits = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if ((side[i] > 0) !== (side[j] > 0)) {
          const t = side[i] / (side[i] - side[j]), a = P.v[i], b = P.v[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          hits.push({ i, t, len, x: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] });
        }
      }
      if (hits.length !== 2) continue;
      // (no sliver of an edge, no sliver of a piece)
      if (hits.some((h) => h.t * h.len < 7 || (1 - h.t) * h.len < 7)) continue;
      const [h1, h2] = hits[0].i < hits[1].i ? hits : [hits[1], hits[0]];
      const A = h1.x, B = h2.x;
      const v1 = [A, ...P.v.slice(h1.i + 1, h2.i + 1), B], v2 = [B, ...P.v.slice(h2.i + 1), ...P.v.slice(0, h1.i + 1), A];
      const thin = (v) => { let per = 0; for (let k = 0; k < v.length; k++) per += Math.hypot(v[(k + 1) % v.length][0] - v[k][0], v[(k + 1) % v.length][1] - v[k][1]); return areaOf(v) / (per * per); };
      if (areaOf(v1) < want * 0.05 || areaOf(v2) < want * 0.05 || thin(v1) < 0.03 || thin(v2) < 0.03) continue;
      const c = cracks.length;
      const ea = P.e[h1.i], eb = P.e[h2.i];
      share(P.v[h1.i], P.v[(h1.i + 1) % n], A, P);
      share(P.v[h2.i], P.v[(h2.i + 1) % n], B, P);
      const e1 = [ea, ...P.e.slice(h1.i + 1, h2.i), eb, c], e2 = [eb, ...P.e.slice(h2.i + 1), ...P.e.slice(0, h1.i), ea, c];
      // a crack that starts where it is: at a point of her along it
      const own = (ea < 0 && eb < 0) || rand() < 0.3;
      let at = null;
      if (own) {
        let f = 0.5, first = Infinity;
        for (let q = 1; q < 16; q++) {
          const g = q / 16, x = A[0] + (B[0] - A[0]) * g, y = A[1] + (B[1] - A[1]) * g;
          if (m(x, y) > 0.6) { const t = strain(x, y) + 0.004 * rand(); if (t < first) { first = t; f = g; } }
        }
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (f * L > 7 && (1 - f) * L > 7) at = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
      }
      // (v1 closes B -> A, v2 closes A -> B: the point where it starts goes on that closing edge in each)
      if (at) { v1.push(at); e1.push(c); v2.push(at); e2.push(c); }
      cracks.push({ a: A, b: B, pa: ea, pb: eb, at });
      const P1 = { v: v1, e: e1 }, P2 = { v: v2, e: e2 };
      weigh(P1); weigh(P2);
      pieces.splice(pieces.indexOf(P), 1, P1, P2);
      done = true;
    }
    if (!done) P.w = 0;                             // (no good cut found: left whole)
  }
  return { pieces, cracks, box: [x0, y0, x1, y1] };
}

/** When each crack runs: one with a start of its own (at) grows both ways from it once the strain reaches it, unless the
 *  crack it branches from reaches it first; any other from whichever of its ends the crack it branches from reaches first, a
 *  moment after. pass(c, x): when crack c's running end passes the point x on it. */
function timing(cracks, v, rand, strain) {
  const pass = (c, x) => { const k = cracks[c], o = k.own ? k.at : k.from; return k.t0 + Math.hypot(x[0] - o[0], x[1] - o[1]) / v; };
  for (let c = 0; c < cracks.length; c++) {
    const k = cracks[c];
    const ta = k.pa >= 0 ? pass(k.pa, k.a) : Infinity, tb = k.pb >= 0 ? pass(k.pb, k.b) : Infinity;
    const t = (k.at ? strain(k.at[0], k.at[1]) : strain((k.a[0] + k.b[0]) / 2, (k.a[1] + k.b[1]) / 2)) + 0.004 * rand();
    if (k.at && t < Math.min(ta, tb)) { k.own = true; k.t0 = t; }
    else if (!Number.isFinite(Math.min(ta, tb))) { k.own = false; k.from = k.a; k.t0 = t; }
    else if (ta <= tb) { k.own = false; k.from = k.a; k.t0 = ta + 0.003 + 0.005 * rand(); }
    else { k.own = false; k.from = k.b; k.t0 = tb + 0.003 + 0.005 * rand(); }
  }
  return pass;
}

/** Her cracks made a little uneven, as a plate's are: each crack's edge cut into short lengths, its corners pushed a
 *  pixel or two off the straight, the same for the piece across it (worked out once for each edge, from its ends). */
function wobbler() {
  const made = new Map();
  return (a, b) => {
    const fwd = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]), p = fwd ? a : b, q = fwd ? b : a;
    const key = `${p[0].toFixed(2)},${p[1].toFixed(2)},${q[0].toFixed(2)},${q[1].toFixed(2)}`;
    let pts = made.get(key);
    if (!pts) {
      const r = rng(Math.floor((p[0] * 73856093) ^ (p[1] * 19349663) ^ (q[0] * 83492791) ^ (q[1] * 2654435761)) >>> 0);
      const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), nx = -dy / (len || 1), ny = dx / (len || 1);
      const m = Math.max(1, Math.round(len / 16)), amp = Math.min(2.4, 0.5 + len * 0.012);
      const k1 = 1.5 + 2 * r(), k2 = 4 + 4 * r(), f1 = r() * 6.2832, f2 = r() * 6.2832;
      pts = [];
      for (let i = 1; i < m; i++) {
        const t = i / m, o = amp * (0.65 * Math.sin(Math.PI * t * k1 + f1) + 0.35 * Math.sin(Math.PI * t * k2 + f2)) * Math.sin(Math.PI * t) + (r() - 0.5) * 0.9;
        pts.push({ x: p[0] + dx * t + nx * o, y: p[1] + dy * t + ny * o, t });
      }
      made.set(key, pts);
    }
    return fwd ? pts : pts.slice().reverse().map((o) => ({ x: o.x, y: o.y, t: 1 - o.t }));
  };
}

const TURN = /* glsl */`
  mat3 turn(vec3 a, float t) {
    float c = cos(t), s = sin(t), k = 1.0 - c;
    return mat3(c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
                a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
                a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
  }`;
const VS = /* glsl */`
  uniform float uTime, uScale, uThick, uNear0, uNear1, uDist, uFar;
  uniform vec2 uCenter, uAim;
  attribute vec3 aP;      // where this corner stands in the whole picture (frame pixels, y up, from its middle)
  attribute vec3 aC;      // its piece's middle
  attribute vec4 aF;      // which face: 0 the picture, 1 a side, 2 the back; how far it pops out of her plane as it
                          // cracks free; (z, w) the outward normal of its rim there
  attribute vec4 aS0;     // (a corner of the face's rim) the length of rim from it to the next corner: its two ends
  attribute vec4 aS1;     // when the crack along that length reached its two ends, 1 if it is a crack (0: the frame's
                          // own edge), how bright the picture is round the piece
  attribute vec4 aT;      // when it is free (its cracks all round it), when it drops out (a chip: else far off), a
                          // random, how far it tilts as it settles
  attribute vec4 aD;      // its burst out (frame pixels a second), towards us (back if less than 0), how fast it falls,
                          // how fast it tumbles
  attribute vec4 aR;      // the axis it tumbles about (x, y, z), the way the axis it tilts about lies
  varying vec2 vUv, vRest; varying float vFace, vSettle, vApart, vBlur, vFade, vDeep; varying vec3 vN, vPos;
  // (each triangle of the face takes these from its last corner, the start of its length of rim: a crack's own)
  flat varying vec4 vS0, vS1; flat varying vec2 vEn;
  ${TURN}
  void main() {
    float free = aT.x, seed = aT.z;
    float settle = smoothstep(free, free + 0.025, uTime);
    vec2 off2 = aC.xy - uAim; float dist = length(off2);
    vec2 rad = dist > 1.0 ? off2 / dist : vec2(0.0, 1.0);
    // the shell loosening: every piece easing out from the crack the camera goes into, and a little back
    float open = smoothstep(${OPEN.toFixed(3)}, ${(OPEN + 0.12).toFixed(3)}, uTime) * settle;
    float c = max(0.0, uTime - aT.y);
    // the camera's way in: the pieces round that crack parting, nearest first
    float u = max(0.0, uTime - (${DIVE.toFixed(3)} + dist / ${DIVE_V.toFixed(1)} + seed * 0.012));
    vec3 p; mat3 R = mat3(1.0); float deep = 0.0;
    if (uTime >= free) {
      // (popping a little out of her plane as it cracks free, most towards us, some back, and tilting: the shell's
      // depth, so that the pieces move apart as the camera comes in, and catch the light each its own way)
      R = turn(vec3(cos(aR.w), sin(aR.w), 0.0), aT.w * (settle + 1.8 * open));
      vec3 off = vec3(off2 * 0.05 * open, aF.y * settle - 40.0 * open * (0.35 + seed));
      if (c > 0.0) {
        // a chip: popping out of its place, at us or back into the dark, tumbling, and falling
        R = turn(aR.xyz, aD.w * 2.2 * c) * R;
        off += vec3(rad * 240.0 * c + vec2(0.0, 600.0 * c - 18000.0 * c * c), (aD.y > 0.0 ? 800.0 : -1300.0) * c);
      }
      if (u > 0.0) {
        R = turn(aR.xyz, aD.w * u) * R;
        const float TAU = 0.04;
        float k = mix(1.7, 0.6, clamp(dist / uFar, 0.0, 1.0));
        float fly = TAU * (1.0 - exp(-u / TAU)) + 0.32 * u;
        off += vec3(rad * aD.x * k * fly, aD.y * k * u * (1.0 + 2.4 * u)) + vec3(0.0, -0.5 * aD.z * u * u, 0.0);
      }
      vec3 local = vec3(position.xy, position.z * uThick * settle);
      p = aC + off + R * local;
      deep = clamp(-off.z / 600.0, 0.0, 1.0);
    } else p = aP;                                     // (whole: exactly where the picture has it)
    vec4 mv = modelViewMatrix * vec4(p.xy * uScale + uCenter, p.z * uScale, 1.0);
    gl_Position = projectionMatrix * mv;
    vPos = mv.xyz;
    vec3 n = aF.x < 0.5 ? vec3(0.0, 0.0, 1.0) : (aF.x < 1.5 ? vec3(aF.zw, 0.0) : vec3(0.0, 0.0, -1.0));
    vN = normalize(R * n);
    vEn = (R * vec3(aF.zw, 0.0)).xy;
    vUv = uv; vRest = aP.xy; vFace = aF.x; vSettle = settle; vApart = max(smoothstep(0.0, 0.03, u), smoothstep(0.0, 0.02, c));
    vS0 = aS0; vS1 = aS1; vDeep = deep;
    vFade = smoothstep(uNear0, uNear1, -mv.z);          // (gone before it reaches the lens)
    // (the lens focused on the picture's plane: a piece well this side of it soft, one far behind it a little soft)
    float z = -mv.z;
    vBlur = clamp((uDist - z) / (uDist * 0.55), 0.0, 1.0) + 0.45 * clamp((z - uDist) / (uDist * 1.4), 0.0, 1.0);
  }`;
const FS = /* glsl */`
  uniform sampler2D uMap, uMask, uUnder; uniform vec4 uRect; uniform vec3 uLight, uLamp; uniform vec2 uRes;
  uniform float uTime, uSwap, uPx, uOut, uInner;
  varying vec2 vUv, vRest; varying float vFace, vSettle, vApart, vBlur, vFade, vDeep; varying vec3 vN, vPos;
  flat varying vec4 vS0, vS1; flat varying vec2 vEn;
  void main() {
    float her = texture2D(uMask, vUv).r;
    vec3 col;
    float bias = -0.7 + vBlur * 4.5;
    float glow = 1.0 - vDeep;                         // (falling back into the dark)
    // the glaze: a lamp high above, its glint a spot that runs across a piece as it turns; and what the glaze shows of
    // the room, a long soft light crossing a piece as it tilts through it
    vec3 V = reflect(vec3(0.0, 0.0, -1.0), vN);
    vec3 hv = normalize(normalize(uLamp - vPos) + normalize(-vPos));
    float nh = max(dot(vN, hv), 0.0), spec = pow(nh, 300.0) * 2.2 + pow(nh, 40.0) * 0.06;
    float sy = gl_FragCoord.y / uRes.y, sx = gl_FragCoord.x / uRes.x;
    float env = exp(-pow((V.y * 1.5 - V.x * 0.6 + sy * 0.9 - sx * 0.25 - 0.85) * 9.0, 2.0)) * 0.08 * smoothstep(0.04, 0.22, length(V.xy));
    if (vFace < 0.5) {
      vec3 tex = texture2D(uMap, vUv, bias).rgb;
      // (her face under the key and chain once they have gone: tools/key/crack.py)
      vec2 q = (vUv - uRect.xy) / uRect.zw;
      float under = uSwap * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
      tex = mix(tex, texture2D(uUnder, clamp(q, 0.0, 1.0), bias).rgb, under);
      // how far from this length of rim, in the page's pixels, and when its crack passed the nearest point of it
      vec2 A = vS0.xy, AB = vS0.zw - vS0.xy; float L2 = max(dot(AB, AB), 1e-4);
      float along = clamp(dot(vRest - A, AB) / L2, 0.0, 1.0);
      float px = abs(AB.x * (vRest.y - A.y) - AB.y * (vRest.x - A.x)) * inversesqrt(L2) / max(length(fwidth(vRest)) * 0.70711, 1e-6) / uPx;
      float since = uTime - mix(vS1.x, vS1.y, along), cracked = step(0.0, since) * vS1.z;
      float lit = clamp(1.0 + 1.5 * dot(vN.xy, uLight.xy), 0.5, 1.5);
      col = tex * lit;
      // the crack: red light from inside her where it has run (the red the world is built in next), a line of it and a
      // glow either side, and its lip, on the side the light comes from, catching the light (2026-12-21, Luka: "try
      // adding red in that cracks cause next we starting building new universe")
      const vec3 RED = vec3(1.0, 0.07, 0.035);
      float line = (1.0 - smoothstep(0.3, 0.85, px)) * cracked * (1.0 - vApart);
      float halo = exp(-px / 1.4) * cracked * (1.0 - 0.6 * vApart);
      vec2 en = length(vEn) > 1e-4 ? normalize(vEn) : vec2(0.0);
      float lip = (smoothstep(0.65, 1.0, px) - smoothstep(1.15, 1.9, px)) * cracked * max(dot(en, normalize(uLight.xy)), 0.0) * (1.0 - vApart);
      col *= (1.0 - 0.85 * line) * (1.0 - 0.15 * halo);
      // (softer on her black dress, where any light shows: there the cracks a fine red web, on her skin a red line)
      col += RED * (line * 0.95 + halo * 0.24) * (0.45 + 0.55 * vS1.w) + vec3(0.96) * lip * 0.15 * (0.3 + 0.7 * vS1.w);
      // its running end: a spark as it passes, white-hot to red
      col += mix(RED, vec3(1.0, 0.9, 0.85), 0.55) * exp(-max(since, 0.0) * 600.0) * cracked * (1.0 - smoothstep(0.0, 2.0, px)) * 1.1;
      col += vec3(0.97) * (spec * vSettle + env * vSettle);
      // its rim once it is away: the glaze's edge, lit red from inside
      col += mix(vec3(0.9), RED, 0.6) * (1.0 - smoothstep(0.5, 1.8, px)) * vApart * 0.45;
      col *= glow;
    } else if (vFace < 1.5) {
      // a side: the porcelain itself, white where it broke
      float l = max(dot(vN, normalize(uLight + vec3(0.0, 0.0, 0.6))), 0.0);
      col = (vec3(0.9, 0.89, 0.87) * (0.25 + 0.75 * vS1.w) * (0.1 + 0.8 * l) + vec3(0.9) * spec * 0.5 + vec3(1.0, 0.012, 0.006) * (0.04 + 0.16 * uInner)) * glow;
    } else {
      // its back: the inside of the shell, dark, lit red from inside her
      col = (vec3(0.03) + vec3(1.0, 0.07, 0.035) * 0.08 * uInner + vec3(0.85) * (spec * 0.35 + env * 0.4)) * glow;
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // (what of the piece is her, the rest of it nothing; where she is faint, the dark behind keeps her picture: BG_FS.
    // Going, it goes clear, not dark: the door's world is already coming up behind the last of her)
    gl_FragColor = vec4(gl_FragColor.rgb * smoothstep(0.0, 0.08, her) * vFade * uOut, her * vFade * uOut);
  }`;
// the dark behind her: the picture where she is not; where she is, the dark inside her, until a piece of her moves
const BG_VS = /* glsl */`
  uniform float uScale; uniform vec2 uCenter; varying vec2 vUv, vRest;
  void main() { vUv = uv; vRest = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * uScale + uCenter, 0.0, 1.0); }`;
const BG_FS = /* glsl */`
  uniform sampler2D uMap, uMask; uniform float uOut, uInner, uFar; uniform vec2 uAim; varying vec2 vUv, vRest;
  void main() {
    float her = texture2D(uMask, vUv).r, c = smoothstep(0.0, 0.08, her);
    gl_FragColor = vec4(texture2D(uMap, vUv).rgb, 1.0);
    #include <colorspace_fragment>
    // (inside her, seen through the cracks as they open: red light, strongest where the camera goes in, dying as it goes)
    vec3 inner = vec3(0.62, 0.035, 0.02) * uInner * (0.08 + 0.55 * exp(-length(vRest - uAim) / (0.3 * uFar)));
    // (her place itself clear: what is beyond her, the door's world, shows through her cracks as they open, and the
    // picture round her clears too as the camera arrives, the door's line of light coming up as she goes)
    gl_FragColor = vec4(gl_FragColor.rgb * (1.0 - c) * uOut + c * inner, (1.0 - c) * uOut);
  }`;
// the key and its chain: whole, in front of her, until they let go and fall, turning about where the chain hangs
const KEY_VS = /* glsl */`
  uniform float uTime, uScale, uNear0, uNear1; uniform vec2 uCenter, uHang;
  attribute vec3 aP; varying vec2 vUv; varying float vFade, vGo;
  ${TURN}
  void main() {
    float u = max(0.0, uTime - ${KEY_T.toFixed(3)});
    vec3 p = aP;
    if (u > 0.0) {
      vec3 q = p - vec3(uHang, 0.0);
      mat3 R = turn(normalize(vec3(0.5, 0.15, 1.0)), 2.0 * u + 16.0 * u * u);
      p = vec3(uHang, 0.0) + R * q + vec3(60.0 * u, -(1800.0 * u + 0.5 * 48000.0 * u * u), 2400.0 * u * u);
    }
    vec4 mv = modelViewMatrix * vec4(p.xy * uScale + uCenter, p.z * uScale, 1.0);
    gl_Position = projectionMatrix * mv;
    vUv = uv; vGo = u;
    vFade = smoothstep(uNear0, uNear1, -mv.z);
  }`;
const KEY_FS = /* glsl */`
  uniform sampler2D uMap, uMask; uniform float uOut; varying vec2 vUv; varying float vFade, vGo;
  void main() {
    float k = texture2D(uMask, vUv).g * vFade;
    gl_FragColor = vec4(texture2D(uMap, vUv).rgb * exp(-vGo * 2.5), 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * k * uOut, k * uOut);
  }`;
// porcelain dust: specks off the cracks as they run, and out of the crack the camera goes into
const DUST_VS = /* glsl */`
  attribute vec4 aO;      // where it starts (frame pixels, y up, from the middle), when, how long it lasts
  attribute vec4 aV;      // its way (x, y: frame pixels a second), towards us, its size (pixels)
  uniform float uTime, uScale, uPx; uniform vec2 uCenter;
  varying float vA, vSeed;
  void main() {
    float u = uTime - aO.z;
    if (u < 0.0 || u > aO.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; return; }
    vec3 p = vec3(aO.xy + aV.xy * u + vec2(0.0, -1400.0 * u * u), aV.z * u);
    vec4 mv = modelViewMatrix * vec4(p.xy * uScale + uCenter, p.z * uScale, 1.0);
    gl_Position = projectionMatrix * mv;
    float life = u / aO.w;
    vA = (1.0 - life) * smoothstep(0.0, 0.08, life);
    gl_PointSize = aV.w * uPx * clamp(1500.0 / max(-mv.z, 1.0), 0.6, 4.0) * 0.6;
    vSeed = fract(aO.x * 0.137 + aO.y * 0.071);
  }`;
const DUST_FS = /* glsl */`
  uniform float uTime, uOut; varying float vA, vSeed;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float r2 = dot(q, q), tw = 0.6 + 0.4 * sin(uTime * 120.0 + vSeed * 50.0);
    vec3 c = vSeed < 0.5 ? vec3(1.0, 0.12, 0.06) * 1.3 : vec3(0.95, 0.94, 0.92);   // (half of it red embers)
    gl_FragColor = vec4(c * exp(-r2 * 26.0) * vA * tw * 0.85 * uOut, 1.0);
  }`;

// (a picture, or nothing if it fails or is not there within four seconds: she then breaks whole, the key with her)
const load = (src) => new Promise((res) => {
  const im = new Image();
  const late = setTimeout(() => res(null), 4000);
  im.decoding = 'async';
  im.onload = () => { clearTimeout(late); res(im); };
  im.onerror = () => { clearTimeout(late); res(null); };
  im.src = src;
});

/**
 * Makes her ready to break (at the key's rest, while nothing is asked of the page): the picture with its 18+, her
 * outline and her cracks, the shaders built and the pictures on the graphics card. img: the key's last frame on the
 * page; age: its 18+; box: the door's canvas on the screen.
 */
export async function prepare(renderer, { img, age }) {
  if (!img.complete || !img.naturalWidth) await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight, upright = H > W, cut = CUT[upright ? 'p' : 'w'];
  // her outline and the key's (tools/key/crack.py), and her face under the key; fetched alongside each other
  const base = (img.currentSrc || img.src).replace(/key-last-(w|p)\.webp.*$/, '');
  const c = upright ? 'p' : 'w', v = '?v=20261221';
  const [maskImg, underImg] = await Promise.all([load(`${base}key-crack-${c}.png${v}`), load(`${base}key-crack-under-${c}.webp${v}`)]);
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
  // her, read back at half size (red), for the cracks; without the file, all of the picture is her and the key stays
  let mw = 1, mh = 1, mdat = new Uint8ClampedArray([255, 0, 0, 255]);
  const maskCanvas = document.createElement('canvas');
  if (maskImg) {
    mw = maskImg.naturalWidth; mh = maskImg.naturalHeight;
    maskCanvas.width = mw; maskCanvas.height = mh;
    const mg = maskCanvas.getContext('2d', { willReadFrequently: true });
    mg.drawImage(maskImg, 0, 0);
    mdat = mg.getImageData(0, 0, mw, mh).data;
  } else { maskCanvas.width = maskCanvas.height = 1; const mg = maskCanvas.getContext('2d'); mg.fillStyle = '#f00'; mg.fillRect(0, 0, 1, 1); }
  const her = (x, y) => mdat[(clamp(Math.floor((y / H) * mh), 0, mh - 1) * mw + clamp(Math.floor((x / W) * mw), 0, mw - 1)) * 4] / 255;
  // how bright the picture is round each piece (a small copy, read back)
  const sw = 96, sh = Math.round((sw * H) / W), small = document.createElement('canvas');
  small.width = sw; small.height = sh;
  const sg = small.getContext('2d', { willReadFrequently: true });
  sg.drawImage(pic, 0, 0, sw, sh);
  const spx = sg.getImageData(0, 0, sw, sh).data;
  const bright = (x, y) => {
    const o = (clamp(Math.round((y / H) * sh), 0, sh - 1) * sw + clamp(Math.round((x / W) * sw), 0, sw - 1)) * 4;
    return (0.299 * spx[o] + 0.587 * spx[o + 1] + 0.114 * spx[o + 2]) / 255;
  };

  const rand = rng(upright ? 20261223 : 20261222);
  // the strain: from a few places spread over her (none at the key's ring, where she was pressed: no one point of
  // force), each from its own moment, reaching all of her within STRESS
  // (her face and her bare shoulders first, where it shows: two of them on her lit skin, starting soonest)
  const L = Math.max(W, H), starts = [];
  for (let tries = 0; starts.length < (upright ? 6 : 7) && tries < 8000; tries++) {
    const x = rand() * W, y = rand() * H, skin = bright(x, y) > 0.42;
    if (starts.length < 2 && !skin && tries < 4000) continue;
    if (her(x, y) < 0.85 || Math.hypot(x - cut.ring[0], y - cut.ring[1]) < 0.2 * L || starts.some((o) => Math.hypot(o[0] - x, o[1] - y) < 0.2 * L)) continue;
    starts.push([x, y, CRACK_SPREAD * rand() * (skin ? 0.35 : 1)]);
  }
  if (!starts.length) starts.push([W / 2, H / 2, 0]);
  const strain = (x, y) => { let t = Infinity; for (const o of starts) t = Math.min(t, o[2] + Math.hypot(x - o[0], y - o[1]) / (L / STRESS)); return CRACK + t; };
  const S = W / (upright ? 8.5 : 15);
  const { pieces, cracks } = craze(W, H, her, S, rand, strain);
  const vCrack = L / RUN;
  const pass = timing(cracks, vCrack, rand, strain);
  // the crack the camera goes into: the corner of the cracks nearest the point on her chin
  let aim = cut.aim, best = Infinity;
  for (const P of pieces) for (const p of P.v) {
    const d = Math.hypot(p[0] - cut.aim[0], p[1] - cut.aim[1]);
    if (d < best && her(p[0], p[1]) > 0.7) { best = d; aim = p; }
  }
  const far = Math.hypot(W, H) / 2;
  const wobble = wobbler();

  // the pieces, one buffer: per piece its face (a fan from its middle, a triangle to each edge: each edge its own crack),
  // its sides and its back
  const pos = [], uv = [], aP = [], aC = [], aF = [], aS0 = [], aS1 = [], aT = [], aD = [], aR = [];
  const pieceData = [];
  let vtx = 0;
  const index = [];
  const dust = [];
  for (const P of pieces) {
    const poly = P.v, n = poly.length;
    // (her, here at all? a piece of the dark alone is left out: the dark behind keeps it)
    let cx = 0, cy = 0, area = 0, most = 0;
    for (let j = 0; j < n; j++) { const p = poly[j], q = poly[(j + 1) % n]; cx += p[0]; cy += p[1]; area += p[0] * q[1] - q[0] * p[1]; }
    cx /= n; cy /= n; area = Math.abs(area) / 2;
    most = P.her > 0.02 ? 1 : 0;
    if (!most) {
      // (looked at closely: a sliver of her edge in it keeps it, or she would have a hole there)
      let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
      for (const p of poly) { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
      for (let y = by0; y <= by1 && most < 0.02; y += 3) for (let x = bx0; x <= bx1 && most < 0.02; x += 3) {
        let inside = true;
        for (let i = 0; i < n && inside; i++) { const p = poly[i], q = poly[(i + 1) % n]; if (cross(q[0] - p[0], q[1] - p[1], x - p[0], y - p[1]) < -2) inside = false; }
        if (inside) most = Math.max(most, her(x, y));
      }
    }
    if (most < 0.02 || area < 6) continue;
    // when each corner of each edge cracked; the piece free once all its cracks have run round it
    const ct = [];
    let free = 0;
    for (let j = 0; j < n; j++) {
      const c = P.e[j];
      if (c < 0) { ct.push([1e3, 1e3]); continue; }
      const ta = pass(c, poly[j]), tb = pass(c, poly[(j + 1) % n]);
      ct.push([ta, tb]);
      free = Math.max(free, ta, tb);
    }
    if (!free) free = CRACK + RUN;
    const lum = clamp(bright(cx, cy) * 1.6);
    const size = Math.sqrt(area);
    const seed = rand();
    const dAim = Math.hypot(cx - aim[0], cy - aim[1]);
    // a few small pieces of her drop out as they crack free (not by the camera's crack: the dive opens that)
    const chip = P.her > 0.6 && size < S * 0.85 && dAim > S * 2 && rand() < 0.25 ? free + 0.01 + 0.04 * rand() : 1e3;
    let ax = rand() - 0.5, ay = rand() - 0.5, az = (rand() - 0.5) * 0.4;
    const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    const out = 900 + 1700 * rand(), toward = rand() < 0.8 ? 500 + 2100 * rand() : -(300 + 700 * rand());
    const spin = (2.5 + 6 * rand()) * clamp(Math.sqrt(S / size), 0.6, 1.6) * (rand() < 0.5 ? -1 : 1);
    const tilt = 0.02 + 0.04 * rand(), tiltWay = rand() * 6.2832, fall = 250 + 650 * rand(), pop = -25 + 75 * rand();
    const C = [cx - W / 2, H / 2 - cy, 0];
    const start = index.length;
    const push = (x, y, z, face, nx, ny, s0 = NO, s1 = NO) => {
      pos.push(x - cx, cy - y, z);
      uv.push(x / W, 1 - y / H);
      aP.push(x - W / 2, H / 2 - y, 0);
      aC.push(...C);
      aF.push(face, pop, nx, ny);
      aS0.push(...s0); aS1.push(...s1);
      aT.push(free, chip, seed, tilt);
      aD.push(out, toward, fall, spin);
      aR.push(ax, ay, az, tiltWay);
      return vtx++;
    };
    // (outward, y up: the rim runs clockwise on the screen)
    const nOut = (p, q) => { let fx = q[1] - p[1], fy = q[0] - p[0]; const fl = Math.hypot(fx, fy) || 1; return [fx / fl, fy / fl]; };
    // its rim in short lengths: each with when its crack reached its two ends (the frame's own edge never cracks)
    const segs = [];
    for (let j = 0; j < n; j++) {
      const p = poly[j], q = poly[(j + 1) % n], isC = P.e[j] >= 0 ? 1 : 0, [ta, tb] = ct[j];
      const pts = isC ? wobble(p, q) : [];
      let prev = { x: p[0], y: p[1], t: 0 };
      for (const o of [...pts, { x: q[0], y: q[1], t: 1 }]) {
        segs.push({ a: [prev.x, prev.y], b: [o.x, o.y], ta: ta + (tb - ta) * prev.t, tb: ta + (tb - ta) * o.t, c: isC });
        prev = o;
      }
    }
    // the face: a fan from its middle, its corners shared (so that it is drawn whole, without a hairline between its
    // triangles); each triangle's last corner, the start of its length of rim, says where that length runs and when
    // its crack passed it
    const rest = (q) => [q[0] - W / 2, H / 2 - q[1]];
    const mid = push(cx, cy, 0, 0, 0, 0);
    const rim = segs.map((g) => { const [fx, fy] = nOut(g.a, g.b); return push(g.a[0], g.a[1], 0, 0, fx, fy, [...rest(g.a), ...rest(g.b)], [g.ta, g.tb, g.c, lum]); });
    for (let k = 0; k < rim.length; k++) index.push(mid, rim[(k + 1) % rim.length], rim[k]);
    const bmid = push(cx, cy, -1, 2, 0, 0);
    const brim = segs.map((g) => push(g.a[0], g.a[1], -1, 2, 0, 0));
    for (let i = 0; i < brim.length; i++) index.push(bmid, brim[i], brim[(i + 1) % brim.length]);
    for (const g of segs) {
      const [fx, fy] = nOut(g.a, g.b);
      const sl = [1e3, 1e3, 0, lum];                   // (its sides know how light the picture is round it)
      const a = push(g.a[0], g.a[1], 0, 1, fx, fy, NO, sl), b = push(g.b[0], g.b[1], 0, 1, fx, fy, NO, sl);
      const c = push(g.b[0], g.b[1], -1, 1, fx, fy, NO, sl), d = push(g.a[0], g.a[1], -1, 1, fx, fy, NO, sl);
      index.push(a, b, c, a, c, d);
    }
    pieceData.push({ start, count: index.length - start, free, chip, seed, dAim, toward, pop, k: 1.7 + (0.6 - 1.7) * clamp(dAim / far) });
    // (a chip throws porcelain dust as it pops out)
    if (chip < 1e3) for (let i = 0; i < 9; i++) {
      const a = rand() * 6.2832, sp = 80 + 420 * rand();
      dust.push([cx - W / 2, H / 2 - cy, chip + 0.01 * rand(), 0.12 + 0.2 * rand(), Math.cos(a) * sp, Math.sin(a) * sp + 150, 200 + 900 * rand(), 1.4 + 2.4 * Math.pow(rand(), 2)]);
    }
  }
  // porcelain dust off the cracks as they run (on her, where she is light enough to show it)
  for (let tries = 0, made = 0; tries < 4000 && made < (upright ? 170 : 240); tries++) {
    const ci = Math.floor(rand() * cracks.length), c = cracks[ci];
    if (!c) continue;
    const f = rand(), x = c.a[0] + (c.b[0] - c.a[0]) * f, y = c.a[1] + (c.b[1] - c.a[1]) * f;
    if (her(x, y) < 0.7) continue;
    const t = pass(ci, [x, y]);
    const a = rand() * 6.2832, sp = 30 + 160 * rand();
    dust.push([x - W / 2, H / 2 - y, t + 0.004, 0.12 + 0.25 * rand(), Math.cos(a) * sp, Math.sin(a) * sp + 60, (rand() - 0.3) * 500, 1.2 + 2.4 * Math.pow(rand(), 2)]);
    made++;
  }
  // and out of the crack the camera goes into, as its pieces part
  for (let i = 0; i < (upright ? 160 : 220); i++) {
    const a = rand() * 6.2832, r = Math.pow(rand(), 0.7) * S * 2.4, x = aim[0] + Math.cos(a) * r, y = aim[1] + Math.sin(a) * r;
    const sp = 400 + 1800 * rand();
    dust.push([x - W / 2, H / 2 - y, DIVE + r / DIVE_V + 0.01 * rand(), 0.15 + 0.3 * rand(), Math.cos(a) * sp, -Math.sin(a) * sp, 400 + 2200 * rand(), 1.6 + 3.2 * Math.pow(rand(), 2)]);
  }

  const geo = new THREE.BufferGeometry();
  const f32 = (a, n) => new THREE.Float32BufferAttribute(a, n);
  geo.setAttribute('position', f32(pos, 3)); geo.setAttribute('uv', f32(uv, 2));
  geo.setAttribute('aP', f32(aP, 3)); geo.setAttribute('aC', f32(aC, 3)); geo.setAttribute('aF', f32(aF, 4));
  geo.setAttribute('aS0', f32(aS0, 4)); geo.setAttribute('aS1', f32(aS1, 4)); geo.setAttribute('aT', f32(aT, 4)); geo.setAttribute('aD', f32(aD, 4)); geo.setAttribute('aR', f32(aR, 4));
  const idx = vtx > 65535 ? new Uint32Array(index) : new Uint16Array(index);
  const order = new idx.constructor(idx.length);
  order.set(idx);
  geo.setIndex(new THREE.BufferAttribute(order, 1).setUsage(THREE.DynamicDrawUsage));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);       // (never culled: it moves on the card)

  const tex = new THREE.CanvasTexture(pic);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const mtex = new THREE.CanvasTexture(maskCanvas);
  mtex.colorSpace = THREE.NoColorSpace; mtex.generateMipmaps = false; mtex.minFilter = THREE.LinearFilter;
  const utex = new THREE.Texture(underImg || maskCanvas);
  utex.needsUpdate = true; utex.colorSpace = THREE.SRGBColorSpace; utex.generateMipmaps = false; utex.minFilter = THREE.LinearFilter;
  const ur = cut.under;
  // (the key falls, and her face under it shows, only with both pictures: else the key stays part of her)
  const both = !!maskImg && !!underImg;
  const uRect = both ? new THREE.Vector4(ur[0] / W, 1 - (ur[1] + ur[3]) / H, ur[2] / W, ur[3] / H) : new THREE.Vector4(2, 2, 1, 1);
  const common = { uTime: { value: 0 }, uScale: { value: 1 }, uCenter: { value: new THREE.Vector2() }, uNear0: { value: 10 }, uNear1: { value: 60 }, uOut: { value: 1 }, uInner: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...common, uThick: { value: Math.max(W, H) * 0.004 }, uDist: { value: 1 }, uFar: { value: far },
      uAim: { value: new THREE.Vector2(aim[0] - W / 2, H / 2 - aim[1]) },
      uMap: { value: tex }, uMask: { value: mtex }, uUnder: { value: utex }, uRect: { value: uRect }, uSwap: { value: 0 },
      uLight: { value: new THREE.Vector3(-0.35, 0.55, 0.76).normalize() }, uLamp: { value: new THREE.Vector3() },
      uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1 },
    },
    vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.FrontSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 1;
  // the dark behind her: the whole picture, her place in it black
  const bgGeo = new THREE.PlaneGeometry(W, H);
  const bgMat = new THREE.ShaderMaterial({
    uniforms: { uScale: common.uScale, uCenter: common.uCenter, uOut: common.uOut, uInner: common.uInner, uFar: mat.uniforms.uFar, uAim: mat.uniforms.uAim, uMap: { value: tex }, uMask: { value: mtex } },
    vertexShader: BG_VS, fragmentShader: BG_FS, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const bg = new THREE.Mesh(bgGeo, bgMat);
  bg.frustumCulled = false; bg.renderOrder = 0;
  // the key and chain: the box of them (her face under it), in front
  const kg = new THREE.BufferGeometry();
  const kx = [ur[0], ur[0] + ur[2]], ky = [ur[1], ur[1] + ur[3]];
  const kP = [], kU = [];
  for (const [x, y] of [[kx[0], ky[1]], [kx[1], ky[1]], [kx[1], ky[0]], [kx[0], ky[0]]]) { kP.push(x - W / 2, H / 2 - y, 0); kU.push(x / W, 1 - y / H); }
  kg.setAttribute('position', f32(kP, 3)); kg.setAttribute('aP', f32(kP, 3)); kg.setAttribute('uv', f32(kU, 2));
  kg.setIndex([0, 1, 2, 0, 2, 3]);
  kg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
  const keyMat = new THREE.ShaderMaterial({
    uniforms: { ...common, uTime: common.uTime, uScale: common.uScale, uCenter: common.uCenter, uNear0: common.uNear0, uNear1: common.uNear1,
      uHang: { value: new THREE.Vector2(cut.hang[0] - W / 2, H / 2 - cut.hang[1]) }, uMap: { value: tex }, uMask: { value: mtex } },
    vertexShader: KEY_VS, fragmentShader: KEY_FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const key = new THREE.Mesh(kg, keyMat);
  key.frustumCulled = false; key.renderOrder = 2; key.visible = both;
  // the dust
  const nd = dust.length, dO = new Float32Array(nd * 4), dV = new Float32Array(nd * 4);
  dust.forEach((d, i) => { dO.set(d.slice(0, 4), i * 4); dV.set(d.slice(4, 8), i * 4); });
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(nd * 3), 3));
  dgeo.setAttribute('aO', new THREE.Float32BufferAttribute(dO, 4)); dgeo.setAttribute('aV', new THREE.Float32BufferAttribute(dV, 4));
  dgeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
  const dmat = new THREE.ShaderMaterial({
    uniforms: { uTime: common.uTime, uScale: common.uScale, uCenter: common.uCenter, uOut: common.uOut, uPx: { value: 1 } },
    vertexShader: DUST_VS, fragmentShader: DUST_FS, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(dgeo, dmat);
  motes.frustumCulled = false; motes.renderOrder = 3;
  const scene = new THREE.Scene();
  scene.add(bg, mesh, key, motes);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1e6);
  // (built now, where the graphics driver can work on them unhurried, and the pictures put on the card)
  renderer.initTexture(tex); renderer.initTexture(mtex); renderer.initTexture(utex);
  try { await renderer.compileAsync(scene, camera); } catch { renderer.compile(scene, camera); }

  let saved = null, d = 1;
  const aimAt = new THREE.Vector2();
  const depthOf = new Float32Array(pieceData.length);
  const sorted = pieceData.map((_, i) => i);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  return {
    /** (nothing is left to draw after this many seconds) */
    end: END * STRETCH,
    /** Ready for the first frame: the key's last frame exactly as the page shows it (box: the door's canvas on the
     *  screen; shown: the picture's own box there, the key's picture). The renderer as sharp as the page draws it. */
    start(box, shown) {
      saved = { pr: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()) };
      // (on a phone twice its pixels, not three times: as sharp to the eye on a picture that is breaking, and the canvas
      // has less than half the pixels to fill while the door is drawn under the pieces. 2026-12-21)
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Math.min(innerWidth, innerHeight) < 600 ? 2 : 3));
      renderer.setSize(box.width, box.height, false);
      dmat.uniforms.uPx.value = mat.uniforms.uPx.value = renderer.getPixelRatio();
      renderer.getDrawingBufferSize(mat.uniforms.uRes.value);
      // the picture as the page draws it: covering its box, centred (gate.css .gk-rest img)
      const cw = W * Math.max(shown.width / W, shown.height / H);
      const cx = shown.left + shown.width / 2, cy = shown.top + shown.height / 2;
      camera.aspect = box.width / box.height;
      d = box.height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
      camera.fov = FOV; camera.near = d * 0.01; camera.far = d * 9; camera.position.set(0, 0, d); camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      const s = cw / W;
      common.uScale.value = s;
      common.uCenter.value.set(cx - (box.left + box.width / 2), (box.top + box.height / 2) - cy);
      // (the crack the camera goes into, on the canvas: it drifts there as it comes in)
      aimAt.set(common.uCenter.value.x + mat.uniforms.uAim.value.x * s, common.uCenter.value.y + mat.uniforms.uAim.value.y * s);
      // (a piece coming at us fades as it nears the lens, gone before it would fill the screen)
      common.uNear0.value = d * 0.05; common.uNear1.value = d * 0.4;
    },
    /** One frame, bt seconds after the press, over the door's (drawn just before, on the same canvas); k: how far the
     *  camera has come towards the picture's plane (1 there, on beyond it), on the door's own way (scene.js, flight). */
    frame(bt, k) {
      const u = mat.uniforms, t = bt / STRETCH;
      common.uTime.value = t;
      // (all of her gone as the camera arrives, the door's world beyond her)
      common.uOut.value = 1 - sstep(PASS - 0.06, PASS + 0.01, t);
      // (the red inside her: up as the cracks open, dying as the camera arrives and the door's own red line comes up)
      common.uInner.value = sstep(0.06, OPEN + 0.04, t) * (1 - sstep(DIVE + 0.05, PASS, t));
      u.uSwap.value = t >= KEY_T ? 1 : 0;
      // (the page's scrollbar strip given back in the thick of it, as she bursts round the camera: AgeGate.astro)
      if (t > DIVE + 0.08 && this.gone) { const f = this.gone; this.gone = null; f(); }
      // the first cracks: a jolt through her, the camera knocked in a step, dying away fast
      const b = t - CRACK, e = b > 0 ? Math.exp(-b * 22) : 0;
      const punch = b > 0 ? 0.03 * (1 - Math.exp(-b * 45)) * Math.exp(-b * 6) : 0;
      // the camera: in towards her plane on the door's way, quickening, drifting onto the crack it goes into and
      // turning a little as it goes in
      const z = d * (1 - k) - d * punch, sw = sstep(0.04, 0.85, k);
      camera.position.set(aimAt.x * sw + Math.sin(b * 83) * 4 * e, aimAt.y * sw + Math.cos(b * 71) * 3 * e, z);
      camera.rotation.z = -0.055 * sstep(DIVE - 0.05, PASS, t);
      u.uDist.value = Math.max(z, d * 0.05);
      // (the lamp coming round slowly as they fall, so the glints run across the pieces)
      const la = 2.3 + t * 6;
      u.uLight.value.set(Math.cos(la) * 0.5, 0.3 + Math.sin(la) * 0.45, 0.78).normalize();
      // (high above the frame, coming round: only a piece turned up to it glints, never a stretch of her at once)
      u.uLamp.value.set(Math.cos(la * 0.8) * 1.4 * d, (1.55 + 0.25 * Math.sin(la * 0.8)) * d, -0.1 * d);
      // the order to draw them in: the farthest first
      const s = common.uScale.value;
      for (let i = 0; i < pieceData.length; i++) {
        const p = pieceData[i];
        const freed = t >= p.free ? 1 : 0, open = sstep(OPEN, OPEN + 0.12, t) * freed;
        const c = Math.max(0, t - p.chip), w = Math.max(0, t - (DIVE + p.dAim / DIVE_V + p.seed * 0.012));
        depthOf[i] = z - (p.pop * freed - 40 * open * (0.35 + p.seed) + (p.toward > 0 ? 800 : -1300) * c + p.toward * p.k * w * (1 + 2.4 * w)) * s;
      }
      sorted.sort((a, c) => depthOf[c] - depthOf[a]);
      let o = 0;
      for (const i of sorted) { const p = pieceData[i]; order.set(idx.subarray(p.start, p.start + p.count), o); o += p.count; }
      geo.index.needsUpdate = true;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = auto;
    },
    /** (called once, as she bursts round the camera: AgeGate.astro gives the page its scrollbar's strip back then) */
    gone: null,
    /** The renderer given back to the door as it was, and her pieces let go of. */
    dispose() {
      if (saved) {
        renderer.setPixelRatio(saved.pr);
        renderer.setSize(saved.size.x, saved.size.y, false);
        saved = null;
      }
      geo.dispose(); mat.dispose(); tex.dispose(); mtex.dispose(); utex.dispose(); bgGeo.dispose(); bgMat.dispose();
      kg.dispose(); keyMat.dispose(); dgeo.dispose(); dmat.dispose();
      pic.width = pic.height = 0; maskCanvas.width = maskCanvas.height = 0;
      const f = this.gone; this.gone = null; f?.();
    },
  };
}
