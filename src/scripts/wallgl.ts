// THE WALL drawn as one picture (2026-12-10, the phone speed audit). styles/wall.css lays the wall as five layers:
// the stone, the lamp with its mask, the lattice the lamp lights, the room's shade and its glow, two of them blended
// with what lies under them (overlay) on every frame. Scrolling a phone's home page, they were half the frames that
// came late: 35% late with them, 17% with the wall as one still layer, 14% with no wall at all (Chrome as a mid-range
// phone). Here the wall is worked out in one pass of the graphics card, pixel by pixel, into one canvas: one layer,
// drawn again only as the page moves (components/Wall.astro).
// LIT HERE since 2026-12-14 (Gio: the wall is "too much, it fucks up the contrast ... dividers are not visible ...
// just have it 1 viewport fixed, no scroll all the time, make it darker, but have light / shadow effect on scroll so
// it's not too static"). The stone stands still behind the page now, and darker; what moves is the light. The lamp
// hangs above the screen and swings from side to side as the page scrolls, and the stone's own relief
// (tools/wall/stone.mjs: relief.avif, and the swells under it, relief-lo.avif) is lit by it here, at each of the
// screen's pixels, with the very sums the stone's lit pictures are made with: a face of the grain turned to the lamp
// catches it, a face turned away goes black, and as the lamp swings the lit faces and the shadows turn with it. Nearer
// the lamp the light is stronger: it gathers at the top of the screen and follows the lamp across.
// The CSS wall stays: the same stone lit once, from where the lamp hangs on a page's first screen. It is what shows
// until this one has drawn its first frame (and this one comes up over it), and what comes back where WebGL2 or
// off-thread decoding isn't there, the graphics card is a software one, the context is lost, or less motion is asked
// for (then the wall stands still and costs nothing). ?wall=css in the address keeps the CSS wall.

import { hardwareGL } from './gpu';
import { bitmapsOk } from './bitmap';
import { glows, GRID, SLOTS, NEAR, ZW } from './lights';

export type GlWall = {
  /** Draw the wall with the stone slid up by `wy` (CSS px; 0 since 2026-12-14: it stands) and the lamp swung by
   *  `lamp` (degrees from straight down, to the left for more than 0, as the CSS lamp turns); the page scrolled to
   *  `at` (where the pictures that light it are: scripts/lights.ts). */
  draw(wy: number, lamp: number, at: number): void;
  /** After the window has changed: false if the wall must be made again (its pictures no longer fit). */
  resize(): boolean;
  dispose(): void;
};

/** stone.mjs's ENC and ENC_LO: the relief is stored as 128 + ENC × height, one byte a point; the swells under it, at a
 *  quarter of its size, as 128 + ENC_LO × height. */
const ENC = 9, ENC_LO = 3;

// How the stone is lit (stone.mjs, render(): the same names, the same sums). LEVEL is how much light there is
// (stone.mjs lights its pictures at the same level, so the CSS wall and this one are the same wall on a page's first
// screen); the relief catches it by STRENGTH, and GAMMA sets how sharply its lit faces stand out of the dark; SAND is
// the grain finer than the photograph, at the screen's own pixel; BODY the stone's own near black and TONE how much
// its height shows in it; KNEE and SLOPE keep the brightest points from glittering. CAST: how much the club's lily,
// pressed into the stone, shows.
// The lamp (below): CORD its cord, in screen widths; RISE how far above the screen's top edge it hangs when it hangs
// straight, in screen heights; FALL how far its light carries, in screen heights (where it is nearer than that, the
// light grows fast). SWELL: how much of the broad swells' height is lit (their relief-lo.avif is baked at its own).
const LIT = { level: 0.3, strength: 0.72, gamma: 2.8, sand: 0.4, body: 8, tone: 0.3, knee: 30, slope: 0.28, cast: 0.05, cord: 1, rise: 0.1, fall: 0.4, swell: 1 };
// The pictures' light (2026-12-14, data/variants.ts 'pics', settled on A, light, 2026-12-15; scripts/lights.ts), in three looks, each lit
// through the stone's own sums, as the lamp's light is (a face of the grain turned to the light catches it, the stone's
// high points paler): light on the stone, never a haze laid over it (the first A's, Gio: "still shitty but just a bit
// better"). For each: GAIN how much, CAP how soon it flattens off (the stone round a big bright photograph not that much
// lighter than round a small dark one); STRENGTH and GAMMA how the relief catches it (as LIT's); GRAIN how much of the
// fine grain shows in it beside the broad swells; FLAT how much of it lies on the stone whatever the relief.
//   light (A, chosen; Gio: "lets try option A - but make it 10x better... do it on every image... make everything
//     click"): its GAIN and CAP here only keep the brightest of the grain's faces from burning out; how much a
//     picture's colours give, and how soon that flattens off, are LGAIN and LCAP, taken before its light spreads, so
//     that a bright picture's light falls away over the stone as soon as a dim one's (flattened after, the tail of a
//     bright one's was raised to near its edge's: a broad tint, a rust or maroon wall). Each picture lights the stone
//     round it in its own colours, as a lit panel standing off the wall would,
//     each part of its edge in the colours of the picture near that part (scripts/pictures.ts: ZONES along each side,
//     read a little way into the picture, its bright parts there giving the most): red velvet at its foot, red light on
//     the stone under it. Its light in two parts: RIM, close round its edge, falling away within RIMR of its shorter
//     side (never under RIMMIN px, nor over four times that), in the colours of the edge right there; and WASH, wide and
//     soft, out to about WASHR of its shorter side (WASHMAX px at most: a big picture's light carries no further than a
//     print's) and fading as a power FALL of the distance, its colour taking FAR of
//     the whole picture's further off (from further off, more of its face is seen); a room's wash carries ROOMR of its
//     height. SAT: its colours a little fuller than the picture's own; GREY: how much of a grey light is kept (a colour's is
//     kept whole: on stone this dark, light reads as light by its colour, and grey as a paler stone). KNEE: a picture's
//     dark parts cast next to nothing (the brightness at which a part casts half its light): the light is its lamps',
//     its velvet's, its faces', never a dim brown from its dark corners, which on black stone reads as dirt. CRISP: it
//     lights the grain's tops and leaves its hollows black (the stone's tone to that power), light on the stone, never
//     a haze over it; GLINT: a white light more so, on the very tops (on stone this dark, white light over the grain
//     reads as a paler stone, coloured light as light). EMBER: a warm light grows redder as it dims (below EMBERL),
//     as a lamp's does, wholly so from a warmth of EMBERW (a face's): its tail on the stone an ember, never brown or
//     rust. SWELL: how much of the broad swells it rakes (the grain it rakes whole): a swell turned to a picture took
//     its dim light up to bright smears. The light
//     comes from the picture's face, STAND of its shorter side off the wall: at its edge from straight over the stone;
//     further off along the stone, which shows the grain most. A room as wide as the page (lights.ts kind 2) has no
//     rim: its light comes out of its fade into the stone. Gathered first, every picture's, at a coarser grid (CELL; the
//     light pass, LFS, below), then laid on the stone at each of the screen's pixels: per colour, how much and from
//     where, so that two pictures of two colours either side of a stretch of stone light its grain each from its side
//   spot (D): a narrow spot on the ceiling out in the room, aimed at each picture, as a gallery hangs one, WARM its
//     colour: its pool an oval of the picture's shape round it, SPREAD times its size and MARGIN more (a share of its
//     shorter side), lifted by LIFT of its height, its edge soft from EDGE of its radius, brighter by TOP towards its
//     top; the spot hangs RISE over the picture's top edge and OUT from the wall (shares of its height), whence the
//     stone's grain is lit, and the picture, STAND off the wall (a share of its shorter side), casts its shadow
//   inset (E): each picture is set into the stone, a chamfer cut round it down to its face: BEVEL how wide (a share of
//     its shorter side, LEAST to MOST px), SLOPE how steep (the lamp lights it as it lights the grain: the chamfer under
//     a picture turned up to it, the one over it in shadow); its own light (as A's, REACH) lights the chamfer by LIP,
//     and SPILL of it carries over the lip onto the wall; the lip's edge catches the lamp by RIM
// ?wallglow=gain:.8,reach:.3 tries other numbers for the look on show.
const LOOKS = {
  light: { lgain: 4, lcap: 4.5, gain: 1.5, cap: 2, strength: 1, gamma: 2, grain: 0.7, flat: 0, rim: 1.8, rimR: 0.03, rimMin: 6, wash: 0.5, washR: 0.2, fall: 2.2, far: 0.3, stand: 0.03, sat: 1.35, roomR: 0.4, grey: 0.22, washMax: 180, knee: 0.05, crisp: 1.8, glint: 1.2, ember: 1, emberL: 0.15, emberW: 0.45, swell: 0.3 },
  spot: { gain: 0.75, spread: 1.15, margin: 0.05, lift: 0.04, edge: 0.45, top: 0.45, rise: 1, out: 1.4, stand: 0.035, strength: 1, gamma: 2.8, grain: 0.8, flat: 0.08 },
  inset: { gain: 1, reach: 0.1, strength: 0.72, gamma: 2, grain: 0.6, flat: 0.3, bevel: 0.05, least: 10, most: 24, slope: 2.6, lip: 1, spill: 0.25, rim: 0.08, whole: 0.6 },
};
// (the spots' colour: the prints' own CSS picture lamp's, spaces.css .sp-lamp)
const WARM = [1, 0.925, 0.863] as const;
/** A's light pass: one point of the gathered light for every CELL × CELL CSS px of the screen (its light changes
 *  slowly across the stone; its rim is never narrower than RIMMIN, two such points and more). */
