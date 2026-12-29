// real.swift: what the real pictures (../real.mjs) need of the system, on this Mac only (macOS 26).
//   real double IN.png OUT.png                        a picture at twice its size, by the system's own enlarger; up to 1792 by 960
//   real film IN.mp4 OUT.mp4 x y w h W H CUBE MASK.png 0.5 [x y]
//                                                     a part of a film (in its own pixels), enlarged the same way to W by H, its colours put
//                                                     through a cube (32-bit floats, 33 a side), black where the mask is ("-": nowhere); as
//                                                     H.264 of a quality between 0 and 1. And without the flake of snow (Flake, below) that is
//                                                     at that place in the first picture, in shares of the part
//   real flake IN.png OUT.png x y                     a picture without it
//   real sway IN.mp4 OUT.mp4 x y w h W H CUBE MASK.png 0.5 14.4 15.1 6
//                                                     what stands between two moments of a film, slowed down to so many seconds there and
//                                                     back, so that it can go round without a seam: from the later moment to the earlier one
//                                                     and to the later again. The part and its colours as above, not enlarged
//   real frame IN.mp4 OUT.png 14.5                    a film's picture at that second; without one, its first
//   real cut IN.mp4 OUT.mp4 2.5                       the first seconds of a film, as they are
import AVFoundation
import CoreImage
import VideoToolbox

func die(_ words: String) -> Never { FileHandle.standardError.write(Data((words + "\n").utf8)); exit(1) }
let sRGB = CGColorSpace(name: CGColorSpace.sRGB)!
let context = CIContext(options: [.workingColorSpace: sRGB, .cacheIntermediates: false])

/// Room for one picture, as the system's processors want it.
func room(_ w: Int, _ h: Int, _ format: OSType, _ wants: [String: Any]) -> CVPixelBuffer {
  var made: CVPixelBuffer?
  CVPixelBufferCreate(nil, w, h, format, wants.merging([kCVPixelBufferIOSurfacePropertiesKey as String: [:] as [String: Any]]) { $1 } as CFDictionary, &made)
  guard let made else { die("no room for a picture of \(w) by \(h)") }
  CVBufferSetAttachment(made, kCVImageBufferYCbCrMatrixKey, kCVImageBufferYCbCrMatrix_ITU_R_709_2, .shouldPropagate)
  CVBufferSetAttachment(made, kCVImageBufferColorPrimariesKey, kCVImageBufferColorPrimaries_ITU_R_709_2, .shouldPropagate)
  CVBufferSetAttachment(made, kCVImageBufferTransferFunctionKey, kCVImageBufferTransferFunction_sRGB, .shouldPropagate)
  return made
}

/// Twice the size: the same enlarger for one picture or for a film's, one after another.
final class Enlarger {
  let processor = VTFrameProcessor(), source: CVPixelBuffer, target: CVPixelBuffer, w: Int, h: Int
  init(_ w: Int, _ h: Int) throws {
    (self.w, self.h) = (w, h)
    let set = VTLowLatencySuperResolutionScalerConfiguration(frameWidth: w, frameHeight: h, scaleFactor: 2)
    let format = set.__frameSupportedPixelFormats.first!.uint32Value
    source = room(w, h, format, set.sourcePixelBufferAttributes)
    target = room(w * 2, h * 2, format, set.destinationPixelBufferAttributes)
    try processor.startSession(configuration: set)
  }
  func double(_ picture: CIImage) throws -> CIImage {
    let at = picture.extent.origin
    context.render(
      picture.transformed(by: .init(translationX: -at.x, y: -at.y)), to: source, bounds: CGRect(x: 0, y: 0, width: w, height: h), colorSpace: sRGB)
    let done = DispatchSemaphore(value: 0)
    var failed: Error?
    let order = VTLowLatencySuperResolutionScalerParameters(
      sourceFrame: VTFrameProcessorFrame(buffer: source, presentationTimeStamp: .zero)!,
      destinationFrame: VTFrameProcessorFrame(buffer: target, presentationTimeStamp: .zero)!)
    processor.process(parameters: order) { _, error in
      failed = error
      done.signal()
    }
    done.wait()
    if let failed { throw failed }
    return CIImage(cvPixelBuffer: target, options: [.colorSpace: sRGB])
  }
}

