# The look of the drawn world, as the shader will draw it: the club's dark as the page, the light drawn on it in
# paper-white (flat where the light is full, hatched where it falls off), crisp contours, and only the club's red.
#   python3 ink3.py in.png out.png [draw 0..1]
import sys, cv2, numpy as np
src, out = sys.argv[1], sys.argv[2]
DRAW = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
im = cv2.imread(src); H, W = im.shape[:2]; s = max(1.0, W / 1280)
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
L = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
lo, hi = np.percentile(L, 3), np.percentile(L, 99.6)
L = np.clip((L - lo) / max(1e-3, hi - lo), 0, 1) ** 0.85
Lb = cv2.GaussianBlur(L, (0, 0), 1.6 * s)
T = 0.46
white = sstep(T - 0.025, T + 0.025, Lb)
# hatching: the light falling off (a band under T), lines thinner as the light dies
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
rng = np.random.default_rng(11)
wob = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), 14 * s) * 7 * s
def lines(angle, period, width):
    a = np.radians(angle); u = (xx * np.cos(a) + yy * np.sin(a) + wob) / (period * s)
    d = np.abs(u - np.round(u)) * period * s
    return 1 - sstep(width - 0.5 * s, width + 0.5 * s, d)        # 1 on a line
k = sstep(T - 0.30, T, Lb) * (1 - white)                        # 0 dark .. 1 at the edge of the light
h1 = lines(42, 5.5 * 1, 0.25 * s + 1.5 * s * k) * sstep(0.05, 0.25, k)
h2 = lines(-48, 6.0, 0.2 * s + 1.1 * s * k) * sstep(0.45, 0.7, k)
hatch = np.maximum(h1, h2)
# contours: white lines along the light's edges in the dark (rim), dark lines inside the lit shapes
gx = cv2.Sobel(Lb, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(Lb, cv2.CV_32F, 0, 1, ksize=3)
g = np.sqrt(gx * gx + gy * gy) * s
edge = sstep(0.10, 0.28, g)
fine = cv2.GaussianBlur(L, (0, 0), 0.8 * s) - cv2.GaussianBlur(L, (0, 0), 1.6 * s)
detail = sstep(0.012, 0.04, -fine) * white                      # dark ink lines within the light (creases, features)
paper = np.maximum(white, hatch)
paper = np.maximum(paper, edge * (1 - white) * 0.9)             # rim lines in the dark
paper = paper * (1 - 0.85 * detail)
# the drawing coming in: contours first, then the hatching, then the full light (a pen's noise front)
if DRAW < 1:
    n = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), 30 * s); n = (n - n.min()) / (n.max() - n.min())
    c = sstep(n - 0.05, n + 0.05, DRAW * 1.6)
    hh = sstep(n - 0.05, n + 0.05, DRAW * 1.6 - 0.45)
    ff = sstep(n - 0.05, n + 0.05, DRAW * 1.6 - 0.6)
    paper = np.maximum(edge * c, np.maximum(hatch * hh, white * ff)) * (1 - 0.85 * detail * ff)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
hue, sat, val = hsv[..., 0], hsv[..., 1] / 255, hsv[..., 2] / 255
redm = sstep(0.5, 0.68, sat) * sstep(0.15, 0.3, val) * (((hue <= 5) | (hue >= 173)).astype(np.float32))
redm = cv2.GaussianBlur(redm, (0, 0), 1.0 * s) * (1 if DRAW >= 1 else sstep(0.7, 1.0, DRAW))
ink = np.array([0.028, 0.024, 0.024], np.float32); pw = np.array([0.90, 0.91, 0.92], np.float32)
o = ink + (pw - ink) * paper[..., None]
red = np.array([0.13, 0.08, 0.78], np.float32)
o = o * (1 - redm[..., None]) + red * (0.5 + 0.5 * val[..., None]) * redm[..., None]
cv2.imwrite(out, np.clip(o * 255, 0, 255).astype(np.uint8))