const CELL = 3;

// A's light pass: every picture's light at each point of a coarse grid over the screen, gathered: how much of each
// colour (oA, as L / (1 + L)), and where it comes from (oB: a direction along the wall, as long as the light comes
// along it rather than from over it, as 0.5 + half of it; the brightest picture's the most, so that the grain is raked
// from the side its main light is on. One for its three colours: each colour its own way, two pictures of two colours
// either side of a stretch of stone set the grain glittering in false colours)
const LFS = `#version 300 es
precision highp float;
uniform vec2 uLs;
uniform float uCell;
uniform int uGN;
uniform vec4 uQA[${NEAR}];
uniform vec4 uQB[${NEAR}];
uniform vec4 uGK[${NEAR}];
uniform vec3 uGT[${NEAR}];
uniform sampler2D uZ;
uniform vec4 uA;
uniform vec4 uA2;
uniform vec4 uA3;
uniform vec4 uA4;
uniform vec2 uLt;
layout(location = 0) out vec4 oA;
layout(location = 1) out vec4 oB;

// (the picture's colour, as light, at s round its edge: its side, and how far along it, clockwise from its top left
// corner: lights.ts ZW)
vec3 zone(float slot, float s) {
  vec3 z = texture(uZ, vec2(s * 0.25, (slot + 0.5) / ${SLOTS}.0)).rgb;
  return z * z;
}

// (the nearest point to p of the side from a to b, side n of the picture: kept in q, s and dd where it is nearer than
// the nearest so far; and which side of it p is, in out_: outside every side, p is off the picture)
void side(vec2 p, vec2 a, vec2 b, float n, inout vec2 q, inout float s, inout float dd, inout int out_) {
  vec2 e = b - a;
  float t = clamp(dot(p - a, e) / max(dot(e, e), 1e-6), 0.0, 1.0);
  vec2 c = a + t * e;
  vec2 w = p - c;
  float d2 = dot(w, w);
  if (d2 < dd) { dd = d2; q = c; s = n + t; }
  if (e.x * (p.y - a.y) - e.y * (p.x - a.x) < 0.0) out_ = 1;
}

// (how much of a part's light it casts: next to none from its dark parts, KNEE; by its brightest colour, so that a
// red is as bright as it looks)
vec3 emit(vec3 c) {
  float v = max(max(c.r, c.g), c.b);
  return c * (v * v / max(v * v + uA4.x * uA4.x, 1e-12));
}

// (a part's light as the stone takes it, LGAIN of it, flattening off by LCAP (the stone round a big bright photograph
// not that much lighter than round a small dark one); before it spreads, so that it falls away over the stone as soon
// as a dim one's: flattened after, a bright one's tail would be raised to near its edge's, a broad tint of the stone)
vec3 lit(vec3 c) {
  float v = max(max(c.r, c.g), c.b);
  return c * (uLt.x / (1.0 + uLt.y * uLt.x * v));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uLs.y - gl_FragCoord.y) * uCell;
  vec3 L = vec3(0.0);
  vec2 P = vec2(0.0);
  float Pw = 0.0;
  for (int i = 0; i < ${NEAR}; i++) {
    if (i >= uGN) break;
    vec4 K = uGK[i];
    if (K.x <= 0.0) continue;
    // (its corners as the page shows them: a turned picture's light comes from its edges as they are)
    vec2 c0 = uQA[i].xy, c1 = uQA[i].zw, c2 = uQB[i].xy, c3 = uQB[i].zw;
    vec2 q = c0;
    float s = 0.0, dd = 1e20;
    int out_ = 0;
    side(p, c0, c1, 0.0, q, s, dd, out_);
    side(p, c1, c2, 1.0, q, s, dd, out_);
    side(p, c2, c3, 2.0, q, s, dd, out_);
    side(p, c3, c0, 3.0, q, s, dd, out_);
    if (out_ == 0) q = p;
    vec2 dv = q - p;
    float d = length(dv);
    float m = max(1.0, min(length(c1 - c0), length(c3 - c0)));
    // the wash, wide and soft (a room's out to ROOMR of its height, as wide as the page); the rim, close round the edge (a
    // room has none)
    float wr = K.z > 1.5 ? uA3.y * m : min(uA.w * m, uA3.w);
    float W = uA.z * pow(1.0 + (d * d) / (wr * wr), -uA2.x);
    float rr = clamp(uA.y * m, uA2.w, 4.0 * uA2.w);
    float R = K.z > 1.5 ? 0.0 : uA.x * exp(-d / rr);
    if ((W + R) * K.x < 0.0004) continue;
    vec3 z = lit(emit(zone(K.y, s)));
    vec3 Li = K.x * (R * z + W * mix(z, lit(emit(uGT[i])), uA2.y * smoothstep(0.0, 2.0 * wr, d)));
    // (from the edge, out of the picture's face STAND off the wall: along the wall as far off as it is from over it)
    float zs = uA2.z * m;
    vec2 dir = dv * inversesqrt(d * d + zs * zs);
    L += Li;
    float y = dot(Li, vec3(0.2126, 0.7152, 0.0722));
    P += (y * y) * dir; Pw += y * y;
  }
  P = clamp(P / max(Pw, 1e-12), -1.0, 1.0);
  // (a warm light grows redder as it dims, as a lamp's does, EMBER: its tail on the stone an ember, never brown or rust;
  // below EMBERL it is on its way there, and wholly so from a warmth of EMBERW (a face's, a candle's). A white or a cool
  // light keeps its colour)
  float v = max(max(L.r, L.g), L.b);
  if (v > 1e-6 && L.r >= v) {
    float warm = smoothstep(0.1, uA4.w, (L.r - min(L.g, L.b)) / L.r);
    float e = mix(1.0, smoothstep(0.0, uA4.z, v), uA4.y * warm);
    L.gb *= e;
  }
  // (its colours a little fuller, SAT; and its grey kept down to GREY of it: light on stone this dark reads as light by
  // its colour, grey light on it as a paler stone)
  L = max(vec3(0.0), mix(vec3(dot(L, vec3(0.2126, 0.7152, 0.0722))), L, uA3.x));
  float hi = max(max(L.r, L.g), L.b), lo = min(min(L.r, L.g), L.b);
  L *= mix(uA3.z, 1.0, hi > 1e-6 ? (hi - lo) / hi : 0.0);
  oA = vec4(L / (1.0 + L), 1.0);
  oB = vec4(P * 0.5 + 0.5, 0.5, 1.0);
}`;