/// The same for a picture wider than the enlarger takes (960): in two parts that share a strip, and pass into each other on it.
final class Wide {
  let parts: [Enlarger], w: Int, h: Int, part: Int
  init(_ w: Int, _ h: Int) throws {
    (self.w, self.h) = (w, h)
    part = w > 960 ? (w / 2 + 79) & ~15 : w
    parts = try (0..<(w > 960 ? 2 : 1)).map { [part] _ in try Enlarger(part, h) }
  }
  func double(_ picture: CIImage) throws -> CIImage {
    let own = picture.transformed(by: .init(translationX: -picture.extent.minX, y: -picture.extent.minY))
    let first = try parts[0].double(own.cropped(to: CGRect(x: 0, y: 0, width: part, height: h)))
    if parts.count == 1 { return first }
    let from = w - part
    let second = try parts[1].double(own.cropped(to: CGRect(x: from, y: 0, width: part, height: h)))
    let strip = CIFilter(name: "CILinearGradient", parameters: [
      "inputPoint0": CIVector(x: CGFloat(from * 2 + 24), y: 0), "inputColor0": CIColor.black,
      "inputPoint1": CIVector(x: CGFloat(part * 2 - 24), y: 0), "inputColor1": CIColor.white,
    ])!.outputImage!
    return second.transformed(by: .init(translationX: CGFloat(from * 2), y: 0)).applyingFilter("CIBlendWithMask", parameters: [
      kCIInputBackgroundImageKey: first, kCIInputMaskImageKey: strip,
    ]).cropped(to: CGRect(x: 0, y: 0, width: w * 2, height: h * 2))
  }
}

/// A film's pictures one after another, in the film's own numbers, whatever colours its file says they stand for: a browser shows them so.
final class Reel {
  let pictures: AVAssetReaderTrackOutput, size: CGSize, rate: Float
  private let reader: AVAssetReader
  init(_ path: String, from: Double = 0, to: Double = .infinity) async throws {
    let asset = AVURLAsset(url: URL(fileURLWithPath: path))
    guard let track = try await asset.loadTracks(withMediaType: .video).first else { die("no film in \(path)") }
    size = try await track.load(.naturalSize)
    rate = try await track.load(.nominalFrameRate)
    reader = try AVAssetReader(asset: asset)
    pictures = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
    reader.add(pictures)
    let end = to.isFinite ? CMTime(seconds: to, preferredTimescale: 600) : .positiveInfinity
    reader.timeRange = CMTimeRange(start: CMTime(seconds: from, preferredTimescale: 600), end: end)
    reader.startReading()
  }
  func next() -> (CIImage, CMTime)? {
    while let sample = pictures.copyNextSampleBuffer() {
      if let own = CMSampleBufferGetImageBuffer(sample) {
        return (CIImage(cvPixelBuffer: own, options: [.colorSpace: sRGB]), CMSampleBufferGetPresentationTimeStamp(sample))
      }
    }
    return nil
  }
  /// A rectangle of CoreImage's counts from the foot.
  func place(_ part: CGRect) -> CGRect { CGRect(x: part.minX, y: size.height - part.maxY, width: part.width, height: part.height) }
}

