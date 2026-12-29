"""The wall every page stands on (src/styles/wall.css): its plaster, and the light of a lamp on it.

    python3 tools/pictures/plaster.py        public/img/wall/plaster.webp and lamp.webp

plaster.webp: a wall of trowelled plaster in full light, without colour. Its relief is laid stroke over stroke, the way a trowel
goes; then come its own unevenness, its sand and its pits; then it is lit from above at a low angle. It repeats without a seam.
lamp.webp: the shape of a lamp's light on a wall, as an alpha: a downlight a little off the wall, its beam leaning towards it.
The break is lit by the same lamps, so src/scripts/break/draw.ts works the same light out for itself.

Needs numpy, OpenCV and Pillow, and a minute.
"""
import os

import cv2
import numpy as np
from numpy.fft import fftfreq, irfft2, rfft2, rfftfreq
from PIL import Image

OUT = 'public/img/wall'
N = 1400     # the tile, in pixels
SEED = 23    # another number is another wall


def ease(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- the plaster ----------
def plaster():
    rng = np.random.default_rng(SEED)
    fy, fx = fftfreq(N)[:, None], rfftfreq(N)[None, :]
    f = np.hypot(fx, fy)

    def noise(short, long):
        """Noise of wavelengths from short to long pixels, its deviation 1."""
        middle, width = np.sqrt(short * long), 0.5 * np.log2(long / short)
        weight = np.exp(-(np.log2(np.clip((f + 1e-9) * middle, 1e-9, None)) / width) ** 2)
        n = irfft2(rfft2(rng.standard_normal((N, N))) * weight, s=(N, N))
        n -= n.mean()
        return n / n.std()

    def blur(a, s):
        return irfft2(rfft2(a) * np.exp(-2 * (np.pi * f * s) ** 2), s=(N, N))

    # which way the trowel went here: broad arcs, mostly up and across
    way = noise(500, 1400) * 0.55 + np.deg2rad(62)
    height, polish, tone = np.zeros((N, N)), np.zeros((N, N)), np.zeros((N, N))
    waver, crumb = noise(150, 420), noise(5, 18)
    scratches = blur(rng.standard_normal((N, N)), 0.8)
    scratches /= scratches.std()

    def stroke(cx, cy, angle, length, width, bend, level, tilt, much, edge, shine):
        r = int(np.hypot(length, width) / 2 + 10)
        ys, xs = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32)
        span = np.arange(-r, r + 1)
        c, s = np.cos(angle), np.sin(angle)
        u, v = xs * c + ys * s, -xs * s + ys * c
        v = v - bend * (u * u / (length * length / 4) - 0.33) * width
        v = v + waver[(span[:, None] + int(cx * 7)) % N, (span[None, :] + int(cy * 5)) % N] * 5.5 \
            + crumb[(span[:, None] + int(cx * 3)) % N, (span[None, :] + int(cy * 9)) % N] * 0.55
        along = ease(-length / 2, -length / 2 + length * 0.34, u) * ease(length / 2, length / 2 - length * 0.42, u)
        # one long side sharp, where the blade's edge ran, the other feathered
        across = ease(-width / 2, -width / 2 + edge, v) * ease(width / 2, width / 2 - width * 0.62, v)
        part = along * across
        if not (part > 1e-3).any():
            return
        at = np.ix_((span + int(cy)) % N, (span + int(cx)) % N)
        # the blade leaves fine lines along its way
        fine = scratches[((v * 2.1 + cx * 7).astype(int)) % N, ((u * 0.09 + cy * 3).astype(int)) % N]
        k = much * part
        height[at] = height[at] * (1 - k) + (level + tilt * v / width + fine * 0.10) * k
        polish[at] = polish[at] * (1 - k) + shine * k
        tone[at] = tone[at] * (1 - k) + (level * 0.5 + rng.normal() * 0.6) * k
        # the ridge of plaster pushed out at the sharp side
        ridge = np.exp(-((v + width / 2 - edge * 0.4) / (1.5 + edge * 0.22)) ** 2) * along
        height[at] += ridge * 0.13 * much * min(1.0, max(0, rng.normal(0.35, 0.42)))

    for _ in range(int(1700 * (N / 1400) ** 2)):
        cx, cy = rng.integers(0, N, 2)
        angle = way[cy, cx] + rng.normal(0, 0.42) + (np.pi if rng.random() < 0.5 else 0)
        big = rng.random() ** 2
        stroke(cx, cy, angle, 110 + 420 * big, 26 + 120 * big * rng.uniform(0.6, 1.2), rng.normal(0, 0.30),
               float(np.clip(rng.normal(0, 0.46), -0.8, 0.8)), rng.normal(0, 0.62), rng.uniform(0.4, 0.9),
               rng.uniform(2.4, 10), rng.random())
    height -= blur(height, 120)

    # the wall's own unevenness, its sand, its pits
    uneven = noise(380, 1200) * 2.6 + noise(110, 320) * 0.30
    rough = np.clip(0.55 + 0.35 * noise(90, 420) - 0.55 * (polish - 0.5), 0.08, 1.3)
    sand = (noise(2.0, 4.2) * 0.50 + noise(4, 11) * 0.42) * rough
    pits, thick = np.zeros((N, N)), noise(120, 420)
    for _ in range(int(4200 * (N / 1400) ** 2)):
        x, y = rng.integers(0, N, 2)
        if thick[y, x] < rng.normal(1.15, 0.5):
            continue
        r = float(np.clip(rng.lognormal(-0.36, 0.42), 0.5, 2.1))
        reach = int(r * 3 + 2)
        ys, xs = np.mgrid[-reach:reach + 1, -reach:reach + 1]
        long, turn = rng.uniform(0.65, 1.5), rng.uniform(0, np.pi)
        a, b = xs * np.cos(turn) + ys * np.sin(turn), -xs * np.sin(turn) + ys * np.cos(turn)
        hole = np.exp(-((a / r) ** 2 + (b / (r * long)) ** 2) ** 1.3)
        at = np.ix_((ys[:, 0] + y) % N, (xs[0] + x) % N)
        pits[at] = np.minimum(pits[at], -hole * r * 1.15)
    relief = blur(height * 1.25 + uneven * 1.25 + sand * 0.20 + pits * 0.62, 0.55)

    lit, glint = light(relief, blur)
    lit = lit * (1 + 0.10 * noise(260, 900) + 0.05 * noise(40, 160) + 0.07 * np.tanh(tone))
    lit += 0.32 * np.clip(polish, 0, 1) * glint
    return lit / np.median(lit)