const VS = `#version 300 es
in vec2 aP;
void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uCanvas;
uniform vec2 uSize;
uniform float uWy;
uniform sampler2D uRelief;
uniform vec2 uRelTex;
uniform sampler2D uRelLo;
uniform vec2 uLoTex;
uniform vec3 uBox;
uniform vec2 uEnc;
uniform vec2 uLampP;
uniform vec2 uFall;
uniform vec4 uLit;
uniform vec4 uLit2;
uniform float uSwell;
uniform sampler2D uCast;
uniform vec4 uCastA;
uniform vec4 uCastB;
uniform int uCastAcross;
uniform float uCastK;
uniform vec4 uS1; uniform vec3 uS1t; uniform vec3 uS1a;
uniform vec3 uS2t; uniform vec3 uS2a;
uniform int uGM;
uniform int uGN;
uniform vec4 uGB[${NEAR}];
uniform vec4 uGK[${NEAR}];
uniform sampler2D uGC;
uniform vec2 uGCs;
uniform vec4 uGL;
uniform vec4 uGG;
uniform vec4 uGS;
uniform vec4 uGA;
uniform vec3 uGW;
uniform vec4 uGE;
uniform vec3 uGT[${NEAR}];
uniform float uGH;
uniform float uGQ;
uniform float uGR;
uniform int uLon;
uniform vec3 uLk;
uniform sampler2D uLA;
uniform sampler2D uLB;
uniform vec2 uLext;
out vec4 o;

float ramp(float t, vec3 ts, vec3 as) {
  if (t <= ts.x) return as.x;
  if (t <= ts.y) return mix(as.x, as.y, (t - ts.x) / (ts.y - ts.x));
  if (t <= ts.z) return mix(as.y, as.z, (t - ts.y) / (ts.z - ts.y));
  return as.z;
}
float ell(vec2 p, vec4 e) { return length((p - e.zw) / e.xy); }

// (the sand: a number for each of the screen's pixels, always the same one for the same pixel)
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float grain(vec2 q) { uvec2 u = uvec2(ivec2(floor(q)) + 32768); return float(pcg(u.x ^ pcg(u.y + 0x9E3779B9u))) * (1.0 / 4294967295.0); }

// (a picture's light at the point q of its edge: its colour there, as light (the screen's values, their light about
// their square), and WHOLE of the light of the whole of it)
vec3 edgeLight(int i, vec2 q, vec4 b) {
  vec2 e = clamp((q - b.xy) / max(b.zw - b.xy, vec2(1.0)), 0.0, 1.0);
  vec3 col = texture(uGC, vec2((uGK[i].y * ${GRID}.0 + 0.5 + e.x * ${GRID - 1}.0) / uGCs.x, (0.5 + e.y * ${GRID - 1}.0) / uGCs.y)).rgb;
  return mix(col * col, uGT[i], uGH);
}

vec4 castAt(vec2 p, vec4 L) {
  if (L.z <= 0.0) return vec4(0.0);
  vec2 q = vec2(p.x - L.x, p.y + uWy - L.y);
  if (uCastAcross == 0 && (q.x < 0.0 || q.x > L.z)) return vec4(0.0);
  return texture(uCast, q / L.zw);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  vec2 p = px * (uSize / uCanvas);
  // the relief here, and its slope (in its own points: stone.mjs measures the grain's strength so)
  vec2 uv = vec2((p.x - uBox.x) / uBox.y, (p.y + uWy) / uBox.z);
  vec2 t = 1.0 / uRelTex;
  float hc = texture(uRelief, uv).r;
  vec2 g = vec2(texture(uRelief, uv + vec2(t.x, 0.0)).r - texture(uRelief, uv - vec2(t.x, 0.0)).r,
                texture(uRelief, uv + vec2(0.0, t.y)).r - texture(uRelief, uv - vec2(0.0, t.y)).r) * (127.5 / uEnc.x);
  // (and the swells', from their own quarter-size picture, in the same points)
  vec2 tl = 1.0 / uLoTex;
  vec2 gl = vec2(texture(uRelLo, uv + vec2(tl.x, 0.0)).r - texture(uRelLo, uv - vec2(tl.x, 0.0)).r,
                 texture(uRelLo, uv + vec2(0.0, tl.y)).r - texture(uRelLo, uv - vec2(0.0, tl.y)).r) * (127.5 / uEnc.y) * (uLoTex / uRelTex) * uSwell;
  vec2 gh = g;
  g += gl;
  // E, the pictures set into the stone (scripts/lights.ts): round each a chamfer cut down into the wall to the picture's
  // face, its corners mitred. The relief is cut with it, so the lamp lights it as it lights the grain: the chamfer under
  // a picture, turned up to the lamp, catches it; the one over it goes black. (Which chamfer this is, and how far
  // across it, for the picture's own light below.)
  int chI = -1;
  float chT = 2.0;
  vec2 chN = vec2(0.0);
  if (uGM == 3) {
    vec2 ch = vec2(0.0);
    for (int i = 0; i < ${NEAR}; i++) {
      if (i >= uGN) break;
      vec4 b = uGB[i];
      vec2 o2 = max(b.xy - p, p - b.zw);
      float dc = max(o2.x, o2.y);
      vec2 sz = b.zw - b.xy;
      float B = clamp(uGE.x * min(sz.x, sz.y), uGE.y, uGE.z);
      if (dc <= 0.0 || dc >= B || uGK[i].z <= 0.0) continue;
      vec2 n = o2.x > o2.y ? vec2(p.x < b.x ? -1.0 : 1.0, 0.0) : vec2(0.0, p.y < b.y ? -1.0 : 1.0);
      ch = n * (uGE.w * uGK[i].z);
      chT = dc / B;
      chI = i;
      chN = n;
    }
    g += ch;
  }
  // towards the lamp; how far it is
  vec2 d = uLampP - p;
  float r2 = dot(d, d);
  vec2 L = d * inversesqrt(max(r2, 1.0));
  // the sand's slope towards it (white grain, its two neighbours either way: of a strength of one)
  float sx = grain(px + vec2(1.0, 0.0)) - grain(px - vec2(1.0, 0.0));
  float sy = grain(px + vec2(0.0, 1.0)) - grain(px - vec2(0.0, 1.0));
  float F = -dot(g, L) - uLit.w * 2.449 * (sx * L.x + sy * L.y);
  float tone = max(0.0, uLit2.x + uLit2.y * (hc * 255.0 - 128.0) / uEnc.x);
  float near = uFall.y / (uFall.x + r2);
  float v = uLit.x * tone * pow(max(0.0, 1.0 + uLit.y * F), uLit.z) * near;
  if (v > uLit2.z) v = uLit2.z + (v - uLit2.z) * uLit2.w;
  vec3 c = vec3(v / 255.0);
  // (E: the chamfer's lip, where it turns from the wall's face, a fine edge that catches the lamp where it faces it)
  if (chI >= 0) c += vec3(uGR * smoothstep(0.8, 0.95, chT) * (1.0 - smoothstep(0.95, 1.0, chT)) * max(0.0, dot(chN, L)) * min(1.2, near));
  // the lily in the stone, as much as the light shows it
  vec4 k = castAt(p, uCastA);
  k += castAt(p, uCastB) * (1.0 - k.a);
  float s = uCastK * min(1.4, near);
  c = c * (1.0 - s * k.a) + s * k.rgb;
  // the room: its corners and its foot going dark, as wall.css has them (its third shade, the slides' light up and to
  // the left, is the lamp's own here, and goes where the lamp goes)
  c *= 1.0 - ramp(p.y / uSize.y, uS2t, uS2a);
  c *= 1.0 - ramp(ell(p, uS1), uS1t, uS1a);
  // the pictures' light (scripts/lights.ts), through the same relief and on the same stone as the lamp's
  vec2 sl = vec2(sx, sy) * (uLit.w * 2.449);
  // (the relief it finds: the swells, and the grain by GRAIN)
  vec2 gP = gl + gh * uGG.x;
  if (uLon == 1) {
    // A: every picture's, gathered by the light pass (LFS): how much of each colour, and from where along the wall (each
    // face of the grain turned to the light catches it)
    vec2 luv = vec2(p.x / uLext.x, 1.0 - p.y / uLext.y);
    vec3 a = texture(uLA, luv).rgb;
    vec3 Lc = a / max(vec3(1.0) - a, vec3(0.004));
    vec2 B = texture(uLB, luv).xy * 2.0 - 1.0;
    // (the broad swells by SWELL of theirs: a picture's light is near the stone, and the grain is what it rakes; a
    // swell turned to it would take a dim light up to a bright smear)
    float F = -dot(gl * uLk.z + gh * uGG.x + sl, B);
    float sh = mix(1.0, pow(max(0.0, 1.0 + uGL.z * F), uGL.w), 1.0 - uGG.y);
    // (on the grain's tops, its hollows left black: CRISP; a white light only on the very tops, glints, GLINT: on stone
    // this dark a white light over the grain reads as a paler stone, a coloured one as light)
    float lh = max(max(Lc.r, Lc.g), Lc.b), ll = min(min(Lc.r, Lc.g), Lc.b);
    float lk = uLk.x * (1.0 + uLk.y * (lh > 1e-6 ? ll / lh : 0.0));
    vec3 h = Lc * sh * (uGL.x * pow(tone / max(uLit2.x, 0.001), lk));
    // (however bright, never burnt out: CAP, the same for its three colours, so that red light stays red)
    c += h / (1.0 + uGQ * max(max(h.r, h.g), h.b));
  }
  if (uGM > 1 && uGN > 0) {
    vec3 h = vec3(0.0);
    for (int i = 0; i < ${NEAR}; i++) {
      if (i >= uGN) break;
      float k = uGK[i].x;
      if (k <= 0.0) continue;
      vec4 b = uGB[i];
      vec2 q = clamp(p, b.xy, b.zw);
      vec2 dv = p - q;
      float d2 = dot(dv, dv);
      if (d2 < 0.25) continue;
      vec2 sz = max(b.zw - b.xy, vec2(1.0));
      float m = min(sz.x, sz.y);
      if (uGM == 2) {
        // D: a narrow spot on the ceiling out in the room, aimed at the picture, as a gallery hangs one: its pool an
        // oval of the picture's own shape round it (SPREAD times its size, and MARGIN), lifted a little (LIFT), its
        // edge soft (from EDGE of its radius), brighter towards its top, where the light comes from (TOP); the stone
        // between two pictures stays black
        vec2 c0 = vec2(0.5 * (b.x + b.z), 0.5 * (b.y + b.w) - uGA.w * sz.y);
        vec2 ax = 0.5 * sz * uGS.x + uGS.y * m;
        float E = 1.0 - smoothstep(uGA.x, 1.0, length((p - c0) / ax));
        if (E <= 0.0) continue;
        E *= 1.0 + uGA.y - 2.0 * uGA.y * clamp((p.y - b.y + 0.3 * sz.y) / (1.6 * sz.y), 0.0, 1.0);
        // (where the spot hangs: RISE over the picture's top edge and OUT from the wall, shares of its height)
        float z = uGS.w * sz.y;
        vec3 S = vec3(c0.x, b.y - uGS.z * sz.y, z);
        float r = length(vec3(p, 0.0) - S);
        // (the picture's own shadow: here the spot's light came through the picture, standing STAND off the wall)
        float s = uGA.z * m;
        vec2 Q = S.xy + (p - S.xy) * ((z - s) / z);
        vec2 o2 = max(b.xy - Q, Q - b.zw);
        float pen = 1.0 + 0.12 * sz.y * s / max(z - s, 1.0);
        E *= smoothstep(-pen, pen, max(o2.x, o2.y));
        // (the grain lit from the spot: from overhead near it, along the wall further down, where it shows most)
        vec2 Ld = S.xy - p;
        float ld = length(Ld);
        Ld /= max(ld, 1.0);
        float F = -dot(gP, Ld) - dot(sl, Ld);
        float sh = mix(1.0, pow(max(0.0, 1.0 + uGL.z * (ld / r) * F), uGL.w), 1.0 - uGG.y);
        h += uGW * (k * E * sh);
      } else {
        // E: the picture's own light (as the first A had it, before the light pass), as a lit panel standing off the
        // wall gives it: the wall's view of it falls away (1 at its edge, half at REACH, then as the square of the
        // distance); at its edge it comes from straight over the stone, further off along it
        float d = sqrt(d2);
        float s0 = uGL.y * m;
        float graze = d / sqrt(d2 + s0 * s0);
        float E = 1.0 - graze;
        float st = graze;
        // E: held in its chamfer, brightest at the picture; a little of it carries over the lip
        if (uGM == 3) {
          if (i == chI) { E = uGG.w * (1.0 - 0.55 * chT); st = 0.6; }
          else E *= uGG.z;
        }
        vec2 Lg = -dv / d;
        float F = -dot(gP, Lg) - dot(sl, Lg);
        float sh = mix(1.0, pow(max(0.0, 1.0 + uGL.z * st * F), uGL.w), 1.0 - uGG.y);
        h += edgeLight(i, q, b) * (k * E * sh);
      }
    }
    // (on the stone's own body, its high points paler, as the lamp's light is; and however bright, never burnt out)
    h *= uGL.x * tone / max(uLit2.x, 0.001);
    c += h / (1.0 + uGQ * h);
  }
  o = vec4(c, 1.0);
}`;

