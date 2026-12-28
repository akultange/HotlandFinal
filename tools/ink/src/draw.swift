// draw.swift: from tone, lines and stroke field to three inks.
import Foundation
import CoreGraphics

struct Cfg {
  var d: [String: Any] = [:]
  func f(_ k: String, _ v: Float) -> Float { (d[k] as? NSNumber)?.floatValue ?? v }
  func i(_ k: String, _ v: Int) -> Int { (d[k] as? NSNumber)?.intValue ?? v }
  func a(_ k: String) -> [Float]? { (d[k] as? [Any])?.compactMap { ($0 as? NSNumber)?.floatValue } }
  func s(_ k: String) -> String? { d[k] as? String }
  func list(_ k: String) -> [Cfg] { ((d[k] as? [Any]) ?? []).compactMap { $0 as? [String: Any] }.map { Cfg(d: $0) } }
  func has(_ k: String) -> Bool { d[k] != nil }
}

struct Face { var box: [Float] = [], outer: [V2] = [], inner: [V2] = [], eyeL: [V2] = [], eyeR: [V2] = [], browL: [V2] = [], browR: [V2] = [], nose: [V2] = [], contour: [V2] = [], pupL: [V2] = [], pupR: [V2] = [] }

// inks: 0 black, 1 paper, 2 red, 3 lit red, 4 deep red
let INK: [(Float, Float, Float)] = [(5, 5, 5), (242, 239, 234), (227, 22, 11), (255, 43, 24), (143, 11, 7)]

final class Sheet {
  let w: Int, h: Int
  var tone: Plane          // how much paper shows, 0..1, drawn as strokes
  var hard: Plane          // 1: no strokes here, only black or paper, cut at 0.5
  var jit: Plane           // how unequal neighbouring strokes are (hair)
  var cap: Plane           // the most paper a stroke may take: below 1 the strokes never close up (hair)
  let keep: Bits           // small marks here are meant (eyes, lips): never cleaned away
  var wl: Plane, bl: Plane // above 0: a white line, a black line
  var red: Plane           // above 0.5: red ink instead of paper
  var lit: Plane           // above 0.5: lit red
  var deep: Plane          // above 0.5: deep red
  init(_ w: Int, _ h: Int) { self.w = w; self.h = h; tone = Plane(w, h, 0); hard = Plane(w, h, 0); jit = Plane(w, h, 0); cap = Plane(w, h, 1); keep = Bits(w, h, 0); wl = Plane(w, h, -1); bl = Plane(w, h, -1); red = Plane(w, h, 0); lit = Plane(w, h, 0); deep = Plane(w, h, 0) }
}

// One enlarged row of a plane, cubic.
struct RowUp {
  let ss: Int, w: Int, W: Int; let wt: [Float]; let ix: [Int32]; let wx: [Float]
  init(_ w: Int, _ ss: Int) {
    self.ss = ss; self.w = w; W = w * ss
    func c(_ t: Float) -> [Float] { [cubicW(1 + t, 1 / 3, 1 / 3), cubicW(t, 1 / 3, 1 / 3), cubicW(1 - t, 1 / 3, 1 / 3), cubicW(2 - t, 1 / 3, 1 / 3)] }
    var a: [Float] = [], b: [Int32] = [], x4: [Float] = []
    for i in 0..<ss { let x = (Float(i) + 0.5) / Float(ss) - 0.5; let f = floorf(x); a += c(x - f); a.append(f) }
    wt = a
    for X in 0..<W { let x = (Float(X) + 0.5) / Float(ss) - 0.5, f = floorf(x); b.append(Int32(f)); x4 += c(x - f) }
    ix = b; wx = x4
  }
  func row(_ p: Plane, _ Y: Int, _ tmp: UnsafeMutablePointer<Float>, _ out: UnsafeMutablePointer<Float>) {
    let y = Y / ss, r = Y % ss, y0 = y + Int(wt[r * 5 + 4])
    for x in 0..<w { tmp[x] = 0 }
    for j in 0..<4 { let s = p.p + clampi(y0 - 1 + j, 0, p.h - 1) * w, k = wt[r * 5 + j]; for x in 0..<w { tmp[x] += s[x] * k } }
    wx.withUnsafeBufferPointer { wx in ix.withUnsafeBufferPointer { ix in
      for X in 0..<W {
        let b = Int(ix[X]); let q = X * 4
        if b >= 1 && b + 2 < w { out[X] = tmp[b - 1] * wx[q] + tmp[b] * wx[q + 1] + tmp[b + 1] * wx[q + 2] + tmp[b + 2] * wx[q + 3] }
        else { out[X] = tmp[clampi(b - 1, 0, w - 1)] * wx[q] + tmp[clampi(b, 0, w - 1)] * wx[q + 1] + tmp[clampi(b + 1, 0, w - 1)] * wx[q + 2] + tmp[clampi(b + 2, 0, w - 1)] * wx[q + 3] }
      }
    } }
  }
}

