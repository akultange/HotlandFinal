// The house rules' objects lifted off their grounds (HouseObjects.astro): macOS's own subject lifting (Vision's
// foreground instance mask, the same as "lift subject from background") cuts each brandbook object out of its
// photograph, cropped to the object, its ground transparent.
//   xcrun swift tools/house/lift.swift <out-dir> public/media/brand-envelope.webp …
// writes <out-dir>/<name>-lift.png; tools/house/objects.mjs makes the site's files (public/media/<name>-lift.webp).
import Foundation
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers

let args = Array(CommandLine.arguments.dropFirst())
guard let outDir = args.first else { print("usage: lift.swift <out-dir> <images…>"); exit(1) }
let ctx = CIContext()
for path in args.dropFirst() {
  let url = URL(fileURLWithPath: path)
  guard let src = CGImageSourceCreateWithURL(url as CFURL, nil), let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { print("can't read", path); continue }
  // a dark object on a dark ground (the black envelope on concrete) isn't found as it is: then it is looked for in a
  // brightened copy, and the mask found there cuts the photograph as it is
  let original = CIImage(cgImage: img)
  var found: (VNInstanceMaskObservation, VNImageRequestHandler)? = nil
  for boost in [0.0, 1.6, 2.6] {
    var look = original
    if boost > 0 { look = original.applyingFilter("CIExposureAdjust", parameters: ["inputEV": boost]).applyingFilter("CIColorControls", parameters: ["inputContrast": 1.35]) }
    guard let lookCG = ctx.createCGImage(look, from: original.extent) else { continue }
    let req = VNGenerateForegroundInstanceMaskRequest()
    let handler = VNImageRequestHandler(cgImage: lookCG, options: [:])
    do { try handler.perform([req]) } catch { continue }
    if let obs = req.results?.first { found = (obs, handler); if boost > 0 { print("  (found brightened by", boost, "EV)") }; break }
  }
  guard let (obs, handler) = found else { print("nothing lifted", path); continue }
  do {
    let maskBuf = try obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)
    let mask = CIImage(cvPixelBuffer: maskBuf)
    let clear = CIImage(color: .clear).cropped(to: original.extent)
    let cut = original.applyingFilter("CIBlendWithMask", parameters: ["inputBackgroundImage": clear, "inputMaskImage": mask])
    // cropped to where the mask is
    var box = CGRect.null
    if let mcg = ctx.createCGImage(mask, from: mask.extent, format: .L8, colorSpace: CGColorSpaceCreateDeviceGray()), let data = mcg.dataProvider?.data, let p = CFDataGetBytePtr(data) {
      let w = mcg.width, h = mcg.height, row = mcg.bytesPerRow
      var x0 = w, y0 = h, x1 = 0, y1 = 0
      for y in 0..<h { for x in 0..<w where p[y * row + x] > 12 { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) } }
      if x1 > x0 && y1 > y0 { box = CGRect(x: x0, y: h - 1 - y1, width: x1 - x0 + 1, height: y1 - y0 + 1) }
    }
    let ci = box.isNull ? cut : cut.cropped(to: box)
    let name = url.deletingPathExtension().lastPathComponent
    let out = URL(fileURLWithPath: outDir).appendingPathComponent("\(name)-lift.png")
    guard let cg = ctx.createCGImage(ci, from: ci.extent),
          let dst = CGImageDestinationCreateWithURL(out as CFURL, UTType.png.identifier as CFString, 1, nil) else { print("can't write", name); continue }
    CGImageDestinationAddImage(dst, cg, nil)
    CGImageDestinationFinalize(dst)
    print("ok", name, img.width, img.height, "->", cg.width, cg.height, "instances", obs.allInstances.count)
  } catch { print("mask failed", path, error) }
}
