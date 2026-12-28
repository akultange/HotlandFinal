// flow.swift: the direction of the form (structure tensor), smoothing along it, sharpening across it, and drawn lines.
import Foundation

struct Flow { let t: Grid<V2>; let a: Plane }   // t: unit vector along the edge, a: how sure the direction is (0..1)

// Gradient tensor of a colour picture: (E, F, G, length of the gradient).
func gradTensor(_ im: Img, _ sd: Float) -> Img {
  let a = sd > 0.25 ? blur(im, sd) : im, w = a.w, h = a.h, o = Img(w, h, V4())
  rows(h) { y in
    let u = a.p + max(0, y - 1) * w, m = a.p + y * w, d = a.p + min(h - 1, y + 1) * w
    for x in 0..<w {
      let l = max(0, x - 1), r = min(w - 1, x + 1)
      let gx = ((u[r] - u[l]) * 3 + (m[r] - m[l]) * 10 + (d[r] - d[l]) * 3) / 32
      let gy = ((d[l] - u[l]) * 3 + (d[x] - u[x]) * 10 + (d[r] - u[r]) * 3) / 32
      let e = gx.x * gx.x + gx.y * gx.y + gx.z * gx.z, f = gx.x * gy.x + gx.y * gy.y + gx.z * gy.z, g = gy.x * gy.x + gy.y * gy.y + gy.z * gy.z
      o.p[y * w + x] = V4(e, f, g, sqrtf(e + g))
    }
  }
  return o
}
// norm 0: strong edges rule; 1: weight by gradient length; 2: every pixel counts the same.
func smoothTensor(_ g: Img, _ s: Float, norm: Float, floor eps: Float = 0.002) -> Img {
  let q = Img(g.w, g.h, V4())
  rows(g.h) { y in for i in (y * g.w)..<((y + 1) * g.w) { let v = g.p[i]; q.p[i] = norm == 0 ? v : v / powf(v.w * v.w + eps * eps, norm * 0.5) } }
  return blur(q, s)
}
func flowOf(_ q: Img) -> Flow {
  let t = Grid<V2>(q.w, q.h, V2(0, 1)), a = Plane(q.w, q.h, 0)
  rows(q.h) { y in
    for i in (y * q.w)..<((y + 1) * q.w) {
      let v = q.p[i], d = sqrtf((v.x - v.z) * (v.x - v.z) + 4 * v.y * v.y), l1 = 0.5 * (v.x + v.z + d), l2 = 0.5 * (v.x + v.z - d)
      var e = V2(l1 - v.x, -v.y); let n = sqrtf(e.x * e.x + e.y * e.y)
      if n < 1e-9 { e = v.x >= v.z ? V2(0, 1) : V2(1, 0) } else { e /= n }
      t.p[i] = e; a.p[i] = l1 + l2 > 1e-9 ? (l1 - l2) / (l1 + l2) : 0
    }
  }
  return Flow(t: t, a: a)
}
func makeFlow(_ im: Img, sd: Float, st: Float, norm: Float = 1) -> Flow { flowOf(smoothTensor(gradTensor(im, sd), st, norm: norm)) }

