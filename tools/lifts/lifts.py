"""The lifts' films (PrivateDoors.astro, «За этими дверями — то, о чём не говорят вслух»): each act's film laid into one
photographed lift cabin, so that when a gate folds back she is standing in a lift, not in a studio's black (2026-12-09,
Luka: "I like the lift idea but that content kinda doesn't fit"; her film's black was a studio's, the doors a lift's).

The cabin is one photograph, cabin.webp, made for this (Higgsfield, GPT Image 2, 9:16): "photoreal interior of an empty
1920s art-deco hotel lift cabin, seen straight on from its open doorway at chest height, one-point perspective,
symmetrical; dark polished walnut panelled side walls with thin brass inlay lines, a slim brass handrail along each
side wall at hip height, the back wall a tall smoked antique mirror in a thin brass frame reflecting only darkness, a
coffered dark brass ceiling with a single small warm amber lamp, polished black marble floor; very dark, low-key".
Its eye is at a standing chest's height, as her films' are, so she can stand in it close to the door: her films are
cut at the knee or the waist, and the frame's foot is her foot's place, just out of sight.

Her films were made on black, and black they stay where she is: her velvet, her feathers and her fan are the same
black as the void she was made in (luma 12, to the level), so no key can tell them apart. So, for each frame:

    the matte     a matting model's cut-out of her (Robust Video Matting, its MobileNetV3 model, run round the loop: warmed
                  on the loop's last frames, so where the loop closes the matte does too), less what it wrongly took
                  for her (a hand-drawn cut: the black under the singer's hands), joined with her film's own lit
                  pixels (what the model doesn't take for a person: the pole, the hoop, the microphone, the smoke)
                  and smoothed over three frames, so it does not flicker
    the cabin     graded down, a touch out of focus behind her (she is a step inside the door, its mirror two metres on)
    her shadow    on its mirror, from her key light in front of her: soft, a little to one side; and everywhere she
                  goes in the loop (with a hand-drawn ellipse or two for what the model can't see at all: the ballet's
                  black headdress, the burlesque's black fan) the cabin falls dark behind her, so her black on it reads
                  as black, never as glass
    her light     her film, blurred wide, tinted to her red, on the cabin's walls and floor
    her           her film over it all, the cabin's light wrapping a little round her edge

Every other cabin is the same cabin flipped, so the six are not one picture six times. Out: public/media/lift-<act>.webp
(the poster: the film's first frame) and lift-<act>-loop.mp4 (600 x 990, the doorway's 10:16.5, 5 s, as her own loop).

    python3 tools/lifts/lifts.py                  all six
    python3 tools/lifts/lifts.py artist-3-aerial  one (its name as her film's, public/media/<name>-loop.mp4)

Needs numpy, scipy, Pillow, onnxruntime and ffmpeg, and the matting model (rvm_mobilenetv3_fp32.onnx, 15 MB, from
github.com/PeterL1n/RobustVideoMatting/releases/tag/v1.0.0) at $RVM_MODEL or /tmp/matte/; mattes are kept in
/tmp/matte/out/ and made again only when missing. Each act's placing and strengths are in acts.json.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter, shift as nd_shift, zoom

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
MEDIA = os.path.join(ROOT, 'public', 'media')
MODEL = os.environ.get('RVM_MODEL', '/tmp/matte/rvm_mobilenetv3_fp32.onnx')
MATTES = '/tmp/matte/out'
W, H = 600, 990          # the doorway's 10:16.5
FW, FH = 720, 958        # her films
ORDER = ['artist-1-pole', 'artist-4-show-ballet', 'artist-2-burlesque', 'artist-5-live-vocal', 'artist-3-aerial', 'artist-6-duets']


def lin(x): return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def frames_of(path, fmt='rgb24', ch=3, w=FW, h=FH):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', fmt, '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape((-1, h, w, ch) if ch > 1 else (-1, h, w))


def matte(name, films):
    """Her matte, frame by frame (uint8, FH x FW), round the loop."""
    out = os.path.join(MATTES, f'{name}.npy')
    if os.path.exists(out):
        return np.load(out)
    import onnxruntime as ort
    so = ort.SessionOptions(); so.intra_op_num_threads = 2
    sess = ort.InferenceSession(MODEL, so, providers=['CPUExecutionProvider'])
    n = len(films)
    warm = min(50, n)
    rec = [np.zeros([1, 1, 1, 1], np.float32)] * 4
    ds = np.array([0.5], np.float32)
    got = []
    for k, i in enumerate(list(range(n - warm, n)) + list(range(n))):
        x = (films[i].astype(np.float32) / 255).transpose(2, 0, 1)[None]
        _, pha, *rec = sess.run(None, {'src': x, 'r1i': rec[0], 'r2i': rec[1], 'r3i': rec[2], 'r4i': rec[3], 'downsample_ratio': ds})
        if k >= warm:
            got.append((np.clip(pha[0, 0], 0, 1) * 255 + 0.5).astype(np.uint8))
    os.makedirs(MATTES, exist_ok=True)
    np.save(out, np.stack(got))
    return np.stack(got)


def cabin(P, flip):
    """The cabin, in linear light, cropped to the doorway, graded and a touch out of focus."""
    im = Image.open(os.path.join(HERE, 'cabin.webp')).convert('RGB')
    w, h = im.size
    cw = w / P.get('plate_zoom', 1.0)
    ch = cw * H / W
    cx, cy = w / 2, h * P.get('plate_cy', 0.5)
    p = lin(np.asarray(im.resize((W, H), Image.LANCZOS, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)), np.float32) / 255)
    p = p * P.get('plate_gain', 0.7) * np.array(P.get('plate_tint', [1.0, 0.93, 0.84]), np.float32)
    p = np.stack([gaussian_filter(p[..., c], P.get('plate_blur', 1.4)) for c in range(3)], -1)
    return p[:, ::-1].copy() if flip else p


def place(a, P, fill=0.0):
    """A film-sized array onto the doorway: scaled to `s` of its height, its foot on the doorway's foot."""
    th = int(round(P['s'] * H)); tw = int(round(FW * th / FH))
    chans = [a] if a.ndim == 2 else [a[..., c] for c in range(a.shape[2])]
    r = [np.asarray(Image.fromarray(c.astype(np.float32), mode='F').resize((tw, th), Image.BILINEAR)) for c in chans]
    r = r[0] if a.ndim == 2 else np.stack(r, -1)
    out = np.full((H, W) + a.shape[2:], fill, np.float32)
    x0 = int(round(W / 2 - tw / 2 + P.get('ox', 0) * W)); y0 = int(round(H - th + P.get('oy', 0) * H))
    sx, sy, dx, dy = max(0, -x0), max(0, -y0), max(0, x0), max(0, y0)
    ww, hh = min(tw - sx, W - dx), min(th - sy, H - dy)
    if ww > 0 and hh > 0:
        out[dy:dy + hh, dx:dx + ww] = r[sy:sy + hh, sx:sx + ww]
    return out


