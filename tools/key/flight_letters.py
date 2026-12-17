# The flight's doubled name (w, 2026-12-17): over frames 63 to 68 Kling 4.5 cross-faded two sets of HOTLAND, its own and
# the poster's, set a little apart. Rebuilt there from the two clean frames either side (A = 62, B = 69): the wall with
# every letter painted out (faint copies found by local contrast; the L, pink in the red line's glow, by its place and
# filled from the glow above and below it, with the wall's own grain), then one set of letters laid over it, each letter
# moving from its place in A to its place in B (its own box: the two sets are spaced a little differently) and
# cross-faded from A's to B's. The red line's own core is never touched.
#   python3 flight_letters.py frames_in frames_out 62 69      (frames: 001.png ...; the band: Y0..Y1, X0..X1 below)
import cv2, numpy as np, os, shutil
import sys
d, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
for k in range(1, len(os.listdir(d)) + 1): shutil.copy(f'{d}/{k:03d}.png', f'{out}/{k:03d}.png')
A, B = int(sys.argv[3]), int(sys.argv[4])
fa = cv2.imread(f'{d}/{A:03d}.png'); fb = cv2.imread(f'{d}/{B:03d}.png'); H, W = fa.shape[:2]
Y0, Y1, X0, X1 = 230, 460, 540, 1600
def lmask(im, lo=105):
    b, g, r = cv2.split(im)
    m = ((cv2.min(cv2.min(b, g), r) > lo) & (g > lo - 5)).astype(np.uint8)
    o = np.zeros_like(m); o[Y0:Y1, X0:X1] = m[Y0:Y1, X0:X1]; return o
def letters(im):
    m = lmask(im)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    comps = [st[i] for i in range(1, n) if st[i, 4] > 25]
    comps.sort(key=lambda s: s[0])
    groups = []
    for s in comps:                      # pieces of one letter overlap in x
        x, y, w, h, a = s
        if groups and x <= groups[-1][1] + 3:
            g = groups[-1]; g[0] = min(g[0], x); g[1] = max(g[1], x + w); g[2] = min(g[2], y); g[3] = max(g[3], y + h)
        else: groups.append([x, x + w, y, y + h])
    return [g for g in groups if (g[1] - g[0]) * (g[3] - g[2]) > 150], m
def line_x0(im):
    f = im.astype(np.float32); r = f[Y0:Y1, X0:X1, 2] - (f[Y0:Y1, X0:X1, 1] + f[Y0:Y1, X0:X1, 0]) / 2
    return X0 + int(np.argmax(r.mean(0)))
_lm = lmask
def lmask(im, lo=105):
    m = _lm(im, lo); x = line_x0(im); m[:, x - 6:x + 7] = 0; return m