/// What a picture becomes on the page: its size, its colours, and the page's black where the mask is.
struct Look {
  let W: Int, H: Int, grade: Data, there: CIImage?, page: CIImage
  init(_ W: Int, _ H: Int, _ cube: String, _ mask: String) throws {
    (self.W, self.H) = (W, H)
    grade = try Data(contentsOf: URL(fileURLWithPath: cube))
    there = mask == "-" ? nil : CIImage(contentsOf: URL(fileURLWithPath: mask), options: [.colorSpace: sRGB])
    if there == nil && mask != "-" { die("cannot read \(mask)") }
    page = CIImage(color: CIColor(red: 5 / 255, green: 5 / 255, blue: 5 / 255, colorSpace: sRGB)!).cropped(to: CGRect(x: 0, y: 0, width: W, height: H))
  }
  func done(_ picture: CIImage) -> CIImage {
    let own = picture.transformed(by: .init(translationX: -picture.extent.minX, y: -picture.extent.minY))
    let fit = own.applyingFilter("CILanczosScaleTransform", parameters: [
      kCIInputScaleKey: Double(H) / own.extent.height,
      kCIInputAspectRatioKey: (Double(W) / own.extent.width) / (Double(H) / own.extent.height),
    ])
    let whole = CGRect(x: 0, y: 0, width: W, height: H)
    let graded = calm(fit.clampedToExtent()).cropped(to: whole).applyingFilter("CIColorCubeWithColorSpace", parameters: [
      "inputCubeDimension": 33, "inputCubeData": grade, "inputColorSpace": sRGB,
    ])
    return there.map { graded.applyingFilter("CIBlendWithMask", parameters: [kCIInputBackgroundImageKey: page, kCIInputMaskImageKey: $0]) } ?? graded
  }
}

/// Smooth where there is nothing but dark: a film's blocks show there first, and written a second time they only grow. Wherever there is any
/// light within reach, the picture stays as it is.
func calm(_ picture: CIImage) -> CIImage {
  let near = picture.applyingFilter("CIMorphologyMaximum", parameters: [kCIInputRadiusKey: 7]).applyingGaussianBlur(sigma: 5)
  let by = CIVector(x: -4.2, y: -8.2, z: -1.6)
  let dark = near.applyingFilter("CIColorMatrix", parameters: [
    "inputRVector": by, "inputGVector": by, "inputBVector": by, "inputBiasVector": CIVector(x: 1.9, y: 1.9, z: 1.9),
  ]).applyingFilter("CIColorClamp")
  return picture.applyingGaussianBlur(sigma: 5).applyingFilter("CIBlendWithMask", parameters: [
    kCIInputBackgroundImageKey: picture, kCIInputMaskImageKey: dark,
  ])
}

