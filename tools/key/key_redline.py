# The red line on the wall behind her, taken out: the wall carried across where it stood, frame by frame, from the wall
# just beside it (Poisson blending, so the patch takes on the light at its own edges, and the wall's grain goes on moving
# as the film's does). Only the wall: the cut stops above her shoulder.
#   python3 clean.py in_dir out_dir [max_x]
import sys, glob, os, cv2, numpy as np
src, dst = sys.argv[1], sys.argv[2]
MAXX = int(sys.argv[3]) if len(sys.argv) > 3 else 640
os.makedirs(dst, exist_ok=True)
P = 24   # a margin round the picture, so the cut can reach its top edge
def redness(im):
    f = im.astype(np.float32)
    return np.clip(f[..., 2] - np.maximum(f[..., 1], f[..., 0]), 0, None)
def shoulder(lum, x, h):
    # where the wall gives way to her shoulder in column x: the first bright row from the stripe's lower part down
    col = cv2.blur(lum[:, max(0, x - 2):x + 3].astype(np.float32), (1, 5)).mean(1)
    for y in range(600, h):
        if col[y] > 42: return y
    return h
def clean(im):
    h, w = im.shape[:2]
    red = redness(im); red[:, MAXX:] = 0
    prof = red[60:min(h, 760)].mean(0)
    x = int(np.argmax(prof))
    if prof[x] < 8: return im, None
    x0, x1 = max(0, x - 46), min(w, x + 46)
    # down to where the line itself ends (its core still strongly red), which is where her shoulder begins: below
    # that, what is warm is her skin, and stays
    core = red[:, max(0, x - 12):x + 13].max(1)
    lit = np.nonzero(core > 15)[0]
    y_stop = int(lit.max()) + 3 if len(lit) else h
    band = np.zeros((h, w), np.uint8)
    band[:y_stop, x0:x1] = (red[:y_stop, x0:x1] > 2.0).astype(np.uint8) * 255
    band = cv2.dilate(band, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    # (the cut's foot on the wall, a little above her shoulder's lit edge: drawn from that edge, the fill came out pale)
    band[max(0, y_stop - 4):] = 0
    band[:, :x0] = 0; band[:, x1:] = 0
    edge = np.array([y_stop])
    ys, xs = np.nonzero(band)
    if len(xs) == 0: return im, None
    im = im.copy(); dered(im, x0, x1, max(0, y_stop - 30), min(h, y_stop + 10))
    bx0, bx1 = xs.min(), xs.max() + 1
    bw = bx1 - bx0
    sx0 = bx0 - bw - 4 if bx0 - bw - 4 >= 0 else bx1 + 4        # the wall beside it: from the left, else the right
    # (the wall beside it only down to a little above her shoulder there: below that, its last row carried down, so no
    # piece of her shoulder's lit edge is drawn into the wall)
    lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    def rim(xa, xb):
        col = lum[500:, xa:xb].astype(np.float32).max(1)
        hit = np.nonzero(col > 40)[0]
        return 500 + int(hit[0]) if len(hit) else h
    lim = max(by0 + 1 if (by0 := int(ys.min())) else 1, rim(sx0, sx0 + bw) - 10)
    strip = im[:, sx0:sx0 + bw].copy()
    if lim < h: strip[lim:] = strip[lim - 1:lim]
    if bx0 <= 4:
        # (the line at the picture's very edge, going out of it: the wall laid straight over it, softened into the wall
        # on its inner side)
        out = im.copy()
        a = np.clip((np.arange(bw) - (bw - 14)) / 14.0, 0, 1)[None, :, None] * 0 + 1
        a[:, -14:, :] = np.linspace(1, 0, 14)[None, :, None]
        m = (band[:, bx0:bx1] > 0)[..., None]
        out[:, bx0:bx1] = np.where(m, (strip * a + im[:, bx0:bx1] * (1 - a)), im[:, bx0:bx1]).astype(np.uint8)
        return out, (x, bx0, bx1, int(edge.min()), sx0)
    # with a margin round the picture (the wall beside the stripe carried up into it too), so the cut can reach the top
    pim = cv2.copyMakeBorder(im, P, P, P, P, cv2.BORDER_REFLECT)
    pstrip = cv2.copyMakeBorder(strip, P, P, 0, 0, cv2.BORDER_REFLECT)
    patch = pim.copy()
    patch[:, P + bx0:P + bx1] = pstrip
    dst_ = pim.copy(); dst_[:P, P + bx0:P + bx1] = pstrip[:P]                         # (the margin above: wall too)
    mask = np.zeros(pim.shape[:2], np.uint8); mask[P:P + h, P:P + w] = band
    top = np.nonzero(band.any(1))[0]
    if len(top) and top[0] < 3: mask[P // 2:P, P + bx0:P + bx1] = 255                   # through the top edge
    ys, xs = np.nonzero(mask)
    center = (int((xs.min() + xs.max() + 1) / 2), int((ys.min() + ys.max() + 1) / 2))
    out = cv2.seamlessClone(patch, dst_, mask, center, cv2.NORMAL_CLONE)[P:P + h, P:P + w]
    return out, (x, bx0, bx1, int(edge.min()), sx0)
def dered(im, x0, x1, ya, yb):
    # where the line met her shoulder: the last of its red taken out (its light kept, not its colour), before the fill, so
    # the fill does not draw red up from there
    reg = im[ya:yb, x0:x1].astype(np.float32)
    gb = np.maximum(reg[..., 0], reg[..., 1]); ex = reg[..., 2] - gb
    reg[..., 2] = np.where(ex > 3, gb + 3, reg[..., 2])
    im[ya:yb, x0:x1] = np.clip(reg, 0, 255).astype(np.uint8)
fs = sorted(glob.glob(f'{src}/*.png'))
for f in fs:
    im = cv2.imread(f)
    out, info = clean(im)
    cv2.imwrite(f'{dst}/{os.path.basename(f)}', out)
    if info and (f == fs[0] or f == fs[-1]): print(os.path.basename(f), 'line x', info[0], 'cut x', info[1], info[2], 'down to', info[3], 'wall from x', info[4])
print('done', len(fs))