type Look = {
  W: number; H: number; vw: number; dpr: number; phone: boolean; url: string; urlLo: string; boxW: number;
  cast: { url: string; w: number; h: number; a: [number, number]; b: [number, number] | null; across: boolean };
};

/** What this screen's wall is: its relief, the strip it lies in, the lattice's tiles and where they lie. */
function look(wall: HTMLElement): Look {
  const W = wall.clientWidth, H = wall.clientHeight, vw = innerWidth / 100;
  const phone = matchMedia('(max-width: 899px)').matches;
  // (drawn at most twice the screen's points on a phone: a 3x phone's canvas added nothing to the stone but memory.
  // The audit's fix 4, 2026-12-10. ?walldpr= sets it, for testing)
  const want = +(new URLSearchParams(location.search).get('walldpr') || 0);
  const dpr = want > 0 ? want : Math.min(devicePixelRatio || 1, phone ? 2 : Infinity);
  // (a phone, 480px across or less, sees only the middle of the strip, which is never narrower than 1200px: it gets
  // only that middle of the relief, two fifths of it, laid in the middle of the strip at two fifths of its width, as
  // its stone-p.avif is. Each address as the page names it, fingerprint and all: Wall.astro)
  const strip = matchMedia('(max-width: 480px)').matches;
  const src = (k: string, d: string) => wall.dataset[k] || d;
  const url = strip ? src('reliefP', '/img/wall/relief-p.avif') : src('relief', '/img/wall/relief.avif');
  const urlLo = strip ? src('reliefLoP', '/img/wall/relief-lo-p.avif') : src('reliefLo', '/img/wall/relief-lo.avif');
  const stoneW = Math.max(innerWidth, 1200), stoneLen = stoneW * 1.1245;
  const boxW = strip ? stoneW * 0.4 : stoneW;
  // the lattice: on a phone a lily at each edge, half on the screen (--cast-edge); elsewhere the lattice, its tile
  // centred (--cast, 50% 0 / --cast-size), as wall.css lays them
  const cast = phone
    ? { url: src('lily', '/img/wall/lily.svg'), w: 44, h: stoneLen / 2, a: [W / 2 - 22 - 50 * vw, 0] as [number, number], b: [W / 2 - 22 + 50 * vw, stoneLen / 4] as [number, number], across: false }
    : { url: src('lilies', '/img/wall/lilies.svg'), w: stoneW * 0.36, h: stoneLen / 3, a: [W / 2 - (stoneW * 0.36) / 2, 0] as [number, number], b: null, across: true };
  return { W, H, vw, dpr, phone, url, urlLo, boxW, cast };
}