/// A flake of snow that a film let grow to the outline of her hair, bright on black: above that outline, which is found on both sides of it, all
/// is the black that was there. It is followed from one picture to the next.
final class Flake {
  private var at: (x: Double, y: Double), pace = (x: 0.0, y: 0.0)
  /// How far to each side the outline is read, how much of that the flake may cover, and how light the hair is at least.
  private let far = 36, own = 13, least = 58
  init(_ x: Double, _ y: Double) { at = (x, y) }
  func gone(_ picture: CIImage) -> CIImage {
    let W = Int(picture.extent.width), H = Int(picture.extent.height)
    let buffer = room(W, H, kCVPixelFormatType_32BGRA, [:])
    context.render(
      picture.transformed(by: .init(translationX: -picture.extent.minX, y: -picture.extent.minY)), to: buffer,
      bounds: CGRect(x: 0, y: 0, width: W, height: H), colorSpace: sRGB)
    CVPixelBufferLockBaseAddress(buffer, [])
    let row = CVPixelBufferGetBytesPerRow(buffer), dots = CVPixelBufferGetBaseAddress(buffer)!.assumingMemoryBound(to: UInt8.self)
    let light = { (x: Int, y: Int) in
      let i = y * row + x * 4
      return (Int(dots[i]) * 29 + Int(dots[i + 1]) * 150 + Int(dots[i + 2]) * 77) >> 8
    }
    let mid = (x: at.x + pace.x, y: at.y + pace.y)
    // the outline: the first light from above, in every column
    var line = [Int: Double]()
    for x in max(0, Int(mid.x) - far)...min(W - 1, Int(mid.x) + far) {
      let from = max(1, Int(mid.y) - 40), to = min(H - 2, Int(mid.y) + 60)
      guard from < to, let y = (from..<to).first(where: { light(x, $0) > least && light(x, $0 + 1) > least }) else { continue }
      // between two rows, by how light the one above is
      let above = Double(light(x, y - 1)), here = Double(light(x, y))
      line[x] = Double(y) - max(0, min(1, (above - 12) / max(1, here - 12)))
    }
    // its curve without the flake: y = a + b x + c x², without what lies far from it
    var kept = line.filter { abs(Double($0.key) - mid.x) > Double(own) }, curve = (0.0, 0.0, 0.0)
    for _ in 0..<4 where kept.count > 12 {
      curve = Flake.fit(kept.map { (Double($0.key) - mid.x, $0.value) })
      kept = kept.filter { abs($0.value - Flake.on(curve, Double($0.key) - mid.x)) < 2.2 }
    }
    let stands = line.filter { abs(Double($0.key) - mid.x) <= Double(own) + 4 && Flake.on(curve, Double($0.key) - mid.x) - $0.value > 1.6 }.keys.sorted()
    if kept.count > 12, let first = stands.first, let last = stands.last {
      for x in max(0, first - 3)...min(W - 1, last + 3) {
        let edge = Flake.on(curve, Double(x) - mid.x) + 0.6, top = max(0, Int(edge) - 34)
        for y in top...min(H - 1, Int(edge) + 1) {
          let stays = max(0, min(1, Double(y) + 0.5 - edge + 0.5))
          for k in 0..<3 {
            let i = y * row + x * 4 + k, black = Double(dots[top * row + x * 4 + k])
            dots[i] = UInt8(min(Double(dots[i]), black) * (1 - stays) + Double(dots[i]) * stays)
          }
        }
      }
      let next = (x: Double(first + last) / 2, y: 0.0), y = Flake.on(curve, next.x - mid.x)
      pace = (x: (next.x - at.x) * 0.6 + pace.x * 0.4, y: (y - at.y) * 0.6 + pace.y * 0.4)
      at = (x: next.x, y: y)
    } else {
      at = mid
    }
    CVPixelBufferUnlockBaseAddress(buffer, [])
    return CIImage(cvPixelBuffer: buffer, options: [.colorSpace: sRGB])
  }
  private static func on(_ c: (Double, Double, Double), _ x: Double) -> Double { c.0 + c.1 * x + c.2 * x * x }
  private static func fit(_ dots: [(Double, Double)]) -> (Double, Double, Double) {
    var m = [[Double]](repeating: [0, 0, 0, 0], count: 3)
    for (x, y) in dots { for i in 0..<3 { for j in 0..<3 { m[i][j] += pow(x, Double(i + j)) }; m[i][3] += y * pow(x, Double(i)) } }
    for i in 0..<3 {
      let by = m[i][i]
      for j in 0..<4 { m[i][j] /= by }
      for k in 0..<3 where k != i { let q = m[k][i]; for j in 0..<4 { m[k][j] -= q * m[i][j] } }
    }
    return (m[0][3], m[1][3], m[2][3])
  }
}

/// A film as it is written: H.264 of a quality between 0 and 1.
final class Written {
  let W: Int, H: Int
  private let writer: AVAssetWriter, input: AVAssetWriterInput, buffers: AVAssetWriterInputPixelBufferAdaptor
  private var count = 0
  init(_ path: String, _ W: Int, _ H: Int, rate: Float, quality: Double) throws {
    (self.W, self.H) = (W, H)
    let url = URL(fileURLWithPath: path)
    try? FileManager.default.removeItem(at: url)
    writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
    writer.shouldOptimizeForNetworkUse = true
    input = AVAssetWriterInput(mediaType: .video, outputSettings: [
      AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
      AVVideoColorPropertiesKey: [
        AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_IEC_sRGB,
        AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
      ],
      AVVideoCompressionPropertiesKey: [
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoH264EntropyModeKey: AVVideoH264EntropyModeCABAC,
        AVVideoQualityKey: quality, AVVideoMaxKeyFrameIntervalKey: 72, AVVideoAllowFrameReorderingKey: true, AVVideoExpectedSourceFrameRateKey: rate,
      ] as [String: Any],
    ])
    input.expectsMediaDataInRealTime = false
    buffers = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
      kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
    ])
    writer.add(input)
    writer.startWriting()
  }
  func add(_ picture: CIImage, at: CMTime) {
    if count == 0 { writer.startSession(atSourceTime: at) }
    repeat { usleep(4_000) } while !input.isReadyForMoreMediaData
    var made: CVPixelBuffer?
    guard let pool = buffers.pixelBufferPool, CVPixelBufferPoolCreatePixelBuffer(nil, pool, &made) == 0, let buffer = made else { die("no buffer") }
    context.render(picture, to: buffer, bounds: CGRect(x: 0, y: 0, width: W, height: H), colorSpace: sRGB)
    buffers.append(buffer, withPresentationTime: at)
    count += 1
  }
  func end(at: CMTime) async {
    input.markAsFinished()
    writer.endSession(atSourceTime: at)
    await writer.finishWriting()
    guard writer.status == .completed else { die("the film was not written: \(String(describing: writer.error))") }
    print("\(W)x\(H) \(count) pictures, \(String(format: "%.2f", at.seconds)) s")
  }
}

