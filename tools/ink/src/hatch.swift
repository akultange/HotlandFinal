// hatch.swift: the engraver's strokes. A field of phases is solved so that parallel lines keep an even spacing while they
// follow a direction field; a line forks only where the directions force it to.
import Foundation

final class Level {
  let w: Int, h: Int, step: Float, org: Float       // node (i, j) sits at (org + i*step, org + j*step) in picture pixels
  let n: Grid<V2>, k: Plane, z: Grid<V2>
  let er: Grid<V2>, ed: Grid<V2>, sr: Grid<Int8>, sd: Grid<Int8>   // turn from the right / lower neighbour and its sign
  init(_ w: Int, _ h: Int, _ step: Float, _ org: Float, _ n: Grid<V2>, _ k: Plane) {
    self.w = w; self.h = h; self.step = step; self.org = org; self.n = n; self.k = k
    z = Grid<V2>(w, h, V2(1, 0)); er = Grid<V2>(w, h, V2(1, 0)); ed = Grid<V2>(w, h, V2(1, 0)); sr = Grid<Int8>(w, h, 1); sd = Grid<Int8>(w, h, 1)
    for y in 0..<h { for x in 0..<w {
      let i = y * w + x, a = n.p[i] * k.p[i]
      if x + 1 < w { let b = n.p[i + 1] * k.p[i + 1], s: Float = a.x * b.x + a.y * b.y < 0 ? -1 : 1, t = -step * (a.x + s * b.x) * 0.5; er.p[i] = V2(cosf(t), sinf(t)); sr.p[i] = Int8(s) }
      if y + 1 < h { let b = n.p[i + w] * k.p[i + w], s: Float = a.x * b.x + a.y * b.y < 0 ? -1 : 1, t = -step * (a.y + s * b.y) * 0.5; ed.p[i] = V2(cosf(t), sinf(t)); sd.p[i] = Int8(s) }
    } }
  }
  @inline(__always) static func mul(_ a: V2, _ b: V2) -> V2 { V2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x) }
  // z_i seen from neighbour j: flip if the normals oppose, then turn. From i's right neighbour: turn er[i]; the other way: the inverse
  // turn, flipped when the sign is -1.
  func relax(_ sweeps: Int, keep: Grid<V2>? = nil, hold: Float = 0) {
    for s in 0..<sweeps { for c in 0..<2 {
      rows(h) { y in
        var x = (y + c + s) & 1
        while x < self.w {
          let i = y * self.w + x; var v = V2()
          if x + 1 < self.w { let q = self.z.p[i + 1], g = self.sr.p[i]; v += Level.mul(g > 0 ? q : V2(q.x, -q.y), self.er.p[i]) }
          if x > 0 { let q = self.z.p[i - 1], g = self.sr.p[i - 1], e = self.er.p[i - 1]; v += g > 0 ? Level.mul(q, V2(e.x, -e.y)) : Level.mul(V2(q.x, -q.y), e) }
          if y + 1 < self.h { let q = self.z.p[i + self.w], g = self.sd.p[i]; v += Level.mul(g > 0 ? q : V2(q.x, -q.y), self.ed.p[i]) }
          if y > 0 { let q = self.z.p[i - self.w], g = self.sd.p[i - self.w], e = self.ed.p[i - self.w]; v += g > 0 ? Level.mul(q, V2(e.x, -e.y)) : Level.mul(V2(q.x, -q.y), e) }
          if let kp = keep { v += kp.p[i] * hold }
          let l = sqrtf(v.x * v.x + v.y * v.y); if l > 1e-6 { self.z.p[i] = v / l }
          x += 2
        }
      }
    } }
  }
}

final class Strokes {
  let base: Level
  let noise: Plane?       // one random value per stroke, slowly changing along it
  let locks: Plane?       // the same for bundles of strokes
  init(base: Level, noise: Plane?, locks: Plane? = nil) { self.base = base; self.noise = noise; self.locks = locks }

