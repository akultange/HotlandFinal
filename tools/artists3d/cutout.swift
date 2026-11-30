// The artists' cut-outs for the home page's «Артистки» (take v5, the portraits the artists step out of:
// ModelsDepth.astro, src/depth3d). For each portrait, macOS's own person segmentation (Vision) draws where she is:
// a mask the size of the photograph, white where she is, black where her room is, soft at her hair.
//   xcrun swift tools/artists3d/cutout.swift <out-dir> public/media/model-08-red-coat.webp …
// writes <out-dir>/<name>-mask.png; tools/artists3d/masks.mjs then makes the site's files (public/media/<name>-mask.webp).
import Foundation
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments.dropFirst()
guard let outDir = args.first else { print("usage: cutout.swift <out-dir> <images…>"); exit(1) }
let ctx = CIContext()
for path in args.dropFirst() {
  let url = URL(fileURLWithPath: path)
  guard let src = CGImageSourceCreateWithURL(url as CFURL, nil), let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { print("can't read", path); continue }
  let req = VNGeneratePersonSegmentationRequest()
  req.qualityLevel = .accurate
  req.outputPixelFormat = kCVPixelFormatType_OneComponent8
  do { try VNImageRequestHandler(cgImage: img, options: [:]).perform([req]) } catch { print("vision failed", path, error); continue }
  guard let buf = req.results?.first?.pixelBuffer else { print("no person", path); continue }
  // the mask comes smaller than the photograph: scaled up to it
  var mask = CIImage(cvPixelBuffer: buf)
  mask = mask.transformed(by: CGAffineTransform(scaleX: CGFloat(img.width) / mask.extent.width, y: CGFloat(img.height) / mask.extent.height))
  let name = url.deletingPathExtension().lastPathComponent
  let out = URL(fileURLWithPath: outDir).appendingPathComponent("\(name)-mask.png")
  guard let cg = ctx.createCGImage(mask, from: CGRect(x: 0, y: 0, width: img.width, height: img.height), format: .L8, colorSpace: CGColorSpaceCreateDeviceGray()),
        let dst = CGImageDestinationCreateWithURL(out as CFURL, UTType.png.identifier as CFString, 1, nil) else { print("can't write", out.path); continue }
  CGImageDestinationAddImage(dst, cg, nil)
  CGImageDestinationFinalize(dst)
  print("ok", name, img.width, img.height, Int(mask.extent.width), Int(mask.extent.height))
}