struct Pen { var min: Float = 0.10, full: Float = 0.86, centre: Float = 0.8, jitter: Float = 0.05, gamma: Float = 1, edge: Float = 1, thin: Float = 4 }

// Paper share of a stroke for a tone: nothing, then a hairline at once, then evenly thicker, then solid.
@inline(__always) func duty(_ t: Float, _ p: Pen) -> Float {
  if t <= 0.02 { return 0 }
  let v = p.gamma == 1 ? t : powf(t, p.gamma)
  let d = p.min * smooth(0.02, 0.10, v) + (1 - p.min) * v
  return d >= p.full ? 1 : d
}

// Lightest and darkest tone within r pixels, softened: tells a hard edge from a slow fade.
func around(_ a: Plane, _ r: Int) -> (Plane, Plane) {
  let w = a.w, h = a.h
  func pass(_ s: Plane, _ dx: Int, _ dy: Int, _ mx: Bool) -> Plane {
    let o = Plane(w, h, 0)
    rows(h) { y in for x in 0..<w {
      var v = s.p[y * w + x]
      for j in 1...r { let q = s.p[clampi(y + dy * j, 0, h - 1) * w + clampi(x + dx * j, 0, w - 1)], u = s.p[clampi(y - dy * j, 0, h - 1) * w + clampi(x - dx * j, 0, w - 1)]; v = mx ? max(v, max(q, u)) : min(v, min(q, u)) }
      o.p[y * w + x] = v
    } }
    return o
  }
  return (blur(pass(pass(a, 1, 0, false), 0, 1, false), 1.2), blur(pass(pass(a, 1, 0, true), 0, 1, true), 1.2))
}

// Lightest or darkest value in a square of radius r.
func spread(_ a: Plane, _ r: Int, _ mx: Bool) -> Plane {
  let w = a.w, h = a.h
  func pass(_ s: Plane, _ horiz: Bool) -> Plane {
    let o = Plane(w, h, 0), n = horiz ? w : h, m = horiz ? h : w, st = horiz ? 1 : w, ot = horiz ? w : 1
    rows(m) { j in
      var q = [Int](repeating: 0, count: n), a0 = 0, b0 = 0; let base = j * ot
      for i in 0..<(n + r) {
        if i < n { let v = s.p[base + i * st]; while b0 > a0 && (mx ? s.p[base + q[b0 - 1] * st] <= v : s.p[base + q[b0 - 1] * st] >= v) { b0 -= 1 }; q[b0] = i; b0 += 1 }
        let c = i - r; if c >= 0 { while q[a0] < c - r { a0 += 1 }; o.p[base + c * st] = s.p[base + q[a0] * st] }
      }
    }
    return o
  }
  return pass(pass(a, true), false)
}