  // dir: line direction as (cos 2a, sin 2a) per node, spacing: pixels between strokes per node.
  static func solve(dir: Grid<V2>, spacing: Plane, step: Float, lean: V2, seed: Float = 0, from: Grid<V2>? = nil, sweeps: Int = 40) -> Level {
    // finest level: normals from the doubled angle, signs chosen to agree with the lean
    var ds = [dir], ss = [spacing]
    while min(ds.last!.w, ds.last!.h) > 12 && from == nil {
      let a = ds.last!, b = ss.last!, w = (a.w + 1) / 2, h = (a.h + 1) / 2, d = Grid<V2>(w, h, V2()), s = Plane(w, h, 0)
      for y in 0..<h { for x in 0..<w {
        var v = V2(), t: Float = 0, c: Float = 0
        for j in 0..<2 { for i in 0..<2 where 2 * y + j < a.h && 2 * x + i < a.w { v += a[2 * x + i, 2 * y + j]; t += b[2 * x + i, 2 * y + j]; c += 1 } }
        d[x, y] = v; s[x, y] = t / c
      } }
      ds.append(d); ss.append(s)
    }
    func level(_ m: Int) -> Level {
      let d = ds[m], w = d.w, h = d.h, n = Grid<V2>(w, h, V2()), k = Plane(w, h, 0), f = Float(1 << m)
      for i in 0..<(w * h) {
        let v = d.p[i], a = 0.5 * atan2f(v.y, v.x); var q = V2(-sinf(a), cosf(a))
        if q.x * lean.x + q.y * lean.y < 0 { q = -q }
        n.p[i] = q; k.p[i] = 2 * Float.pi / ss[m].p[i]
      }
      return Level(w, h, step * f, step * (f - 1) * 0.5, n, k)
    }
    var cur = level(ds.count - 1)
    if let z0 = from { cur.z.p.update(from: z0.p, count: cur.z.n); cur.relax(sweeps, keep: z0, hold: 0.35); return cur }
    let k0 = 2 * Float.pi / ss.last!.p[0]
    for y in 0..<cur.h { for x in 0..<cur.w { let a = k0 * ((cur.org + Float(x) * cur.step) * lean.x + (cur.org + Float(y) * cur.step) * lean.y) + seed; cur.z[x, y] = V2(cosf(a), sinf(a)) } }
    cur.relax(sweeps * 2)
    var m = ds.count - 2
    while m >= 0 {
      let fine = level(m)
      for y in 0..<fine.h { for x in 0..<fine.w {
        let cx = min(cur.w - 1, x / 2), cy = min(cur.h - 1, y / 2), n = fine.n[x, y] * fine.k[x, y], N = cur.n[cx, cy] * cur.k[cx, cy]
        let s: Float = n.x * N.x + n.y * N.y < 0 ? -1 : 1
        let dx = fine.org + Float(x) * fine.step - cur.org - Float(cx) * cur.step, dy = fine.org + Float(y) * fine.step - cur.org - Float(cy) * cur.step
        let a = (dx * (n.x + s * N.x) + dy * (n.y + s * N.y)) * 0.5, q = cur.z[cx, cy]
        fine.z[x, y] = Level.mul(s > 0 ? q : V2(q.x, -q.y), V2(cosf(a), sinf(a)))
      } }
      fine.relax(sweeps); cur = fine; m -= 1
    }
    return cur
  }

  // Where is the pixel within its stroke: signed distance from the middle of the nearest stroke in pixels, the normal, the spacing, and how
  // well the neighbours agree (near 0 at a fork).
  @inline(__always) func at(_ x: Float, _ y: Float) -> (off: Float, n: V2, s: Float, fit: Float) {
    let b = base, gx = (x - b.org) / b.step, gy = (y - b.org) / b.step
    let ix = clampi(Int(floorf(gx)), 0, b.w - 2), iy = clampi(Int(floorf(gy)), 0, b.h - 2)
    var tx = clampf(gx - Float(ix)), ty = clampf(gy - Float(iy))
    let i = iy * b.w + ix, near = i + (tx > 0.5 ? 1 : 0) + (ty > 0.5 ? b.w : 0), n0 = b.n.p[near]
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
    var z = V2(), nn = V2(), kk: Float = 0
    for c in 0..<4 {
      let ci = i + (c & 1) + (c >> 1) * b.w, wt = ((c & 1) == 0 ? 1 - tx : tx) * (c < 2 ? 1 - ty : ty); if wt <= 0 { continue }
      let n = b.n.p[ci], k = b.k.p[ci], q = b.z.p[ci]
      let dx = x - (b.org + Float(ix + (c & 1)) * b.step), dy = y - (b.org + Float(iy + (c >> 1)) * b.step)
      let a = k * (n.x * dx + n.y * dy), v = Level.mul(q, V2(cosf(a), sinf(a)))
      if n.x * n0.x + n.y * n0.y < 0 { z += V2(v.x, -v.y) * wt; nn -= n * wt } else { z += v * wt; nn += n * wt }
      kk += k * wt
    }
    let l = sqrtf(nn.x * nn.x + nn.y * nn.y); nn = l > 1e-6 ? nn / l : n0
    let s = 2 * Float.pi / kk
    return (atan2f(z.y, z.x) / (2 * Float.pi) * s, nn, s, sqrtf(z.x * z.x + z.y * z.y))
  }
}

// Random numbers that do not change from run to run.
struct Rnd { var s: UInt64; init(_ v: UInt64) { s = v &* 0x9E3779B97F4A7C15 | 1 }
  mutating func next() -> Float { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return Float(s >> 40) / Float(1 << 24) } }

// Noise that is constant along the strokes for about `len` pixels and independent from stroke to stroke.
func strokeNoise(_ w: Int, _ h: Int, _ lv: Level, len: Float, across: Float, seed: UInt64) -> Plane {
  let n = Plane(w, h, 0)
  rows(h) { y in var r = Rnd(seed &* 7919 &+ UInt64(y) &* 104729 &+ 17); for _ in 0..<4 { _ = r.next() }; for x in 0..<w { n.p[y * w + x] = r.next() - 0.5 } }
  let q = blur(n, across), t = Grid<V2>(w, h, V2())
  rows(h) { y in for x in 0..<w {
    let ix = clampi(Int((Float(x) - lv.org) / lv.step + 0.5), 0, lv.w - 1), iy = clampi(Int((Float(y) - lv.org) / lv.step + 0.5), 0, lv.h - 1)
    let v = lv.n[ix, iy]; t.p[y * w + x] = V2(-v.y, v.x)
  } }
  let o = alongFlow(q, Flow(t: t, a: n), len)
  var s: Float = 0; for i in 0..<o.n { s += o.p[i] * o.p[i] }; s = sqrtf(s / Float(o.n))
  return o.map { max(-2.2, min(2.2, $0 / s)) }
}
