// look.swift: reads the photograph the way an inker does: big shapes, light, skin, hair, features, contours, what is red.
//
// What can be set, after a photograph's name as key=value or in settings.json. Places and sizes are shares of the picture, from its top
// left corner; what stands after each is what it is without being set.
//   w               how many points across the drawing is (1600)
//   crop            [x, y, width, height], the part of the photograph that is drawn
//   seed            another number, another hand
// Light
//   black, white    how much of the picture falls to black (0.62) and stays plain paper (0.06); lo and hi set the same two as tones
//   gam             the tones between them: above 1 darker, below 1 lighter (1)
//   loc             how far a place is judged by its surroundings rather than by the whole (0.6)
//   bg, bgCut       how fast what is behind people falls to black (1.35), and from where (0.14)
//   skinCut, skinW  where light turns to shadow on a face (0.45), and how softly (0.34)
// Red
//   red             0: nothing red but lips
//   sat, hue        what counts as red: [none, whole] by strength ([0.58,0.7]), and [none, whole, whole, none] round the colour wheel
//   rlo, rhi        the darkest and the lightest tone of it (0.2, 0.72): both lower for red cloth in the dark
//   deep, lit       the tone under which it is dark red (0.3), and over which bright red (2, never)
//   lips            0: lips are left unpainted
//   women           [[x0, y0, x1, y1] ...]: only the mouths inside these boxes are painted; the others are men's
// Lines
//   wl, bl          how clear a white line (0.05) or a black one (0.055) must be to be drawn: less gives more lines
//   hs, lean        the space between the hatching's strokes (7.5 points) and their slant (20 degrees)
// Set by hand for one place: lists of shapes, each {"c": [x, y], "r": [across, down], "rot": degrees} or {"poly": [[x, y] ...]}, with "soft"
// for its edge
//   black           plain black
//   plain           one even "tone", 0 black to 1 paper
//   touch           "tone" to add, "mul" to multiply by, "red" 0 to 1, "lines" 0 to 1, "hard": 1 for no hatching, "deep": 1 dark, -1 bright
//                   A tone may run on to "tone2": along "axis" [[x, y], [x, y]], from the line "la" to the line "lb" (a fold), or from "ctr" out to
//                   "rad" (round light; without them, those of the shape itself). "ease" bends the way there, and "fade" (one or two pairs of
//                   points) lets it sink by "fadeBy" from the first of a pair to the second. The shapes of "draw" take the same.
//   zone            its own lo, hi, gam and loc
//   skin, notskin, hair, nothair    where the program takes one thing for another
//   locks, comb     which way the hair runs
//   strokes         "ang" and "hs" of the hatching there
//   dots            sequins: a point of light for every glint
//   draw            a stroke of the pen, {"p": [[x, y] ...], "w": width, "ink": "paper", "black", "red" or "deep"}; with "fill": 1 a shape
//   eye, mouth      drawn by hand, for a face too small in the photograph
// faces=0 looks for no faces, mask=0 for no people.
import Foundation
import CoreGraphics

func lum(_ a: Img, _ m: V4) -> Plane { let o = Plane(a.w, a.h, 0); rows(a.h) { y in for i in (y * a.w)..<((y + 1) * a.w) { let v = a.p[i] * m; o.p[i] = v.x + v.y + v.z } }; return o }
func each(_ w: Int, _ h: Int, _ f: (Int) -> Void) { rows(h) { y in for i in (y * w)..<((y + 1) * w) { f(i) } } }

func pct(_ a: Plane, _ q: Float, where m: ((Int) -> Bool)? = nil) -> Float {
  var h = [Int](repeating: 0, count: 1025), t = 0
  for i in stride(from: 0, to: a.n, by: 3) where m?(i) ?? true { h[clampi(Int(a.p[i] * 1024), 0, 1024)] += 1; t += 1 }
  if t == 0 { return q }
  var c = 0; let g = Int(Float(t) * q); for i in 0...1024 { c += h[i]; if c >= g { return Float(i) / 1024 } }
  return 1
}

