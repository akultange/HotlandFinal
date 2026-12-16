#!/usr/bin/env python3
"""When each part of a panel is drawn, for its live drawing (components/InkArt.astro; 2026-12-16, Luka: "i dont like this
transition when this comic art appears, i think better will be, drawing, like they are drawing in live effect").

The panel's marks are read as an inker would lay them: each white stroke grows along itself from its top end, at one
pen speed, the strokes started roughly from the top of the panel down with some jumping about; the burgundy comes after
the ink, poured from the top of each of its shapes. Every pixel gets the moment the pen reaches it (the faint ones that
of the nearest mark), 0 to 1, written as a grey picture at half the panel's size. The page draws the panel by it
(a pixel shows once the moment passes it) and then hands over to the panel itself.

  python3 -I tools/inkfilm/drawmap.py public/media/comic-door.webp public/media/comic-door-draw.webp
"""
import argparse
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage.graph import MCP_Geometric

ap = argparse.ArgumentParser()
ap.add_argument('panel'); ap.add_argument('out')
ap.add_argument('--seed', type=int, default=5)
ap.add_argument('--sketch', action='store_true', help='a pen sketch: the long strokes (outlines) first, then the short ones (hatching)')
a = ap.parse_args()

rgba = np.asarray(Image.open(a.panel).convert('RGBA')).astype(np.float32) / 255
H, W = rgba.shape[:2]
h, w = H // 2, W // 2
small = cv2.resize(rgba, (w, h), interpolation=cv2.INTER_AREA)
alpha, col = small[..., 3], small[..., :3]
light = col.max(axis=2) * alpha                                         # (see-through: its alpha; solid: its colour)
ink = light > (0.2 if a.sketch else 0.12)
red = ink & ((col[..., 0] - col[..., 1:].max(axis=2)) / np.maximum(col.max(axis=2), 1e-3) > 0.6)   # (red over its own light)
lines = ink & ~red
rng = np.random.default_rng(a.seed)


def grow(mask):
    """Each piece of the mask: its pixels' distance along it from its top end, and the piece's own length."""
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    if n == 0:
        return lab, n, np.zeros(mask.shape, np.float32), np.zeros(1), np.zeros((1, 2))
    flat = lab.ravel()
    ids, first = np.unique(flat, return_index=True)
    first = first[ids > 0]
    tops = np.column_stack(np.unravel_index(first, mask.shape))          # (y, x) of each piece's first pixel, in order
    cost = np.where(mask, 1.0, np.inf)
    g, _ = MCP_Geometric(cost, fully_connected=True).find_costs(tops.tolist())
    g = np.where(mask, g, 0).astype(np.float32)
    length = np.asarray(ndimage.maximum(g, lab, np.arange(1, n + 1)), np.float32)
    return lab, n, g, length, tops


T = np.full((h, w), np.nan, np.float32)
lab, n, g, length, tops = grow(lines)
if n and a.sketch:
    # (a pen sketch, as an illustrator draws it: its strokes all touch, so they are told apart by their light. The
    # bright edges, the outlines and highlights, laid first, each growing along itself from its top; then the dimmer
    # hatching scribbled in over them, patch by patch, roughly from the top down)
    strong = lines & (light > 0.5)
    lab_a, n_a, g_a, len_a, tops_a = grow(strong)
    if n_a:
        start = 0.4 * np.clip(0.8 * tops_a[:, 0] / h + 0.2 * rng.random(n_a), 0, 1)
        t = start[lab_a - 1] + g_a / (max(len_a.max(), 1) / 0.3)
        T[strong] = t[strong] * (0.55 / max(float(t[strong].max()), 1e-6))
    weak = lines & ~strong
    patch = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), 0.06 * w)
    patch = (patch - patch.min()) / max(float(np.ptp(patch)), 1e-6)
    rows = (np.arange(h, dtype=np.float32) / h)[:, None]
    T[weak] = (0.35 + 0.47 * np.clip(0.6 * rows + 0.4 * patch, 0, 1))[weak]
elif n:
    start = 0.58 * np.clip(0.78 * tops[:, 0] / h + 0.22 * rng.random(n), 0, 1)
    speed = max(length.max(), 1) / 0.32                                   # the longest stroke takes a third of the time
    t = start[lab - 1] + g / speed
    T[lines] = t[lines]
    T[lines] *= 0.78 / max(np.nanmax(T), 1e-6)
lab, n, g, length, tops = grow(red)
if n:
    start = 0.62 + 0.08 * rng.random(n)
    speed = max(length.max(), 1) / 0.3
    t = start[lab - 1] + g / speed
    T[red] = np.minimum(t[red], 0.97)
# the faint pixels take the moment of the nearest mark
marked = ~np.isnan(T)
src = np.where(marked, 0, 255).astype(np.uint8)
_, near = cv2.distanceTransformWithLabels(src, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
lut = np.zeros(near.max() + 1, np.float32)
lut[near[marked]] = T[marked]
T = lut[near]
grey = (np.clip(T, 0, 1) * 255).round().astype(np.uint8)
Image.fromarray(grey, 'L').convert('RGB').save(a.out, 'WEBP', lossless=True, method=6)
print(a.out, w, h, f'{int(lines.sum())} line px, {int(red.sum())} burgundy px')
