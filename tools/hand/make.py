# The hand behind the glass (scripts/hand.ts): public/img/hand/hand.webp from the generated photograph.
#   python3 tools/hand/make.py source.png     (the source: Higgsfield job 5e5c6b85-56d9-451e-8378-417f45a94b51, below)
# Generated 2026-12-14 with GPT Image 2.6 (Higgsfield, 2:3, high, 2k; 2 credits), after Luka of the first, drawn hand:
# "it looks poor and cheap ... try better". The prompt: "Photorealistic low-key studio photograph. A woman's slender hand
# in a long black satin opera glove, pressed flat against a pane of clear glass from the far side: the palm faces the
# camera straight on, the thumb on the left, the four fingers long and elegant, slightly spread, the palm and
# fingertips flattened against the glass so the satin pulls taut over them. The gloved forearm continues straight down
# and out of the bottom of the frame. Lighting: a deep crimson rim light from behind traces the outline of every finger
# and the edge of the hand and wrist; a soft red light catches the satin sheen along the fingers and across the palm;
# everything else falls into shadow. Pure black background ..." (the second of the two it made).
# Cropped to the hand (60, 40, 1220, 2048), 900 wide; its forearm going into the dark from 62% down; its alpha her
# silhouette (the lit glove, closed and its holes filled), so the page can be dimmed under her glove. Her palm's middle,
# where the pointer stands: (0.534, 0.478) of the picture (hand.ts, ANCHOR); fingertips to wrist: 0.56 of its height.
import sys, numpy as np, cv2
from PIL import Image
src = Image.open(sys.argv[1]).convert('RGB')
lum = np.asarray(src).astype(np.float32).max(-1)
m = (cv2.GaussianBlur(lum, (0, 0), 2.0) > 2.5).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
m = (lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
solid = np.zeros_like(m); cv2.drawContours(solid, cnts, -1, 1, -1)
solid = cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
alpha = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 1.6)
crop = (60, 40, 1220, 2048)
rgb = src.crop(crop); al = Image.fromarray((alpha * 255).astype(np.uint8)).crop(crop)
W = 900; H = round(rgb.height * W / rgb.width)
rgb = np.asarray(rgb.resize((W, H), Image.LANCZOS)).astype(np.float32)
al = np.asarray(al.resize((W, H), Image.LANCZOS)).astype(np.float32)
y = np.linspace(0, 1, H)[:, None]
fade = np.where(y < 0.62, 1.0, np.clip((1.0 - y) / 0.38, 0, 1) ** 1.6)
out = np.dstack([np.clip(rgb * fade[..., None] + .5, 0, 255), np.clip(al * fade + .5, 0, 255)]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save('public/img/hand/hand.webp', quality=90, alpha_quality=85, method=6)
