// core.swift: picture buffers, parallel rows, blur, resize, reading and writing files.
import Foundation
import Accelerate
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

typealias V2 = SIMD2<Float>
typealias V4 = SIMD4<Float>

final class Grid<T> {
  let w: Int, h: Int, n: Int
  let p: UnsafeMutablePointer<T>
  init(_ w: Int, _ h: Int, _ v: T) {
    self.w = w; self.h = h; n = w * h
    p = UnsafeMutablePointer<T>.allocate(capacity: max(1, n)); p.initialize(repeating: v, count: n)
  }
  deinit { p.deallocate() }
  @inline(__always) subscript(_ x: Int, _ y: Int) -> T { get { p[y * w + x] } set { p[y * w + x] = newValue } }
  func copy() -> Grid<T> { let g = Grid<T>(w, h, p[0]); g.p.update(from: p, count: n); return g }
}
typealias Plane = Grid<Float>
typealias Img = Grid<V4>
typealias Bits = Grid<UInt8>

@inline(__always) func clampi(_ v: Int, _ a: Int, _ b: Int) -> Int { v < a ? a : (v > b ? b : v) }
@inline(__always) func clampf(_ v: Float, _ a: Float = 0, _ b: Float = 1) -> Float { v < a ? a : (v > b ? b : v) }
@inline(__always) func smooth(_ a: Float, _ b: Float, _ v: Float) -> Float { let t = clampf((v - a) / (b - a)); return t * t * (3 - 2 * t) }
@inline(__always) func mixf(_ a: Float, _ b: Float, _ t: Float) -> Float { a + (b - a) * t }

func rows(_ h: Int, _ f: (Int) -> Void) {
  let k = min(h, 72)
  if k <= 1 { for y in 0..<h { f(y) }; return }
  DispatchQueue.concurrentPerform(iterations: k) { b in
    var y = b * h / k; let e = (b + 1) * h / k
    while y < e { f(y); y += 1 }
  }
}

extension Grid where T == Float {
  @inline(__always) func bil(_ x: Float, _ y: Float) -> Float {
    let fx = x < 0 ? 0 : (x > Float(w - 1) ? Float(w - 1) : x), fy = y < 0 ? 0 : (y > Float(h - 1) ? Float(h - 1) : y)
    let ix = min(Int(fx), w - 2 < 0 ? 0 : w - 2), iy = min(Int(fy), h - 2 < 0 ? 0 : h - 2)
    let tx = fx - Float(ix), ty = fy - Float(iy)
    let q = p + iy * w + ix
    let a = q[0] + (q[1] - q[0]) * tx, b = q[w] + (q[w + 1] - q[w]) * tx
    return a + (b - a) * ty
  }
  func map(_ f: (Float) -> Float) -> Plane { let o = Plane(w, h, 0); rows(h) { y in for i in (y * self.w)..<((y + 1) * self.w) { o.p[i] = f(self.p[i]) } }; return o }
  func range() -> (Float, Float) { var a = Float.infinity, b = -Float.infinity; for i in 0..<n { a = min(a, p[i]); b = max(b, p[i]) }; return (a, b) }
}
extension Grid where T == V4 {
  @inline(__always) func bil(_ x: Float, _ y: Float) -> V4 {
    let fx = x < 0 ? 0 : (x > Float(w - 1) ? Float(w - 1) : x), fy = y < 0 ? 0 : (y > Float(h - 1) ? Float(h - 1) : y)
    let ix = min(Int(fx), w - 2), iy = min(Int(fy), h - 2)
    let tx = fx - Float(ix), ty = fy - Float(iy)
    let q = p + iy * w + ix
    let a = q[0] + (q[1] - q[0]) * tx, b = q[w] + (q[w + 1] - q[w]) * tx
    return a + (b - a) * ty
  }
}
func zip2(_ a: Plane, _ b: Plane, _ f: (Float, Float) -> Float) -> Plane {
  let o = Plane(a.w, a.h, 0)
  rows(a.h) { y in for i in (y * a.w)..<((y + 1) * a.w) { o.p[i] = f(a.p[i], b.p[i]) } }
  return o
}

