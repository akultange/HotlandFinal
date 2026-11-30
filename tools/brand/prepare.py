# The club's brandbook (HotLand.pdf and its files, 2026-11-30) made into the site's own files.
#   python3 tools/brand/prepare.py <folder with the brandbook's files>
# The folder holds what the club sent: HotLand.pdf (the fifteen slides), Logo/ (SVG, PNG, JPG), 00/ (the objects:
# lighter, badge, cloakroom tag, brooch, stamp, envelope, business card, the concrete) and Номерок/ (the tag's print
# file). The slides' own pictures (the interior, the cocktails, the apron, the table) are taken out of the PDF at the
# size they were placed in it. Writes:
#   public/fonts/tenor-sans-*.woff2   (from @fontsource/tenor-sans: the brandbook's face, Tenor Sans, OFL)
#   public/img/brand/                 the concrete (dark, and light for the light variants), the logos, the lily
#   public/media/brand-*.webp         the objects and the interior: originals, the build makes the smaller copies
import hashlib, io, json, os, re, shutil, subprocess, sys
from PIL import Image, ImageEnhance, ImageOps

SRC = sys.argv[1] if len(sys.argv) > 1 else '../brandbook'
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
pub = lambda *p: os.path.join(ROOT, 'public', *p)
os.makedirs(pub('img', 'brand'), exist_ok=True)

def webp(im, out, q=84, longest=None):
    im = im.convert('RGB')
    if longest and max(im.size) > longest:
        k = longest / max(im.size)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(out, 'WEBP', quality=q, method=6)
    print(os.path.relpath(out, ROOT), im.size, os.path.getsize(out) // 1024, 'KB')

# ---- the face: Tenor Sans, the brandbook's one face, for headings (in capitals) and for text
fonts = {}
fs = os.path.join(ROOT, 'node_modules', '@fontsource', 'tenor-sans', 'files')
if not os.path.isdir(fs):
    fs = '/tmp/fontget/node_modules/@fontsource/tenor-sans/files'
for f in os.listdir(pub('fonts')):
    if f.startswith('tenor-sans-'): os.remove(pub('fonts', f))
for sub, name in [('cyrillic', 'cyr'), ('latin', 'lat'), ('latin-ext', 'latx')]:
    data = open(os.path.join(fs, f'tenor-sans-{sub}-400-normal.woff2'), 'rb').read()
    fn = f'tenor-sans-{name}.{hashlib.sha1(data).hexdigest()[:8]}.woff2'
    open(pub('fonts', fn), 'wb').write(data)
    fonts[f'tenor-sans-{name}'] = f'/fonts/{fn}'
json.dump(fonts, open(os.path.join(ROOT, 'src', 'data', 'fonts.json'), 'w'), indent=2)
print('fonts', fonts)

# ---- the concrete: the slides' own ground, and the light concrete of the light variants (the same stone, lifted
# and evened, as the slides' right halves show it)
bg = Image.open(os.path.join(SRC, 'zips', '00', 'BG.jpg'))
webp(bg, pub('img', 'brand', 'concrete.webp'), q=74)
webp(bg, pub('img', 'brand', 'concrete-m.webp'), q=72, longest=1100)
g = ImageOps.grayscale(bg)
g = ImageOps.autocontrast(g, cutoff=1)
light = g.point(lambda v: int(118 + v * 0.42))           # mid grey, the grain kept
webp(light, pub('img', 'brand', 'concrete-light.webp'), q=74)

# ---- the logos and the marks, as the club drew them
L = os.path.join(SRC, 'zips', 'Logo', 'SVG')
for src, dst in [('01_Logo Dark.svg', 'hotland.svg'), ('01_Logo Dark_01.svg', 'hotland-steel.svg'), ('01_Logo Light.svg', 'hotland-light.svg'),
                 ('Flower Light.svg', 'lily.svg'), ('Flower Glow.svg', 'lily-glow.svg'), ('Flower Dark.svg', 'lily-dark.svg'),
                 ('Sign Glow.svg', 'sign-glow.svg'), ('Sign Light.svg', 'sign-light.svg'), ('Sign Bordo.svg', 'sign-bordo.svg')]:
    shutil.copy(os.path.join(L, src), pub('img', 'brand', dst))
print('logos copied')

# ---- the objects and the rooms
O = os.path.join(SRC, 'zips', '00')
X = os.path.join(SRC, 'extracted')
pick = lambda pat: os.path.join(X, next(f for f in os.listdir(X) if re.match(pat, f)))
objects = {
    'brand-tag': os.path.join(O, 'Номерок.jpg'),
    'brand-stamp': os.path.join(O, 'Штамп.jpg'),
    'brand-envelope': os.path.join(O, 'Конверт.jpg'),
    'brand-card': os.path.join(O, 'Визитка.jpg'),
    'brand-badge': os.path.join(O, 'Значок.jpg'),
    'brand-brooch': os.path.join(O, 'Брошь.jpg'),
    'brand-lighter': os.path.join(O, 'Зажигалка.jpg'),
    'brand-whisky': pick(r'p12-x40'),
    'brand-cocktail': pick(r'p12-x41'),
    'brand-apron': pick(r'p13-x43'),
    'brand-table': pick(r'p13-x44'),
    'brand-entrance': pick(r'p09-x35'),
    'brand-reception': pick(r'p09-x36'),
}
for name, path in objects.items():
    webp(Image.open(path), pub('media', f'{name}.webp'), q=84, longest=2000)
# the cover, for link previews and the poster of the first screen
webp(Image.open(os.path.join(SRC, 'zips', 'Logo', 'JPG', 'HotLand_01.jpg')), pub('img', 'brand', 'cover.webp'), q=82, longest=2400)
