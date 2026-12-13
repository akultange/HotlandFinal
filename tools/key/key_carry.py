# The flight's first frames given the new, sharper key picture: frame 0 becomes the new still exactly (so the press
# changes nothing), and over the next N frames the difference between the new still and the old frame 0 is carried
# along with the camera (an affine fit per frame, ECC) and let go of, so the film goes on in its own frames.
#   python3 carry.py in_dir out_dir new_still.png N
import sys, os, glob, shutil, cv2, numpy as np
src, dst, still, N = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
os.makedirs(dst, exist_ok=True)
files = sorted(glob.glob(os.path.join(src, '*.png')))
f0 = cv2.imread(files[0]).astype(np.float32)
S = cv2.imread(still).astype(np.float32)
assert S.shape == f0.shape, (S.shape, f0.shape)
D = S - f0
h, w = f0.shape[:2]
half = lambda im: cv2.cvtColor(cv2.resize(im.astype(np.uint8), (w // 2, h // 2), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32)
G0 = half(f0)
cv2.imwrite(os.path.join(dst, os.path.basename(files[0])), np.clip(S + .5, 0, 255).astype(np.uint8))
M = np.eye(2, 3, dtype=np.float32)
for k, f in enumerate(files[1:], start=1):
    out = os.path.join(dst, os.path.basename(f))
    if k > N:
        shutil.copy(f, out); continue
    fk = cv2.imread(f).astype(np.float32)
    try:
        _, M = cv2.findTransformECC(G0, half(fk), M.copy(), cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 100, 1e-5), None, 5)
    except cv2.error:
        pass  # keep the last fit
    Mf = M.copy(); Mf[:, 2] *= 2
    Dk = cv2.warpAffine(D, Mf, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    wk = 0.5 * (1 + np.cos(np.pi * k / (N + 1)))
    cv2.imwrite(out, np.clip(fk + wk * Dk + .5, 0, 255).astype(np.uint8))
    print(k, 'weight %.2f' % wk)
print('done', len(files))