// ---------- blur ----------
func gaussK(_ s: Float) -> [Float] {
  let r = max(1, Int((s * 3).rounded(.up)))
  var k = [Float](repeating: 0, count: 2 * r + 1), t: Float = 0
  for i in -r...r { let v = expf(-Float(i * i) / (2 * s * s)); k[i + r] = v; t += v }
  for i in 0..<k.count { k[i] /= t }
  return k
}
func blurSmall(_ a: Plane, _ s: Float) -> Plane {
  let k = gaussK(s), r = k.count / 2, w = a.w, h = a.h
  let t = Plane(w, h, 0), o = Plane(w, h, 0)
  k.withUnsafeBufferPointer { kb in
    let kp = kb.baseAddress!
    rows(h) { y in
      let pad = UnsafeMutablePointer<Float>.allocate(capacity: w + 2 * r + 4); defer { pad.deallocate() }
      let src = a.p + y * w
      for i in 0..<r { pad[i] = src[min(w - 1, r - i)]; pad[w + r + i] = src[max(0, w - 2 - i)] }
      (pad + r).update(from: src, count: w)
      vDSP_conv(pad, 1, kp, 1, t.p + y * w, 1, vDSP_Length(w), vDSP_Length(2 * r + 1))
    }
    rows(h) { y in
      let d = o.p + y * w
      for i in -r...r {
        var yy = y + i; if yy < 0 { yy = min(h - 1, -yy) }; if yy >= h { yy = max(0, 2 * h - 2 - yy) }
        var c = kp[i + r]
        vDSP_vsma(t.p + yy * w, 1, &c, d, 1, d, 1, vDSP_Length(w))
      }
    }
  }
  return o
}
func shrink(_ a: Plane, _ f: Int) -> Plane {
  let w = max(2, (a.w + f - 1) / f), h = max(2, (a.h + f - 1) / f), o = Plane(w, h, 0)
  rows(h) { y in
    for x in 0..<w {
      var s: Float = 0, c: Float = 0
      for j in (y * f)..<min(a.h, y * f + f) { for i in (x * f)..<min(a.w, x * f + f) { s += a.p[j * a.w + i]; c += 1 } }
      o.p[y * w + x] = c > 0 ? s / c : a.p[min(a.h - 1, y * f) * a.w + min(a.w - 1, x * f)]
    }
  }
  return o
}
// Wide blurs run on a smaller copy.
func blur(_ a: Plane, _ s: Float) -> Plane {
  if s < 0.25 { return a.copy() }
  if s <= 10 { return blurSmall(a, s) }
  let f = max(2, Int(s / 4))
  let q = blurSmall(shrink(a, f), max(0.5, sqrtf(s * s - Float(f * f - 1) / 12) / Float(f)))
  let o = Plane(a.w, a.h, 0), k = 1 / Float(f)
  rows(a.h) { y in for x in 0..<a.w { o.p[y * a.w + x] = q.bil((Float(x) + 0.5) * k - 0.5, (Float(y) + 0.5) * k - 0.5) } }
  return blurSmall(o, Float(f) * 0.5)
}
func split(_ a: Img) -> [Plane] {
  let o = (0..<4).map { _ in Plane(a.w, a.h, 0) }
  rows(a.h) { y in for i in (y * a.w)..<((y + 1) * a.w) { let v = a.p[i]; o[0].p[i] = v.x; o[1].p[i] = v.y; o[2].p[i] = v.z; o[3].p[i] = v.w } }
  return o
}
func merge(_ q: [Plane]) -> Img {
  let o = Img(q[0].w, q[0].h, V4())
  rows(o.h) { y in for i in (y * o.w)..<((y + 1) * o.w) { o.p[i] = V4(q[0].p[i], q[1].p[i], q[2].p[i], q.count > 3 ? q[3].p[i] : 0) } }
  return o
}
func blur(_ a: Img, _ s: Float) -> Img { merge(split(a).map { blur($0, s) }) }

