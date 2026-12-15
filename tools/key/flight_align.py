# The flight film's first frames onto the key film's last frame exactly: the generator's first frame is a little larger
# than the frame it was given (0.8 %); that is taken out at the first frame and let go of gradually over the next ones,
# so the press shows no change and the camera simply starts moving.
#   python3 align_start.py src_dir first.png N        (src_dir: the film's frames, 001.png ...)
import sys, cv2, numpy as np
d, first, N = sys.argv[1], sys.argv[2], int(sys.argv[3])
orb = cv2.ORB_create(6000); bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
f0 = cv2.imread(f'{d}/001.png'); k = cv2.imread(first)
k1, d1 = orb.detectAndCompute(cv2.cvtColor(f0, cv2.COLOR_BGR2GRAY), None); k2, d2 = orb.detectAndCompute(cv2.cvtColor(k, cv2.COLOR_BGR2GRAY), None)
m = bf.match(d1, d2); pa = np.float32([k1[x.queryIdx].pt for x in m]); pb = np.float32([k2[x.trainIdx].pt for x in m])
M, inl = cv2.estimateAffinePartial2D(pa, pb, method=cv2.RANSAC, ransacReprojThreshold=1.5)
s = float(np.hypot(M[0, 0], M[1, 0])); ang = float(np.arctan2(M[1, 0], M[0, 0]))
H, W = f0.shape[:2]; c = np.array([W / 2, H / 2]); cM = M[:, :2] @ c + M[:, 2]
print('first frame onto the key: scale %.5f angle %.4f deg, centre moves %.2f, %.2f' % (s, np.degrees(ang), *(cM - c)))
for i in range(0, N + 1):
    w = 1 - i / N; w = w * w * (3 - 2 * w)
    si = 1 + (s - 1) * w; ai = ang * w
    A = np.float32([[si * np.cos(ai), -si * np.sin(ai)], [si * np.sin(ai), si * np.cos(ai)]])
    t = c + (cM - c) * w - A @ c
    im = cv2.imread(f'{d}/{i + 1:03d}.png')
    cv2.imwrite(f'{d}/{i + 1:03d}.png', cv2.warpAffine(im, np.hstack([A, t[:, None]]).astype(np.float32), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE))