// Soft masks from the settings: ellipse {c, r, rot} or polygon {poly}, all in shares of the picture.
var CROP: [Float] = [0, 0, 1, 1]
func shapeMask(_ s: Cfg, _ w: Int, _ h: Int) -> Plane {
  let q = 3, W = max(8, w / q), H = max(8, h / q)
  var b = [UInt8](repeating: 0, count: W * H)
  b.withUnsafeMutableBytes { p in
    let c = CGContext(data: p.baseAddress, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
    let sx = CGFloat(W) / CGFloat(CROP[2]), sy = CGFloat(H) / CGFloat(CROP[3])
    c.translateBy(x: 0, y: CGFloat(H)); c.scaleBy(x: sx, y: -sy); c.translateBy(x: -CGFloat(CROP[0]), y: -CGFloat(CROP[1])); c.setFillColor(gray: 1, alpha: 1)
    if let e = s.a("c") {
      let r = s.a("r") ?? [0.1, 0.1], rot = CGFloat(s.f("rot", 0)) * .pi / 180, asp = sy / sx
      let path = CGMutablePath(); let n = 72
      for i in 0..<n { let a = CGFloat(i) / CGFloat(n) * 2 * .pi, x = cos(a) * CGFloat(r[0]), y = sin(a) * CGFloat(r.count > 1 ? r[1] : r[0]) * asp
        let X = x * cos(rot) - y * sin(rot), Y = (x * sin(rot) + y * cos(rot)) / asp
        let pt = CGPoint(x: CGFloat(e[0]) + X, y: CGFloat(e[1]) + Y); i == 0 ? path.move(to: pt) : path.addLine(to: pt) }
      path.closeSubpath(); c.addPath(path); c.fillPath()
    }
    if let poly = s.d["poly"] as? [[NSNumber]], poly.count > 2 {
      c.beginPath(); c.addLines(between: poly.map { CGPoint(x: $0[0].doubleValue, y: $0[1].doubleValue) }); c.closePath(); c.fillPath()
    }
  }
  let m = Plane(W, H, 0); for i in 0..<m.n { m.p[i] = Float(b[i]) / 255 }
  let g = resize(blur(m, max(0.5, s.f("soft", 0.012) * Float(W) / CROP[2])), w, h, B: 1 / 3, C: 1 / 3)
  return s.f("inv", 0) > 0 ? g.map { 1 - clampf($0) } : g.map { clampf($0) }
}
func masks(_ l: [Cfg], _ w: Int, _ h: Int) -> Plane { let o = Plane(w, h, 0); for s in l { let m = shapeMask(s, w, h); each(w, h) { o.p[$0] = max(o.p[$0], m.p[$0]) } }; return o }

func closedCurve(_ p: [V2], _ n: Int = 8) -> [V2] {
  var o = [V2](); let c = p.count
  for i in 0..<c {
    let a = p[(i + c - 1) % c], b = p[i], d = p[(i + 1) % c], e = p[(i + 2) % c]
    for k in 0..<n { let t = Float(k) / Float(n), t2 = t * t, t3 = t2 * t
      let q0 = 2 * b + (d - a) * t, q1 = (2 * a - 5 * b + 4 * d - e) * t2, q2 = (3 * b - a - 3 * d + e) * t3
      o.append((q0 + q1 + q2) * 0.5) }
  }
  return o
}
func openCurve(_ p: [V2], _ n: Int = 10) -> [V2] {
  var o = [V2](); let c = p.count
  for i in 0..<(c - 1) {
    let a = p[max(0, i - 1)], b = p[i], d = p[i + 1], e = p[min(c - 1, i + 2)]
    for k in 0..<n { let t = Float(k) / Float(n), t2 = t * t, t3 = t2 * t
      let q0 = 2 * b + (d - a) * t, q1 = (2 * a - 5 * b + 4 * d - e) * t2, q2 = (3 * b - a - 3 * d + e) * t3
      o.append((q0 + q1 + q2) * 0.5) }
  }
  o.append(p[c - 1]); return o
}
func fillPoly(_ p: [V2], _ w: Int, _ h: Int, soft: Float) -> Plane {
  var b = [UInt8](repeating: 0, count: w * h)
  b.withUnsafeMutableBytes { q in
    let c = CGContext(data: q.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
    c.translateBy(x: 0, y: CGFloat(h)); c.scaleBy(x: 1, y: -1); c.setFillColor(gray: 1, alpha: 1)
    c.beginPath(); c.addLines(between: p.map { CGPoint(x: CGFloat($0.x) + 0.5, y: CGFloat($0.y) + 0.5) }); c.closePath(); c.fillPath()
  }
  let m = Plane(w, h, 0); for i in 0..<m.n { m.p[i] = Float(b[i]) / 255 }
  return soft > 0.2 ? blur(m, soft) : m
}
// A brush stroke along a curve with a width at every point; adds (half width - distance) to a line plane, so above 0 is ink.
func brush(_ o: Plane, _ c: [V2], _ wd: (Float) -> Float, gain: Float = 1, reach: Float = 3) {
  if c.count < 2 { return }
  var len = [Float(0)]; for i in 1..<c.count { let d = c[i] - c[i - 1]; len.append(len[i - 1] + sqrtf(d.x * d.x + d.y * d.y)) }
  let total = max(0.001, len.last!), mxw = (0...20).map { wd(Float($0) / 20) }.max()! + reach
  let x0 = clampi(Int(c.map { $0.x }.min()! - mxw), 0, o.w - 1), x1 = clampi(Int(c.map { $0.x }.max()! + mxw), 0, o.w - 1), y0 = clampi(Int(c.map { $0.y }.min()! - mxw), 0, o.h - 1), y1 = clampi(Int(c.map { $0.y }.max()! + mxw), 0, o.h - 1)
  for y in y0...y1 { for x in x0...x1 {
    var best: Float = -1e9; let p = V2(Float(x), Float(y))
    for i in 1..<c.count {
      let a = c[i - 1], b = c[i], d = b - a, l = d.x * d.x + d.y * d.y, t = l > 0 ? clampf(((p.x - a.x) * d.x + (p.y - a.y) * d.y) / l) : 0
      let q = p - (a + d * t), u = (len[i - 1] + (len[i] - len[i - 1]) * t) / total
      best = max(best, wd(u) - sqrtf(q.x * q.x + q.y * q.y))
    }
    if best > -reach { o[x, y] = max(o[x, y], best * gain) }
  } }
}

func split2(_ a: Grid<V2>, _ k: Int) -> Plane { let o = Plane(a.w, a.h, 0); each(a.w, a.h) { o.p[$0] = a.p[$0][k] }; return o }

// Directions drawn by hand: lines combed over the hair, spread to every pixel (as the doubled angle).
func combField(_ lines: [[V2]], _ w: Int, _ h: Int) -> Grid<V2> {
  var at = [V2](), tg = [V2]()
  for l in lines where l.count > 1 { let q = openCurve(l, 6); for i in 1..<q.count { let d = q[i] - q[i - 1], n = d.x * d.x + d.y * d.y; if n > 1e-6 { at.append((q[i] + q[i - 1]) * 0.5); tg.append(V2(d.x * d.x - d.y * d.y, 2 * d.x * d.y) / n) } } }
  let s = 8, W = w / s + 2, H = h / s + 2, a = Plane(W, H, 0), b = Plane(W, H, 0), r0 = Float(w) * 0.012
  rows(H) { y in for x in 0..<W {
    let p = V2(Float(x * s), Float(y * s)); var v = V2(), t: Float = 0
    for i in 0..<at.count { let d = at[i] - p, q = d.x * d.x + d.y * d.y + r0 * r0, k = 1 / (q * sqrtf(q)); v += tg[i] * k; t += k }
    a[x, y] = v.x / max(t, 1e-20); b[x, y] = v.y / max(t, 1e-20)
  } }
  let o = Grid<V2>(w, h, V2()); rows(h) { y in for x in 0..<w { o[x, y] = V2(a.bil(Float(x) / Float(s), Float(y) / Float(s)), b.bil(Float(x) / Float(s), Float(y) / Float(s))) } }
  return o
}
struct Job { var sheet: Sheet; var strokes: Strokes; var pen: Pen }

func study(_ src: Img, _ c: Cfg, faces facesIn: [Face], person: Plane?, dbg: String?) -> Job {
  // --- size and crop
  let cr = c.a("crop") ?? [0, 0, 1, 1]; CROP = cr
  let crop = (cr[0] * Float(src.w), cr[1] * Float(src.h), cr[2] * Float(src.w), cr[3] * Float(src.h))
  let W = c.i("w", 1600), H = Int((Float(W) * crop.3 / crop.2).rounded())
  let up = Float(W) / crop.2, px = max(1, up)            // px: how many of our pixels one photo pixel covers
  let im0 = resize(src, W, H, crop: crop, B: 1 / 3, C: 1 / 3)
  let P = person.map { resize($0, W, H, crop: (cr[0] * Float($0.w), cr[1] * Float($0.h), cr[2] * Float($0.w), cr[3] * Float($0.h)), B: 1 / 3, C: 1 / 3).map { clampf($0) } }
  func at(_ p: [V2]) -> [V2] { p.map { V2(($0.x - crop.0) * up - 0.5, ($0.y - crop.1) * up - 0.5) } }
  func hand(_ c: Cfg, _ k: String) -> [V2] { ((c.d[k] as? [[NSNumber]]) ?? []).map { V2(($0[0].floatValue * Float(src.w) - crop.0) * up - 0.5, ($0[1].floatValue * Float(src.h) - crop.1) * up - 0.5) } }
  func dump(_ p: Plane, _ n: String, _ lo: Float = 0, _ hi: Float = 1) { if let d = dbg { savePlane(p, "\(d)-\(n).png", lo, hi) } }
  func dump(_ p: Img, _ n: String) { if let d = dbg { saveImg(p, "\(d)-\(n).png") } }
  tick("read \(W)x\(H), x\(up)")

  // --- big clean shapes
  var im = im0
  let sd = c.f("sd", 0.5) * px + 0.6, stf = c.f("st", 2.2) * px + 1.5, rs = c.f("rs", 0.07)
  for _ in 0..<c.i("clean", 2) { let f = makeFlow(im, sd: sd, st: stf); im = acrossFlow(im, f, 0.7 * px + 0.5, rs: rs); im = alongFlow(im, f, c.f("along", 1.8) * px + 1.5, rs: rs * 2.5) }
  let fine = im                                         // still has the details: for lines, hair and features
  let kr = c.f("kuw", 5)
  if kr >= 2 { let f = makeFlow(im, sd: sd, st: stf + 1); im = kuwahara(im, f, radius: kr, q: c.f("kq", 8)) }
  for _ in 0..<c.i("cef", 2) { let f = makeFlow(im, sd: sd, st: stf + 1); im = alongFlow(im, f, c.f("cefS", 5), rs: 0.25); im = shock(im, blur(lum(im, V4(0.4, 0.45, 0.15, 0)), 1), f, c.f("shC", 1.6), 1, 0.8) }
  tick("shapes")

  // --- faces in our pixels
  struct Head { var f: Face; var poly: [V2]; var mid: V2; var up: V2; var hgt: Float; var wid: Float }
  var heads = [Head]()
  for f in facesIn where f.contour.count > 10 && f.browL.count > 2 {
    var g = Face(); g.box = f.box; g.outer = at(f.outer); g.inner = at(f.inner); g.eyeL = at(f.eyeL); g.eyeR = at(f.eyeR); g.browL = at(f.browL); g.browR = at(f.browR); g.nose = at(f.nose); g.contour = at(f.contour)
    let k = g.contour, chin = k[k.count / 2], brows = g.browL + g.browR, bm = brows.reduce(V2(), +) / Float(brows.count)
    var u = bm - chin; let l = sqrtf(u.x * u.x + u.y * u.y); u /= l
    let a = k[0], b = k[k.count - 1], cm = (a + b) * 0.5, hx = (a - b) * 0.5, top = bm + u * l * c.f("forehead", 0.55)
    var poly = k; for i in 1..<12 { let t = Float(i) / 12 * Float.pi; poly.append(cm - hx * cosf(t) + (top - cm) * sinf(t)) }
    heads.append(Head(f: g, poly: poly, mid: (chin + top) * 0.5, up: u, hgt: l * (1 + c.f("forehead", 0.55)), wid: sqrtf(hx.x * hx.x + hx.y * hx.y) * 2))
  }
  let faceM = Plane(W, H, 0), nearHead = Plane(W, H, 0)
  for h in heads {
    let m = fillPoly(closedCurve(h.poly, 3), W, H, soft: 2)
    let r = V2(h.up.y, -h.up.x)
    each(W, H) { i in
      faceM.p[i] = max(faceM.p[i], m.p[i])
      let d = V2(Float(i % W), Float(i / W)) - h.mid, x = (d.x * r.x + d.y * r.y) / (h.hgt * 1.25), y = (d.x * h.up.x + d.y * h.up.y) / (h.hgt * 1.25), yy = y < 0 ? y * 0.72 : y
      nearHead.p[i] = max(nearHead.p[i], 1 - smooth(0.85, 1.05, sqrtf(x * x + yy * yy)))
    }
  }
  // small faces keep more of the photograph
  if let h = heads.first, h.wid < 330 { let k = 1 - smooth(200, 330, h.wid), m = blur(faceM, 6); each(W, H) { im.p[$0] += (fine.p[$0] - im.p[$0]) * (k * smooth(0.05, 0.5, m.p[$0])) } }
  dump(im0, "0"); dump(im, "1")

  // --- light
  let mx = c.a("mix") ?? [0.45, 0.42, 0.13], mixV = V4(mx[0], mx[1], mx[2], 0)
  let L = lum(im, mixV), Lf = lum(fine, mixV), big = blur(L, c.f("locR", 0.05) * Float(W)), loc = c.f("loc", 0.6)
  let V = zip2(L, big) { $0 + ($0 - $1) * loc }
  let lo = c.has("lo") ? c.f("lo", 0) : pct(V, c.f("black", 0.62)), hi = c.has("hi") ? c.f("hi", 1) : max(lo + 0.08, pct(V, 1 - c.f("white", 0.06)))
  let gam = c.f("gam", 1), reg = c.f("reg", 0.85)
  // every lit thing has its own white: the light is measured against the brightest nearby, down to a floor
  let peak = blur(spread(blur(V, 2), Int(c.f("regR", 0.018) * Float(W)), true), c.f("regR", 0.018) * Float(W)), hiMin = lo + (hi - lo) * c.f("hiMin", 0.45)
  let sheet = Sheet(W, H), T = Plane(W, H, 0), beta = c.f("regLo", 0.32)
  // blackest and whitest tone of the place: h is its white; the brighter the place, the higher its black
  func scale(_ v: Float, _ pk: Float, _ lo: Float, _ hi: Float, _ hm: Float, _ rg: Float, _ be: Float, _ g: Float) -> Float {
    let h = rg > 0 ? max(hm, min(hi, pk * rg)) : hi, l = lo + (h - lo) * be * smooth(hm, hi, h)
    return powf(clampf((v - l) / max(0.02, h - l)), g)
  }
  each(W, H) { T.p[$0] = scale(V.p[$0], peak.p[$0], lo, hi, hiMin, reg, beta, gam) }
  let zBl = Plane(W, H, 0), zWl = Plane(W, H, 0)
  for z in c.list("zone") { // another tone scale for one area
    let m = shapeMask(z, W, H), zl = z.f("lo", lo), zh = z.f("hi", hi), zg = z.f("gam", 1), zc = z.f("loc", loc), k = z.f("fine", 0)
    let q = k > 0 ? zip2(L, Lf) { mixf($0, $1, k) } : L, zr = blur(q, z.f("locR", 0.05) * Float(W)), fx = z.f("reg", 0), rl = z.f("regLo", beta), hm = zl + (zh - zl) * z.f("hiMin", 0.45)
    each(W, H) { let a = m.p[$0]; if a > 0.002 { let v = q.p[$0] + (q.p[$0] - zr.p[$0]) * zc; T.p[$0] = mixf(T.p[$0], scale(v, peak.p[$0], zl, zh, hm, fx, rl, zg), a); zBl.p[$0] = mixf(zBl.p[$0], z.f("bl", 0), a); zWl.p[$0] = mixf(zWl.p[$0], z.f("wl", 0), a) } }
  }

  // --- colours: what is red, what is skin
  let hueA = c.a("hue") ?? [-0.45, -0.30, 0.13, 0.22], satA = c.a("sat") ?? [0.58, 0.70]
  let soft = blur(im, 1.5), red = Plane(W, H, 0), skin = Plane(W, H, 0)
  each(W, H) { i in
    let v = soft.p[i], a = max(v.x, max(v.y, v.z)), b = min(v.x, min(v.y, v.z)); if v.x < a || a < 0.04 { return }
    let s = (a - b) / a, h = (v.y - v.z) / max(0.001, a - b)
    red.p[i] = smooth(satA[0], satA[1], s) * smooth(hueA[0], hueA[1], h) * (1 - smooth(hueA[2], hueA[3], h)) * smooth(0.05, 0.1, a)
    var k = smooth(0.05, 0.12, a) * smooth(0.10, 0.24, h) * (1 - smooth(0.85, 1.0, h)) * smooth(0.08, 0.18, s) * (1 - smooth(0.80, 0.92, s))
    if let m = P { k *= smooth(0.3, 0.7, m.p[i]) } else { k = 0 }
    skin.p[i] = k
  }
  if c.f("red", 1) <= 0 { each(W, H) { red.p[$0] = 0 } }
  let skinS = blur(zip2(skin, faceM) { max($0, $1) }, 4)
  let skinM = c.has("skin") ? masks(c.list("skin"), W, H) : skinS.map { smooth(0.35, 0.65, $0) }
  for s in c.list("notskin") { let m = shapeMask(s, W, H); each(W, H) { skinM.p[$0] *= 1 - m.p[$0] } }
  let redB = blur(red, c.f("redB", 2.5))
  // the red is one shape, not slivers along the skin
  each(W, H) { redB.p[$0] *= 1 - faceM.p[$0] * c.f("faceNoRed", 1) }
  let rmin = Int(c.f("redMin", 0.0012) * Float(W * H)); dropSmall(redB, cut: 0.5, area: rmin, to: 0); dropSmall(redB, cut: 0.5, area: rmin, to: 1, above: false)
  let redP = redB
  let Lr = lum(im, V4(1, 0, 0, 0)), bigR = blur(Lr, c.f("locR", 0.05) * Float(W)), rlo = c.f("rlo", 0.20), rhi = c.f("rhi", 0.72), rloc = c.f("rloc", 0.5)
  let Vr = zip2(Lr, bigR) { clampf(($0 + ($0 - $1) * rloc - rlo) / (rhi - rlo)) }

  // --- background falls to black
  // (the dark half of it; what is lit stays lit)
  let bg = c.f("bg", 1.35), bgCut = c.f("bgCut", 0.14)
  let bgK = c.f("bgMul", 1)
  if let m = P { each(W, H) { T.p[$0] = mixf(powf(max(0, (T.p[$0] - bgCut) / (1 - bgCut)), bg) * bgK, T.p[$0], smooth(0.3, 0.7, m.p[$0])) } }

  // --- skin: one light side, one clear shadow
  if c.f("skinOn", 1) > 0 {
    let isF: (Int) -> Bool = { faceM.p[$0] > 0.6 }
    let dark = heads.isEmpty ? lo : pct(L, 0.12, where: isF), light = heads.isEmpty ? hi : pct(L, 0.88, where: isF)
    let cut = c.f("skinCut", 0.45), wd = c.f("skinW", 0.34), a = dark + (light - dark) * (cut - wd * 0.5), b = dark + (light - dark) * (cut + wd * 0.5)
    if verbose { print(String(format: "  tone %.3f..%.3f  face %.3f..%.3f  skin %.3f..%.3f", lo, hi, dark, light, a, b)) }
    let Ls = blur(L, 0.5 * px), k = c.f("skinK", 1)
    let sl = c.f("skinLoc", 0.6), pk = blur(spread(blur(L, 3), Int(0.03 * Float(W)), true), 0.03 * Float(W))
    each(W, H) { let bd = 1 - faceM.p[$0], q = mixf(1, clampf((pk.p[$0] - dark) / max(0.02, light - dark), 0.45, 1.25), sl * bd), a1 = dark + (a - dark) * q, b1 = dark + (b - dark) * q * mixf(1, c.f("bodyW", 1.35), bd), t = clampf((Ls.p[$0] - a1) / max(0.01, b1 - a1)); T.p[$0] = mixf(T.p[$0], t, skinM.p[$0] * k) }
  }
  each(W, H) { i in let r = redP.p[i]; if r > 0.02 {
    let w = T.p[i] * (1 - smooth(0.12, 0.5, r) * (1 - smooth(0.55, 0.85, T.p[i]))), q = Vr.p[i] * smooth(0.42, 0.75, r)
    T.p[i] = r > 0.5 ? q : w
  } }

  // --- lines
  let lf = makeFlow(fine, sd: sd, st: stf + c.f("lineT", 1.5))
  let ln = zip2(Lf, blur(Lf, 14)) { $0 / ($1 + 0.10) }
  let lc = c.f("lineC", 0.5) * px + 0.9
  let D = alongFlow(acrossDoG(ln, lf, lc), lf, c.f("lineL", 2.2) * px + 8)
  let gw = c.f("wl", 0.05), gb = c.f("bl", 0.055)
  sheet.wl = zip2(D, zWl) { ($0 - gw + $1) * 14 }      // a zone may ask for more lines (+) or fewer (-)
  sheet.bl = zip2(D, zBl) { (-$0 - gb + $1) * 14 }
  let sk = c.f("skinBl", 0.05)
  each(W, H) { let k = skinM.p[$0]; sheet.bl.p[$0] -= k * sk * 14; sheet.wl.p[$0] -= k * c.f("skinWl", 0.05) * 14 }
  tick("light, lines")

  // --- hair: locks that follow the hair
  let hairM: Plane
  if c.has("hair") { hairM = masks(c.list("hair"), W, H) }
  else if let m = P { hairM = Plane(W, H, 0); let sb = blur(skinM, 5); each(W, H) { hairM.p[$0] = nearHead.p[$0] * smooth(0.3, 0.7, m.p[$0]) * (1 - smooth(0.25, 0.6, sb.p[$0])) * (1 - smooth(0.2, 0.5, redB.p[$0])) }; if c.f("hairOn", 1) <= 0 { each(W, H) { hairM.p[$0] = 0 } } }
  else { hairM = Plane(W, H, 0) }
  if !c.has("hair") { let q = blur(hairM, 3); dropSmall(q, cut: 0.5, area: W * H / 260, to: 1, above: false); dropSmall(q, cut: 0.5, area: W * H / 400, to: 0); each(W, H) { hairM.p[$0] = q.p[$0] } }
  for s in c.list("nothair") { let m = shapeMask(s, W, H); each(W, H) { hairM.p[$0] *= 1 - m.p[$0] } }
  let anyHair = c.has("hair") || pct(hairM, 0.995) > 0.5
  var hairDir: Grid<V2>? = nil
  if anyHair {
    var hf = makeFlow(fine, sd: 0.35 * px + 0.5, st: c.f("hairT", 1.8) * px + 4, norm: c.f("hairN", 1.4))
    let locks = c.list("locks"), cl = ((c.d["comb"] as? [Any]) ?? []).map { hand(Cfg(d: ["p": $0]), "p") } + locks.map { hand($0, "p") }
    if !cl.isEmpty {
      let cf = combField(cl, W, H), k = c.f("combK", 0.85), t = Grid<V2>(W, H, V2())
      each(W, H) { i in let q = hf.t.p[i], v = V2(q.x * q.x - q.y * q.y, 2 * q.x * q.y) * hf.a.p[i] * (1 - k) + cf.p[i] * k, a = 0.5 * atan2f(v.y, v.x); t.p[i] = V2(cosf(a), sinf(a)) }
      hf = Flow(t: t, a: hf.a)
    }
    let La = alongFlow(Lf, hf, c.f("hairL", 3) * px + 6), nb = blur(Lf, 5 * px + 8), hn = zip2(La, nb) { $0 / ($1 + 0.05) }
    let c1 = c.f("hairC", 0.45) * px + 1.0
    let d1 = alongFlow(acrossDoG(hn, hf, c1), hf, 2 * px + 6), d2 = alongFlow(acrossDoG(hn, hf, c1 * 2.1), hf, 2 * px + 6)
    let isH: (Int) -> Bool = { hairM.p[$0] > 0.6 }
    let Lb = blur(La, 1.6 * px + 2), h0 = pct(Lb, c.f("hair0", 0.35), where: isH), h1 = pct(Lb, c.f("hair1", 0.97), where: isH)
    let hg = c.f("hairG", 1), hb = c.f("hairB", 0.62), Th = Plane(W, H, 0)
    if verbose { print(String(format: "  hair %.3f..%.3f", h0, h1)) }
    each(W, H) { i in
      let light = clampf((Lb.p[i] - h0) / max(0.02, h1 - h0), 0, 1.15)
      let s = clampf(d1.p[i] * 11 * hg, -1, 1) * 0.5 + clampf(d2.p[i] * 7 * hg, -1, 1) * 0.5
      Th.p[i] = clampf(0.5 + (light - hb) * 1.05 + s * smooth(0.0, 0.22, light))
    }
    let own = c.f("hairOwn", 1); if own < 1 { each(W, H) { Th.p[$0] *= own } }
    for l in locks { // a band of light along a strand
      let q = hand(l, "p"), w = l.f("w", 0.02) * Float(W) / cr[2], k = l.f("k", 0.7), a = l.f("a", 0.5), b = Plane(W, H, -1e9); if q.count < 2 { continue }
      brush(b, openCurve(q, 8), { u in w * powf(max(0, sinf(min(u / (2 * a), 0.5 + (u - a) / (2 * (1 - a) + 1e-4)) * .pi)), 0.65) }); each(W, H) { i in if b.p[i] > 0 { Th.p[i] = max(Th.p[i], k * smooth(0, w * 0.95, b.p[i])) } }
    }
    let q = blur(Th, 0.8)
    each(W, H) { let k = smooth(0.35, 0.65, hairM.p[$0]); redP.p[$0] *= 1 - k; T.p[$0] = mixf(T.p[$0], q.p[$0], k); sheet.jit.p[$0] = max(sheet.jit.p[$0], k * c.f("hairJ", 0.22)); sheet.cap.p[$0] = mixf(1, c.f("hairCap", 0.84), k); sheet.wl.p[$0] -= k * 3; sheet.bl.p[$0] -= k * 3 }
    hairDir = hf.t
    dump(hairM, "h")
  }
  tick("hair")

  // --- areas made plain before the features go on (a face as one clean shape)
  for s in c.list("plain") {
    let m = shapeMask(s, W, H), t = s.f("tone", 1), l = s.f("lines", 0), r = s.f("red", -1)
    each(W, H) { i in let a = m.p[i]; if a <= 0.002 { return }
      T.p[i] = mixf(T.p[i], t, a); if l < 1 { sheet.wl.p[i] -= (1 - l) * a * 4; sheet.bl.p[i] -= (1 - l) * a * 4; if a > 0.5 { sheet.wl.p[i] = -1; sheet.bl.p[i] = -1 } }
      if r >= 0 { redP.p[i] = mixf(redP.p[i], r, a) } }
  }
  // --- features
  let mouthM = Plane(W, H, 0)
  let eyeF = makeFlow(im0, sd: 0.4 * px, st: 0.8 * px + 1), eyeSrc = lum(alongFlow(blur(im0, 0.28 * px), eyeF, 0.7 * px + 0.6), mixV)
  let eyeN = zip2(eyeSrc, blur(eyeSrc, 3 * px + 3)) { $0 / ($1 + 0.08) }, eyeD = alongFlow(acrossDoG(eyeN, eyeF, 0.30 * px + 0.55), eyeF, 1.4 * px + 1.5), eyeLn = c.f("eyeLine", 1)
  let glintP = zip2(blur(lum(im0, mixV), 0.35 * px), blur(lum(im0, mixV), 1.6 * px)) { $0 - $1 }
  let eyeBase = blur(eyeSrc, max(4, (heads.first?.wid ?? 100) * 0.075))
  let Tskin = T.copy()
  for h in heads {
    // eyes: from the nearly untouched picture, cut at a level that suits this eye
    for e in [h.f.eyeL, h.f.eyeR] where e.count == 6 && c.f("eyes", 1) > 0 {
      let d = e[3] - e[0], l = sqrtf(d.x * d.x + d.y * d.y); if l < 9 { continue }
      let ax = d / l, ay = V2(-ax.y, ax.x), mid = e.reduce(V2(), +) / 6, big = h.wid * 0.27, w = max(l, big * 0.72)   // an eye turned away is still an eye
      let x0 = clampi(Int(mid.x - w * 1.3), 0, W - 1), x1 = clampi(Int(mid.x + w * 1.3), 0, W - 1), y0 = clampi(Int(mid.y - w * 1.3), 0, H - 1), y1 = clampi(Int(mid.y + w * 1.3), 0, H - 1)
      var v = [Float](); let M = eyeBase, S = eyeSrc
      for y in y0...y1 { for x in x0...x1 { let q = V2(Float(x), Float(y)) - mid, u = (q.x * ax.x + q.y * ax.y) / (w * 0.52), z = (q.x * ay.x + q.y * ay.y) / (w * 0.30); if u * u + z * z < 1 { v.append(S.p[y * W + x]) } } }
      if v.count < 12 { continue }; v.sort()
      let a = v[Int(Float(v.count) * 0.06)], b = v[Int(Float(v.count) * 0.94)], cut = c.f("eyeCut", 0.42), str = smooth(0.03, 0.09, b - a) * c.f("eyes", 1)
      if verbose { print(String(format: "  eye %.0fpx  %.3f..%.3f", l, a, b)) }
      for y in y0...y1 { for x in x0...x1 {
        let i = y * W + x, q = V2(Float(x), Float(y)) - mid, u = (q.x * ax.x + q.y * ax.y) / (w * c.f("eyeW", 0.80)), z = (q.x * ay.x + q.y * ay.y) / (w * c.f("eyeH", 0.42)), r = sqrtf(u * u + z * z)
        let k = (1 - smooth(0.72, 1.0, r)) * str; if k <= 0 { continue }
        let mean = M.p[i], lev = mixf(a + (b - a) * cut, mean, c.f("eyeLoc", 0.45)), t = clampf(0.5 + (S.p[i] - lev) / max(0.03, b - a) * 2.2 - clampf((-eyeD.p[i] - 0.035) * 14 * eyeLn, 0, 0.9))
        T.p[i] = mixf(T.p[i], t, k); if k > 0.5 { sheet.hard.p[i] = 1; sheet.keep.p[i] = 1 }; sheet.wl.p[i] -= k * 3; sheet.bl.p[i] -= k * 3
      } }
      // the light in the eye: where the photograph has it, near the pupil
      let pp = (e[0] == h.f.eyeL[0] ? h.f.pupL : h.f.pupR).first, gl = c.f("glint", 1)
      if let pp = pp, gl > 0, l > 20 {
        var bs: Float = 0.02, bp = V2(); let R = w * 0.17
        for y in clampi(Int(pp.y - R), 0, H - 1)...clampi(Int(pp.y + R), 0, H - 1) { for x in clampi(Int(pp.x - R), 0, W - 1)...clampi(Int(pp.x + R), 0, W - 1) {
          let d = V2(Float(x), Float(y)) - pp; if d.x * d.x + d.y * d.y > R * R { continue }
          let v = glintP[x, y]; if v > bs && T[x, y] < 0.5 { bs = v; bp = V2(Float(x), Float(y)) } } }
        if bs > 0.02 { let r = max(1.5, w * 0.032 * gl); for y in clampi(Int(bp.y - r - 2), 0, H - 1)...clampi(Int(bp.y + r + 2), 0, H - 1) { for x in clampi(Int(bp.x - r - 2), 0, W - 1)...clampi(Int(bp.x + r + 2), 0, W - 1) {
          let d = V2(Float(x), Float(y)) - bp, k = clampf(r - sqrtf(d.x * d.x + d.y * d.y) + 0.5); if k > 0 { T[x, y] = max(T[x, y], k); sheet.bl[x, y] = min(sheet.bl[x, y], -1) } } } }
      }
      let lash = c.f("lash", 0)
      if lash > 0 && l > 22 {
        let out = (e[0] - e[3]) / l, upv = h.up
        let top = openCurve([e[3], e[2], e[1], e[0], e[0] + out * l * 0.10 + upv * l * 0.05], 8)
        brush(sheet.bl, top, { u in l * lash * 0.075 * (0.25 + 0.75 * smooth(0, 0.45, u)) * (1 - smooth(0.80, 1.0, u)) }, gain: 1)
      }
    }
    if h.f.nose.count > 5, c.f("noseLine", 1) > 0 {
      let q = Array(h.f.nose[1..<h.f.nose.count]), m = q.reduce(V2(), +) / Float(q.count) - h.up * h.wid * 0.02, r = h.wid * 0.17
      for y in clampi(Int(m.y - r), 0, H - 1)...clampi(Int(m.y + r), 0, H - 1) { for x in clampi(Int(m.x - r), 0, W - 1)...clampi(Int(m.x + r), 0, W - 1) {
        let i = y * W + x, d = V2(Float(x), Float(y)) - m, k = (1 - smooth(0.7, 1, sqrtf(d.x * d.x + d.y * d.y) / r)) * c.f("noseLine", 1); if k <= 0 { continue }
        sheet.bl.p[i] = max(sheet.bl.p[i], mixf(-1, (-eyeD.p[i] - 0.05) * 14, k)); if k > 0.5 { sheet.keep.p[i] = 1 }
      } }
    }
    let ph = c.f("philtrum", 0)
    if ph > 0 && h.f.nose.count > 5 && h.f.outer.count > 7 {
      let n = h.f.nose[1..<h.f.nose.count].map { $0 }, nm = n.reduce(V2(), +) / Float(n.count), base = nm - h.up * h.wid * 0.045, lp = h.f.outer.reduce(V2(), +) / Float(h.f.outer.count), r = V2(-h.up.y, h.up.x), w = h.wid * 0.15
      let m = fillPoly([base - r * w, base + r * w, lp + r * w * 1.6, lp - r * w * 1.6], W, H, soft: h.wid * 0.012)
      each(W, H) { T.p[$0] = max(T.p[$0], m.p[$0] * ph) }
    }
    // --- lips
    // only a woman's lips are red: where "women" is given, a mouth outside its boxes is a man's
    var hers = true
    if let boxes = c.d["women"] as? [[NSNumber]], h.f.outer.count > 7 {
      let m = h.f.outer.reduce(V2(), +) / Float(h.f.outer.count), x = CROP[0] + m.x / Float(W) * CROP[2], y = CROP[1] + m.y / Float(H) * CROP[3]
      hers = boxes.contains { $0.count == 4 && x >= $0[0].floatValue && y >= $0[1].floatValue && x <= $0[2].floatValue && y <= $0[3].floatValue }
    }
    if hers && c.f("lips", 1) > 0 && h.f.outer.count > 7 && !c.has("mouth") {
      let o = h.f.outer, mid = o.reduce(V2(), +) / Float(o.count), dn = h.up * -1
      // the mouth has its own axis: from corner to corner
      var ax = V2(-h.up.y, h.up.x); do { let e = o.map { ($0.x - mid.x) * ax.x + ($0.y - mid.y) * ax.y }, i0 = e.firstIndex(of: e.min()!)!, i1 = e.firstIndex(of: e.max()!)!; let d = o[i1] - o[i0]; ax = d / sqrtf(d.x * d.x + d.y * d.y) }
      var ay = V2(-ax.y, ax.x); if ay.x * dn.x + ay.y * dn.y < 0 { ay = -ay }
      let us = o.map { ($0.x - mid.x) * ax.x + ($0.y - mid.y) * ax.y }, u0 = us.min()!, u1 = us.max()!, lw = u1 - u0
      let vs = o.map { ($0.x - mid.x) * ay.x + ($0.y - mid.y) * ay.y }, v0 = vs.min()!, v1 = vs.max()!, lh = v1 - v0
      func grown(_ k: Float, _ s: Float) -> Plane { fillPoly(closedCurve(o.map { mid + ($0 - mid) * k }), W, H, soft: s) }
      let grow = grown(c.f("lipGrow", 1.14), 0.8), core = grown(0.8, 0.8), wide = grown(1.5, 0)
      // lips are darker and redder than the skin round them
      let ls = blur(fine, 0.25 * px + 0.3)
      func lipness(_ i: Int) -> Float { let v = ls.p[i], s = v.x + v.y + v.z + 0.06; return (v.x - v.y) / s * 1.6 - (0.45 * v.x + 0.42 * v.y + 0.13 * v.z) * c.f("lipDark", 0.9) }
      var inn = [Float](), ring = [Float]()
      for i in 0..<grow.n { if core.p[i] > 0.6 { inn.append(lipness(i)) } else if wide.p[i] > 0.5 && grow.p[i] < 0.1 { ring.append(lipness(i)) } }
      inn.sort(); ring.sort()
      let a = ring.isEmpty ? 0 : ring[ring.count / 2], b = inn.isEmpty ? 1 : inn[inn.count / 2], cut = a + (b - a) * c.f("lipCut", 0.5), see = c.f("lipSee", 0.6)
      let poly = fillPoly(closedCurve(o), W, H, soft: 0.03 * lw), lip = Plane(W, H, 0)
      each(W, H) { i in if grow.p[i] > 0.01 { let k = clampf(0.5 + (lipness(i) - cut) / max(0.02, abs(b - a)) * (b > a ? 1 : -1) * 1.2); lip.p[i] = grow.p[i] * clampf(k * see + poly.p[i] * (1 - see * 0.5)) } }
      let lm = blur(lip, c.f("lipSoft", 0.022) * lw + 0.4)
      // an open mouth: teeth stay paper
      var teeth: Plane? = nil
      if h.f.inner.count >= 6 {
        let q = h.f.inner, m = q.reduce(V2(), +) / Float(q.count), qv = q.map { ($0.x - m.x) * ay.x + ($0.y - m.y) * ay.y }, ih = qv.max()! - qv.min()!
        let t = fillPoly(closedCurve(q.map { m + ($0 - m) * c.f("teethGrow", 1.12) }), W, H, soft: 0.8)
        var ti = [Float](), li = [Float](); for i in 0..<t.n { if t.p[i] > 0.6 { ti.append(Lf.p[i]) } else if core.p[i] > 0.6 { li.append(Lf.p[i]) } }; ti.sort(); li.sort()
        let open = ti.count > 12 && li.count > 12 && ih > lh * 0.2 && ti[ti.count * 6 / 10] > li[li.count / 2] * 1.4 && ti[ti.count * 6 / 10] > 0.25
        if c.f("teeth", open ? 1 : 0) > 0 { teeth = t }
      }
      let lineR = c.f("lipLine", 1), Lq = blur(Lf, 0.2 * px + 0.4)
      if lw > 14 {
        var lv = [Float](); for i in 0..<lm.n where lm.p[i] > 0.6 && (teeth?.p[i] ?? 0) < 0.3 { lv.append(Lq.p[i]) }; lv.sort()
        if lv.count > 20 {
          let shine = max(lv[min(lv.count - 1, Int(Float(lv.count) * (1 - c.f("lipShine", 0.04))))], lv[lv.count / 2] + 0.05)
          let gl = Plane(W, H, 0)
          each(W, H) { i in
            let k = lm.p[i]; if k < 0.02 { return }
            let p = V2(Float(i % W), Float(i / W)) - mid, v = (p.x * ay.x + p.y * ay.y) / lh, u = (p.x * ax.x + p.y * ax.y) / lw
            redP.p[i] = max(redP.p[i], smooth(0.2, 0.8, k)); T.p[i] = mixf(T.p[i], 1, smooth(0.3, 0.7, k)); sheet.hard.p[i] = max(sheet.hard.p[i], smooth(0.3, 0.7, k)); if k > 0.3 { sheet.keep.p[i] = 1 }; sheet.wl.p[i] -= k * 3; sheet.bl.p[i] -= k * 3
            if v > 0.02 && v < 0.42 && abs(u) < 0.36 && k > 0.8 { gl.p[i] = clampf(0.5 + (Lq.p[i] - shine) * 22) }
          }
          // one clean highlight on the lower lip
          let g2 = blur(gl, 0.012 * lw + 0.3); var best = -1, bestV: Float = 0
          dropSmall(g2, cut: 0.5, area: max(4, Int(lw * lw * 0.0018)), to: 0)
          for i in 0..<g2.n where g2.p[i] > bestV { bestV = g2.p[i]; best = i }
          if !(best >= 0 && bestV > 0.5) && c.f("lipShine", 0.04) > 0 { // none in the photograph: a small one where the lower lip is lightest
            var bp = -1, bv: Float = -1; for i in 0..<lm.n where lm.p[i] > 0.9 { let p = V2(Float(i % W), Float(i / W)) - mid, v = (p.x * ay.x + p.y * ay.y) / lh, u = (p.x * ax.x + p.y * ax.y) / lw; if v > 0.12 && v < 0.30 && abs(u) < 0.22 && Lq.p[i] > bv { bv = Lq.p[i]; bp = i } }
            if bp >= 0 { let q = V2(Float(bp % W), Float(bp / W)); each(W, H) { i in let d = V2(Float(i % W), Float(i / W)) - q, u = (d.x * ax.x + d.y * ax.y) / lw, v = (d.x * ay.x + d.y * ay.y) / lw + u * u * 1.1, e = 1 - sqrtf(u * u / 0.0110 + v * v / 0.00050); if e > -0.5 { redP.p[i] = min(redP.p[i], clampf(0.5 - e * 3)) } } }
          }
          if best >= 0 && bestV > 0.5 && c.f("lipShine", 0.04) > 0 { each(W, H) { i in if g2.p[i] > 0.02 { let d = V2(Float(i % W - best % W), Float(i / W - best / W)), r = sqrtf(d.x * d.x + d.y * d.y) / lw; if r < 0.3 { redP.p[i] = min(redP.p[i], 1 - g2.p[i]) } } } }
          if let tt = teeth { let hiT = lv[lv.count / 2]; each(W, H) { i in if tt.p[i] > 0.02 { let t = clampf(0.5 + (Lf.p[i] - hiT * 1.15) * 9); redP.p[i] = mixf(redP.p[i], lipness(i) > cut + (b - a) * 0.35 && t < 0.5 ? 1 : 0, tt.p[i]); T.p[i] = mixf(T.p[i], max(t, redP.p[i] > 0.5 ? 1 : 0), tt.p[i]) } } }
          else if lineR > 0 && lw > 26 {
            // the dark valley between the lips, followed from corner to corner
            let n = 40; var vv = [Float]()
            for q in 0...n {
              let u = u0 + lw * (0.03 + 0.94 * Float(q) / Float(n)), vm: Float = h.f.inner.count >= 6 ? { let g = h.f.inner.map { V2(($0.x - mid.x) * ax.x + ($0.y - mid.y) * ax.y, ($0.x - mid.x) * ay.x + ($0.y - mid.y) * ay.y) }; return g.map { $0.y }.reduce(0, +) / Float(g.count) }() : 0
              let e = 1 - powf(abs(2 * Float(q) / Float(n) - 1), 2), cv = mixf(((o.map { $0 }[us.firstIndex(of: u < 0 ? u0 : u1)!] - mid) * ay).sum(), vm, e)
              var bv = cv, bs: Float = 1e9, v = -lh * 0.28 * (0.25 + e)
              while v <= lh * 0.28 * (0.25 + e) { let p = mid + ax * u + ay * (cv + v), s = Lq.bil(p.x, p.y) + 0.5 * (v / lh) * (v / lh); if s < bs { bs = s; bv = cv + v }; v += 0.5 }
              vv.append(bv)
            }
            for _ in 0..<6 { var z = vv; for q in 1..<n { z[q] = (vv[q - 1] + 2 * vv[q] + vv[q + 1]) * 0.25 }; vv = z }
            let line = (0...n).map { q in mid + ax * (u0 + lw * (0.03 + 0.94 * Float(q) / Float(n))) + ay * vv[q] }
            brush(sheet.bl, line, { u in lw * 0.016 * lineR * (0.28 + 0.72 * powf(sinf(u * .pi), 0.8)) + 0.2 }, gain: 1)
          }
        }
      }
    }
  }
  // eyes traced by hand: the opening, the iris with its light, the lash lines
  for e in c.list("eye") {
    let up = openCurve(hand(e, "up"), 8), lo = openCurve(hand(e, "lo"), 8), k = Float(W) / cr[2]; if up.count < 8 || lo.count < 8 { continue }
    func one(_ n: String) -> V2 { hand(Cfg(d: ["p": [e.d[n] ?? [0, 0]]]), "p").first ?? V2() }
    let o = fillPoly(up + lo.reversed(), W, H, soft: 0.45), q = one("iris"), r = e.f("r", 0.01) * k * c.f("irisK", 1.10), g = one("glint"), gr = e.f("gr", 0) * k * e.f("gk", 1)
    let bx = up + lo, m = bx.reduce(V2(), +) / Float(bx.count), hw = (bx.map { $0.x }.max()! - bx.map { $0.x }.min()!) * 0.5, cl = e.f("clean", 0)
    if cl > 0 { // the skin round the eye goes back to the big shapes
      each(W, H) { i in let d = V2(Float(i % W), Float(i / W)) - m, z = sqrtf(d.x * d.x / (hw * hw * 1.9) + d.y * d.y / (hw * hw * 0.62)), a = (1 - smooth(0.8, 1.05, z)) * cl; if a > 0 { T.p[i] = mixf(T.p[i], Tskin.p[i], a); if a > 0.5 { sheet.hard.p[i] = 0 } } }
    }
    each(W, H) { i in
      let d = V2(Float(i % W), Float(i / W)) - g, gl = gr > 0.5 ? clampf(gr - sqrtf(d.x * d.x + d.y * d.y) + 0.5) : 0, a = o.p[i]; if a < 0.02 && gl <= 0 { return }
      let u = V2(Float(i % W), Float(i / W)) - q, ir = clampf(sqrtf(u.x * u.x + u.y * u.y) - r + 0.5)
      T.p[i] = max(mixf(T.p[i], ir, a), gl); redP.p[i] *= 1 - a; if a > 0.3 || gl > 0 { sheet.hard.p[i] = 1; sheet.keep.p[i] = 1; sheet.wl.p[i] = -1; sheet.bl.p[i] = -1 }
    }
    let lash = e.f("lash", 0.004) * k * e.f("lashK", 1.55), low = e.f("low", 0.002) * k * e.f("lowK", 1), n = hand(e, "wing")
    // up and lo run from the inner corner to the outer one, or the other way: the outer end is the one farther from the nose
    let mid = heads.first.map { ($0.f.eyeL.reduce(V2(), +) + $0.f.eyeR.reduce(V2(), +)) / 12 } ?? V2(), a0 = up.first! - mid, a1 = up.last! - mid, back = a0.x * a0.x + a0.y * a0.y > a1.x * a1.x + a1.y * a1.y
    let U = (back ? up.reversed() : up) + n, D = back ? lo.reversed() : lo, b = Plane(W, H, -1e9)
    brush(b, U.map { $0 - (heads.first?.up ?? V2(0, -1)) * lash * e.f("lid", 0.45) }, { u in lash * (0.22 + 0.78 * smooth(0, 0.55, u)) * (1 - 0.9 * smooth(n.isEmpty ? 0.86 : 0.72, 1, u)) })
    brush(b, D, { u in low * smooth(0.05, 0.75, u) * (1 - 0.5 * smooth(0.9, 1, u)) + 0.15 })
    each(W, H) { i in let v = b.p[i]; if v > -1.5 && T.p[i] <= 1.001 { let d = V2(Float(i % W), Float(i / W)) - g; if gr > 0.5 && d.x * d.x + d.y * d.y < gr * gr { return }; sheet.bl.p[i] = max(sheet.bl.p[i], v); if v > 0 { sheet.keep.p[i] = 1 } } }
  }
  // a mouth traced by hand: lips, the line between them, and what shines (highlight, teeth)
  if let m = c.d["mouth"] as? [String: Any] {
    let q = Cfg(d: m), o = hand(q, "lips"), xs = o.map { $0.x }, lw = max(8, (xs.max() ?? 0) - (xs.min() ?? 0))
    if o.count > 4 {
      let lm = fillPoly(closedCurve(o), W, H, soft: 0.7)
      each(W, H) { i in let k = lm.p[i]; if k < 0.01 { return }; redP.p[i] = max(redP.p[i], k); if k > 0.5 { T.p[i] = 1; sheet.hard.p[i] = 1; sheet.keep.p[i] = 1; sheet.wl.p[i] = -1; sheet.bl.p[i] = -1; mouthM.p[i] = 1 } }
      // the skin right beside a lip is either light or shadow, never stripes: they would leave splinters along the red edge
      let rim = spread(zip2(lm, lm) { k, _ in k > 0.5 ? 1 : 0 }, max(2, Int(q.f("rim", 4))), true)
      // a dark ring of a pixel or two is only the photograph's soft lip; a wider shadow stays, with its tapered ends
      let shut = spread(spread(zip2(T, lm) { max($0, $1) }, 1, true), 1, false)
      each(W, H) { i in if rim.p[i] > 0.5 && lm.p[i] <= 0.5 { T.p[i] = max(T.p[i], shut.p[i]); sheet.hard.p[i] = 1; sheet.bl.p[i] = -1; sheet.wl.p[i] = min(sheet.wl.p[i], -0.3) } }
      // and no loose specks round the mouth
      let near = spread(rim, 10, true), spot = zip2(T, lm) { max($0, $1) }; dropSmall(spot, cut: 0.5, area: Int(lw * q.f("speck", 0.9)), to: 1, above: false)
      each(W, H) { i in if near.p[i] > 0.5 && lm.p[i] <= 0.5 { T.p[i] = max(T.p[i], spot.p[i]) } }
      for w in (m["white"] as? [[[NSNumber]]]) ?? [] {
        let pts = hand(Cfg(d: ["p": w]), "p"); if pts.count < 3 { continue }
        let wm = fillPoly(closedCurve(pts), W, H, soft: 0.5); each(W, H) { i in if wm.p[i] > 0.01 { redP.p[i] = min(redP.p[i], 1 - wm.p[i]); if wm.p[i] > 0.5 { T.p[i] = 1; sheet.bl.p[i] = -1; sheet.keep.p[i] = 1 } } }
      }
      let line = hand(q, "line"); if line.count > 1 { let k = q.f("ink", 1); brush(sheet.bl, openCurve(line, 8), { u in lw * 0.017 * k * (0.25 + 0.75 * powf(sinf(u * .pi), 0.7)) + 0.15 }, gain: 1) }
    }
  }
  tick("features")

  // the tone of a shape: one value, or running from `tone` to `tone2` along `axis`, from the line `la` to the line `lb` (a fold), or from the middle of an ellipse to its edge
  // (`ctr` and `rad` put that round light inside any other shape)
  func ramp(_ s: Cfg) -> (Int) -> Float { // `fade` = one or two pairs of points: the tone sinks by `fadeBy` from the first of a pair to the second
    let g = ramp0(s), fd = hand(s, "fade"); if fd.count < 2 { return g }
    let by = s.f("fadeBy", 1.4), ps = stride(from: 0, to: fd.count - 1, by: 2).map { (fd[$0], fd[$0 + 1] - fd[$0]) }
    return { i in var t = g(i); let c = V2(Float(i % W), Float(i / W))
      for (a, d) in ps { let v = c - a, l = max(1, d.x * d.x + d.y * d.y); t -= by * powf(clampf((v.x * d.x + v.y * d.y) / l), 1.25) }
      return t }
  }
  func ramp0(_ s: Cfg) -> (Int) -> Float {
    let t0 = s.f("tone", 0); if !s.has("tone2") { return { _ in t0 } }
    let t1 = s.f("tone2", 0), ease = s.f("ease", 1), ax = hand(s, "axis")
    if ax.count > 1 { let a = ax[0], d = ax[1] - a, l = max(1, d.x * d.x + d.y * d.y); return { i in let v = V2(Float(i % W), Float(i / W)) - a; return mixf(t0, t1, powf(clampf((v.x * d.x + v.y * d.y) / l), ease)) } }
    let la = hand(s, "la"), lb = hand(s, "lb")
    if la.count > 1 && lb.count > 1 {
      func far(_ p: V2, _ c: [V2]) -> Float {
        var b: Float = 1e12
        for i in 1..<c.count { let a = c[i - 1], d = c[i] - a, l = d.x * d.x + d.y * d.y, t = l > 0 ? clampf(((p.x - a.x) * d.x + (p.y - a.y) * d.y) / l) : 0, q = p - (a + d * t); b = min(b, q.x * q.x + q.y * q.y) }
        return sqrtf(b)
      }
      return { i in let p = V2(Float(i % W), Float(i / W)), u = far(p, la), v = far(p, lb); return mixf(t0, t1, powf(u / max(0.01, u + v), ease)) }
    }
    let c0 = s.a("ctr") ?? s.a("c") ?? [0.5, 0.5], r0 = s.a("rad") ?? s.a("r") ?? [0.1, 0.1], rr = r0.count > 1 ? r0 : [r0[0], r0[0]]
    let o = hand(Cfg(d: ["p": [[NSNumber(value: c0[0]), NSNumber(value: c0[1])], [NSNumber(value: c0[0] + rr[0]), NSNumber(value: c0[1] + rr[1])]]]), "p"), rx = max(1, o[1].x - o[0].x), ry = max(1, o[1].y - o[0].y)
    return { i in let u = (Float(i % W) - o[0].x) / rx, v = (Float(i / W) - o[0].y) / ry; return mixf(t0, t1, powf(clampf(sqrtf(u * u + v * v)), ease)) }
  }

  // --- local touches by hand
  let dp = Plane(W, H, 0) // -1 bright red, 1 dark red, 0 as the photograph says
  for s in c.list("touch") {
    let m = shapeMask(s, W, H), tn = ramp(s), k = s.f("mul", 1), l = s.f("lines", 1), r = s.f("red", -1), hd = s.f("hard", -1), dk = s.f("deep", 0)
    each(W, H) { i in
      var a = m.p[i]; if a <= 0.002 { return }
      let edge = a; if r > 0.5 { a = smooth(0.4, 0.6, a) }
      T.p[i] = clampf(T.p[i] * mixf(1, k, a) + tn(i) * a)
      if l < 1 { let g = (1 - l) * a; sheet.wl.p[i] = mixf(sheet.wl.p[i], min(sheet.wl.p[i], 0) - 4, g); sheet.bl.p[i] = mixf(sheet.bl.p[i], min(sheet.bl.p[i], 0) - 4, g) }
      if r >= 0 { let was = redP.p[i]; redP.p[i] = mixf(was, r, r > 0.5 ? smooth(0.04, 0.2, edge) : a); if r > 0.5 && mixf(was, r, a) < 0.5 { T.p[i] *= 1 - smooth(0.02, 0.3, edge); if edge > 0.04 { sheet.wl.p[i] = min(sheet.wl.p[i], -0.6) } } }
      if hd >= 0 { sheet.hard.p[i] = mixf(sheet.hard.p[i], hd, a) }
      if dk != 0 && a > 0.5 { dp.p[i] = dk }
    }
  }
  for s in c.list("black") { let m = shapeMask(s, W, H); each(W, H) { let a = m.p[$0]; if a > 0.002 { T.p[$0] *= 1 - a; sheet.wl.p[$0] -= a * 4; if a > 0.5 { sheet.wl.p[$0] = -1 } } } }
  // short crumbs of line go
  let la0 = Int(c.f("lineMin", 60) * (0.6 + 0.4 * px)); dropSmall(sheet.wl, cut: 0, area: la0, to: -0.4, peak: 0.12); dropSmall(sheet.bl, cut: 0, area: la0, to: -0.4, peak: 0.12)
  for (fi, s) in c.list("fur").enumerated() { // fur: short tapered hairs, dark inside the white, white over the edge
    let m = shapeMask(s, W, H), k = Float(W) / cr[2], dirs = ((s.d["dir"] as? [Any]) ?? []).map { hand(Cfg(d: ["p": $0]), "p") }, cf = combField(dirs.isEmpty ? [[V2(0, 0), V2(-0.34, 1) * 100]] : dirs, W, H)
    each(W, H) { let a = m.p[$0]; if a > 0.01 { T.p[$0] = mixf(T.p[$0], s.f("tone", 1), a); redP.p[$0] *= 1 - a; sheet.wl.p[$0] -= a * 4; sheet.bl.p[$0] -= a * 4; sheet.hard.p[$0] = a > 0.5 ? 1 : 0; if a > 0.5 { sheet.keep.p[$0] = 1; sheet.jit.p[$0] = 0 } } }
    var r = Rnd(UInt64(91 + fi)); let len = s.f("len", 0.045) * k, wd = s.f("w", 0.0016) * k, n = s.i("n", 260), bk = Plane(W, H, -1e9), wt = Plane(W, H, -1e9), light = s.has("light") ? shapeMask(Cfg(d: s.d["light"] as! [String: Any]), W, H) : nil
    let ed = blur(m, 0.012 * k); var tries = 0, done = 0
    while done < n && tries < n * 60 { tries += 1
      let x = r.next() * Float(W - 1), y = r.next() * Float(H - 1), q = V2(x, y), a = m.bil(x, y), e = ed.bil(x, y); if a < 0.35 { continue }
      let inner = smooth(0.55, 0.98, e); if r.next() < inner * (light.map { 0.35 + 0.65 * $0.bil(x, y) } ?? s.f("calm", 0.9)) { continue }
      let v = cf[Int(x), Int(y)], an = 0.5 * atan2f(v.y, v.x) + (r.next() - 0.5) * 0.7; var d = V2(cosf(an), sinf(an)); if d.y < 0 { d = -d }
      let l = len * (0.5 + r.next()), nrm = V2(-d.y, d.x), bend = (r.next() - 0.5) * 0.5 * l, line = openCurve([q - d * l * 0.5, q + nrm * bend * 0.5, q + d * l * 0.5], 5), th = wd * (0.6 + 0.9 * r.next())
      if inner < 0.5 && r.next() < 0.55 { brush(wt, line, { u in th * 1.2 * powf(max(0, sinf(u * .pi)), 0.8) }) } else { brush(bk, line, { u in th * powf(max(0, sinf(u * .pi)), 0.8) }) }
      done += 1
    }
    each(W, H) { i in if bk.p[i] > -1.5 { sheet.bl.p[i] = max(sheet.bl.p[i], bk.p[i]) }; if wt.p[i] > -1.5 { sheet.wl.p[i] = max(sheet.wl.p[i], wt.p[i]); if wt.p[i] > 0 { sheet.keep.p[i] = 1; redP.p[i] = 0 } } }
  }
  for s in c.list("dots") { // sequins and stones: round points of light, one for each glint in the photograph
    let m = shapeMask(s, W, H), src = lum(im0, mixV), S = zip2(blur(src, 0.3 * px + 0.3), blur(src, 1.8 * px + 2)) { $0 - $1 }, thr = s.f("thr", 0.05), gap = s.f("gap", 0.011) * Float(W) / cr[2], r0 = s.f("r", 0.0032) * Float(W) / cr[2], own = s.f("own", 0.25), dotRed: Float = s.s("ink") == "red" ? 1 : 0
    each(W, H) { let a = m.p[$0]; if a > 0.01 { T.p[$0] *= mixf(1, own, a); sheet.wl.p[$0] -= a * 4 } }
    var all = [(Float, Int)](); for y in 2..<(H - 2) { for x in 2..<(W - 2) { let i = y * W + x, v = S.p[i]; if v > thr && m.p[i] > 0.5 && v >= S.p[i - 1] && v > S.p[i + 1] && v >= S.p[i - W] && v > S.p[i + W] { all.append((v, i)) } } }
    all.sort { $0.0 > $1.0 }; if all.isEmpty { continue }
    let top = all[all.count / 20].0; var got = [V2]()
    for (v, i) in all { let q = V2(Float(i % W), Float(i / W)); if got.contains(where: { let d = $0 - q; return d.x * d.x + d.y * d.y < gap * gap }) { continue }; got.append(q)
      let r = r0 * (0.5 + 0.9 * clampf((v - thr) / max(0.01, top - thr))), R = Int(r + 3)
      for y in max(0, Int(q.y) - R)...min(H - 1, Int(q.y) + R) { for x in max(0, Int(q.x) - R)...min(W - 1, Int(q.x) + R) { let d = V2(Float(x), Float(y)) - q, k = r - sqrtf(d.x * d.x + d.y * d.y); if k > -2 { sheet.wl[x, y] = max(sheet.wl[x, y], k); if k > 0 { sheet.keep[x, y] = 1; redP[x, y] = dotRed } } } }
      if got.count >= s.i("max", 900) { break } }
  }
  for s in c.list("draw") { // one stroke of the pen
    if s.f("cover", 0) > 0 { // what stands dark before the drawing (a gloved finger) covers it in black
      let m = shapeMask(s, W, H), l = blur(lum(im0, V4(0.3, 0.59, 0.11, 0)), 0.8 * px + 0.4), t = s.f("t", 0.1), k = s.f("k", 60)
      each(W, H) { i in if m.p[i] < 0.02 { return }; let v = min((t - l.p[i]) * k, (m.p[i] - 0.5) * 8); if v < -3 { return }
        sheet.wl.p[i] = min(sheet.wl.p[i], -v); sheet.bl.p[i] = max(sheet.bl.p[i], v); if v > 0 { sheet.keep.p[i] = 1 }; if v > 1.2 { T.p[i] = 0; redP.p[i] = 0 } }
      continue
    }
    if s.f("fill", 0) > 0 {
      let q = hand(s, "p"); if q.count < 3 { continue }
      let m = fillPoly(s.f("round", 0) > 0 ? closedCurve(q) : q, W, H, soft: 0.6), k0 = s.s("ink") ?? "paper", ink = k0 == "deep" ? "red" : k0, dk: Float = k0 == "deep" ? 1 : -1, toned = s.has("tone"), tn = ramp(s)
      each(W, H) { i in let a = m.p[i]; if a < 0.01 { return }; let v = (a - 0.5) * 2.4, t = toned ? max(0, tn(i)) : -1; if a > 0.5 { dp.p[i] = dk }
        if t >= 0 { sheet.bl.p[i] = min(sheet.bl.p[i], -v); sheet.wl.p[i] = min(sheet.wl.p[i], ink == "red" ? -0.6 : -v); T.p[i] = ink == "red" ? (a > 0.5 ? t : 0) : mixf(T.p[i], t, a); if ink == "red" { redP.p[i] = 1; dp.p[i] = dk }; if a > 0.5 { redP.p[i] = ink == "red" ? 1 : 0; sheet.hard.p[i] = 0; sheet.jit.p[i] = 0; sheet.cap.p[i] = 1 } }
        else if ink == "black" { sheet.wl.p[i] = min(sheet.wl.p[i], -v); sheet.bl.p[i] = max(sheet.bl.p[i], v); if a > 0.5 { T.p[i] = 0 }; if a > 0.8 { redP.p[i] = 0 } }
        else { sheet.bl.p[i] = min(sheet.bl.p[i], -v); sheet.wl.p[i] = max(sheet.wl.p[i], v); if a > 0.5 { sheet.keep.p[i] = 1 }; if a > 0.3 { redP.p[i] = ink == "red" ? 1 : 0 } } }
      continue
    }
    let q = hand(s, "p"), w = s.f("w", 0.003) * Float(W) / cr[2], a0 = s.f("from", 0), a1 = s.f("to", 0), b = Plane(W, H, -1e9); if q.count < 2 { continue }
    let pw = s.f("tip", 0.7), halo = s.f("halo", 0) * Float(W) / cr[2], curve = s.f("round", 1) > 0 ? openCurve(q, 8) : q
    var len: Float = 0; for i in 1..<curve.count { let d = curve[i] - curve[i - 1]; len += sqrtf(d.x * d.x + d.y * d.y) }
    let rib = s.f("rib", 0) * Float(W) / cr[2], rk = s.f("ribK", 0.45), n = rib > 0 ? max(1, (len / rib).rounded()) : 0
    brush(b, curve, { u in w * mixf(mixf(a0, a1, u), 1, powf(max(0, sinf(u * .pi)), pw)) * (n > 0 ? 1 - rk + rk * abs(sinf(u * .pi * n)) : 1) }, gain: 1, reach: halo + 3)
    let k0 = s.s("ink") ?? "paper", ink = k0 == "deep" ? "red" : k0, dk: Float = k0 == "deep" ? 1 : -1
    each(W, H) { i in let v = b.p[i]; if v < -1.5 - halo { return }; if v > -0.5 && ink == "red" { dp.p[i] = dk }
      if ink == "black" { sheet.bl.p[i] = max(sheet.bl.p[i], v); sheet.wl.p[i] = min(sheet.wl.p[i], -v); if v > 0 { sheet.keep.p[i] = 1 } }
      else {
        if halo > 0 { sheet.wl.p[i] = min(sheet.wl.p[i], v); sheet.bl.p[i] = max(sheet.bl.p[i], min(v + halo, -v)) }
        sheet.wl.p[i] = max(sheet.wl.p[i], v); if v > 0 { sheet.keep.p[i] = 1; sheet.bl.p[i] = min(sheet.bl.p[i], -v) }; if v > -0.5 { redP.p[i] = ink == "paper" ? 0 : 1 } } }
  }
  // red reaches a pixel into the black around it, so that no paper shows on the border between them
  for cut in [Float(0.5), 0.35] {
    let was = Plane(W, H, 0), wasD = Plane(W, H, 0); each(W, H) { was.p[$0] = redP.p[$0]; wasD.p[$0] = dp.p[$0] }
    each(W, H) { i in
      if was.p[i] > 0.5 || T.p[i] > cut || sheet.wl.p[i] > -0.25 { return }
      let x = i % W, y = i / W
      for v in max(0, y - 1)...min(H - 1, y + 1) { for u in max(0, x - 1)...min(W - 1, x + 1) { let j = v * W + u; if was.p[j] > 0.5 { redP.p[i] = 1; if wasD.p[j] != 0 { dp.p[i] = wasD.p[j] }; return } } }
    }
  }
  sheet.tone = T; sheet.red = redP
  let deepT = c.f("deep", 0.30)
  if deepT > 0 { let q = blur(Vr, 5); sheet.deep = zip2(q, redP) { $1 > 0.5 ? clampf(0.5 + (deepT - $0) * 6) : 0 } ; for h in heads { let m = fillPoly(closedCurve(h.f.outer.map { $0 }), W, H, soft: 3); each(W, H) { if m.p[$0] > 0.02 || mouthM.p[$0] > 0 { sheet.deep.p[$0] = 0 } } } }
  each(W, H) { if dp.p[$0] != 0 { sheet.deep.p[$0] = dp.p[$0] > 0 && redP.p[$0] > 0.5 ? 1 : 0 } }
  let litT = c.f("lit", 2)
  if litT < 1.5 { let q = blur(Vr, 2.5); sheet.lit = zip2(q, redP) { $1 > 0.5 ? clampf(0.5 + ($0 - litT) * 6) : 0 }; dropSmall(sheet.lit, cut: 0.5, area: W * H / 3000, to: 0); for h in heads { let m = fillPoly(closedCurve(h.f.outer.map { $0 }), W, H, soft: 3); each(W, H) { if m.p[$0] > 0.02 || mouthM.p[$0] > 0 { sheet.lit.p[$0] = 0 } } } }
  for s in c.list("lits") { let m = shapeMask(s, W, H); each(W, H) { if m.p[$0] > 0.002 { sheet.lit.p[$0] = max(sheet.lit.p[$0], m.p[$0]) } } }
  dump(T, "2"); dump(D, "3", -0.2, 0.2); dump(redP, "4"); dump(skinM, "5")

  // --- stroke directions
  let step: Float = 4, gwN = Int(Float(W) / step) + 2, ghN = Int(Float(H) / step) + 2
  let lean = c.f("lean", 20) * .pi / 180, la = -Float.pi / 2 + lean
  let st = smoothTensor(gradTensor(im, 1.5), c.f("folS", 16), norm: 1)
  let fol = c.f("fol", 0.6), g0 = c.f("folG", 0.006), dir = Grid<V2>(gwN, ghN, V2()), sp = Plane(gwN, ghN, c.f("hs", 7.5))
  let lv = V2(cosf(2 * la), sinf(2 * la))
  for y in 0..<ghN { for x in 0..<gwN {
    let v = st.bil(Float(x) * step, Float(y) * step), s = V2(-(v.x - v.z), -2 * v.y) / (v.x + v.z + g0)
    let l = min(1, sqrtf(s.x * s.x + s.y * s.y)) * fol
    dir[x, y] = s * fol * 1.4 + lv * (1 - l)
  } }
  if let hd = hairDir {
    let hv = Grid<V2>(W, H, V2()); each(W, H) { let t = hd.p[$0]; hv.p[$0] = V2(t.x * t.x - t.y * t.y, 2 * t.x * t.y) }
    let hs = blur(merge([split2(hv, 0), split2(hv, 1), split2(hv, 0)]), 3), hm = blur(hairM, 3)
    for y in 0..<ghN { for x in 0..<gwN { let k = smooth(0.3, 0.7, hm.bil(Float(x) * step, Float(y) * step)); if k <= 0 { continue }
      let v = hs.bil(Float(x) * step, Float(y) * step); dir[x, y] = dir[x, y] * (1 - k) + V2(v.x, v.y) * k; sp[x, y] = mixf(sp[x, y], c.f("hairS", 6.5), k) } }
  }
  if let h = heads.first { // finer strokes on a small face
    let want = clampf(h.wid / 38, 4.4, c.f("hs", 7.5)), fb = blur(faceM, 14)
    for y in 0..<ghN { for x in 0..<gwN { sp[x, y] = mixf(sp[x, y], want, smooth(0.02, 0.6, fb.bil(Float(x) * step, Float(y) * step))) } }
  }
  for s in c.list("strokes") { // direction or spacing set by hand
    let m = shapeMask(s, W, H)
    for y in 0..<ghN { for x in 0..<gwN { let a = m.bil(Float(x) * step, Float(y) * step); if a < 0.01 { continue }
      if s.has("ang") { let q = (-90 + s.f("ang", 20)) * Float.pi / 90; dir[x, y] = dir[x, y] * (1 - a) + V2(cosf(q), sinf(q)) * a }
      if s.has("hs") { sp[x, y] = mixf(sp[x, y], s.f("hs", 7), a) } } }
  }
  // on film the strokes of the last frame are the start of this one, so that they stay where they are
  var last: Grid<V2>? = nil
  let lev = Strokes.solve(dir: dir, spacing: sp, step: step, lean: V2(-sinf(la), cosf(la)), from: last)
  let sdn = UInt64(c.i("seed", 1))
  let strokes = Strokes(base: lev, noise: strokeNoise(W, H, lev, len: 26, across: 1.6, seed: sdn), locks: anyHair ? strokeNoise(W, H, lev, len: 44, across: 5.5, seed: sdn &+ 77) : nil)
  tick("strokes")
  var pen = Pen(); pen.min = c.f("penMin", 0.10); pen.full = c.f("penFull", 0.86); pen.centre = c.f("centre", 0.8); pen.jitter = c.f("jitter", 0.05); pen.gamma = c.f("penG", 1); pen.edge = c.f("edge", 1); pen.thin = c.f("thin", 4)
  return Job(sheet: sheet, strokes: strokes, pen: pen)
}
