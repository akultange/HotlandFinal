// see.swift: what Vision can tell about a picture, on this Mac only: faces with their landmarks and pupils, and the people as a soft mask.
import Foundation
import Vision
import CoreGraphics
import CoreImage

struct Seen { var w: Int; var h: Int; var faces: [Face]; var mask: Plane? }
let ciCtx = CIContext()

func seePicture(_ img0: CGImage) -> Seen {
  // small pictures are enlarged first: the landmarks come out finer
  let long = max(img0.width, img0.height), k = long < 1000 ? 1400 / Double(long) : 1
  var img = img0
  if k > 1 {
    let a = resize(toImg(img0), Int(Double(img0.width) * k), Int(Double(img0.height) * k), B: 0, C: 0.5)
    var b = [UInt8](repeating: 255, count: a.n * 4); for i in 0..<a.n { let v = a.p[i]; b[i * 4] = UInt8(clampf(v.x) * 255); b[i * 4 + 1] = UInt8(clampf(v.y) * 255); b[i * 4 + 2] = UInt8(clampf(v.z) * 255) }
    img = cgFrom(b, a.w, a.h)
  }
  let w = img.width, h = img.height, s = CGSize(width: w, height: h)
  func pts(_ r: VNFaceLandmarkRegion2D?) -> [V2] { (r?.pointsInImage(imageSize: s) ?? []).map { V2(Float($0.x / k), Float((CGFloat(h) - $0.y) / k)) } }
  let lm = VNDetectFaceLandmarksRequest(), seg = VNGeneratePersonSegmentationRequest(); seg.qualityLevel = .accurate; seg.outputPixelFormat = kCVPixelFormatType_OneComponent8
  try? VNImageRequestHandler(cgImage: img, options: [:]).perform([lm, seg])
  var out = [Face]()
  for f in lm.results ?? [] {
    let b = f.boundingBox, l = f.landmarks; var o = Face()
    o.box = [Float(b.minX * s.width / k), Float((1 - b.maxY) * s.height / k), Float(b.width * s.width / k), Float(b.height * s.height / k)]
    o.outer = pts(l?.outerLips); o.inner = pts(l?.innerLips); o.eyeL = pts(l?.leftEye); o.eyeR = pts(l?.rightEye); o.browL = pts(l?.leftEyebrow); o.browR = pts(l?.rightEyebrow)
    o.nose = pts(l?.nose); o.contour = pts(l?.faceContour); o.pupL = pts(l?.leftPupil); o.pupR = pts(l?.rightPupil); out.append(o)
  }
  var mask: Plane? = nil
  if let m = seg.results?.first?.pixelBuffer {
    CVPixelBufferLockBaseAddress(m, .readOnly); let mw = CVPixelBufferGetWidth(m), mh = CVPixelBufferGetHeight(m), bp = CVPixelBufferGetBytesPerRow(m), p = CVPixelBufferGetBaseAddress(m)!.assumingMemoryBound(to: UInt8.self)
    let a = Plane(mw, mh, 0); for y in 0..<mh { for x in 0..<mw { a.p[y * mw + x] = Float(p[y * bp + x]) / 255 } }
    CVPixelBufferUnlockBaseAddress(m, .readOnly); mask = a
  }
  return Seen(w: img0.width, h: img0.height, faces: out, mask: mask)
}
func saveSeen(_ s: Seen, _ dir: String, _ name: String) {
  try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
  func a(_ p: [V2]) -> [[Double]] { p.map { [Double($0.x), Double($0.y)] } }
  let f = s.faces.map { ["box": $0.box.map { Double($0) }, "outerLips": a($0.outer), "innerLips": a($0.inner), "leftEye": a($0.eyeL), "rightEye": a($0.eyeR), "leftEyebrow": a($0.browL), "rightEyebrow": a($0.browR), "nose": a($0.nose), "contour": a($0.contour), "leftPupil": a($0.pupL), "rightPupil": a($0.pupR)] as [String: Any] }
  try! JSONSerialization.data(withJSONObject: ["name": name, "w": s.w, "h": s.h, "faces": f], options: [.prettyPrinted, .sortedKeys]).write(to: URL(fileURLWithPath: "\(dir)/\(name).json"))
  if let m = s.mask { savePlane(m, "\(dir)/\(name)-person.png") }
}