@inline(__always) func dirAt(_ t: Grid<V2>, _ x: Float, _ y: Float, _ prev: V2) -> V2 {
  let ix = clampi(Int(x + 0.5), 0, t.w - 1), iy = clampi(Int(y + 0.5), 0, t.h - 1)
  let v = t.p[iy * t.w + ix]
  return v.x * prev.x + v.y * prev.y < 0 ? -v : v
}
// Average along the edge direction. rs > 0 keeps other colours out (bilateral).
func alongFlow(_ a: Img, _ f: Flow, _ s: Float, rs: Float = 0) -> Img {
  let R = Int((s * 2.5).rounded(.up)), o = Img(a.w, a.h, V4()), k0 = -1 / (2 * s * s), kr = rs > 0 ? -1 / (2 * rs * rs) : 0
  var g = [Float](repeating: 0, count: R + 1); for i in 0...R { g[i] = expf(Float(i * i) * k0) }
  g.withUnsafeBufferPointer { gp in
    rows(a.h) { y in
      for x in 0..<a.w {
        let i = y * a.w + x, c = a.p[i]; var sum = c, wt: Float = 1
        for sg in 0..<2 {
          var d = sg == 0 ? f.t.p[i] : -f.t.p[i]
          var px = Float(x), py = Float(y)
          for j in 1...R {
            d = dirAt(f.t, px, py, d); px += d.x; py += d.y
            if px < 0 || py < 0 || px > Float(a.w - 1) || py > Float(a.h - 1) { break }
            let v = a.bil(px, py); var w = gp[j]
            if rs > 0 { let e = v - c; w *= expf((e.x * e.x + e.y * e.y + e.z * e.z) * kr) }
            sum += v * w; wt += w
          }
        }
        o.p[i] = sum / wt
      }
    }
  }
  return o
}
func alongFlow(_ a: Plane, _ f: Flow, _ s: Float) -> Plane {
  let R = Int((s * 2.5).rounded(.up)), o = Plane(a.w, a.h, 0), k0 = -1 / (2 * s * s)
  var g = [Float](repeating: 0, count: R + 1); for i in 0...R { g[i] = expf(Float(i * i) * k0) }
  g.withUnsafeBufferPointer { gp in
    rows(a.h) { y in
      for x in 0..<a.w {
        let i = y * a.w + x; var sum = a.p[i], wt: Float = 1
        for sg in 0..<2 {
          var d = sg == 0 ? f.t.p[i] : -f.t.p[i]
          var px = Float(x), py = Float(y)
          for j in 1...R {
            d = dirAt(f.t, px, py, d); px += d.x; py += d.y
            if px < 0 || py < 0 || px > Float(a.w - 1) || py > Float(a.h - 1) { break }
            sum += a.bil(px, py) * gp[j]; wt += gp[j]
          }
        }
        o.p[i] = sum / wt
      }
    }
  }
  return o
}
// Bilateral across the edge direction.
func acrossFlow(_ a: Img, _ f: Flow, _ s: Float, rs: Float) -> Img {
  let R = Int((s * 2.5).rounded(.up)), o = Img(a.w, a.h, V4()), k0 = -1 / (2 * s * s), kr = -1 / (2 * rs * rs)
  rows(a.h) { y in
    for x in 0..<a.w {
      let i = y * a.w + x, c = a.p[i], t = f.t.p[i], n = V2(-t.y, t.x); var sum = c, wt: Float = 1
      for j in 1...R {
        let w0 = expf(Float(j * j) * k0)
        for sg in [Float(1), Float(-1)] {
          let v = a.bil(Float(x) + n.x * Float(j) * sg, Float(y) + n.y * Float(j) * sg), e = v - c
          let w = w0 * expf((e.x * e.x + e.y * e.y + e.z * e.z) * kr); sum += v * w; wt += w
        }
      }
      o.p[i] = sum / wt
    }
  }
  return o
}
// Difference of two Gaussians taken across the edge direction (positive: lighter than its surroundings).
func acrossDoG(_ L: Plane, _ f: Flow, _ sc: Float, ratio: Float = 1.6) -> Plane {
  let ss = sc * ratio, R = Int((ss * 2.6).rounded(.up)), o = Plane(L.w, L.h, 0)
  var g1 = [Float](repeating: 0, count: R + 1), g2 = g1; var t1: Float = 0, t2: Float = 0
  for i in 0...R { g1[i] = expf(-Float(i * i) / (2 * sc * sc)); g2[i] = expf(-Float(i * i) / (2 * ss * ss)); t1 += g1[i] * (i == 0 ? 1 : 2); t2 += g2[i] * (i == 0 ? 1 : 2) }
  var k = [Float](repeating: 0, count: R + 1); for i in 0...R { k[i] = g1[i] / t1 - g2[i] / t2 }
  k.withUnsafeBufferPointer { kp in
    rows(L.h) { y in
      for x in 0..<L.w {
        let i = y * L.w + x, t = f.t.p[i], nx = -t.y, ny = t.x; var s = L.p[i] * kp[0]
        for j in 1...R { let q = Float(j); s += (L.bil(Float(x) + nx * q, Float(y) + ny * q) + L.bil(Float(x) - nx * q, Float(y) - ny * q)) * kp[j] }
        o.p[i] = s
      }
    }
  }
  return o
}
// Coherence enhancing filter: smooth along, then push towards the lighter or darker neighbour across.
func shock(_ a: Img, _ L: Plane, _ f: Flow, _ sc: Float, _ step: Float, _ amount: Float) -> Img {
  let z = acrossDoG(L, f, sc), o = Img(a.w, a.h, V4())
  rows(a.h) { y in
    for x in 0..<a.w {
      let i = y * a.w + x, t = f.t.p[i], n = V2(-t.y, t.x) * step
      let v = z.p[i], c = a.p[i], X = Float(x), Y = Float(y)
      let l0 = L.p[i], l1 = L.bil(X + n.x, Y + n.y), l2 = L.bil(X - n.x, Y - n.y)
      var r = c
      if v > 0 { if l1 > l0 && l1 >= l2 { r = a.bil(X + n.x, Y + n.y) } else if l2 > l0 { r = a.bil(X - n.x, Y - n.y) } }
      else { if l1 < l0 && l1 <= l2 { r = a.bil(X + n.x, Y + n.y) } else if l2 < l0 { r = a.bil(X - n.x, Y - n.y) } }
      let k = amount * clampf(abs(v) * 60)
      o.p[i] = c + (r - c) * k
    }
  }
  return o
}

