#!/usr/bin/env python3
"""A graphic-novel panel made to hang on the stone (components/InkArt.astro): its black made see-through, each colour
kept at its full strength with its light in the alpha (still.py's curve), its edges faded into the stone over 7.5% of
each side. With --burgundy its red ink is laid again in the club's burgundy first; with --boil the three drawings of its
boil are written too (the panel and two copies of it pushed about by a smooth random field of 1.6 px, one over another).

  python3 -I tools/inkfilm/panel.py ORIGINAL.png public/media/comic-door.webp --burgundy --boil public/media/comic-door-boil.webp

(2026-12-16, Luka: "this red is too much, can u just here and in interier comic art change it more into burgundy so main
accent still stays on button". The panels are drawn in three inks, black, white and red, so each pixel is read as some
white (the least of its channels) and some red (what its red channel has over that); the red is laid again in burgundy
at the same strength, measured against the panel's own full red, so the door's bright red and the armchair's deeper
crimson both come out the same wine. The burgundy is the button's lacquer lit, a little under the button's own light.)
"""
import argparse
import cv2
import numpy as np
from PIL import Image

BURGUNDY = (100, 6, 15)  # #64060f: the hue of the buttons' lacquer (styles/buttons.css --lac), lit


def to_burgundy(f, target):
    mn = f.min(axis=2, keepdims=True)
    c = f[..., :1] - mn
    sat = c[..., 0] / np.maximum(f[..., 0], 1e-3)
    ink = (sat > 0.8) & (f[..., 0] > 0.5)
    if ink.sum() < 50:
        return f
    full = float(np.median(c[..., 0][ink]))
    s = np.clip(c / full, 0, 1.25)
    return np.clip(mn + s * np.asarray(target, np.float32).reshape(1, 1, 3) / 255, 0, 1)


def hang(f, fade):
    m = f.max(axis=2)
    a0 = np.clip((m - 0.07) / 0.93, 0, 1) ** 0.85
    col = np.clip(f / np.maximum(m[..., None], 1e-3), 0, 1) * np.clip(m[..., None] / np.maximum(a0[..., None], 1e-3), 0, 1)
    return np.dstack([np.clip(col, 0, 1) * 255, a0 * fade * 255]).round().astype(np.uint8)


def hang_solid(f, h, w):
    # (a shaded drawing, the house rules': kept whole, its darks opaque so the stone's grain doesn't show through the men,
    # only its rim melting into the stone: the empty black over the outer 15% of each side, the lit parts held to within
    # 4.5% of the edge. 2026-12-16, Luka: "why its transparent?")
    m = f.max(axis=2)
    lit = np.clip(np.clip((m - 0.07) / 0.93, 0, 1) ** 0.85 * 1.6, 0, 1)
    alpha = np.maximum(edge_fade(h, w, 0.15), lit) * edge_fade(h, w, 0.045)
    return np.dstack([np.clip(f, 0, 1) * 255, alpha * 255]).round().astype(np.uint8)


def edge_fade(h, w, width=0.075):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum(np.minimum(xx, w - 1 - xx) / w, np.minimum(yy, h - 1 - yy) / h)
    t = np.clip(d / width, 0, 1)
    return t * t * (3 - 2 * t)


def unwhite(f):
    # (an edit that came back with the see-through surround of its source painted white, in the source's blocks: the
    # flat white joined to the edges is found, a little more taken round its steps, and made black again, softly)
    mn, mx = f.min(axis=2), f.max(axis=2)
    cand = ((mn > 0.65) & ((mx - mn) / np.maximum(mx, 1e-3) < 0.1)).astype(np.uint8)
    cand = cv2.morphologyEx(cand, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, lab = cv2.connectedComponents(cand, connectivity=4)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    out = np.isin(lab, edge[edge > 0]).astype(np.uint8)
    # (and the halo its steps leave on the drawing's dark rim, the half-see-through blocks painted grey: everything near
    # the old white goes to black, fully within 0.6% of the width of it, not at all beyond 3%, so the steps melt into the
    # dark; the corridor's nearest figure, the guest's hair, is 3.8% from it)
    d = cv2.distanceTransform(1 - out, cv2.DIST_L2, 5)
    w = f.shape[1]
    t = np.clip((d - 0.006 * w) / (0.03 * w - 0.006 * w), 0, 1)
    keep = t * t * (3 - 2 * t)
    return f * keep[..., None]


def push(f, seed, amp=1.6, sigma=11):
    h, w = f.shape[:2]
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    maps = []
    for base in (xx, yy):
        n = cv2.GaussianBlur(rng.standard_normal((h, w)).astype(np.float32), (0, 0), sigma)
        maps.append(base + n / np.abs(n).max() * amp)
    return cv2.remap(f, maps[0], maps[1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--burgundy', nargs='?', const=','.join(map(str, BURGUNDY)), default=None, metavar='R,G,B')
ap.add_argument('--boil', default=None, metavar='OUT')
ap.add_argument('--unwhite', action='store_true', help='make a white surround joined to the edges black again')
ap.add_argument('--long', type=int, default=None, help='its longer side, in px')
ap.add_argument('--solid', action='store_true', help='keep the drawing whole, only its rim see-through (shaded drawings)')
ap.add_argument('--q', type=int, default=84, help='WebP quality of the colour')
ap.add_argument('--aq', type=int, default=100, help='WebP quality of the alpha (100: kept exactly)')
a = ap.parse_args()

im = Image.open(a.src)
f = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
f = f[..., :3] * f[..., 3:]  # (a see-through source laid on black first)
if a.unwhite:
    f = unwhite(f)
if a.long:
    h, w = f.shape[:2]; sc = a.long / max(h, w)
    f = cv2.resize(f, (round(w * sc), round(h * sc)), interpolation=cv2.INTER_AREA)
if a.burgundy:
    f = to_burgundy(f, [int(v) for v in a.burgundy.split(',')])
H, W = f.shape[:2]
fade = edge_fade(H, W)
Image.fromarray(hang_solid(f, H, W) if a.solid else hang(f, fade), 'RGBA').save(a.out, 'WEBP', quality=a.q, alpha_quality=a.aq, method=6)
print(a.out, W, H)
if a.boil:
    frames = [hang(f, fade)] + [hang(push(f, seed), fade) for seed in (7, 11)]
    Image.fromarray(np.vstack(frames), 'RGBA').save(a.boil, 'WEBP', quality=a.q, alpha_quality=a.aq, method=6)
    print(a.boil, W, H * 3)
