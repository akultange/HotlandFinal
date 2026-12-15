# From the 4K films (Topaz): the key film and its stills at 1080p (wide) and 1080 x 1920 (upright, its middle), and the
# two flights at the same sizes, their first frames carried over from the key film's last (key_carry.py).
import os, sys, glob, subprocess, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
def frames(src, dst):
    os.makedirs(dst, exist_ok=True)
    if not glob.glob(dst + '/*.png'):
        subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-vsync', '0', dst + '/%04d.png'], check=True)
    return sorted(glob.glob(dst + '/*.png'))
def down(files, dst, size, crop=None):
    os.makedirs(dst, exist_ok=True)
    def one(f):
        im = cv2.imread(f)
        if crop: x, w = crop; im = im[:, x:x + w]
        cv2.imwrite(os.path.join(dst, os.path.basename(f)), cv2.resize(im, size, interpolation=cv2.INTER_AREA))
    with ThreadPoolExecutor(2) as ex: list(ex.map(one, files))
    return sorted(glob.glob(dst + '/*.png'))
key = sorted(glob.glob('k4/*.png'))
kw = down(key, 'kw', (1920, 1080))
kp = down(key, 'kp', (1080, 1920), crop=(1312, 1216))
print('key frames', len(kw), len(kp))
fw4 = frames('fly_w_4k.mp4', 'fw4'); fw = down(fw4, 'fw', (1920, 1080)); print('fly w', len(fw))
fp4 = frames('fly_p_4k.mp4', 'fp4'); fp = down(fp4, 'fp', (1080, 1920)); print('fly p', len(fp))