// Anisotropic Kuwahara filter (Kyprianidis), polynomial sectors.
func kuwahara(_ a: Img, _ f: Flow, radius: Float, q: Float = 8, alpha: Float = 1) -> Img {
  let w = a.w, h = a.h, o = Img(w, h, V4())
  let zeta = 2 / radius, zc: Float = 0.58, eta = (zeta + cosf(zc)) / (sinf(zc) * sinf(zc)), r2: Float = 0.70710678
  rows(h) { y in
    var m = [V4](repeating: V4(), count: 8), s = m, mw = [Float](repeating: 0, count: 8)
    m.withUnsafeMutableBufferPointer { m in s.withUnsafeMutableBufferPointer { s in mw.withUnsafeMutableBufferPointer { mw in
      for x in 0..<w {
        let i0 = y * w + x, A = f.a.p[i0], t = f.t.p[i0]
        let ra = radius * clampf((alpha + A) / alpha, 0.1, 2), rb = radius * clampf(alpha / (alpha + A), 0.1, 2)
        let cp = t.x, sp = t.y
        let m00 = cp / ra, m01 = sp / ra, m10 = -sp / rb, m11 = cp / rb
        let mx = Int(sqrtf(ra * ra * cp * cp + rb * rb * sp * sp)), my = Int(sqrtf(ra * ra * sp * sp + rb * rb * cp * cp))
        let c = a.p[i0]
        for k in 0..<8 { m[k] = c * 0.125; mw[k] = 0.125; s[k] = c * c * 0.125 }
        for j in 0...my {
          for i in -mx...mx {
            if j == 0 && i <= 0 { continue }
            let fi = Float(i), fj = Float(j)
            var vx = m00 * fi + m01 * fj, vy = m10 * fi + m11 * fj
            let dd = vx * vx + vy * vy; if dd > 1 { continue }
            let c0 = a.p[clampi(y + j, 0, h - 1) * w + clampi(x + i, 0, w - 1)], c1 = a.p[clampi(y - j, 0, h - 1) * w + clampi(x - i, 0, w - 1)]
            var xx = zeta - eta * vx * vx, yy = zeta - eta * vy * vy
            var z0 = max(0, vy + xx), z2 = max(0, -vx + yy), z4 = max(0, -vy + xx), z6 = max(0, vx + yy)
            z0 *= z0; z2 *= z2; z4 *= z4; z6 *= z6
            let ux = r2 * (vx - vy), uy = r2 * (vx + vy); vx = ux; vy = uy
            xx = zeta - eta * vx * vx; yy = zeta - eta * vy * vy
            var z1 = max(0, vy + xx), z3 = max(0, -vx + yy), z5 = max(0, -vy + xx), z7 = max(0, vx + yy)
            z1 *= z1; z3 *= z3; z5 *= z5; z7 *= z7
            let g = expf(-3.125 * dd) / (z0 + z1 + z2 + z3 + z4 + z5 + z6 + z7)
            let q0 = c0 * c0, q1 = c1 * c1
            @inline(__always) func put(_ k: Int, _ z: Float, _ kk: Int) {
              if z == 0 { return }
              let ww = z * g
              m[k] += c0 * ww; s[k] += q0 * ww; mw[k] += ww
              m[kk] += c1 * ww; s[kk] += q1 * ww; mw[kk] += ww
            }
            put(0, z0, 4); put(1, z1, 5); put(2, z2, 6); put(3, z3, 7); put(4, z4, 0); put(5, z5, 1); put(6, z6, 2); put(7, z7, 3)
          }
        }
        var out = V4(), tw: Float = 0
        for k in 0..<8 {
          let mm = m[k] / mw[k], v = s[k] / mw[k] - mm * mm, sg = abs(v.x) + abs(v.y) + abs(v.z)
          let ww = 1 / (1 + powf(255 * sg, 0.5 * q)); out += mm * ww; tw += ww
        }
        o.p[i0] = out / tw
      }
    } } }
  }
  return o
}
