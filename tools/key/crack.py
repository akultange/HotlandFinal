# Her and the key, cut out of the key film's last frame, for the porcelain break (scenes/door/shatter.js): only she breaks,
# the dark behind her stays whole, and the key with its chain drops away as the camera goes into her cracks (2026-12-21,
# Luka: "not everything cracks but that girl to crack and her face and her arms, not background behind her").
#
# Writes, for each cut (w: 1920 x 1080, p: 1080 x 1920):
#   public/img/key/key-crack-<cut>.png        at half size: red, her (face, neck, dress, shoulders; her loose hair left
#                                             out, it stays with the dark); green, the key and its chain (the ring's
#                                             hole filled, so its 18+ goes with it; the chain's own holes open)
#   public/img/key/key-crack-under-<cut>.webp her as she is under the key and chain (filled in from beside them, row
#                                             by row, her skin's grain laid back over it), the box of it printed for
#                                             shatter.js (CUT.under)
# Her outline: GrabCut on the frame with its shadows lifted (her black dress and the black behind her part there by a
# few levels), seeded with her face, her dress and her shoulders, the dark at the sides above them; her loose hair taken
# off. The chain: GrabCut in a band down its middle seeded with the key's own mask (key-mask-<cut>.png) and the top link
# (it lies across into her mouth), every hole in it filled, a pixel added round it, and the holes of the two links over
# her skin cut out again by hand (HOLES, measured on the frames; the others show only her black dress).
#   python3 tools/key/crack.py
import cv2, numpy as np
from PIL import Image

KEY = 'public/img/key'
BOX = {'w': (46.77, 53.65, 55.65, 92.13), 'p': (43.98, 55.74, 66.46, 87.97)}   # gate.css --kx0 --kx1 --ky0 --ky1
HOLES = {'w': [(968, 323, 21, 25), (965, 494, 18, 27)], 'p': [(544, 451, 21, 27), (543, 624, 21, 24)]}


