// The people in a photograph, as macOS's own subject lifting finds them (Vision's foreground instance mask, as
// tools/house/lift.swift uses it), written as a grey mask the photograph's own size: white where a person is. For the
// pictures that step out of their prints (data/variants.ts 'pics': 'step'; tools/pictures/step.mjs makes the site's
// files from these).
//   xcrun swift tools/pictures/mask.swift <out-dir> public/media/gallery-09-singer.webp …
// writes <out-dir>/<name>-mask.png
import Foundation
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers

let args = Array(CommandLine.arguments.dropFirst())
guard let outDir = args.first else { print("usage: mask.swift <out-dir> <images…>"); exit(1) }
let ctx = CIContext()
for path in args.dropFirst() {
  let url = URL(fileURLWithPath: path)
  guard let src = CGImageSourceCreateWithURL(url as CFURL, nil), let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { print("can't read", path); continue }
  // (a dark figure on a dark ground isn't always found as it is: then it is looked for in a brightened copy, and the
  // mask found there is the photograph's)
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
  guard let (obs, handler) = found else { print("nothing found", path); continue }
  do {
    let buf = try obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)
    let mask = CIImage(cvPixelBuffer: buf)
    let name = url.deletingPathExtension().lastPathComponent
    let out = URL(fileURLWithPath: outDir).appendingPathComponent("\(name)-mask.png")
    guard let cg = ctx.createCGImage(mask, from: mask.extent, format: .L8, colorSpace: CGColorSpaceCreateDeviceGray()),
          let dst = CGImageDestinationCreateWithURL(out as CFURL, UTType.png.identifier as CFString, 1, nil) else { print("can't write", name); continue }
    CGImageDestinationAddImage(dst, cg, nil)
    CGImageDestinationFinalize(dst)
    print("ok", name, img.width, img.height, "mask", cg.width, cg.height, "instances", obs.allInstances.count)
  } catch { print("mask failed", path, error) }
}
