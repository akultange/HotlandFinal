# The flight film's last 0.4 s: its last frame carried on, moving as the door scene's camera will move once it takes
# over (scene.js, open: the push going on, the sideways movement dying away over DRIFT = 0.45 s), so the film can keep
# moving under the scene for the short cross-fade between the two (AgeGate.astro) instead of standing still.
#   python3 extend.py out_dir zoom x y [frames] [foe_y]
import sys, glob, cv2, numpy as np
d, zoom, x, y = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
n = int(sys.argv[5]) if len(sys.argv) > 5 else 12
foe_y = float(sys.argv[6]) if len(sys.argv) > 6 else 0.5      # where the push comes from, as a fraction of the height
fs = sorted(glob.glob(f'{d}/*.png'))
last = cv2.imread(fs[-1]); H, W = last.shape[:2]
TAU = 0.45
for k in range(1, n + 1):
    g = TAU * (1 - np.exp(-(k / 30) / TAU))                       # the sideways movement, dying away
    s = np.exp(zoom * k / 30)                                     # the push, going on (the scene's only quickens)
    cx, cy = W / 2, H * foe_y
    tx, ty = x * W * g, y * H * g
    M = np.float32([[s, 0, (1 - s) * cx + tx], [0, s, (1 - s) * cy + ty]])
    im = cv2.warpAffine(last, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(f'{d}/{len(fs) - 1 + k:04d}.png', im)
print('frames now', len(fs) + n, 'the hand-over at', round((len(fs) - 1) / 30, 4), 's')
