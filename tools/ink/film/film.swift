// film.swift: what the drawing of films (../film.mjs) needs of the system, on this Mac only.
//   film faces PICTURE ...            where the faces in each are, their jaws, brows, eyes and lips, in pixels from the top left corner: .json
//                                     beside it
//   film people PICTURE ...           who is in each, white on black: -people.png beside it
//   film join FILM.mp4 8 0.35 PICTURE ...  pictures into a film (H.264): so many a second, of a quality between 0 and 1
import AVFoundation
import CoreImage
import ImageIO
import UniformTypeIdentifiers
import Vision

func die(_ words: String) -> Never { FileHandle.standardError.write(Data((words + "\n").utf8)); exit(1) }
func load(_ path: String) -> CGImage {
  guard let file = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil), let picture = CGImageSourceCreateImageAtIndex(file, 0, nil)
  else { die("cannot read \(path)") }
  return picture
}
func beside(_ path: String, _ ending: String) -> URL { URL(fileURLWithPath: (path as NSString).deletingPathExtension + ending) }

func faces(_ path: String) throws {
  let picture = load(path), w = Double(picture.width), h = Double(picture.height), request = VNDetectFaceLandmarksRequest()
  try VNImageRequestHandler(cgImage: picture).perform([request])
  func points(_ part: VNFaceLandmarkRegion2D?) -> [[Double]] {
    (part?.pointsInImage(imageSize: CGSize(width: w, height: h)) ?? []).map { [Double($0.x), h - Double($0.y)] }
  }
  let found = (request.results ?? []).map { face -> [String: Any] in
    let box = face.boundingBox, parts = face.landmarks
    return [
      "box": [box.minX * w, (1 - box.maxY) * h, box.width * w, box.height * h], "contour": points(parts?.faceContour),
      "leftEyebrow": points(parts?.leftEyebrow), "rightEyebrow": points(parts?.rightEyebrow),
      "leftEye": points(parts?.leftEye), "rightEye": points(parts?.rightEye),
      "outerLips": points(parts?.outerLips), "innerLips": points(parts?.innerLips),
    ]
  }
  try JSONSerialization.data(withJSONObject: ["w": w, "faces": found] as [String: Any]).write(to: beside(path, ".json"))
}

let context = CIContext()
func people(_ path: String) throws {
  let picture = load(path), whole = CGRect(x: 0, y: 0, width: picture.width, height: picture.height), request = VNGeneratePersonSegmentationRequest()
  request.qualityLevel = .accurate
  request.outputPixelFormat = kCVPixelFormatType_OneComponent8
  try VNImageRequestHandler(cgImage: picture).perform([request])
  guard let seen = request.results?.first?.pixelBuffer else { die("nothing said about the people in \(path)") }
  let mask = CIImage(cvPixelBuffer: seen)
  let sized = mask.transformed(by: CGAffineTransform(scaleX: whole.width / mask.extent.width, y: whole.height / mask.extent.height))
  guard let grey = context.createCGImage(sized, from: whole, format: .L8, colorSpace: CGColorSpaceCreateDeviceGray()),
    let file = CGImageDestinationCreateWithURL(beside(path, "-people.png") as CFURL, UTType.png.identifier as CFString, 1, nil)
  else { die("cannot write beside \(path)") }
  CGImageDestinationAddImage(file, grey, nil)
  CGImageDestinationFinalize(file)
}

/// The film is marked as sRGB, so that a browser shows its black and its paper as it shows the page's.
func join(_ film: String, _ rate: Int32, _ quality: Double, _ pictures: [String]) throws {
  let url = URL(fileURLWithPath: film), first = load(pictures[0]), w = first.width, h = first.height, space = CGColorSpace(name: CGColorSpace.sRGB)!
  try? FileManager.default.removeItem(at: url)
  let writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
  writer.shouldOptimizeForNetworkUse = true
  let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
    AVVideoColorPropertiesKey: [
      AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_IEC_sRGB,
      AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
    ],
    AVVideoCompressionPropertiesKey: [
      AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoH264EntropyModeKey: AVVideoH264EntropyModeCABAC,
      AVVideoQualityKey: quality, AVVideoMaxKeyFrameIntervalKey: 24, AVVideoAllowFrameReorderingKey: true, AVVideoExpectedSourceFrameRateKey: rate,
    ] as [String: Any],
  ])
  input.expectsMediaDataInRealTime = false
  let buffers = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h,
  ])
  writer.add(input)
  writer.startWriting()
  writer.startSession(atSourceTime: .zero)
  for (i, path) in pictures.enumerated() {
    // without haste: hurried, the encoder makes now one film of the same pictures, now another
    repeat { usleep(20_000) } while !input.isReadyForMoreMediaData
    var made: CVPixelBuffer?
    guard let pool = buffers.pixelBufferPool, CVPixelBufferPoolCreatePixelBuffer(nil, pool, &made) == 0, let buffer = made else { break }
    CVPixelBufferLockBaseAddress(buffer, [])
    // the drawing's own numbers go in as they are, whatever colours its file says they stand for
    let bits = CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue
    let page = CGContext(
      data: CVPixelBufferGetBaseAddress(buffer), width: w, height: h, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer),
      space: space, bitmapInfo: bits)!
    page.draw(load(path).copy(colorSpace: space)!, in: CGRect(x: 0, y: 0, width: w, height: h))
    CVPixelBufferUnlockBaseAddress(buffer, [])
    buffers.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: rate))
  }
  input.markAsFinished()
  writer.endSession(atSourceTime: CMTime(value: CMTimeValue(pictures.count), timescale: rate))
  let done = DispatchSemaphore(value: 0)
  writer.finishWriting { done.signal() }
  done.wait()
  guard writer.status == .completed else { die("the film was not written: \(String(describing: writer.error))") }
  print("\(w)x\(h) \(pictures.count) pictures")
}

let words = Array(CommandLine.arguments.dropFirst())
do {
  switch words.first {
  case "faces": for path in words.dropFirst() { try autoreleasepool { try faces(path) } }
  case "people": for path in words.dropFirst() { try autoreleasepool { try people(path) } }
  case "join" where words.count > 4: try join(words[1], Int32(words[2])!, Double(words[3])!, Array(words[4...]))
  default: die("film faces|people PICTURE ...  or  film join FILM.mp4 8 0.35 PICTURE ...")
  }
} catch { die("\(error)") }
