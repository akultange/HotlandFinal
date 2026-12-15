# The key picture carried on under its foot (public/img/key/key-under-w.webp, key-under-p.webp), where the picture stands
# higher than the window's foot (gate.css, .gk-foot; the review call of 15 December: the key up a little, its line under
# it), and on an iPhone under Safari's floating bar (.gk-under). Filled in from the picture's last rows (OpenCV's Telea
# inpainting, at half size), so it goes on from them with no seam and no mirror's fold, then smoothed and darkening into
# the door's black as it goes.
#   python3 tools/key/under.py
import cv2, numpy as np
for kind, band in (('p', 600), ('w', 240)):
    src = cv2.imread(f'public/img/key/key-last-{kind}.webp')
    h, w = src.shape[:2]
    ctx, s = 260, 0.5
    top = cv2.resize(src[-ctx:], (int(w * s), int(ctx * s)), interpolation=cv2.INTER_AREA)
    canvas = np.vstack([top, np.zeros((int(band * s), top.shape[1], 3), np.uint8)])
    mask = np.zeros(canvas.shape[:2], np.uint8); mask[top.shape[0]:] = 255
    ext = cv2.inpaint(canvas, mask, 12, cv2.INPAINT_TELEA)[top.shape[0]:]
    ext = cv2.resize(ext, (w, band), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    y = np.linspace(0, 1, band, dtype=np.float32)[:, None, None]
    soft = cv2.GaussianBlur(ext, (0, 0), sigmaX=24, sigmaY=6)
    wide = cv2.GaussianBlur(ext, (0, 0), sigmaX=80, sigmaY=20)
    a, b = np.clip(y / .25, 0, 1), np.clip((y - .15) / .6, 0, 1)
    out = ext * (1 - a) + (soft * (1 - b) + wide * b) * a
    dark = (np.clip(y, 0, 1) ** 1.2) * .9
    out = out * (1 - dark) + np.array([6, 6, 7], np.float32) * dark
    cv2.imwrite(f'public/img/key/key-under-{kind}.webp', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
    print(f'key-under-{kind}.webp', out.shape[1], 'x', out.shape[0])
