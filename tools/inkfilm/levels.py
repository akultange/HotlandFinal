# The levels of a clip for the drawn film (src/scripts/inkfilm.ts, FilmClip.lo/hi): the light that is its black and
# its white, as ink.py takes them from a still (the 3rd and 99.6th centile of its luma), here the median over the
# clip's frames, so the drawing doesn't breathe as the camera moves.
#   python3 levels.py clip.mp4
import sys, cv2, numpy as np
cap = cv2.VideoCapture(sys.argv[1]); lo, hi = [], []; n = 0
while True:
    ok, f = cap.read()
    if not ok: break
    if n % 6 == 0:
        L = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        lo.append(np.percentile(L, 3)); hi.append(np.percentile(L, 99.6))
    n += 1
print(f'lo: {np.median(lo):.3f}, hi: {np.median(hi):.3f}   ({n} frames; lo {min(lo):.3f}..{max(lo):.3f}, hi {min(hi):.3f}..{max(hi):.3f})')