def window(P):
    """A soft edge to her film's frame, its sides and top (never its foot, which is the doorway's)."""
    y, x = np.mgrid[0:FH, 0:FW].astype(np.float32)
    e = P.get('edge', 0.08) * FW
    return smooth(0, e, x) * smooth(0, e, FW - 1 - x) * smooth(0, P.get('edge_top', 0.06) * FH, y)


def blur_small(a, sigma, f):
    """A wide blur, worked at 1/f of the size."""
    s = a[::f, ::f]
    b = gaussian_filter(s, sigma / f) if s.ndim == 2 else np.stack([gaussian_filter(s[..., c], sigma / f) for c in range(s.shape[2])], -1)
    r = zoom(b, (a.shape[0] / b.shape[0], a.shape[1] / b.shape[1]) + ((1,) if b.ndim == 3 else ()), order=1)
    return r[:a.shape[0], :a.shape[1]]


def lift(name, P, flip):
    films = frames_of(os.path.join(MEDIA, f'{name}-loop.mp4'))
    mat = matte(name, films).astype(np.float32)
    assert len(mat) == len(films)
    # where the model took her black for more of her than she is (the singer: the black under her hands, down to the
    # microphone's stand, read as her body, a slab with the stand for its edge): cut away, softly; her lit pixels
    # there (the stand's light) still come back through her film's own key
    if P.get('cuts'):
        from PIL import ImageDraw
        cut = Image.new('L', (FW, FH), 0)
        for poly in P['cuts']:
            ImageDraw.Draw(cut).polygon([(x * FW, y * FH) for x, y in poly], fill=255)
        mat = mat * (1 - gaussian_filter(np.asarray(cut, np.float32) / 255, P.get('cut_soft', 6)))[None]
    mat = 0.25 * np.roll(mat, 1, 0) + 0.5 * mat + 0.25 * np.roll(mat, -1, 0)
    plate = cabin(P, flip)
    wrapc = np.stack([gaussian_filter(plate[..., c], 10) for c in range(3)], -1)
    win = window(P)
    # where she goes in the loop (and the hand-drawn ellipses), for the cabin to fall dark behind
    y, x = np.mgrid[0:FH, 0:FW].astype(np.float32)
    acc = mat.max(0) / 255
    for cx, cy, rx, ry in P.get('holds', []):
        acc = np.maximum(acc, np.clip(1.6 - ((x / FW - cx) / rx) ** 2 - ((y / FH - cy) / ry) ** 2, 0, 1))
    hold = gaussian_filter(place(gaussian_filter(acc, 8) * win, P), P.get('hold_blur', 24))
    tint = np.array(P.get('spill_tint', [1.0, 0.5, 0.42]), np.float32)

    def frame(i):
        F = lin(films[i].astype(np.float32) / 255)
        Y = 0.2126 * F[..., 0] + 0.7152 * F[..., 1] + 0.0722 * F[..., 2]
        key = smooth(P.get('key_lo', 0.004), P.get('key_hi', 0.05), gaussian_filter(Y, 1.2))
        A = place(np.clip(np.maximum(mat[i] / 255, key), 0, 1) * win, P)
        Fc = place(F * win[..., None], P)
        sh = blur_small(maximum_filter(A, size=9), P.get('shadow_blur', 18), 2)
        sh = nd_shift(sh, (P.get('shadow_dy', -0.01) * H, P.get('shadow_dx', 0.025) * W), order=1, mode='constant')
        dark = 1 - (1 - P.get('shadow', 0.85) * sh) * (1 - P.get('hold', 0.92) * hold)
        base = plate * (1 - np.clip(dark, 0, 1))[..., None] + blur_small(Fc, P.get('spill_blur', 40), 4) * tint * P.get('spill', 0.7)
        o = Fc + base * (1 - A)[..., None]
        edge = np.abs(gaussian_filter(A, 3) - A)
        o = o + wrapc * (edge * P.get('wrap', 0.3) * A)[..., None]
        return (srgb(o) * 255 + 0.5).astype(np.uint8)

    base = os.path.join(MEDIA, name.replace('artist-', 'lift-'))
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-',
                            '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(P.get('crf', 23)), '-profile:v', 'high', '-pix_fmt', 'yuv420p',
                            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-color_range', 'tv',
                            '-movflags', '+faststart', '-an', f'{base}-loop.mp4'], stdin=subprocess.PIPE)
    for i in range(len(films)):
        fr = frame(i)
        if i == 0:
            Image.fromarray(fr).save(f'{base}.webp', quality=82, method=6)
        enc.stdin.write(fr.tobytes())
    enc.stdin.close(); enc.wait()
    print(f'{base}.webp, {base}-loop.mp4')


if __name__ == '__main__':
    acts = json.load(open(os.path.join(HERE, 'acts.json')))
    for name in sys.argv[1:] or ORDER:
        lift(name, {**acts['_all'], **acts[name]}, ORDER.index(name) % 2 == 1)
