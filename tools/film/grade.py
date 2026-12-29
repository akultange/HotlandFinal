"""Every photograph and film of the site in its one look (look.py), and the film the home page opens with.

    python3 tools/film/grade.py ORIGINALS [name …]

ORIGINALS: a folder with the club's pictures as they were shot, media/ and video/ in it. They are written to public/ under the
same names. With names, only those (without the extension); «opening» is the home page's film. Needs numpy, opencv and ffmpeg."""

import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from look import cube, exposure_of, photograph

PUBLIC = Path(__file__).resolve().parents[2] / "public"
SOURCE, ONLY = Path(sys.argv[1]), set(sys.argv[2:])
TMP = Path(tempfile.mkdtemp())
# the bar's counter is cut off: an ashtray stands on it
CROP = {"pty-film-bachelor-one": "crop=1280:476:0:0", "pty-bachelor": (0, 0, 1, 0.661)}
# a small bright face in a dark picture: less light than the whole of it asks for
EXPOSURE = {"gallery-08-hostess-door": -0.05}
# signs with words of no language, put out: left, top, right, bottom
NEON = (0.822, 0.160, 0.945, 0.312)
DARK = {"model-09-latex-braids": NEON, "model-09-latex-braids-hot": NEON, "gallery-08-hostess-door": (0.437, 0.257, 0.489, 0.280)}


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def frame(film, at=0.5):
    out = TMP / "frame.png"
    ffmpeg("-ss", at, "-i", film, "-frames:v", 1, out)
    return cv2.imread(str(out))


def picture(src: Path):
    img = cv2.imread(str(src))
    if src.stem in CROP:
        x, y, w, h = CROP[src.stem]
        H, W = img.shape[:2]
        img = img[int(y * H) : int((y + h) * H), int(x * W) : int((x + w) * W)]
    img = photograph(img, EXPOSURE.get(src.stem, exposure_of(img)))
    if src.stem in DARK:
        x, y, right, bottom = DARK[src.stem]
        H, W = img.shape[:2]
        out = np.zeros((H, W), np.float32)
        out[int(y * H) : int(bottom * H), int(x * W) : int(right * W)] = 1
        img = img * (1 - cv2.GaussianBlur(out, (0, 0), W * 0.004))[..., None]
    cv2.imwrite(str(PUBLIC / "media" / src.name), img, [cv2.IMWRITE_WEBP_QUALITY, 80])


def film(src: Path):
    table = TMP / f"{src.stem}.cube"
    cube(table, exposure_of(frame(src)))
    steps = [CROP.get(src.stem), f"lut3d={table}", "noise=c0s=5:c0f=t+u", "format=yuv420p"]
    ffmpeg("-i", src, "-vf", ",".join(filter(None, steps)), "-an", "-c:v", "libx264", "-preset", "slow", "-crf", 26,
           "-movflags", "+faststart", PUBLIC / "media" / src.name)  # fmt: skip


# The opening: he looks, she looks back. Shots of the club's films, joined with nothing between them: which film, from, to, and
# where he stands across the frame for a phone's upright cut (the hall's film has an upright cut of its own).
HALL, HOUSE, TABLE = "hero", "pty-film-club", "pty-film-corporate-one"
OPENING = [
    (HOUSE, 0.12, 2.30, 437),
    (HALL, 5.70, 7.47, None),
    (HALL, 9.44, 10.27, None),
    (HOUSE, 2.75, 4.30, 440),
    (HALL, 7.53, 8.06, None),
    (TABLE, 0.10, 1.95, 437),
    (HALL, 11.29, 12.64, None),
    (HOUSE, 5.05, 6.75, 470),
    (HALL, 13.25, 16.70, None),
]


def opening():
    cube(TMP / "hall.cube", 0.35)
    cube(TMP / "house.cube", 0.25)
    for kind, size, foot, dark in (("d", "1920:1080", 0.56, 0.62), ("m", "720:1280", 0.50, 0.86)):
        # the foot of every shot falls into the dark: the club's name stands there
        fall = f"(1-{dark}*pow(clip((Y/H-{foot})/(1-{foot}),0,1),1.35))"
        shade = "format=gbrp,geq=" + ":".join(f"{c}='{c}(X,Y)*{fall}'" for c in "rgb")
        shots = []
        for i, (name, a, b, x) in enumerate(OPENING):
            hall = name == HALL
            src = SOURCE / "video" / f"hero-{kind}.mp4" if hall else SOURCE / "media" / f"{name}.mp4"
            frame_ = "" if hall else f"scale={size}:flags=lanczos," if kind == "d" else f"crop=405:720:{x}:0,scale={size}:flags=lanczos,"
            shots.append(TMP / f"{kind}{i}.mp4")
            ffmpeg("-ss", a, "-to", b, "-i", src, "-vf", f"{frame_}lut3d={TMP}/{'hall' if hall else 'house'}.cube,{shade},fps=24,setsar=1,format=yuv420p",
                   "-an", "-c:v", "libx264", "-qp", 8, "-preset", "veryfast", shots[-1])  # fmt: skip
        (TMP / "shots.txt").write_text("".join(f"file '{s}'\n" for s in shots))
        whole = PUBLIC / "video" / f"hero-{kind}.mp4"
        join = ["-f", "concat", "-safe", 0, "-i", TMP / "shots.txt", "-an", "-c:v", "libx264", "-preset", "slow", "-g", 48]
        end = ["-pix_fmt", "yuv420p", "-movflags", "+faststart"]
        ffmpeg(*join, "-vf", "noise=c0s=5:c0f=t+u", "-crf", 25, *end, whole)
        # for a slow line: smaller, without the grain
        small = "854:480" if kind == "d" else "406:720"
        ffmpeg(*join, "-vf", f"scale={small}", "-crf", 27, *end, PUBLIC / "video" / f"hero-{kind}-light.mp4")
        still = TMP / "still.png"
        ffmpeg("-ss", 0.9, "-i", whole, "-frames:v", 1, still)
        cv2.imwrite(str(PUBLIC / "video" / f"hero-{kind}.webp"), cv2.imread(str(still)), [cv2.IMWRITE_WEBP_QUALITY, 82])


if __name__ == "__main__":
    np.seterr(all="ignore")
    if not ONLY or "opening" in ONLY:
        opening()
    for src in sorted((SOURCE / "media").iterdir()):
        if ONLY and src.stem not in ONLY:
            continue
        if src.suffix == ".webp":
            picture(src)
        elif src.suffix == ".mp4":
            film(src)