func film(
  _ from: String, _ to: String, _ part: CGRect, _ W: Int, _ H: Int, _ cube: String, _ mask: String, _ quality: Double, _ flake: [Double]
) async throws {
  let reel = try await Reel(from), look = try Look(W, H, cube, mask), written = try Written(to, W, H, rate: reel.rate, quality: quality)
  let enlarger = try Wide(Int(part.width), Int(part.height))
  let snow = flake.count == 2 ? Flake(flake[0] * 2 * part.width, flake[1] * 2 * part.height) : nil
  var end = CMTime.zero
  while let (picture, at) = reel.next() {
    try autoreleasepool {
      let large = try enlarger.double(picture.cropped(to: reel.place(part)))
      written.add(look.done(snow?.gone(large) ?? large), at: at)
    }
    end = at + CMTime(value: 1000, timescale: CMTimeScale(reel.rate * 1000))
  }
  await written.end(at: end)
}

/// What lies between two moments, slowed down, there and back; the pictures between two of the film's own are made by the system.
func sway(
  _ from: String, _ to: String, _ part: CGRect, _ W: Int, _ H: Int, _ cube: String, _ mask: String, _ quality: Double, _ first: Double, _ last: Double,
  _ seconds: Double
) async throws {
  let w = Int(part.width), h = Int(part.height)
  guard let set = VTFrameRateConversionConfiguration(
    frameWidth: w, frameHeight: h, usePrecomputedFlow: false, qualityPrioritization: .quality, revision: VTFrameRateConversionConfiguration.defaultRevision)
  else { die("the system cannot slow down a film of \(w) by \(h)") }
  let format = set.__frameSupportedPixelFormats.first!.uint32Value
  let reel = try await Reel(from, from: first, to: last + 0.02)
  var own = [CVPixelBuffer]()
  while let (picture, _) = reel.next() {
    let place = reel.place(part), buffer = room(w, h, format, set.sourcePixelBufferAttributes)
    context.render(
      picture.cropped(to: place).transformed(by: .init(translationX: -place.minX, y: -place.minY)), to: buffer,
      bounds: CGRect(x: 0, y: 0, width: w, height: h), colorSpace: sRGB)
    own.append(buffer)
  }
  let processor = VTFrameProcessor()
  try processor.startSession(configuration: set)
  func between(_ at: Double) async throws -> CVPixelBuffer {
    let i = min(own.count - 1, Int(at + 1e-6)), phase = at - Double(i)
    if phase < 0.004 || i == own.count - 1 { return own[i] }
    let target = room(w, h, format, set.destinationPixelBufferAttributes)
    let order = VTFrameRateConversionParameters(
      sourceFrame: VTFrameProcessorFrame(buffer: own[i], presentationTimeStamp: CMTime(value: CMTimeValue(i), timescale: 24))!,
      nextFrame: VTFrameProcessorFrame(buffer: own[i + 1], presentationTimeStamp: CMTime(value: CMTimeValue(i + 1), timescale: 24))!, opticalFlow: nil,
      interpolationPhase: [Float(phase)], submissionMode: .random,
      destinationFrames: [VTFrameProcessorFrame(buffer: target, presentationTimeStamp: CMTime(seconds: at / 24, preferredTimescale: 24_000))!])!
    try await processor.process(parameters: order)
    return target
  }
  let rate = 30, n = Int(seconds * Double(rate) / 2) * 2
  var there = [CVPixelBuffer]()
  for k in 0...(n / 2) { there.append(try await between(Double(own.count - 1) * (1 + cos(2 * .pi * Double(k) / Double(n))) / 2)) }
  let look = try Look(W, H, cube, mask), written = try Written(to, W, H, rate: Float(rate), quality: quality)
  for k in 0..<n {
    autoreleasepool {
      written.add(look.done(CIImage(cvPixelBuffer: there[min(k, n - k)], options: [.colorSpace: sRGB])), at: CMTime(value: CMTimeValue(k), timescale: CMTimeScale(rate)))
    }
  }
  await written.end(at: CMTime(value: CMTimeValue(n), timescale: CMTimeScale(rate)))
}