func rasterize(_ s: Sheet, _ st: Strokes, _ pen: Pen, ss: Int) -> Bits {
  let W = s.w * ss, H = s.h * ss, o = Bits(W, H, 0), up = RowUp(s.w, ss), inv = 1 / Float(ss)
  let (tlo, thi) = around(s.tone, 3)
  // anything narrower than a stroke cannot be hatched: it is drawn solid
  let r = Int(pen.thin), open = blur(spread(spread(s.tone, r, false), r, true), 1), thin = r > 0 ? zip2(blur(spread(s.tone, 2, true), 1), open) { smooth(0.10, 0.28, $0 - $1) } : Plane(s.w, s.h, 0)
  rows(H) { Y in
    let tmp = UnsafeMutablePointer<Float>.allocate(capacity: s.w), buf = UnsafeMutablePointer<Float>.allocate(capacity: W * 10)
    defer { tmp.deallocate(); buf.deallocate() }
    let T = buf, WL = buf + W, BL = buf + 2 * W, R = buf + 3 * W, LT = buf + 4 * W, DP = buf + 5 * W, HD = buf + 6 * W, LO = buf + 7 * W, HI = buf + 8 * W, TN = buf + 9 * W
    up.row(s.tone, Y, tmp, T); up.row(s.wl, Y, tmp, WL); up.row(s.bl, Y, tmp, BL); up.row(s.red, Y, tmp, R); up.row(s.lit, Y, tmp, LT); up.row(s.deep, Y, tmp, DP)
    up.row(s.hard, Y, tmp, HD); up.row(tlo, Y, tmp, LO); up.row(thi, Y, tmp, HI); up.row(thin, Y, tmp, TN)
    let y = (Float(Y) + 0.5) * inv - 0.5, out = o.p + Y * W
    for X in 0..<W {
      var paper = false
      if WL[X] > 0 { paper = true }
      else if BL[X] > 0 { paper = false }
      else if HI[X] > 0.02 {
        // at a hard edge the tone jumps from one side's value to the other's; in a slow fade it is left alone
        let lo = LO[X], hi = HI[X], e = max(smooth(0.42, 0.72, hi - lo) * pen.edge, TN[X])
        var t = T[X]; let soft = 1 - e
        if e > 0 { let up = TN[X] > 0.02 ? mixf(hi, 1, TN[X]) : hi; t = mixf(t, t > (lo + hi) * 0.5 ? up : lo, e) }
        if HD[X] > 0.5 { paper = T[X] > 0.5 }
        else if t > 0.012 {
          let x = (Float(X) + 0.5) * inv - 0.5, q = st.at(x, y)
          let cx = x - q.off * q.n.x, cy = y - q.off * q.n.y
          if pen.centre > 0 && soft > 0.02 { t += (s.tone.bil(cx, cy) - T[X]) * pen.centre * soft }
          if let nz = st.noise { let j = s.jit.bil(cx, cy); var v = nz.bil(cx, cy) * (pen.jitter + j); if j > 0.01, let lk = st.locks { v += lk.bil(cx, cy) * j * 0.8 }; t += v * min(1, max(0, t) * 6) * min(1, (1 - t) * 6 + 0.2) }
          var d = duty(t, pen); let cp = s.cap.bil(cx, cy); if cp < 0.995 { d = min(pen.min * smooth(0.02, 0.10, t) + (1 - pen.min) * t, 1.18) * cp }
          // at a fork the thinner ink gives way
          let k = smooth(0.12, 0.65, q.fit); d = d < 0.55 ? d * k : 1 - (1 - d) * k
          paper = abs(q.off) * 2 < d * q.s
        }
      }
      if paper { out[X] = R[X] > 0.5 ? (LT[X] > 0.5 ? 3 : (DP[X] > 0.5 ? 4 : 2)) : 1 }
    }
  }
  return o
}