def her(kind, L):
    H, W = L.shape
    boost = np.clip((L / 255.0) ** 0.4 * 255, 0, 255).astype(np.uint8)
    sm = cv2.GaussianBlur(boost, (0, 0), 4)
    var = cv2.GaussianBlur((boost.astype(np.float32) - sm) ** 2, (0, 0), 6) ** 0.5
    img = np.dstack([boost, sm, np.clip(var * 4, 0, 255).astype(np.uint8)])
    m = np.full((H, W), cv2.GC_PR_BGD, np.uint8)
    poly = lambda pts, v, s: cv2.fillPoly(m, [np.array([(x * s, y * s) for x, y in pts], np.int32)], v)
    region = lambda pts, s: cv2.fillPoly(np.zeros_like(m), [np.array([(x * s, y * s) for x, y in pts], np.int32)], 1)
    if kind == 'w':
        s = 2
        poly([(200, 0), (800, 0), (800, 200), (760, 330), (850, 420), (960, 430), (960, 540), (0, 540), (0, 430), (110, 420), (200, 330), (180, 200)], cv2.GC_PR_FGD, s)
        poly([(330, 250), (650, 250), (690, 380), (800, 450), (830, 540), (130, 540), (160, 450), (290, 380)], cv2.GC_FGD, s)
        m[:390 * s, :140 * s] = cv2.GC_BGD
        m[:390 * s, 840 * s:] = cv2.GC_BGD
        face = region([(240, 0), (740, 0), (720, 200), (640, 260), (330, 260), (260, 200)], s)
        m[(face > 0) & (L > 50)] = cv2.GC_FGD
        sh = np.zeros_like(m); sh[400 * s:, :170 * s] = 1; sh[400 * s:, 790 * s:] = 1
        m[(sh > 0) & (L > 60)] = cv2.GC_FGD
    else:
        s = 2
        poly([(10, 0), (530, 0), (530, 330), (540, 470), (540, 960), (0, 960), (0, 470), (10, 330)], cv2.GC_PR_FGD, s)
        poly([(120, 330), (420, 330), (470, 470), (520, 560), (540, 960), (0, 960), (20, 560), (70, 470)], cv2.GC_FGD, s)
        face = region([(40, 0), (500, 0), (480, 240), (420, 320), (120, 320), (60, 240)], s)
        m[(face > 0) & (L > 50)] = cv2.GC_FGD
        sh = np.zeros_like(m); sh[470 * s:700 * s, :60 * s] = 1; sh[470 * s:700 * s, 480 * s:] = 1
        m[(sh > 0) & (L > 60)] = cv2.GC_FGD
        for sl in (np.s_[:420 * s, :25 * s], np.s_[:420 * s, 515 * s:]):
            m[sl] = np.where(L[sl] < 40, cv2.GC_BGD, m[sl])
    # (at half size: GrabCut is slow, and the outline is softened anyway)
    ms = cv2.resize(m, (W // 2, H // 2), interpolation=cv2.INTER_NEAREST)
    ims = cv2.resize(img, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    cv2.grabCut(ims, ms, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    fg = ((ms == cv2.GC_FGD) | (ms == cv2.GC_PR_FGD)).astype(np.uint8)
    # her loose hair out: what an opening takes away far from her body (the wisps by her cheeks), her outline kept
    body = cv2.morphologyEx(fg, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(body, 8)
    body = (lab == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8)
    fg = fg & cv2.dilate(body, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    fg = (lab == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8)
    inv = 1 - fg
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 4)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if x > 0 and y > 0 and x + w < inv.shape[1] and y + h < inv.shape[0]: fg[lab == i] = 1
    return np.clip(cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 0.9), 0, 1)


def chain(kind, src, L):
    H, W = L.shape
    km = np.asarray(Image.open(f'{KEY}/key-mask-{kind}.png'))[..., 1]
    b = BOX[kind]
    kx0, ky0 = round(b[0] / 100 * W), round(b[2] / 100 * H)
    key = np.zeros((H, W), np.uint8); key[ky0:ky0 + km.shape[0], kx0:kx0 + km.shape[1]] = (km > 128)
    # the ring's hole filled (its 18+ goes with the key)
    inv = (1 - key).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 4)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 40000 and x > 0 and y > 0: key[lab == i] = 1
    Lf = L.astype(np.float32)
    loc = np.clip(cv2.GaussianBlur(np.abs(Lf - cv2.GaussianBlur(Lf, (0, 0), 3)), (0, 0), 2) * 4, 0, 255).astype(np.uint8)
    img = np.dstack([L, cv2.GaussianBlur(L, (0, 0), 1.5), loc])
    c = kx0 + km.shape[1] / 2
    top = {'w': 240, 'p': 360}[kind]
    X0, X1, Y0, Y1 = int(c - 75), int(c + 75), top, ky0 + 60
    sub = img[Y0:Y1, X0:X1].copy()
    m = np.full(sub.shape[:2], cv2.GC_PR_BGD, np.uint8)
    m[:, int(c - X0 - 42):int(c - X0 + 42)] = cv2.GC_PR_FGD
    m[:, :8] = cv2.GC_BGD; m[:, -8:] = cv2.GC_BGD
    m[key[Y0:Y1, X0:X1] > 0] = cv2.GC_FGD
    # (the top link, lying across into her mouth: GrabCut loses its far end in the dark between her teeth)
    a, z = {'w': ((907, 259), (966, 291)), 'p': ((482, 393), (540, 411))}[kind]
    cv2.line(m, (a[0] - X0, a[1] - Y0), (z[0] - X0, z[1] - Y0), cv2.GC_FGD, 9)
    cv2.grabCut(sub, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 10, cv2.GC_INIT_WITH_MASK)
    env = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    # (every hole in it filled: GrabCut takes the skin seen through a link for steel, or leaves bits of steel out;
    # the holes over her skin are cut out again below, by hand)
    inv = (1 - env).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 4)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if x > 0 and y > 0 and x + w < inv.shape[1] and y + h < inv.shape[0]: env[lab == i] = 1
    # (and a pixel more all round, for the dark edge of the steel)
    env = cv2.dilate(env, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    full = np.zeros((H, W), np.uint8)
    full[Y0:Y1, X0:X1] = env
    env = full | key
    # the holes of the links over her skin (the two highest, at her lips and her chin; the others show only her black
    # dress and go with the chain), measured on the frame: the skin seen through each, clear of the next links' ends
    for cx, cy, ax, ay in HOLES[kind]:
        cv2.ellipse(env, (cx, cy), (ax, ay), 0, 0, 360, 0, -1, cv2.LINE_8)
    k = cv2.morphologyEx(env, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    # (the links touch only where they pass through each other: every piece of a fair size is kept)
    n, lab, st, _ = cv2.connectedComponentsWithStats(k, 8)
    k = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 150]).astype(np.uint8)
    return np.clip(cv2.GaussianBlur(k.astype(np.float32), (0, 0), 0.7), 0, 1)

for kind in ('w', 'p'):
    src = cv2.imread(f'{KEY}/key-last-{kind}.webp')
    L = cv2.cvtColor(src, cv2.COLOR_BGR2GRAY)
    H, W = L.shape
    M = her(kind, L)
    K = chain(kind, src, L)
    Mfull = cv2.resize(M, (W, H), interpolation=cv2.INTER_LINEAR)
    # (she is behind the key and chain wherever they hang)
    Mfull = np.maximum(Mfull, (cv2.dilate((K > 0.02).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) * 1.0)
    # her under them, filled in from beside them: each row across from its two sides (the light on her falls across the
    # band evenly), smoothed down it, and the grain of her skin from beside the band laid back over it (OpenCV's
    # inpainting left the links' shadows smeared across her chin)
    k = (K > 0.02).astype(np.uint8)
    inv = 1 - k
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 4)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if x > 0 and y > 0 and x + w < W and y + h < H and a < 20000: k[lab == i] = 1
    hole = cv2.dilate(k, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    ys, xs = np.nonzero(hole)
    pad = 24
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(W, xs.max() + pad + 1), max(0, ys.min() - pad), min(H, ys.max() + pad + 1)
    x0 -= x0 % 2; y0 -= y0 % 2; x1 += x1 % 2; y1 += y1 % 2
    crop, hm = L[y0:y1, x0:x1].astype(np.float32), hole[y0:y1, x0:x1]
    f = crop.copy()
    for r in range(crop.shape[0]):
        cols = np.flatnonzero(hm[r])
        for run in (np.split(cols, np.flatnonzero(np.diff(cols) > 1) + 1) if len(cols) else []):
            a, b = run[0] - 1, run[-1] + 1
            la, lb = np.median(crop[r, max(0, a - 7):max(1, a - 1)]), np.median(crop[r, b + 2:b + 8])
            t = (np.arange(a + 1, b) - a) / (b - a)
            f[r, a + 1:b] = la * (1 - t) + lb * t
    f = np.where(hm > 0, cv2.GaussianBlur(f, (0, 0), sigmaX=1.0, sigmaY=5.0), crop)
    near = cv2.dilate(hm, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    hp = np.where(near > 0, 0, crop - cv2.GaussianBlur(crop, (0, 0), 2.5))
    bw = int(np.ptp(np.flatnonzero(hm.max(0)))) + 12
    left, right = np.roll(hp, bw, axis=1), np.roll(hp, -bw, axis=1)
    lv, rv = np.roll(near == 0, bw, axis=1), np.roll(near == 0, -bw, axis=1)
    grain = np.where(lv, left, np.where(rv, right, 0))
    under = np.clip(np.where(hm > 0, f + 0.8 * grain, crop), 0, 255).astype(np.uint8)
    cv2.imwrite(f'{KEY}/key-crack-under-{kind}.webp', cv2.cvtColor(under, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 88])
    half = lambda a: cv2.resize(a, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    rgb = np.dstack([half(Mfull), half(K), np.zeros((H // 2, W // 2), np.float32)])
    Image.fromarray(np.clip(rgb * 255 + 0.5, 0, 255).astype(np.uint8), 'RGB').save(f'{KEY}/key-crack-{kind}.png', compress_level=9)
    print(f"{kind}: UNDER [{x0}, {y0}, {x1 - x0}, {y1 - y0}]  her {M.mean():.3f}  key+chain {K.mean():.4f}")