/// One picture of a film, in the film's own numbers.
func frame(_ from: String, _ to: String, _ second: Double) async throws {
  guard let (picture, _) = try await Reel(from, from: second).next() else { die("no picture in \(from)") }
  try context.writePNGRepresentation(of: picture, to: URL(fileURLWithPath: to), format: .RGBA8, colorSpace: sRGB)
}
/// The first seconds of a film; nothing is encoded again.
func cut(_ from: String, _ to: String, _ seconds: Double) async throws {
  let url = URL(fileURLWithPath: to)
  try? FileManager.default.removeItem(at: url)
  let session = AVAssetExportSession(asset: AVURLAsset(url: URL(fileURLWithPath: from)), presetName: AVAssetExportPresetPassthrough)!
  session.shouldOptimizeForNetworkUse = true
  session.timeRange = CMTimeRange(start: .zero, duration: CMTime(seconds: seconds, preferredTimescale: 600))
  try await session.export(to: url, as: .mp4)
}

let words = Array(CommandLine.arguments.dropFirst())
do {
  switch words.first {
  case "double" where words.count == 3:
    guard let picture = CIImage(contentsOf: URL(fileURLWithPath: words[1]), options: [.colorSpace: sRGB]) else { die("cannot read \(words[1])") }
    let w = Int(picture.extent.width) & ~1, h = Int(picture.extent.height) & ~1
    let large = try Wide(w, h).double(picture.cropped(to: CGRect(x: 0, y: 0, width: w, height: h)))
    try context.writePNGRepresentation(of: large, to: URL(fileURLWithPath: words[2]), format: .RGBA8, colorSpace: sRGB)
  case "film" where words.count == 12 || words.count == 14:
    let n = words[3...8].compactMap(Double.init), flake = words[12...].compactMap(Double.init)
    try await film(
      words[1], words[2], CGRect(x: n[0], y: n[1], width: n[2], height: n[3]), Int(n[4]), Int(n[5]), words[9], words[10], Double(words[11])!, flake)
  case "flake" where words.count == 5:
    guard let picture = CIImage(contentsOf: URL(fileURLWithPath: words[1]), options: [.colorSpace: sRGB]) else { die("cannot read \(words[1])") }
    let without = Flake(Double(words[3])!, Double(words[4])!).gone(picture)
    try context.writePNGRepresentation(of: without, to: URL(fileURLWithPath: words[2]), format: .RGBA8, colorSpace: sRGB)
  case "sway" where words.count == 15:
    let n = words[3...8].compactMap(Double.init), t = words[11...14].compactMap(Double.init)
    try await sway(words[1], words[2], CGRect(x: n[0], y: n[1], width: n[2], height: n[3]), Int(n[4]), Int(n[5]), words[9], words[10], t[0], t[1], t[2], t[3])
  case "frame" where words.count == 3 || words.count == 4: try await frame(words[1], words[2], words.count == 4 ? Double(words[3])! : 0)
  case "cut" where words.count == 4: try await cut(words[1], words[2], Double(words[3])!)
  default: die("its words stand at the head of real.swift")
  }
} catch { die("\(error)") }
