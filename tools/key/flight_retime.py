# The flight film, retimed, at 30 frames a second.
#   A  from the press: a little quicker than the film's own pace, easing to it
#   B  the turn round her and the hall coming out of the haze: the film's own frames, one for one (no frame made up
#      where the picture moves fast: made-up frames doubled the letters and the lilies there)
#   C  the way to the door: the pace picking up again as the film slows, so the camera arrives still moving
# Made-up frames (A and C only, where the picture moves little) come from the optical flow between their two
# neighbours. The first frame is the key film's own last frame, exactly.
import sys, json, cv2, numpy as np
cfg = json.loads(sys.argv[1])
src_dir, out_dir = cfg['src'], cfg['out']
keep = [i for i in range(cfg['cut'] + 1) if i not in cfg['dups']]
N = len(keep) - 1                                   # the last kept frame's place
nA, pA, vA0 = cfg['nA'], cfg['pA'], None
pB, vC1 = cfg['pB'], cfg['vC1']
# A: v from vA0 to 1 over nA frames (a half cosine), vA0 chosen so that p lands on pA exactly
s = np.array([0.5 * (1 + np.cos(np.pi * i / nA)) for i in range(nA)])
vA0 = 1 + (pA - nA) / s.sum()
pos = [0.0]
for i in range(nA): pos.append(pos[-1] + 1 + (vA0 - 1) * s[i])
pos[-1] = float(pA)
# B: one for one
for q in range(pA + 1, pB + 1): pos.append(float(q))
# C: v from 1 up to vC1 (a half cosine), the count of frames chosen so that p lands on N
best = None
for nC in range(4, 80):
    c = np.array([0.5 * (1 - np.cos(np.pi * (i + 1) / nC)) for i in range(nC)])
    vc = 1 + (vC1 - 1) * c
    if best is None or abs(vc.sum() - (N - pB)) < abs(best[1].sum() - (N - pB)): best = (nC, vc)
nC, vc = best
vc *= (N - pB) / vc.sum()                            # land on the last frame exactly
p = float(pB)
for v in vc: p += v; pos.append(p)
pos[-1] = float(N)
print(f'A {nA} frames (from {vA0:.3f}x), B {pB - pA}, C {nC} (to {vc[-1]:.3f}x): {len(pos)} frames, {len(pos) / 30:.3f} s')
read = lambda q: cv2.imread(f'{src_dir}/{keep[q] + 1:03d}.png')
W, H = cfg['size']
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
gray = lambda im: cv2.cvtColor(cv2.resize(im, (W // 2, H // 2), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
cache = {}
def flows(q):
    if q not in cache:
        a, b = read(q), read(q + 1)
        fab = cv2.resize(dis.calc(gray(a), gray(b), None), (W, H)) * 2
        fba = cv2.resize(dis.calc(gray(b), gray(a), None), (W, H)) * 2
        cache.clear(); cache[q] = (a, b, fab, fba)
    return cache[q]
def at(x):
    q = int(np.floor(x + 1e-6)); al = np.float32(x - q)
    if al < 1e-4 or q >= N: return read(min(q, N))
    a, b, fab, fba = flows(q)
    wa = cv2.remap(a, gx - al * fab[..., 0], gy - al * fab[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wb = cv2.remap(b, gx - (1 - al) * fba[..., 0], gy - (1 - al) * fba[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(wa, 1 - al, wb, al, 0)
first = cv2.imread(cfg['first']) if cfg.get('first') else None
if first is not None: first = cv2.resize(first, (W, H), interpolation=cv2.INTER_AREA)
import os; os.makedirs(out_dir, exist_ok=True)
for i, x in enumerate(pos):
    im = at(x)
    if first is not None and i < 3:                  # into the film from the key's own last frame
        w = [1.0, 0.6, 0.25][i]; im = cv2.addWeighted(first, w, im, 1 - w, 0)
    cv2.imwrite(f'{out_dir}/{i:04d}.png', im)
json.dump({'pos': pos, 'frames': len(pos)}, open(f'{out_dir}.json', 'w'))
