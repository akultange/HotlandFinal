"""The house grade: the one look of every photograph and film on the site.

    python3 tools/grade/grade.py photo.jpg  public/media/name.webp
    python3 tools/grade/grade.py film.mov   public/media/name.mp4
        --room    for one of the page's dark rooms: nothing in it darker than the files' black (prints.css, --file-black),
                  which the page takes to the room's own, so that its edge never shows

The club's light is red and amber, its materials black, steel and concrete. Purple, magenta and pink turn to the club's
crimson and burgundy, blue and cyan cool into steel, skin and lamplight stay warm, nothing is lifted out of the blacks, and
the tone is split: steel in the shadows, amber in the highlights. It is worked out in OKLab, a perceptual space, so a hue
turns without its lightness jumping.

Needs numpy and Pillow, and ffmpeg for films. The build makes the smaller copies of a photograph itself.
"""
import argparse
import math
import os
import subprocess
import tempfile

import numpy as np
from PIL import Image

ROOM = (14, 13, 13)     # --file-black, #0e0d0d

# ---------- OKLab ----------
TO_LMS = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
TO_LAB = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]])
FROM_LMS = np.linalg.inv(TO_LMS)
FROM_LAB = np.linalg.inv(TO_LAB)


def to_oklab(rgb):
    linear = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    return np.cbrt(np.maximum(linear @ TO_LMS.T, 0)) @ TO_LAB.T


def from_oklab(lab):
    linear = np.clip(((lab @ FROM_LAB.T) ** 3) @ FROM_LMS.T, 0, 1)
    return np.where(linear <= 0.0031308, linear * 12.92, 1.055 * np.power(linear, 1 / 2.4) - 0.055)


# ---------- the grade ----------
# by hue, in degrees of OKLCH: red 29, orange 55, skin 50 to 75, yellow 110, green 142, cyan 195, blue 264, violet 285,
# purple 300, magenta 328, pink 350
HUE = [0, 29, 55, 75, 110, 142, 195, 240, 264, 285, 300, 328, 350]
# how far each turns: purple, magenta and pink to crimson and wine; blue and cyan a little towards the steel's blue
TURN = [21, 0, 0, -3, -10, 0, 12, 8, 0, 90, 78, 52, 31]
# how much colour each keeps: the club's reds and the skin all of it, the neons' blue and green almost none
CHROMA = [0.96, 1.0, 0.95, 0.92, 0.78, 0.32, 0.28, 0.32, 0.36, 0.42, 0.72, 0.84, 0.92]
# and how much lightness: the purples go a little deeper as they turn to wine
LIGHTNESS = [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.97, 0.96, 0.95, 0.86, 0.82, 0.86, 0.94]


def around(values, hue):
    """The value at a hue, read off a smooth curve through HUE's points round the circle."""
    x = np.concatenate([np.array(HUE, float) + turn for turn in (-360, 0, 360)])
    y = np.array(values * 3, float)
    i = np.clip(np.searchsorted(x, hue) - 1, 0, len(x) - 2)
    t = (hue - x[i]) / (x[i + 1] - x[i])
    return y[i] + (y[i + 1] - y[i]) * t * t * (3 - 2 * t)


def grade(rgb):
    """sRGB, 0 to 1, in any shape ending in 3, graded."""
    lab = to_oklab(rgb)
    light, chroma = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    hue = np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360
    # the more colour a pixel has, the more of the turn it takes: greys stay where they are
    much = np.clip(chroma / 0.06, 0, 1)
    turned = np.radians(hue + around(TURN, hue) * much)
    chroma = chroma * (1 - much + much * around(CHROMA, hue)) * 0.97
    light = light * (1 - much * (1 - around(LIGHTNESS, hue)))
    # a gentle S, the blacks held at black
    light = np.clip(light + 0.035 * np.sin(2 * math.pi * (light - 0.5)) * np.clip(light / 0.12, 0, 1), 0, 1)
    shadow = np.clip(1 - light / 0.42, 0, 1) ** 2
    highlight = np.clip((light - 0.62) / 0.38, 0, 1) ** 2
    a = chroma * np.cos(turned) - 0.003 * shadow + 0.005 * highlight
    b = chroma * np.sin(turned) - 0.011 * shadow + 0.014 * highlight
    return np.clip(from_oklab(np.stack([light, a, b], -1)), 0, 1)


# ---------- a photograph ----------
def photograph(source, target, room):
    image = Image.open(source)
    alpha = image.getchannel('A') if image.mode in ('RGBA', 'LA') else None
    pixels = (grade(np.asarray(image.convert('RGB')).astype(np.float32) / 255) * 255 + 0.5).astype(np.uint8)
    out = Image.fromarray(np.maximum(pixels, np.array(ROOM, np.uint8)) if room else pixels)
    if alpha is not None:
        out.putalpha(alpha)
    out.save(target, quality=86, method=6)


# ---------- a film ----------
def table(path, n=33):
    """The grade as a 3D table for ffmpeg, red fastest."""
    steps = np.linspace(0, 1, n)
    b, g, r = np.meshgrid(steps, steps, steps, indexing='ij')
    with open(path, 'w') as f:
        f.write(f'LUT_3D_SIZE {n}\n')
        for v in grade(np.stack([r, g, b], -1).reshape(-1, 3)):
            f.write(f'{v[0]:.6f} {v[1]:.6f} {v[2]:.6f}\n')


def film(source, target, room):
    with tempfile.TemporaryDirectory() as folder:
        table(os.path.join(folder, 'house.cube'))
        floor = "lutrgb=r='max(val,%d)':g='max(val,%d)':b='max(val,%d)'," % ROOM if room else ''
        steps = f'scale=in_color_matrix=bt709:out_range=pc,format=gbrp,lut3d=house.cube:interp=tetrahedral,{floor}scale=out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p'
        # sRGB's curve in the file's tags, not BT.709's: an iPhone shows a BT.709 film with its black lifted, a grey box in a
        # dark room, where the photographs beside it stay black
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.abspath(source), '-an', '-vf', steps,
                        '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slower', '-crf', '23',
                        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv',
                        '-movflags', '+faststart+write_colr', os.path.abspath(target)], check=True, cwd=folder)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    args.add_argument('source')
    args.add_argument('target', help='.webp for a photograph, .mp4 for a film')
    args.add_argument('--room', action='store_true', help="for one of the page's dark rooms")
    a = args.parse_args()
    (film if a.target.endswith('.mp4') else photograph)(a.source, a.target, a.room)
    print(a.target, f'{os.path.getsize(a.target) // 1024} KB')
