# Topaz moved the films' colours (the reds towards orange, everything a touch darker). A transform back, fitted on the
# films' own frames against what went into Topaz: a second-order polynomial in R, G, B (10 terms per channel).
import numpy as np, cv2, json, sys
def load(f, size):
    im = cv2.imread(f)[:, :, ::-1].astype(np.float64) / 255
    return cv2.resize(im, size, interpolation=cv2.INTER_AREA)
def feats(X):
    r, g, b = X[:, 0], X[:, 1], X[:, 2]
    return np.stack([r, g, b, r * r, g * g, b * b, r * g, r * b, g * b, np.ones_like(r)], 1)
KEYHQ = sys.argv[1]  # the folder with the frames as they went into Topaz
pairs = []
pairs += [('kw/%03d.png' % i, KEYHQ + '/clean/%03d.png' % i, (480, 270)) for i in range(1, 127, 6)]
pairs += [('fw/%04d.png' % i, KEYHQ + '/fly_w/%04d.png' % (i - 1), (480, 270)) for i in range(12, 122, 5)]
pairs += [('fp/%04d.png' % i, KEYHQ + '/fly_p/%04d.png' % (i - 1), (270, 480)) for i in range(12, 126, 5)]
A = []; B = []
for t, o, sz in pairs:
    a = load(t, sz).reshape(-1, 3); b = load(o, sz).reshape(-1, 3); A.append(a); B.append(b)
A = np.vstack(A); B = np.vstack(B)
# the reds weigh more (the line, the sign, her lips): where the eye sees the shift
red = (B[:, 0] > 0.3) & (B[:, 0] > B[:, 1] * 2.0)
w = np.where(red, 6.0, 1.0)[:, None]
F = feats(A)
C, *_ = np.linalg.lstsq(F * np.sqrt(w), B * np.sqrt(w), rcond=None)
P = np.clip(F @ C, 0, 1)
print('residual all %.2f -> %.2f; on red %.2f -> %.2f' % (np.abs(A - B).mean() * 255, np.abs(P - B).mean() * 255, np.abs(A[red] - B[red]).mean() * 255, np.abs(P[red] - B[red]).mean() * 255))
print('red mean: topaz', (A[red].mean(0) * 255).round(1), 'fixed', (P[red].mean(0) * 255).round(1), 'orig', (B[red].mean(0) * 255).round(1))
json.dump(C.tolist(), open('colorfix.json', 'w'))
