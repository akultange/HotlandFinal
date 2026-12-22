# The column's surfaces (src/column3d), made the way the 18+ door's are (tools/scenes/door/textures.py, whose noise and
# concrete recipe this follows): the same architectural concrete, cast in formwork, with its tie holes, pour lines,
# pores and weather streaks, here for a square pillar 1.6 m a side; and the relief of the paper the artists' prints
# are pasted with (wrinkles, a few creases, the paste's blisters).
#   python3 tools/column3d/textures.py   ->  tools/column3d/out/*.webp   (copy them into src/column3d/assets/)
#
# pillar-c/n/o.webp: two faces side by side (u 0..0.5 one face, 0.5..1 the next), 3.2 m x 4.8 m, repeating upward:
# colour, normals, and occlusion (R) with roughness (G). Two faces, so the two the camera sees at once never match;
# the opposite faces repeat them, and those are never seen together.
# paper-n.webp: the pasted paper's relief, a tile 0.6 m square.
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

OUT = 'tools/column3d/out/'
os.makedirs(OUT, exist_ok=True)


def fbm(h, w, beta, seed, stretch=(1.0, 1.0)):
    """Noise with a 1/f^beta spectrum (periodic, so it tiles); stretch < 1 on an axis draws it out along that axis."""
    rng = np.random.default_rng(seed)
    white = rng.standard_normal((h, w))
    fy = np.fft.fftfreq(h)[:, None] / stretch[0]
    fx = np.fft.fftfreq(w)[None, :] / stretch[1]
    f = np.sqrt(fx ** 2 + fy ** 2)
    f[0, 0] = 1.0
    spec = np.fft.fft2(white) / np.power(f, beta / 2)
    spec[0, 0] = 0
    out = np.real(np.fft.ifft2(spec))
    return (out - out.mean()) / out.std()


def discs(h, w, pts, radius):
    """A soft-edged disc of the given radius at each point (wrapping round the edges)."""
    m = np.zeros((h, w), np.float32)
    for y, x in pts:
        m[int(round(y)) % h, int(round(x)) % w] = 1
    k = int(np.ceil(radius)) * 2 + 3
    ky, kx = np.mgrid[:k, :k] - k // 2
    kern = np.clip(radius + 0.5 - np.sqrt(ky ** 2 + kx ** 2), 0, 1).astype(np.float32)
    return np.clip(ndi.convolve(m, kern, mode='wrap'), 0, 1)