// ---------- resize: separable cubic (Mitchell family), wide enough when shrinking ----------
func cubicW(_ x0: Float, _ B: Float, _ C: Float) -> Float {
  let x = abs(x0)
  if x < 1 { return ((12 - 9 * B - 6 * C) * x * x * x + (-18 + 12 * B + 6 * C) * x * x + (6 - 2 * B)) / 6 }
  if x < 2 { return ((-B - 6 * C) * x * x * x + (6 * B + 30 * C) * x * x + (-12 * B - 48 * C) * x + (8 * B + 24 * C)) / 6 }
  return 0
}
func taps(_ n: Int, _ m: Int, _ a0: Float, _ span: Float, _ B: Float, _ C: Float) -> (Int, [Int32], [Float]) {
  let k = span / Float(m), s = max(1, k), r = Int((2 * s).rounded(.up)), c = 2 * r + 1
  var idx = [Int32](repeating: 0, count: m * c), wt = [Float](repeating: 0, count: m * c)
  for i in 0..<m {
    let x = a0 + (Float(i) + 0.5) * k - 0.5, b = Int(floorf(x)); var t: Float = 0
    for j in 0..<c { let q = b - r + j; let v = cubicW((x - Float(q)) / s, B, C); idx[i * c + j] = Int32(clampi(q, 0, n - 1)); wt[i * c + j] = v; t += v }
    for j in 0..<c { wt[i * c + j] /= t }
  }
  return (c, idx, wt)
}
func resize(_ a: Img, _ w: Int, _ h: Int, crop: (Float, Float, Float, Float)? = nil, B: Float = 0, C: Float = 0.5) -> Img {
  let cr = crop ?? (0, 0, Float(a.w), Float(a.h))
  let (cx, ix, wx) = taps(a.w, w, cr.0, cr.2, B, C), (cy, iy, wy) = taps(a.h, h, cr.1, cr.3, B, C)
  let t = Img(w, a.h, V4()), o = Img(w, h, V4())
  rows(a.h) { y in
    let s = a.p + y * a.w
    for x in 0..<w { var v = V4(); for j in 0..<cx { v += s[Int(ix[x * cx + j])] * wx[x * cx + j] }; t.p[y * w + x] = v }
  }
  rows(h) { y in
    let d = o.p + y * w
    for j in 0..<cy { let s = t.p + Int(iy[y * cy + j]) * w, k = wy[y * cy + j]; if k == 0 { continue }; for x in 0..<w { d[x] += s[x] * k } }
  }
  return o
}
func resize(_ a: Plane, _ w: Int, _ h: Int, crop: (Float, Float, Float, Float)? = nil, B: Float = 0, C: Float = 0.5) -> Plane {
  split(resize(merge([a, a, a]), w, h, crop: crop, B: B, C: C))[0]
}

// ---------- files ----------
func die(_ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(1) }
func rgba(_ img: CGImage) -> [UInt8] {
  let w = img.width, h = img.height
  var b = [UInt8](repeating: 0, count: w * h * 4)
  b.withUnsafeMutableBytes { q in
    let c = CGContext(data: q.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    c.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
  }
  return b
}
func toImg(_ img: CGImage) -> Img {
  let b = rgba(img), o = Img(img.width, img.height, V4()), w = img.width
  b.withUnsafeBufferPointer { q in rows(o.h) { y in for x in 0..<w { let i = (y * w + x) * 4; o.p[y * w + x] = V4(Float(q[i]), Float(q[i + 1]), Float(q[i + 2]), 255) / 255 } } }
  return o
}
func loadCG(_ path: String) -> CGImage {
  guard let s = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil), let i = CGImageSourceCreateImageAtIndex(s, 0, nil) else { die("cannot read \(path)") }
  return i
}
func cgFrom(_ b: [UInt8], _ w: Int, _ h: Int) -> CGImage {
  let d = CGDataProvider(data: Data(b) as CFData)!
  return CGImage(width: w, height: h, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: d, decode: nil, shouldInterpolate: false, intent: .defaultIntent)!
}
func savePNG(_ img: CGImage, _ path: String) {
  guard let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, UTType.png.identifier as CFString, 1, nil) else { die("cannot write \(path)") }
  CGImageDestinationAddImage(d, img, nil); CGImageDestinationFinalize(d)
}
func savePlane(_ a: Plane, _ path: String, _ lo: Float = 0, _ hi: Float = 1) {
  var b = [UInt8](repeating: 255, count: a.n * 4)
  for i in 0..<a.n { let v = UInt8(clampf((a.p[i] - lo) / (hi - lo)) * 255); b[i * 4] = v; b[i * 4 + 1] = v; b[i * 4 + 2] = v }
  savePNG(cgFrom(b, a.w, a.h), path)
}
func saveImg(_ a: Img, _ path: String) {
  var b = [UInt8](repeating: 255, count: a.n * 4)
  for i in 0..<a.n { let v = a.p[i]; b[i * 4] = UInt8(clampf(v.x) * 255); b[i * 4 + 1] = UInt8(clampf(v.y) * 255); b[i * 4 + 2] = UInt8(clampf(v.z) * 255) }
  savePNG(cgFrom(b, a.w, a.h), path)
}
var clock0 = Date()
func tick(_ s: String) { if verbose { let n = Date(); print(String(format: "  %5.2fs %@", n.timeIntervalSince(clock0), s)); clock0 = n } }
nonisolated(unsafe) var verbose = false
