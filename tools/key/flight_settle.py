# The desktop film's last filmed frame onto the door's poster exactly: the few pixels and the quarter per cent it is off by
# (the generator's camera went on a little past the frame the film is cut at), taken up gradually over its last frames.
#   python3 settle.py out_dir last_index poster N
import sys, cv2, numpy as np
d, last, poster, N = sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4])
orb = cv2.ORB_create(6000); bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
f = cv2.imread(f'{d}/{last:04d}.png'); p = cv2.imread(poster)
p = cv2.resize(p, (f.shape[1], f.shape[0]), interpolation=cv2.INTER_LANCZOS4)
k1, d1 = orb.detectAndCompute(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), None); k2, d2 = orb.detectAndCompute(cv2.cvtColor(p, cv2.COLOR_BGR2GRAY), None)
m = bf.match(d1, d2)
pa = np.float32([k1[x.queryIdx].pt for x in m]); pb = np.float32([k2[x.trainIdx].pt for x in m])
M, inl = cv2.estimateAffinePartial2D(pa, pb, method=cv2.RANSAC, ransacReprojThreshold=1.5)
s = float(np.hypot(M[0, 0], M[1, 0])); ang = float(np.arctan2(M[1, 0], M[0, 0]))
print('correction: scale %.5f, angle %.4f deg, shift %.2f, %.2f' % (s, np.degrees(ang), M[0, 2], M[1, 2]))
H, W = f.shape[:2]
for i in range(last - N, last + 1):
    w = (i - (last - N)) / N; w = w * w * (3 - 2 * w)
    si = 1 + (s - 1) * w; ai = ang * w
    A = np.float32([[si * np.cos(ai), -si * np.sin(ai)], [si * np.sin(ai), si * np.cos(ai)]])
    # the same transform as M, scaled back by w: M's own translation, plus what keeps the centre where M takes it
    c = np.array([W / 2, H / 2]); cM = M[:, :2] @ c + M[:, 2]
    t = c + (cM - c) * w - A @ c
    im = cv2.imread(f'{d}/{i:04d}.png')
    cv2.imwrite(f'{d}/{i:04d}.png', cv2.warpAffine(im, np.hstack([A, t[:, None]]).astype(np.float32), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE))
print('settled frames', last - N, 'to', last)