def pillar(face_m=1.6, faces=2, height_m=4.8, ppm=380, panel_h=2.4, seed=23):
    """The pillar's cast faces side by side, repeating upward. Each face is one formwork panel wide; the pour joints
    run round the pillar at the same heights on every face, as they would; the arrises (the corners) are worn."""
    fw = int(round(face_m * ppm))
    w, h = fw * faces, int(round(height_m * ppm))
    rng = np.random.default_rng(seed)
    mott = fbm(h, w, 3.3, seed + 1)
    mid = fbm(h, w, 2.1, seed + 2)
    fine = fbm(h, w, 0.8, seed + 3)
    streak = fbm(h, w, 2.6, seed + 4, stretch=(14.0, 1.0))        # long vertical weather marks
    lift = fbm(h, w, 2.4, seed + 5, stretch=(1.0, 9.0))           # faint horizontal pour lines
    lum = 0.46 * (1 + 0.20 * np.tanh(mott * 0.8) + 0.085 * mid + 0.03 * fine)
    lum *= 1 - 0.11 * np.clip(streak, 0, 2.6) / 2.6
    lum *= 1 + 0.03 * np.tanh(lift)
    height = 0.55 * np.tanh(mott * 0.7) * 0.25 + 0.10 * mid + 0.06 * fine
    rough = 0.88 + 0.06 * np.tanh(mid) - 0.05 * np.tanh(mott)
    ao = np.ones((h, w), np.float32)
    yy, xx = np.mgrid[:h, :w]

    # each face, each panel up it, a little lighter or darker than its neighbours
    ph = panel_h * ppm
    face = xx // fw
    row = (yy // ph).astype(int)
    tone = rng.normal(0, 0.035, (int(np.ceil(h / ph)) + 1, faces))
    lum *= 1 + tone[row, face]
    # the pour joints round the pillar (wrapping, so the picture repeats upward without a seam)
    seam = np.zeros((h, w), np.float32)
    for k in range(int(round(h / ph))):
        yi = int(round(k * ph)) % h
        seam[max(0, yi - 1):yi + 1, :] = 1
        if yi == 0: seam[h - 1:, :] = 1
    seam_soft = ndi.gaussian_filter(seam, 1.1, mode='wrap')
    lum *= 1 - 0.34 * np.clip(seam_soft * 1.6, 0, 1)
    height -= 0.9 * np.clip(seam_soft * 1.6, 0, 1)
    ao *= 1 - 0.35 * ndi.gaussian_filter(seam, 3.0, mode='wrap') * 2

    # tie holes: four to a panel, a hand's breadth in from its corners, as the door's
    pts = []
    for f in range(faces):
        for k in range(int(round(h / ph))):
            for fx in (0.2, 0.8):
                for fy in (0.18, 0.82):
                    pts.append((k * ph + fy * ph, f * fw + fx * fw))
    r = 0.019 * ppm
    hole = discs(h, w, pts, r)
    rim = np.clip(discs(h, w, pts, r + 2.2) - hole, 0, 1)
    lum = lum * (1 - 0.72 * hole) * (1 + 0.10 * rim)
    height -= 2.6 * ndi.gaussian_filter(hole, 1.0, mode='wrap')
    ao *= 1 - 0.75 * hole
    tear = ndi.gaussian_filter(np.roll(hole, int(0.05 * ppm), axis=0), (0.11 * ppm, 1.6), mode='wrap')
    lum *= 1 - 0.5 * np.clip(tear * 6, 0, 0.22)

    # pores: the small pits air leaves in a cast face, in three sizes
    for radius, per_m2, depth in ((0.7, 520, 0.35), (1.5, 150, 0.6), (2.8, 26, 0.9)):
        n = int(per_m2 * (w / ppm) * (h / ppm))
        pp = np.column_stack([rng.uniform(0, h, n), rng.uniform(0, w, n)])
        d = discs(h, w, pp, radius)
        lum *= 1 - 0.42 * d
        height -= depth * d
        rough += 0.06 * d
        ao *= 1 - 0.3 * d

    # the arrises: the corners, where faces meet, worn pale and a little rounded, chipped here and there
    ex = (xx % fw).astype(np.float32)
    e = np.minimum(ex, fw - 1 - ex)
    chips = np.clip(fbm(h, w, 1.4, seed + 9, stretch=(4.0, 1.0)) - 1.1, 0, None)
    wear = np.clip(1 - e / (6.0 + 10.0 * chips), 0, 1) * (0.55 + 0.45 * np.tanh(fbm(h, w, 1.6, seed + 10) * 1.2))
    lum *= 1 + 0.18 * wear
    height -= 0.8 * np.clip(1 - e / (3.0 + 8.0 * chips), 0, 1)

    gy, gx = np.gradient(ndi.gaussian_filter(height, 0.6, mode='wrap'))
    k = 2.3
    nx, ny, nz = -gx * k, gy * k, np.ones_like(gx)
    ln = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
    normal = np.dstack([nx / ln, ny / ln, nz / ln]) * 0.5 + 0.5
    lum = np.clip(lum, 0.02, 1)
    rgb = np.dstack([lum * (1.0 + 0.012 * (0.46 - lum) / 0.46), lum * 1.004, lum * (1.03 - 0.02 * (0.46 - lum) / 0.46)])
    orm = np.dstack([np.clip(ao, 0, 1), np.clip(rough, 0.55, 1), np.zeros_like(ao)])
    return rgb, normal, orm


def paper(size=512, seed=91):
    """Pasted paper: soft wrinkles running every way, a few sharp creases from the fold, blisters where the paste
    lifted it. A height field made into normals; tiles."""
    rng = np.random.default_rng(seed)
    h = 0.6 * fbm(size, size, 2.6, seed) + 0.25 * fbm(size, size, 1.7, seed + 1)
    h += 0.35 * np.tanh(fbm(size, size, 2.2, seed + 2, stretch=(1.0, 6.0)))      # wrinkles drawn out sideways
    yy, xx = np.mgrid[:size, :size].astype(np.float32)
    for _ in range(5):                                                           # creases: ridges along lines
        a = rng.uniform(0, np.pi)
        c, s = np.cos(a), np.sin(a)
        off = rng.uniform(0, size)
        d = ((xx * c + yy * s - off) % size)
        d = np.minimum(d, size - d)
        h += rng.uniform(0.4, 0.9) * np.exp(-(d / rng.uniform(1.2, 2.4)) ** 2) * (0.5 + 0.5 * np.tanh(fbm(size, size, 2.0, int(rng.integers(1e6))) * 2))
    pts = np.column_stack([rng.uniform(0, size, 26), rng.uniform(0, size, 26)])  # blisters
    bl = ndi.gaussian_filter(discs(size, size, pts, 9.0), 5.0, mode='wrap')
    h += 1.4 * bl
    gy, gx = np.gradient(ndi.gaussian_filter(h, 0.8, mode='wrap'))
    k = 3.2
    nx, ny, nz = -gx * k, gy * k, np.ones_like(gx)
    ln = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
    return np.dstack([nx / ln, ny / ln, nz / ln]) * 0.5 + 0.5


def save(name, arr, q=88):
    Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8)).save(OUT + name, quality=q, method=6)
    print(name, arr.shape[1], 'x', arr.shape[0])


rgb, n, orm = pillar()
save('pillar-c.webp', rgb, 86); save('pillar-n.webp', n, 90); save('pillar-o.webp', orm, 84)
save('paper-n.webp', paper(), 90)
