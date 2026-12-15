"""Tenor Sans's seven without its bar (2026-12-16, Luka of the header's number: "tf is this 7"): the face draws the seven
crossed, a bar through its stem, as a hand writes it in Europe; in the club's numbers (+7 495…, 07:00, 2026) it read as
a stray mark. This redraws the glyph as the plain seven: the same top, the same stem, the bar taken out (the stem's two
edges ran straight through it, so they are simply joined). The glyph's own hinting went with its old points (the other
glyphs keep theirs). Writes the latin file anew under its new content name and points src/styles/fonts.css and
src/data/fonts.json at it.

  python3 tools/fonts/seven.py
"""
import hashlib, io, json, os, re
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FONTS, CSS, JSON = os.path.join(ROOT, 'public', 'fonts'), os.path.join(ROOT, 'src', 'styles', 'fonts.css'), os.path.join(ROOT, 'src', 'data', 'fonts.json')

refs = json.load(open(JSON))
old = refs['tenor-sans-lat']
f = TTFont(os.path.join(ROOT, 'public', old.lstrip('/')))
glyf = f['glyf']
assert not any(glyf[n].isComposite() and 'seven' in [c.glyphName for c in glyf[n].components] for n in f.getGlyphOrder()), 'a glyph is built on the seven'
pen = TTGlyphPen(f.getGlyphSet())
# the top bar, its inner corner, down the stem's left edge to its foot, and back up its right edge
for i, pt in enumerate([(501, 700), (30, 700), (30, 645), (396, 645), (135, 0), (218, 0)]):
    (pen.moveTo if i == 0 else pen.lineTo)(pt)
pen.closePath()
g = pen.glyph()
g.recalcBounds(glyf)
glyf['seven'] = g
f.flavor = 'woff2'
buf = io.BytesIO(); f.save(buf); data = buf.getvalue()
name = f'/fonts/tenor-sans-lat.{hashlib.md5(data).hexdigest()[:8]}.woff2'
open(os.path.join(ROOT, 'public', name.lstrip('/')), 'wb').write(data)
if name != old:
    os.remove(os.path.join(ROOT, 'public', old.lstrip('/')))
refs['tenor-sans-lat'] = name
json.dump(refs, open(JSON, 'w'), indent=2); open(JSON, 'a').write('\n')
css = open(CSS).read().replace(old, name)
open(CSS, 'w').write(css)
print(old, '->', name)
