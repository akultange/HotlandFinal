# The key's shape and glow for its button (public/img/key/key-mask-<cut>.png, key-glow-<cut>.png), cut from the key
# film's last frame by what changed since its first: the key has dropped from her lips onto her throat, where the first
# frame shows bare skin, so the difference between the two frames is the key (and the chain's last link). Below the
# ring's top only (the ring found by a Hough circle), small holes filled, the ring's own hole kept open. The glow is the
# shape widened by 8 px and blurred (sigma 10: the nearest to the earlier glow), 50 px beyond the box on every side.
# It prints the box for gate.css (--kx0/--kx1/--ky0/--ky1, in % of the frame) and the halo's inset.
#   python3 key_mask.py first.png last.png w x0 x1 y0 y1      (x0..y1: a box round the hanging key, in frame pixels)
import sys, cv2, numpy as np
from PIL import Image
first, last, cut = sys.argv[1], sys.argv[2], sys.argv[3]
X0, X1, Y0, Y1 = (int(v) for v in sys.argv[4:8])
a, b = cv2.imread(first), cv2.imread(last)
H, W = b.shape[:2]
gray = lambda im: cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 1.2).astype(np.int16)
roi = (np.abs(gray(b) - gray(a))[Y0:Y1, X0:X1] > 10).astype(np.uint8)
g = cv2.GaussianBlur(cv2.cvtColor(b, cv2.COLOR_BGR2GRAY)[Y0:Y1, X0:X1], (0, 0), 2)
cx, cy, r = cv2.HoughCircles(g, cv2.HOUGH_GRADIENT, dp=1, minDist=200, param1=80, param2=30, minRadius=40, maxRadius=80)[0][0]
roi[:max(0, int(cy - r) - 3), :] = 0
m = cv2.morphologyEx(roi, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
inv = (1 - m).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(inv, 4)
for i in range(1, n):
    x, y, w, h, area = st[i]
    if area < 1500 and x > 0 and y > 0 and x + w < inv.shape[1] and y + h < inv.shape[0]:
        m[lab == i] = 1
n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
m = (lab == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
ys, xs = np.nonzero(m)
bx0, bx1, by0, by1 = xs.min() + X0, xs.max() + X0 + 1, ys.min() + Y0, ys.max() + Y0 + 1
full = np.zeros((H, W), np.float32); full[Y0:Y1, X0:X1] = m * 255.0
shape = np.clip(cv2.GaussianBlur(full, (0, 0), 0.8)[by0:by1, bx0:bx1], 0, 255)
pad = cv2.copyMakeBorder(shape, 50, 50, 50, 50, cv2.BORDER_CONSTANT, value=0)
glow = cv2.GaussianBlur(cv2.dilate(pad, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))), (0, 0), 10)
glow = glow / glow.max() * 255
save = lambda al, name: Image.fromarray(np.dstack([np.full(al.shape, 255, np.uint8), al.astype(np.uint8)]), 'LA').save(name, compress_level=9)
save(shape, f'key-mask-{cut}.png'); save(glow, f'key-glow-{cut}.png')
h, w = shape.shape
print('--kx0: %.2f%%; --kx1: %.2f%%; --ky0: %.2f%%; --ky1: %.2f%%;' % (bx0 / W * 100, bx1 / W * 100, by0 / H * 100, by1 / H * 100))
print('.gk-halo inset: -%.3f%% -%.3f%%' % (50 / h * 100, 50 / w * 100))
