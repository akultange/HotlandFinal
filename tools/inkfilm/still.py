#!/usr/bin/env python3
"""A still in the drawn film's ink, made to hang on the stone (components/InkArt.astro; 2026-12-16, the line drawings of
Интерьер and Работа tried in the parties film's look). The photograph is drawn by ink.py, then its black (the rooms'
#0e0d0d) is made see-through, each colour kept at its full strength with its light in the alpha, and its edges faded
into the stone in an ellipse.

  python3 tools/inkfilm/still.py public/media/contacts-door.webp public/media/ink-door.webp --crop 0 .03 1 1 --long 1300 --vig .66
  python3 tools/inkfilm/still.py public/media/invite-table.webp public/media/ink-table.webp --crop .15 0 .63 1 --long 1200 --vig .6
"""
import argparse, os, subprocess, sys, tempfile
import cv2
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--crop', nargs=4, type=float, default=None, metavar=('X0', 'Y0', 'X1', 'Y1'))
ap.add_argument('--long', type=int, default=1300)
ap.add_argument('--vig', type=float, default=0.62, help='where the fade to the stone begins, of the ellipse')
a = ap.parse_args()

with tempfile.TemporaryDirectory() as tmp:
    png, ink = os.path.join(tmp, 'in.png'), os.path.join(tmp, 'ink.png')
    Image.open(a.src).convert('RGB').save(png)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'ink.py'), png, ink, '1.0'], check=True)
    im = cv2.imread(ink)
H, W = im.shape[:2]
if a.crop:
    x0, y0, x1, y1 = a.crop
    im = im[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
H, W = im.shape[:2]
sc = a.long / max(H, W)
im = cv2.resize(im, (round(W * sc), round(H * sc)), interpolation=cv2.INTER_AREA)
H, W = im.shape[:2]
f = im.astype(np.float32) / 255
m = f.max(axis=2)
a0 = np.clip((m - 0.07) / 0.93, 0, 1) ** 0.85
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
t = np.clip((r - a.vig) / (1 - a.vig), 0, 1)
alpha = a0 * (1 - t * t * (3 - 2 * t))
col = np.clip(f / np.maximum(m[..., None], 1e-3), 0, 1) * np.clip(m[..., None] / np.maximum(a0[..., None], 1e-3), 0, 1)
rgb = cv2.cvtColor((np.clip(col, 0, 1) * 255).astype(np.uint8), cv2.COLOR_BGR2RGB)
Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), 'RGBA').save(a.out, 'WEBP', quality=84, method=6)
print(a.out, W, H)
