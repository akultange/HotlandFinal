#!/usr/bin/env python3
"""The camera's motion through each clip of the drawn film (scripts/inkfilm.ts), for joining one chapter's move to the
next (2026-12-16, the review call of 15 December, Levonika: «на повороте динамику соединить, а то он живет отдельной
жизнью»): from one frame to the next, how the picture slides and grows (features tracked, a similarity fitted), smoothed,
four samples to a second of the clip. Written to src/data/inkmotion.ts; run again when the clips are shot again.

  python3 tools/inkfilm/motion.py public/media/pty-film-*.mp4

Units: the picture's slide in its own width and height a second of the clip (right and down as the picture goes),
and its growth as ln(scale) a second (in: above 0).
"""
import json, os, sys
import cv2
import numpy as np

STEP = 0.25  # seconds of the clip between samples


def track(path):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 24
    frames = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        frames.append(cv2.cvtColor(cv2.resize(f, (640, 360), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY))
    rows = []
    for a, b in zip(frames, frames[1:]):
        p0 = cv2.goodFeaturesToTrack(a, 500, 0.01, 8)
        m = None
        if p0 is not None:
            p1, st, _ = cv2.calcOpticalFlowPyrLK(a, b, p0, None)
            g0, g1 = p0[st == 1], p1[st == 1]
            if len(g0) >= 8:
                m, _ = cv2.estimateAffinePartial2D(g0, g1, method=cv2.RANSAC, ransacReprojThreshold=2)
        if m is None:
            rows.append((0.0, 0.0, 0.0))
            continue
        s = float(np.hypot(m[0, 0], m[1, 0]))
        # the slide of the picture's middle (320, 180), apart from the growth about it
        cx, cy = 320, 180
        mx = m[0, 0] * cx + m[0, 1] * cy + m[0, 2] - cx
        my = m[1, 0] * cx + m[1, 1] * cy + m[1, 2] - cy
        rows.append((mx / 640 * fps, my / 360 * fps, float(np.log(s)) * fps))
    r = np.array(rows)
    # smoothed (a third of a second either way), then sampled every STEP from the clip's start
    k = int(fps / 3)
    w = np.exp(-0.5 * (np.arange(-2 * k, 2 * k + 1) / k) ** 2)
    w /= w.sum()
    sm = np.stack([np.convolve(np.pad(r[:, j], 2 * k, mode='edge'), w, mode='valid') for j in range(3)], 1)
    n = len(sm)
    out = []
    t = 0.0
    while t * fps <= n - 1:
        i = min(n - 1, int(round(t * fps)))
        out.append([round(float(v), 4) for v in sm[i]])
        t += STEP
    return out


def main():
    paths = sys.argv[1:]
    data = {}
    for p in paths:
        name = os.path.basename(p)
        data[name] = {'step': STEP, 'v': track(p)}
        v = np.array(data[name]['v'])
        print(f'{name}: {len(v)} samples; start {v[0]}, end {v[-1]}')
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, '..', '..', 'src', 'data', 'inkmotion.ts')
    with open(out, 'w') as f:
        f.write('// The drawn film\'s camera motion, clip by clip (tools/inkfilm/motion.py; written, not edited by hand): how the\n'
                '// picture slides (its width and height a second of the clip, right and down) and grows (ln(scale) a second),\n'
                '// every quarter second from the clip\'s start. scripts/inkfilm.ts joins one chapter\'s move to the next with it.\n')
        f.write('export const inkMotion: Record<string, { step: number; v: [number, number, number][] }> = ')
        f.write(json.dumps(data, separators=(',', ':')))
        f.write(';\n')
    print('written', os.path.normpath(out))


if __name__ == '__main__':
    main()