def light(relief, blur, side=-104, rise=21):
    """The relief lit from above (-90 is straight up), low over the wall, with the shadows it throws on itself."""
    a, e = np.deg2rad(side), np.deg2rad(rise)
    lx, ly, t = np.cos(a), np.sin(a), np.tan(e)
    gx = (np.roll(relief, -1, 1) - np.roll(relief, 1, 1)) / 2
    gy = (np.roll(relief, -1, 0) - np.roll(relief, 1, 0)) / 2
    nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
    to = np.array([lx, ly, t])
    to /= np.linalg.norm(to)
    face = np.clip((-gx * to[0] - gy * to[1] + to[2]) * nz, 0, None) / to[2]
    shade = np.ones((N, N))
    for k in (1.5, 2.5, 4, 6, 9, 13, 19, 27, 40):
        dx, dy = lx * k, ly * k
        ix, iy = int(np.floor(dx)), int(np.floor(dy))
        px, py = dx - ix, dy - iy

        def there(j, i):
            return np.roll(relief, (-(iy + j), -(ix + i)), (0, 1))

        ahead = (there(0, 0) * (1 - px) + there(0, 1) * px) * (1 - py) + (there(1, 0) * (1 - px) + there(1, 1) * px) * py
        over = ahead - relief - k * t
        shade = np.minimum(shade, 1 - ease(-0.25 - k * 0.05, 0.35 + k * 0.06, over))
    hollow = np.clip(1 + (relief - blur(relief, 3.2)) * 0.10, 0.55, 1.15) \
        * np.clip(1 + (relief - blur(relief, 14)) * 0.035, 0.7, 1.12)
    half = np.array([lx * np.cos(e), ly * np.cos(e), np.sin(e) + 1])
    half /= np.linalg.norm(half)
    glint = np.clip((-gx * half[0] - gy * half[1] + half[2]) * nz, 0, 1) ** 26
    return face * (0.42 + 0.58 * shade) * hollow, glint * shade


# ---------- a lamp's light on it ----------
W, H = 400, 440


def lamp():
    y, x = np.mgrid[0:H, 0:W].astype(np.float64)
    across, down = ((x + 0.5) / W * 2 - 1) * 1.9, (y + 0.5) / H
    drop = down * 3.1 - 0.10

    def soft(t):
        t = np.clip(t, 0, 1)
        return t * t * t * (t * (6 * t - 15) + 10)

    def beam(off, lean, half, edge):
        """off: from the wall; lean: how far it leans towards it; half: its half angle, and over how much it fades."""
        r = np.sqrt(across ** 2 + drop ** 2 + off ** 2)
        angle = np.degrees(np.arccos(np.clip((drop * np.cos(np.deg2rad(lean)) + off * np.sin(np.deg2rad(lean))) / r, -1, 1)))
        m = soft((half - angle) / edge) * off / r ** 3
        return m / m.max()

    m = beam(0.70, 26, 60, 30) + 0.045 * beam(0.90, 32, 86, 70) * soft(down / 0.34)
    # it falls off slower to the eye than it does, and is gone by its picture's edges
    return (m / m.max()) ** (1 / 2.35) * soft((1 - np.abs(across) / 1.9) / 0.45) * soft((1 - down) / 0.55)


if __name__ == '__main__':
    wall = np.clip(0.74 * np.sqrt(plaster()), 0, 1) * 255 + np.random.default_rng(1).random((N, N)) * 0.999
    Image.fromarray(wall.astype(np.uint8)).convert('RGB').save(f'{OUT}/plaster.webp', quality=38, method=6)
    glow = np.zeros((H, W, 4), np.uint8)
    glow[..., 3] = np.clip(lamp() * 255 + 0.5, 0, 255)
    Image.fromarray(glow).save(f'{OUT}/lamp.webp', lossless=True, quality=100, method=6)
    for name in ('plaster', 'lamp'):
        print(f'{name}.webp', os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