// Connected patches of ink (paper = false: of black) smaller than `area` pixels are filled in.
func despeck(_ b: Bits, paper: Bool, area: Int, keep: Bits? = nil, ss: Int = 1, least: Int = 0) {
  let w = b.w, h = b.h, lab = Bits(w, h, 0)
  var stack = [Int32](); stack.reserveCapacity(1 << 16); var list = [Int32](); list.reserveCapacity(area + 8)
  for s in 0..<b.n where lab.p[s] == 0 && (b.p[s] != 0) == paper {
    stack.removeAll(keepingCapacity: true); list.removeAll(keepingCapacity: true)
    stack.append(Int32(s)); lab.p[s] = 1; var count = 0
    var near: UInt8 = 0
    while let i32 = stack.popLast() {
      let i = Int(i32); count += 1; if count <= area { list.append(i32) }
      let x = i % w, y = i / w
      @inline(__always) func go(_ j: Int) { if (b.p[j] != 0) == paper { if lab.p[j] == 0 { lab.p[j] = 1; stack.append(Int32(j)) } } else if near == 0 { near = b.p[j] } }
      if x + 1 < w { go(i + 1) }; if x > 0 { go(i - 1) }; if y + 1 < h { go(i + w) }; if y > 0 { go(i - w) }
    }
    if count < area {
      if let k = keep, count >= least, k.p[(s / w / ss) * k.w + (s % w) / ss] != 0 { continue }
      let v: UInt8 = paper ? 0 : (near == 0 ? 1 : near); for i in list { b.p[Int(i)] = v }
    }
  }
}
// The same on a soft plane: patches above the cut that are too small are pushed below it (or holes filled).
func dropSmall(_ a: Plane, cut: Float, area: Int, to: Float, above: Bool = true, peak: Float? = nil) {
  let w = a.w, h = a.h, lab = Bits(w, h, 0); var stack = [Int32](), list = [Int32]()
  for s in 0..<a.n where lab.p[s] == 0 && (a.p[s] > cut) == above {
    stack.removeAll(keepingCapacity: true); list.removeAll(keepingCapacity: true); stack.append(Int32(s)); lab.p[s] = 1; var pk: Float = -1e9
    while let i32 = stack.popLast() {
      let i = Int(i32); list.append(i32); pk = max(pk, a.p[i]); let x = i % w, y = i / w
      @inline(__always) func go(_ j: Int) { if (a.p[j] > cut) == above && lab.p[j] == 0 { lab.p[j] = 1; stack.append(Int32(j)) } }
      if x + 1 < w { go(i + 1) }; if x > 0 { go(i - 1) }; if y + 1 < h { go(i + w) }; if y > 0 { go(i - w) }
      if x + 1 < w && y + 1 < h { go(i + w + 1) }; if x > 0 && y + 1 < h { go(i + w - 1) }; if x + 1 < w && y > 0 { go(i - w + 1) }; if x > 0 && y > 0 { go(i - w - 1) }
    }
    if list.count < area || (peak != nil && pk < peak!) { for i in list { a.p[Int(i)] = to } }
  }
}

// Down to the final size: the share of each ink in every pixel, mixed.
func down(_ b: Bits, ss: Int, gamma: Float = 1.6) -> CGImage {
  let w = b.w / ss, h = b.h / ss
  var out = [UInt8](repeating: 255, count: w * h * 4)
  let lin = INK.map { V4(powf($0.0 / 255, gamma), powf($0.1 / 255, gamma), powf($0.2 / 255, gamma), 0) }
  out.withUnsafeMutableBufferPointer { op in
    let q = op.baseAddress!
    rows(h) { y in
      for x in 0..<w {
        var v = V4(), same = true; let first = b.p[y * ss * b.w + x * ss]
        for j in 0..<ss { for i in 0..<ss { let k = b.p[(y * ss + j) * b.w + x * ss + i]; if k != first { same = false }; v += lin[Int(k)] } }
        let o = (y * w + x) * 4
        if same { let c = INK[Int(first)]; q[o] = UInt8(c.0); q[o + 1] = UInt8(c.1); q[o + 2] = UInt8(c.2) }
        else { v /= Float(ss * ss); q[o] = UInt8((powf(v.x, 1 / gamma) * 255).rounded()); q[o + 1] = UInt8((powf(v.y, 1 / gamma) * 255).rounded()); q[o + 2] = UInt8((powf(v.z, 1 / gamma) * 255).rounded()) }
      }
    }
  }
  return cgFrom(out, w, h)
}
