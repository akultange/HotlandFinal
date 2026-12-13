# Usage: python3 tools/brand/cutposter.py poster-1-velvet [poster-2-courchevel hookah-lounge ...]  (needs numpy, opencv-python, Pillow, ffmpeg with libvpx-vp9)
# The posters' photographs and films with their black keyed out (the poster's foot already fades into the wall;
# 2026-12-13, Luka: "cant we make it fully"; then "this black edges still visible ... try better"). The key, the same
# for the photo and its film so one takes over from the other unseen: a pixel is kept by how light it is (a saturated
# red counts as light, so a red curtain or dress keeps its colour), from just over the files' black floor (14/255) to
# fully kept at .30, and never less than its own brightest channel; its colour is then divided by that (the photograph
# read as light over black), so over the wall a dark pixel adds its little light to the stone instead of laying a dark
# smudge on it: no dark fringe round a figure, the stone simply showing through the dark. Its alpha softened by a
# breath so the film's grain in the black doesn't sparkle. Photos: WebP with alpha. Films: VP9 WebM with alpha
# (Chrome, Edge, Firefox, Android; Safari keeps the photo: scripts/site.ts).
import subprocess, sys, numpy as np, cv2
from PIL import Image
T0, T1 = 0.06, 0.28
FLOOR = 16.0
MEDIA = __import__('os').path.join(__import__('os').path.dirname(__file__), '..', '..', 'public', 'media') + '/'
def keyed(rgb):  # rgb uint8 HxWx3 -> RGBA uint8
    # (the files' black is lifted to 14/255, the old rooms' black: read from there, so their black keys out to nothing
    # instead of a veil of grey over the stone)
    f = np.clip((rgb.astype(np.float32) - FLOOR) * (1 / (255 - FLOOR)), 0, 1)
    luma = f[..., 0] * 0.2126 + f[..., 1] * 0.7152 + f[..., 2] * 0.0722
    top = f.max(-1)
    light = np.maximum(luma, top * 0.62)
    s = np.clip((light - T0) * (1 / (T1 - T0)), 0, 1)
    s = s * s * (3 - 2 * s)
    a = np.maximum(s, top)
    a8 = cv2.GaussianBlur((a * 255 + .5).astype(np.uint8), (0, 0), 1.0)
    a = np.maximum(a8.astype(np.float32) * (1 / 255), top)  # (the blur never takes a pixel under its own light)
    col = np.clip(f / np.maximum(a, 1e-3)[..., None], 0, 1)
    return np.dstack([(col * 255 + .5).astype(np.uint8), (a * 255 + .5).astype(np.uint8)])
def still(name):
    rgb = np.asarray(Image.open(MEDIA + name + '.webp').convert('RGB'))
    Image.fromarray(keyed(rgb), 'RGBA').save(MEDIA + name + '-cut.webp', quality=82, alpha_quality=90, method=6)
def film(name):
    src = MEDIA + name + '-loop.mp4'; out = MEDIA + name + '-loop-cut.webm'
    # (the film's own size and rate: the posters' are 720 by 1280 at 24, the hookah lounge's 720 by 894)
    probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate',
                            '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip().split(',')
    w, h = int(probe[0]), int(probe[1])
    num, den = (probe[2].split('/') + ['1'])[:2]
    fps = f'{int(num) / int(den):g}'
    dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}', '-r', fps, '-i', '-',
                            '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '35', '-row-mt', '1', '-threads', '2',
                            '-deadline', 'good', '-cpu-used', '4', '-auto-alt-ref', '0', '-an', out], stdin=subprocess.PIPE)
    n = 0
    while True:
        buf = dec.stdout.read(w * h * 3)
        if len(buf) < w * h * 3: break
        rgb = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
        enc.stdin.write(keyed(rgb).tobytes()); n += 1
    enc.stdin.close(); enc.wait(); dec.wait()
    return n
if __name__ == '__main__':
    for name in sys.argv[1:]:
        still(name); n = film(name); print(name, n, 'frames')
