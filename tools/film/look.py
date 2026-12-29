"""The site's one look, for a photograph or a film: the colour drained as in a bleach bypass, the blacks shut, the light hard,
the red alone kept; then a film's grain."""

import cv2
import numpy as np

LUMA = np.array([0.2126, 0.7152, 0.0722])


def linear(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def encoded(x):
    x = np.clip(x, 0, None)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.clip(x, 1e-9, None) ** (1 / 2.4) - 0.055)


def tone(light, contrast, middle=0.16, top=0.82):
    """Contrast about the middle grey, a soft shoulder (skin is never burnt out), a black that is black."""
    y = middle * (np.clip(light, 1e-6, None) / middle) ** contrast
    return np.clip(top * (1 - np.exp(-y / top * 1.10)) - 0.003, 0, None)


def colour(x, exposure=0.0, contrast=1.42, drain=0.80, cold=0.04):
    """x: linear RGB. How red a colour is decides how much of it is spared."""
    x = x * 2**exposure
    light = (x * LUMA).sum(-1, keepdims=True)
    other = np.maximum(x[..., 1:2], x[..., 2:3])
    red = np.clip((x[..., 0:1] - other * 2.1) / (x[..., 0:1] + 2e-3), 0, 1)
    red = np.clip(red * 1.5, 0, 1) ** 1.1
    grey = light * np.array([1.012, 1.0, 0.975])
    kept = np.concatenate([x[..., 0:1], x[..., 1:2] * 0.45, x[..., 2:3] * 0.42], -1)
    y = (grey * drain + x * (1 - drain)) * (1 - red) + kept * red
    was = (y * LUMA).sum(-1, keepdims=True)
    want = was * (1 - red) + np.maximum(was, x[..., 0:1] * 0.30) * red
    y = y * (tone(want, contrast) / np.clip(want, 1e-5, None))
    dark = 1 - np.clip((y * LUMA).sum(-1, keepdims=True), 0, 1)
    return y * (1 + cold * dark**5 * np.array([-0.8, 0.1, 0.8]))


def exposure_of(bgr):
    """What brings a picture's lights to the same place as the others'."""
    small = cv2.resize(bgr, (200, max(1, round(200 * bgr.shape[0] / bgr.shape[1]))), interpolation=cv2.INTER_AREA)
    light = (linear(small.astype(np.float32) / 255)[..., ::-1] * LUMA).sum(-1)
    return float(np.clip(np.log2(0.42 / max(np.percentile(light, 97), 1e-3)), -0.35, 0.55))


def photograph(bgr, exposure, grain=0.034, seed=4):
    h, w = bgr.shape[:2]
    scale = max(h, w) / 1600
    draw = np.random.default_rng(seed)
    x = linear(bgr.astype(np.float32) / 255)[..., ::-1]
    x = cv2.GaussianBlur(x, (0, 0), max(0.3, 0.7 * scale))  # the picture's own sharpening, taken off before the grain
    y = colour(x, exposure)
    # light spilling in the film's base, red round the brightest
    bright = np.clip((y * LUMA).sum(-1) - 0.42, 0, None).astype(np.float32)
    y = encoded(y + cv2.GaussianBlur(bright, (0, 0), 13 * scale)[..., None] * np.array([0.10, 0.025, 0.010]))
    silver = cv2.GaussianBlur(draw.standard_normal((h, w)).astype(np.float32), (0, 0), max(0.45, 0.71 * scale))
    dye = cv2.GaussianBlur(draw.standard_normal((h, w, 3)).astype(np.float32), (0, 0), max(0.6, 1.15 * scale))
    light = np.clip(y.mean(-1, keepdims=True), 0, 1)
    y = y + ((silver / silver.std())[..., None] * 0.93 + dye / dye.std() * 0.30) * grain * (
        0.22 + 1.15 * np.sqrt(light) * (1 - light) ** 0.7
    )
    return (np.clip(y, 0, 1)[..., ::-1] * 255 + 0.5).astype(np.uint8)


def cube(path, exposure, size=33):
    """The same colour as a table, for ffmpeg (lut3d)."""
    g = np.linspace(0, 1, size)
    b, gr, r = np.meshgrid(g, g, g, indexing="ij")
    y = np.clip(encoded(colour(linear(np.stack([r, gr, b], -1).reshape(-1, 3)), exposure)), 0, 1)
    with open(path, "w") as f:
        f.write(f"LUT_3D_SIZE {size}\n" + "\n".join("%.5f %.5f %.5f" % tuple(v) for v in y) + "\n")
