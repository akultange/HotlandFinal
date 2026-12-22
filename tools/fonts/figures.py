"""The digits of Tenor Sans without the font's own hints, for the club's number in the header (2026-12-22, Luka of it at
the logo's size, on Windows: "feels like 9 from bottom gets cut and 3 from top").

The font carries old hints that snap each stroke to the screen's rows. Up to 20 of the screen's own pixels Windows keeps a
thin stroke that would fall between two rows; above that it does not, so the thin foot of the 9 and the thin top of the 3
came out faint, as if cut (seen in his Chrome at 125%: 16.5px is 20.6 of its pixels). At 16px that screen draws them
whole; where the screen's scale takes the number past 20 pixels (150%, 200%), it is set in these instead, which have no
hints and are drawn as they are shaped. Same outlines, same widths (styles/nav.css, .hdr-tel).

  python3 tools/fonts/figures.py        writes public/fonts/tenor-sans-fig.<content>.woff2 and points fonts.css at it
"""
import glob, hashlib, io, json, os, re
from fontTools import subset

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FONTS, CSS = os.path.join(ROOT, 'public', 'fonts'), os.path.join(ROOT, 'src', 'styles', 'fonts.css')
src = json.load(open(os.path.join(ROOT, 'src', 'data', 'fonts.json')))['tenor-sans-lat']
o = subset.Options(hinting=False, layout_features=['*'], name_IDs=[1, 2], notdef_outline=True)
o.drop_tables += ['hdmx', 'VDMX']
f = subset.load_font(os.path.join(ROOT, 'public', src.lstrip('/')), o)
s = subset.Subsetter(o)
s.populate(unicodes=[0x20, 0xa0, 0x28, 0x29, 0x2b, 0x2d, 0x2010, 0x2011, 0x2013, *range(0x30, 0x3a)])
s.subset(f)
f.flavor = 'woff2'
buf = io.BytesIO(); f.save(buf); data = buf.getvalue()
for old in glob.glob(os.path.join(FONTS, 'tenor-sans-fig.*.woff2')): os.remove(old)
name = f'/fonts/tenor-sans-fig.{hashlib.md5(data).hexdigest()[:8]}.woff2'
open(os.path.join(ROOT, 'public', name.lstrip('/')), 'wb').write(data)
css = open(CSS).read()
face = f"""/* the digits alone, without the font's hints: the club's number in the header on a finely scaled screen (tools/fonts/figures.py) */
@font-face {{
  font-family: 'Tenor Figures';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('{name}') format('woff2');
  unicode-range: U+0020, U+0028-0029, U+002B, U+002D, U+0030-0039, U+00A0, U+2010-2011, U+2013;
}}
"""
css = re.sub(r"/\* the digits alone, without the font's hints.*?\n}\n", '', css, flags=re.S)
at = css.index("@font-face {\n  font-family: 'Manrope';")
open(CSS, 'w').write(css[:at] + face + css[at:])
print(name, len(data), 'bytes')
