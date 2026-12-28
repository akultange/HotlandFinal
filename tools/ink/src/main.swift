// main.swift: ink PHOTO OUT.png [--settings file.json] [--name entry] [--vis dir] [--dbg prefix] [-v] [key=value ...]
import Foundation
import CoreGraphics

func json(_ p: String) -> [String: Any] { guard let d = FileManager.default.contents(atPath: p), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { die("cannot read \(p)") }; return o }
func readFaces(_ p: String, scaleTo w: Int) -> [Face] {
  let j = json(p), k = Float(w) / ((j["w"] as! NSNumber).floatValue)
  func pts(_ v: Any?) -> [V2] { ((v as? [[NSNumber]]) ?? []).map { V2($0[0].floatValue * k, $0[1].floatValue * k) } }
  return ((j["faces"] as? [[String: Any]]) ?? []).map { f in
    var o = Face(); o.box = ((f["box"] as? [NSNumber]) ?? []).map { $0.floatValue * k }
    o.outer = pts(f["outerLips"]); o.inner = pts(f["innerLips"]); o.eyeL = pts(f["leftEye"]); o.eyeR = pts(f["rightEye"]); o.pupL = pts(f["leftPupil"]); o.pupR = pts(f["rightPupil"])
    o.browL = pts(f["leftEyebrow"]); o.browR = pts(f["rightEyebrow"]); o.nose = pts(f["nose"]); o.contour = pts(f["contour"]); return o
  }
}

var args = Array(CommandLine.arguments.dropFirst()), opt = [String: String](), pos = [String](), over = [String: Any]()
while !args.isEmpty {
  let a = args.removeFirst()
  if a == "-v" { verbose = true } else if a.hasPrefix("--") { opt[String(a.dropFirst(2))] = args.removeFirst() }
  else if a.contains("="), !a.hasPrefix("/") { let q = a.split(separator: "=", maxSplits: 1).map(String.init); if let v = Double(q[1]) { over[q[0]] = v } else if let d = q[1].data(using: .utf8), let o = try? JSONSerialization.jsonObject(with: d) { over[q[0]] = o } else { over[q[0]] = q[1] } }
  else { pos.append(a) }
}
if pos.count < 2 { die("ink PHOTO OUT.png [--settings file.json] [--name entry] [--vis dir] [--dbg prefix] [-v] [key=value ...]") }
let photo = pos[0], out = pos[1], name = opt["name"] ?? URL(fileURLWithPath: photo).deletingPathExtension().lastPathComponent
var cfg = Cfg()
if let s = opt["settings"] { let j = json(s); for k in ["defaults", name] { if let e = j[k] as? [String: Any] { cfg.d.merge(e) { $1 } } } }
cfg.d.merge(over) { $1 }
let photoCG = loadCG(photo), src = toImg(photoCG), vis = opt["vis"] ?? FileManager.default.temporaryDirectory.appendingPathComponent("ink-vis").path
if !FileManager.default.fileExists(atPath: "\(vis)/\(name).json") { saveSeen(seePicture(photoCG), vis, name); tick("vision") }
let faces = cfg.f("faces", 1) > 0 ? readFaces("\(vis)/\(name).json", scaleTo: src.w) : []
var person: Plane? = nil
if FileManager.default.fileExists(atPath: "\(vis)/\(name)-person.png"), cfg.f("mask", 1) > 0 { person = lum(toImg(loadCG("\(vis)/\(name)-person.png")), V4(1, 0, 0, 0)) }
if out == "-" { exit(0) }
let ss = cfg.i("ss", 3)
let job = study(src, cfg, faces: faces, person: person, dbg: opt["dbg"])
let bits = rasterize(job.sheet, job.strokes, job.pen, ss: ss)
tick("ink")
despeck(bits, paper: true, area: Int(cfg.f("speckW", 26) * Float(ss * ss)), keep: job.sheet.keep, ss: ss, least: 4 * ss * ss); despeck(bits, paper: false, area: Int(cfg.f("speckB", 14) * Float(ss * ss)), keep: job.sheet.keep, ss: ss, least: 3 * ss * ss)
tick("specks")
savePNG(down(bits, ss: ss), out)
var share = [Int](repeating: 0, count: 5); for i in 0..<bits.n { share[Int(bits.p[i])] += 1 }
print(name, bits.w / ss, bits.h / ss, zip(["black", "paper", "red", "lit", "deep"], share).map { "\($0) \(Int((Float($1) / Float(bits.n) * 100).rounded()))%" }.joined(separator: " "))
tick("save")