ga, ma = letters(fa); gb, mb = letters(fb)
def fix_l(groups, m, im):
    # the L stands against the red line, and the line's white core joins it: keep only its glyph, in the letters' rows,
    # right of the line
    lx = line_x0(im)
    hs = sorted(g[3] - g[2] for g in groups); med = hs[len(hs) // 2]
    ys0 = min(g[2] for g in groups if g[3] - g[2] < 2 * med) - 3; ys1 = max(g[3] for g in groups if g[3] - g[2] < 2 * med) + 3
    m = m.copy()
    for g in groups:
        if g[3] - g[2] >= 2 * med:
            m[:, lx - 9:lx + 5] = 0
            m[:ys0, lx + 5:g[1] + 2] = 0; m[ys1:, lx + 5:g[1] + 2] = 0
            yy, xx = np.nonzero(m[ys0:ys1, lx + 5:g[1] + 2])
            g[0], g[1], g[2], g[3] = lx + 5 + xx.min(), lx + 5 + xx.max() + 1, ys0 + yy.min(), ys0 + yy.max() + 1
    return groups, m
ga, ma = fix_l(ga, ma, fa); gb, mb = fix_l(gb, mb, fb)
print('L 62', [tuple(g) for g in ga][3], 'L 69', [tuple(g) for g in gb][3])
print('letters 62:', len(ga), [tuple(g) for g in ga]); print('letters 69:', len(gb), [tuple(g) for g in gb])
assert len(ga) == len(gb) == 7, 'expected the 7 letters of HOTLAND'
def line_x(im):
    f = im.astype(np.float32); r = f[Y0:Y1, X0:X1, 2] - (f[Y0:Y1, X0:X1, 1] + f[Y0:Y1, X0:X1, 0]) / 2
    return X0 + int(np.argmax(r.mean(0)))
for k in range(A + 1, B):
    t = (k - A) / (B - A); w = t * t * (3 - 2 * t)
    fk = cv2.imread(f'{d}/{k:03d}.png')
    # 1. the wall without any letters: both tracks (faint ones too) painted out
    f16 = fk.astype(np.int16); G = f16[:, :, 1]; R = f16[:, :, 2]
    Gm = cv2.medianBlur(fk[:, :, 1], 41).astype(np.int16)
    ghost = (((G > 44) | (G - Gm > 8)) & (R - G < 75)).astype(np.uint8)
    zy0 = min(min(g[2] for g in ga if g[3] - g[2] < 120), min(g[2] for g in gb if g[3] - g[2] < 120)) - 28
    zy1 = max(max(g[3] for g in ga if g[3] - g[2] < 120), max(g[3] for g in gb if g[3] - g[2] < 120)) + 28
    z = np.zeros_like(ghost); z[zy0:zy1, X0:X1] = 1; ghost &= z
    ghost = cv2.morphologyEx(ghost, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    ghost = cv2.dilate(ghost, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    lx = line_x(fk)
    # the L, pink in the line's glow, by its place: where it is between its two tracks, widened
    (a0, a1, b0_, b1_), (c0, c1, d0, d1) = ga[3], gb[3]
    Lx0 = int(min(a0, c0) + (max(a0, c0) - min(a0, c0)) * 0) ; Lx1 = int(max(a1, c1))
    Ly0 = int(min(b0_, d0)); Ly1 = int(max(b1_, d1))
    ix0 = int(a0 + (c0 - a0) * t) - 12; ix1 = int(a1 + (c1 - a1) * t) + 16; iy0 = int(b0_ + (d0 - b0_) * t) - 16; iy1 = int(b1_ + (d1 - b1_) * t) + 14
    ghost[iy0:iy1, max(ix0, lx + 4):ix1] = 1
    ghost[:, lx - 3:lx + 4] = 0                       # never paint over the red line
    bg = cv2.inpaint(fk, ghost * 255, 8, cv2.INPAINT_TELEA).astype(np.float32)
    # beside the line its glow is the same all the way down: the L's patch filled from the rows just above and below it
    rx0, rx1 = max(ix0, lx + 4), ix1
    top = fk[iy0 - 3:iy0 - 1, rx0:rx1].astype(np.float32).mean(0); bot = fk[iy1 + 1:iy1 + 3, rx0:rx1].astype(np.float32).mean(0)
    sy = np.linspace(0, 1, iy1 - iy0, dtype=np.float32)[:, None, None]
    fill = top[None] * (1 - sy) + bot[None] * sy
    # its grain: the film's own, from the wall a little further out from the line
    gy0 = iy1 + 30
    src = fk[gy0:gy0 + (iy1 - iy0), rx0:rx1].astype(np.float32)
    grain = src - cv2.GaussianBlur(src, (0, 0), 3)
    bg[iy0:iy1, rx0:rx1] = fill + grain * 0.9
    # 2. one set of letters: each letter moving from its place in 62 to its place in 69
    lay = np.zeros((H, W, 3), np.float32); alpha = np.zeros((H, W), np.float32)
    for (a0, a1, b0_, b1_), (c0, c1, d0, d1) in zip(ga, gb):
        # bbox centres and sizes, interpolated (size geometrically)
        ca = np.array([(a0 + a1) / 2, (b0_ + b1_) / 2]); cb = np.array([(c0 + c1) / 2, (d0 + d1) / 2])
        sa = np.array([a1 - a0, b1_ - b0_], float); sb = np.array([c1 - c0, d1 - d0], float)
        ct = ca + (cb - ca) * t; st = sa * (sb / sa) ** t
        for src, msk, cs, ss, wt in ((fa, ma, ca, sa, 1 - w), (fb, mb, cb, sb, w)):
            sx, sy = st / ss
            M = np.float32([[sx, 0, ct[0] - sx * cs[0]], [0, sy, ct[1] - sy * cs[1]]])
            pad = 6; x0, x1 = int(cs[0] - ss[0] / 2 - pad), int(cs[0] + ss[0] / 2 + pad); y0, y1 = int(cs[1] - ss[1] / 2 - pad), int(cs[1] + ss[1] / 2 + pad)
            sm = np.zeros((H, W), np.float32); sm[y0:y1, x0:x1] = cv2.dilate(msk, np.ones((3, 3), np.uint8))[y0:y1, x0:x1]
            sm = cv2.GaussianBlur(sm, (0, 0), 0.8)
            wsrc = cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
            wm = cv2.warpAffine(sm, M, (W, H), flags=cv2.INTER_LINEAR)
            lay += wsrc * (wm * wt)[:, :, None]; alpha += wm * wt
    a = np.clip(alpha, 0, 1)[:, :, None]
    col = lay / np.maximum(alpha, 1e-4)[:, :, None]
    res = bg * (1 - a) + col * a
    cols = np.arange(W); keep = np.clip((np.abs(cols - lx) - 2) / 5, 0, 1)[None, :, None]
    res = fk.astype(np.float32) * (1 - keep) + res * keep
    cv2.imwrite(f'{out}/{k:03d}.png', np.clip(res + .5, 0, 255).astype(np.uint8))
    print(k, 't %.2f' % t)
