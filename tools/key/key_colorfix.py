# The colour fix (colorfix.json) on every frame of a folder, frame by frame.
#   python3 applyfix.py in_dir out_dir
import sys, os, glob, json, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor
C = np.array(json.load(open('colorfix.json')), np.float32)   # 10 x 3
def fix(args):
    src, dst = args
    im = cv2.imread(src)[:, :, ::-1].astype(np.float32) * (1 / 255)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    out = np.empty_like(im)
    for ch in range(3):
        c = C[:, ch]
        out[..., ch] = c[0] * r + c[1] * g + c[2] * b + c[3] * r * r + c[4] * g * g + c[5] * b * b + c[6] * r * g + c[7] * r * b + c[8] * g * b + c[9]
    cv2.imwrite(dst, (np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)[:, :, ::-1])
if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    files = sorted(glob.glob(src + '/*.png'))
    with ProcessPoolExecutor(2) as ex: list(ex.map(fix, [(f, os.path.join(dst, os.path.basename(f))) for f in files]))
    print(dst, len(files))