/** An SVG drawn at a tile's size in the screen's own pixels, as the browser draws it for a background of that size
 *  (its viewBox fitted and centred: the default preserveAspectRatio). */
async function tile(url: string, w: number, h: number): Promise<HTMLCanvasElement> {
  const pw = Math.max(1, Math.round(w)), ph = Math.max(1, Math.round(h));
  const doc = new DOMParser().parseFromString(await (await fetch(url)).text(), 'image/svg+xml');
  const svg = doc.documentElement;
  svg.setAttribute('width', String(pw));
  svg.setAttribute('height', String(ph));
  const src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = pw; c.height = ph;
    c.getContext('2d')!.drawImage(img, 0, 0, pw, ph);
    return c;
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** The relief, decoded off the page's thread: numbers, not colours (no colour management), the right way up, so it
 *  lies exactly under the CSS wall's stone. */
async function relief(url: string): Promise<ImageBitmap> {
  const res = await fetch(url, { priority: 'low' } as RequestInit);
  if (!res.ok) throw new Error(`relief ${res.status}`);
  return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

const breathe = () => new Promise((r) => setTimeout(r, 0));

/** The wall as one canvas, laid over its CSS layers (the caller brings it up and then hides them), or null where it
 *  can't be. `onLost`: the graphics context has gone, the CSS wall must come back. */
export async function glWall(wall: HTMLElement, onLost: () => void): Promise<GlWall | null> {
  if (/[?&]wall=css\b/.test(location.search) || !hardwareGL() || !bitmapsOk()) return null;
  const L = look(wall);
  const canvas = document.createElement('canvas');
  canvas.className = 'wall-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  let lost = false;
  canvas.addEventListener('webglcontextlost', () => { if (!lost) { lost = true; onLost(); } });

  // the programs (the stone's, and A's light pass), compiled while the page goes on, where the browser can
  // (KHR_parallel_shader_compile)
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const vs = sh(gl.VERTEX_SHADER, VS);
  const program = (src: string) => {
    const p = gl.createProgram()!;
    const f = sh(gl.FRAGMENT_SHADER, src);
    gl.attachShader(p, vs); gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, 'aP');
    gl.linkProgram(p);
    return { p, f };
  };
  const main = program(FS), pass = program(LFS);
  const prog = main.p, lprog = pass.p;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  if (par) for (let i = 0; i < 300 && !(gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR) && gl.getProgramParameter(lprog, par.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, 16));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('wall gl', gl.getShaderInfoLog(main.f) || gl.getProgramInfoLog(prog));
    return null;
  }
  // (without its light pass the wall still stands: A's light is then not drawn)
  let passOk = !!gl.getProgramParameter(lprog, gl.LINK_STATUS);
  if (!passOk) console.warn('wall gl light', gl.getShaderInfoLog(pass.f) || gl.getProgramInfoLog(lprog));

  // the pictures: the relief and its swells (decoded off the page's thread), and the lattice's tile at the screen's
  // own pixels
  let reliefBm: ImageBitmap, loBm: ImageBitmap, castC: HTMLCanvasElement;
  try {
    [reliefBm, loBm, castC] = await Promise.all([relief(L.url), relief(L.urlLo), tile(L.cast.url, L.cast.w * L.dpr, L.cast.h * L.dpr)]);
  } catch (err) {
    console.warn('wall gl', err);
    return null;
  }
  if (lost) return null;
  const px = [reliefBm.width, reliefBm.height], pxLo = [loBm.width, loBm.height];
  await breathe();
  // (one byte a point on the card too: a quarter of the memory a colour picture of it would take)
  const heights = (bm: ImageBitmap) => {
    const T = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, T);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bm);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    bm.close();
    return T;
  };
  const reliefT = heights(reliefBm);
  const loT = heights(loBm);
  await breathe();
  const castT = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, castT);
  // (the tile as a browser lays one on: its colours multiplied by their own cover)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, castC);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  castC.width = castC.height = 0;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, L.cast.across ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

  // the pictures' colours (scripts/lights.ts): E's GRID × GRID for each, side by side; A's ZW along each side of each,
  // a row each (wrapping round its corners: its last part, the left side's top, meets its first, the top's left)
  const colours = (unit: number, w: number, h: number, wrap: number) => {
    const T = gl.createTexture()!;
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, T);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return T;
  };
  colours(gl.TEXTURE3, GRID * SLOTS, GRID, gl.CLAMP_TO_EDGE);
  colours(gl.TEXTURE4, ZW, SLOTS, gl.REPEAT);

  // A's light pass: two pictures of the gathered light, a point for each CELL × CELL of the screen (lights in half
  // floats where the card can draw them, else in bytes: the light is kept as L / (1 + L) either way)
  const lightT = [0, 1].map((i) => {
    const T = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE5 + i);
    gl.bindTexture(gl.TEXTURE_2D, T);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return T;
  });
  const lfb = gl.createFramebuffer()!;
  let halfOk = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  let gw = 0, gh = 0;
  const sizeLight = () => {
    const w = Math.max(1, Math.ceil(L.W / CELL)), h = Math.max(1, Math.ceil(L.H / CELL));
    if (w === gw && h === gh) return;
    gw = w; gh = h;
    for (;;) {
      lightT.forEach((T, i) => {
        gl.activeTexture(gl.TEXTURE5 + i);
        gl.bindTexture(gl.TEXTURE_2D, T);
        gl.texImage2D(gl.TEXTURE_2D, 0, halfOk ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, halfOk ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, lfb);
      lightT.forEach((T, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, T, 0));
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (ok) break;
      if (halfOk) { halfOk = false; continue; }
      console.warn('wall gl light: no target');
      passOk = false;
      break;
    }
  };

  // one triangle over the whole canvas
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.bindVertexArray(gl.createVertexArray());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const lu = (n: string) => gl.getUniformLocation(lprog, n);
  const lGN = lu('uGN'), lQA = lu('uQA'), lQB = lu('uQB'), lGK = lu('uGK'), lGT = lu('uGT');
  if (passOk) {
    gl.useProgram(lprog);
    gl.uniform1i(lu('uZ'), 4);
  }
  gl.useProgram(prog);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  gl.uniform1i(u('uRelief'), 0);
  gl.uniform1i(u('uCast'), 1);
  gl.uniform1i(u('uRelLo'), 2);
  gl.uniform1i(u('uGC'), 3);
  gl.uniform1i(u('uLA'), 5);
  gl.uniform1i(u('uLB'), 6);
  gl.uniform2f(u('uGCs'), GRID * SLOTS, GRID);
  const uWy = u('uWy'), uLampP = u('uLampP');
  const uGM = u('uGM'), uGN = u('uGN'), uGB = u('uGB'), uGK = u('uGK'), uLon = u('uLon');
  const gB = new Float32Array(NEAR * 4), gK = new Float32Array(NEAR * 4), gT = new Float32Array(NEAR * 3), lK = new Float32Array(NEAR * 4);
  const qA = new Float32Array(NEAR * 4), qB = new Float32Array(NEAR * 4);
  const uGT = u('uGT');
  let gWas = 0, lookWas = -1, litWas = false;

  // (?walllit=fall:.5,swell:2 sets how the stone is lit, any of LIT's numbers by name, for trying looks)
  const lit = { ...LIT };
  for (const kv of (new URLSearchParams(location.search).get('walllit') || '').split(',')) {
    const [k, v] = kv.split(':');
    if (k in LIT && v !== '' && Number.isFinite(+v)) lit[k as keyof typeof LIT] = +v;
  }
  // the pictures' look on show (scripts/lights.ts), with its numbers (LOOKS; ?wallglow= tries others)
  const tries = (new URLSearchParams(location.search).get('wallglow') || '').split(',').map((kv) => kv.split(':'));
  const NAMES = ['', 'light', 'spot', 'inset'] as const;
  const setLook = (n: number) => {
    gl.uniform1i(uGM, n);
    const name = NAMES[n];
    if (!name) return;
    const o: Record<string, number> = { cap: 1.8, whole: 0, reach: 0, spread: 0, margin: 0, lift: 0, edge: 0, top: 0, rise: 0, out: 1, stand: 0, bevel: 0, least: 0, most: 0, slope: 0, lip: 0, spill: 0, rim: 0, rimR: 0.03, rimMin: 6, wash: 0, washR: 0.4, fall: 1.4, far: 0, sat: 1, roomR: 0.4, grey: 1, washMax: 1e4, knee: 0, crisp: 1, glint: 0, ember: 0, emberL: 0.25, emberW: 0.45, lgain: 1, lcap: 0, swell: 1, ...LOOKS[name] };
    for (const [k, v] of tries) if (k in LOOKS[name] && v && Number.isFinite(+v)) o[k] = +v;
    if (n === 1 && passOk) {
      gl.useProgram(lprog);
      gl.uniform4f(lu('uA'), o.rim, o.rimR, o.wash, o.washR);
      gl.uniform4f(lu('uA2'), o.fall, o.far, o.stand, o.rimMin);
      gl.uniform4f(lu('uA3'), o.sat, o.roomR, o.grey, o.washMax);
      gl.uniform4f(lu('uA4'), o.knee, o.ember, o.emberL, o.emberW);
      gl.uniform2f(lu('uLt'), o.lgain, o.lcap);
      gl.useProgram(prog);
    }
    gl.uniform3f(u('uLk'), o.crisp, o.glint, o.swell);
    gl.uniform4f(u('uGL'), o.gain, o.reach, o.strength, o.gamma);
    gl.uniform4f(u('uGG'), o.grain, o.flat, o.spill, o.lip);
    gl.uniform4f(u('uGS'), o.spread, o.margin, o.rise, o.out);
    gl.uniform4f(u('uGA'), o.edge, o.top, o.stand, o.lift);
    gl.uniform3f(u('uGW'), ...WARM);
    gl.uniform4f(u('uGE'), o.bevel, o.least, o.most, o.slope);
    gl.uniform1f(u('uGR'), o.rim);
    gl.uniform1f(u('uGH'), o.whole);
    gl.uniform1f(u('uGQ'), o.cap);
  };

  // the lamp: it hangs on a cord as long as the screen is wide, from a point above the screen's middle, a tenth of a
  // screen above the top edge when it hangs straight, and swings on it (draw: `lamp`, as the CSS lamp turns): at the
  // end of its swing it is a ninth of the screen from its side, and a little higher. On a page's first screen it is up
  // and to the left of the middle, where the stone's own pictures are lit from (stone.mjs: LX, LY), and its light
  // gathers there; as the page scrolls it crosses to the right and back, its pool of light with it, brightest as it
  // passes over the middle, where it hangs lowest
  let cord = 1, pivotY = 0;
  const lampAt = (deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [L.W / 2 - cord * Math.sin(a), pivotY + cord * Math.cos(a)];
  };

  /** Everything that holds until the window changes. */
  const place = () => {
    const { W, H, dpr, boxW, cast } = L;
    // (a canvas given its size again is wiped, even the same size: only when it changes)
    const cw = Math.max(1, Math.round(W * dpr)), ch = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u('uCanvas'), canvas.width, canvas.height);
    gl.uniform2f(u('uSize'), W, H);
    gl.uniform2f(u('uRelTex'), px[0], px[1]);
    gl.uniform2f(u('uLoTex'), pxLo[0], pxLo[1]);
    gl.uniform3f(u('uBox'), W / 2 - boxW / 2, boxW, (boxW * px[1]) / px[0]);
    gl.uniform2f(u('uEnc'), ENC, ENC_LO);
    gl.uniform4f(u('uLit'), lit.level, lit.strength, lit.gamma, lit.sand);
    gl.uniform4f(u('uLit2'), lit.body, lit.tone, lit.knee, lit.slope);
    gl.uniform1f(u('uCastK'), lit.cast);
    gl.uniform1f(u('uSwell'), lit.swell);
    gl.uniform4f(u('uCastA'), cast.a[0], cast.a[1], cast.w, cast.h);
    gl.uniform4f(u('uCastB'), cast.b ? cast.b[0] : 0, cast.b ? cast.b[1] : 0, cast.b ? cast.w : 0, cast.h);
    gl.uniform1i(u('uCastAcross'), cast.across ? 1 : 0);
    cord = lit.cord * W;
    pivotY = -(cord + lit.rise * H);
    // the light's fall with distance (a lamp's: as the square of it, softened within FALL), of a strength of one at the
    // screen's middle when the lamp hangs as it does on a page's first screen (Wall.astro's START): there the stone is
    // lit as its pictures are (stone.mjs)
    const [lx, ly] = lampAt(23 * Math.sin(0.52));
    const r = lit.fall * H, d0 = (lx - W / 2) ** 2 + (ly - H / 2) ** 2;
    gl.uniform2f(u('uFall'), r * r, r * r + d0);
    // (A's light pass, at its grid over this screen)
    sizeLight();
    if (passOk) {
      gl.useProgram(lprog);
      gl.uniform2f(lu('uLs'), gw, gh);
      gl.uniform1f(lu('uCell'), CELL);
      gl.useProgram(prog);
      gl.uniform2f(u('uLext'), gw * CELL, gh * CELL);
    }
    // the shade (each an ellipse: its two radii and its centre, then its stops), as wall.css has it
    const phone = L.phone;
    const e = (rx: number, ry: number, cx: number, cy: number) => [rx * W, ry * H, cx * W, cy * H] as const;
    const two = (t0: number, a0: number, t1: number, a1: number) => [[t0, t1, t1 + 1], [a0, a1, a1]] as const;
    const S1 = phone ? e(1.6, 1.1, 0.5, 0.4) : e(1.5, 1.2, 0.5, 0.42);
    const S1s = phone ? two(0.44, 0, 1, 0.6) : two(0.46, 0, 1, 0.6);
    const S2s = phone ? two(0.56, 0, 1, 0.28) : two(0.52, 0, 1, 0.3);
    gl.uniform4f(u('uS1'), ...S1); gl.uniform3f(u('uS1t'), ...S1s[0]); gl.uniform3f(u('uS1a'), ...S1s[1]);
    gl.uniform3f(u('uS2t'), ...S2s[0]); gl.uniform3f(u('uS2a'), ...S2s[1]);
  };
  place();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, reliefT);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, castT);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, loT);
  // (last in the wall: over its CSS layers, which it comes up over, Wall.astro and wall.css .gl-on)
  wall.append(canvas);

  let args: [number, number, number] = [0, 0, 0];
  let pending = false;
  const render = () => {
    pending = false;
    if (lost) return;
    const [wy, lamp, at] = args;
    gl.uniform1f(uWy, wy);
    gl.uniform2f(uLampP, ...lampAt(lamp));
    // the pictures that light it (in the look on show), nearest the screen first, and any colours of theirs that have
    // changed
    if (glows.look !== lookWas) { setLook(glows.look); lookWas = glows.look; }
    const near = glows.look && glows.list.length ? glows.at(at, L.W, L.H) : [];
    let lit = false;
    if (near.length || gWas) {
      for (const g of glows.list) {
        if (!g.dirty || g.slot < 0) continue;
        gl.activeTexture(gl.TEXTURE3);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, g.slot * GRID, 0, GRID, GRID, gl.RGBA, gl.UNSIGNED_BYTE, g.px);
        gl.activeTexture(gl.TEXTURE4);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, g.slot, ZW, 1, gl.RGBA, gl.UNSIGNED_BYTE, g.zones);
        g.dirty = false;
      }
      gB.fill(0); gK.fill(0); lK.fill(0);
      gT.fill(0); qA.fill(0); qB.fill(0);
      near.forEach((n, i) => {
        gB.set(n.b, i * 4); gK.set([n.k, n.slot, n.o, n.kind], i * 4); lK.set([n.k, n.slot, n.kind, 0], i * 4); gT.set(n.whole, i * 3);
        qA.set(n.q.slice(0, 4), i * 4); qB.set(n.q.slice(4, 8), i * 4);
      });
      gl.uniform4fv(uGB, gB);
      gl.uniform4fv(uGK, gK);
      gl.uniform3fv(uGT, gT);
      gl.uniform1i(uGN, near.length);
      gWas = near.length;
      // A: every picture's light gathered first, at its grid
      if (glows.look === 1 && near.length && passOk) {
        gl.useProgram(lprog);
        gl.uniform1i(lGN, near.length);
        gl.uniform4fv(lQA, qA);
        gl.uniform4fv(lQB, qB);
        gl.uniform4fv(lGK, lK);
        gl.uniform3fv(lGT, gT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, lfb);
        gl.viewport(0, 0, gw, gh);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(prog);
        lit = true;
      }
    }
    if (lit !== litWas) { gl.uniform1i(uLon, lit ? 1 : 0); litWas = lit; }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    draw(wy, lamp, at) {
      args = [wy, lamp, at];
      // (with pictures that move by themselves on the page (the gallery's walk, its films' strip), once the rest of the
      // page has moved this frame: their boxes as they will be seen)
      if (glows.live && glows.look) { if (!pending) { pending = true; queueMicrotask(render); } }
      else render();
    },
    resize() {
      const next = look(wall);
      // (a new width, density or relief: its pictures are made again, by the caller)
      if (next.W !== L.W || next.dpr !== L.dpr || next.url !== L.url || next.vw !== L.vw || next.phone !== L.phone) return false;
      L.H = next.H;
      place();
      return true;
    },
    dispose() {
      lost = true;
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
