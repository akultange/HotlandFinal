# The brandbook's logo (HotLand.pdf, 2026-11-30): the club's own «01_Logo Dark.svg» from its Logo/SVG folder, the
# logo as the brandbook shows it on every slide: HOTLAND in the brand's steel over a graphite shadow, and at the L the
# glowing sign, drawn between the two. Written as parts the site can set straight into a page (Logo.astro, tone
# "steel"), the same way tools/logo/art.py writes the earlier files:
#
#   python3 -I tools/logo/steel.py <the brandbook's Logo/SVG folder> [src/data/art-steel.ts]
#
# Nothing is redrawn. The file was exported with one decimal place, as the earlier light logo was, and has the same
# two faults, mended the same way (tools/logo/art.py says how they were found):
#   - the needle's gradient has two stops rounded onto one place (a hard step 60% of the way down): the sign (aura,
#     contour, core) is taken from the club's Sign Glow.svg, written with two decimals, scaled and set where this
#     file has it. Scale and place are fitted on the five ellipses of the glow, which both files draw;
#   - the reflection on the letters lost its white-hot middle (its second stop rounded onto its first): set back
#     to .07, as the club's PNG shows it.
# The file's own parts, in its own order: the graphite shadow of the letters, the sign, the steel faces of the
# letters (each a gradient clipped to its letter, with a hairline), the sign's reflection on them.
import re, sys, os, json
import xml.etree.ElementTree as ET

if len(sys.argv) < 2: raise SystemExit('usage: python3 -I tools/logo/steel.py <Logo/SVG folder> [out.ts]')
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../../src/data/art-steel.ts')
SVG = '{http://www.w3.org/2000/svg}'

def read(name, prefix):
    text = open(os.path.join(SRC, name), encoding='utf-8').read()
    if '<!DOCTYPE' in text or '<!ENTITY' in text: raise SystemExit(name + ': a document type or an entity, not read')
    root = ET.fromstring(text)
    box = [float(v) for v in root.get('viewBox').split()]
    css = {}
    st = root.find(f'.//{SVG}style')
    for sel, body in re.findall(r'([^{}]+)\{([^}]*)\}', st.text if st is not None else ''):
        decl = dict((k.strip(), v.strip()) for k, v in (d.split(':', 1) for d in body.split(';') if ':' in d))
        for s in sel.split(','):
            css.setdefault(s.strip().lstrip('.'), {}).update(decl)
    ids = {}
    for el in root.iter():
        i = el.get('id')
        if i and el.tag in (SVG + 'linearGradient', SVG + 'radialGradient', SVG + 'clipPath'):
            ids[i] = f'{prefix}{len(ids) + 1}'
    def url(v): return re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{ids.get(m.group(1), m.group(1))})', v)
    def write(el):
        a = {}
        for k, v in el.attrib.items():
            if k.startswith('data-') or k in ('class', 'id'): continue
            a[k] = v
        for c in (el.get('class') or '').split():
            for k, v in css.get(c, {}).items():
                if k in ('isolation', 'mix-blend-mode'): continue  # (the art's root is isolated; the glow has nothing under it)
                a[k] = v
        if el.get('id') in ids: a['id'] = ids[el.get('id')]
        for k in list(a): a[k] = url(a[k])
        if 'opacity' in a and float(a['opacity']) == 1: del a['opacity']
        if a.get('opacity') == '0': return ''
        tag = el.tag.replace(SVG, '')
        s = '<' + tag + ''.join(f' {k}="{v}"' for k, v in a.items())
        kids = ''.join(write(c) for c in el)
        return s + ('>' + kids + f'</{tag}>' if kids else '/>')
    defmap = {ids[el.get('id')]: write(el) for el in root.iter() if el.tag in (SVG + 'linearGradient', SVG + 'radialGradient', SVG + 'clipPath') and el.get('id') in ids}
    return root, box, write, ids, defmap

def find(root, gid):
    for g in root.iter(SVG + 'g'):
        if g.get('id') == gid: return g
    raise SystemExit(f'no group {gid}')

def used(defmap, *markup):
    need, seen = set(re.findall(r'url\(#([^)]+)\)', ''.join(markup))), set()
    while need - seen:
        i = (need - seen).pop(); seen.add(i)
        need |= set(re.findall(r'url\(#([^)]+)\)', defmap.get(i, '')))
    return ''.join(v for k, v in defmap.items() if k in seen)

# ---- the sign, written with two decimals
sroot, sbox, swrite, sids, sdef = read('Sign Glow.svg', 'hy')
sign = {k: ''.join(swrite(c) for c in find(sroot, g)) for k, g in (('aura', 'glow-screen'), ('sign', 'approved-sign'), ('core', 'light-core'))}
sell = [[float(e.get(a)) for a in ('cx', 'cy', 'rx', 'ry')] for e in find(sroot, 'glow-screen').iter(SVG + 'ellipse')]

# ---- the logo
root, box, write, ids, defmap = read('01_Logo Dark.svg', 'hx')
glow = find(root, 'glow-screen')
lell = [[float(e.get(a)) for a in ('cx', 'cy', 'rx', 'ry')] for e in glow.iter(SVG + 'ellipse')]
if len(lell) != len(sell): raise SystemExit('the two glows are not the same drawing')
num = sum(a[2] * b[2] + a[3] * b[3] for a, b in zip(sell, lell)); den = sum(a[2] ** 2 + a[3] ** 2 for a in sell)
k = num / den
dx = sum(b[0] - k * a[0] for a, b in zip(sell, lell)) / len(sell)
dy = sum(b[1] - k * a[1] for a, b in zip(sell, lell)) / len(sell)
err = max(max(abs(k * a[0] + dx - b[0]), abs(k * a[1] + dy - b[1]), abs(k * a[2] - b[2]), abs(k * a[3] - b[3])) for a, b in zip(sell, lell))
if err > .25: raise SystemExit(f'the sign does not sit where the logo has it (off by {err:.2f})')
print(f'sign: scale {k:.5f}, moved {dx:.2f} {dy:.2f} (largest difference {err:.2f}, the file\'s rounding)')
# the four parts: the parent of the sign's group holds them in order
parent = next(p for p in root.iter(SVG + 'g') if glow in list(p))
outer = next(p for p in root.iter(SVG + 'g') if parent in list(p))
parts = list(outer)
i = parts.index(parent)
under, faces, heat = parts[i - 1], parts[i + 1], parts[i + 2]
if len(list(under)) != 7 or len(list(faces)) != 14: raise SystemExit('the letters are not as expected')
reflect = write(heat)
for r in set(re.findall(r'url\(#([^)]+)\)', reflect)):
    fixed, n = re.subn(r'(<stop offset="0" stop-color="#fff1d5"/><stop offset=)"0"( stop-color="#ffbb90"/>)', r'\1".07"\2', defmap[r])
    if n: defmap[r] = fixed
place = lambda m: f'<g transform="matrix({k:.5f} 0 0 {k:.5f} {dx:.3f} {dy:.3f})">{m}</g>'
letters_under = ''.join(write(c) for c in under)
letters = ''.join(write(c) for c in faces)
out = {
    'box': box,
    'defs': used(defmap, letters_under, letters, reflect) + used(sdef, *sign.values()),
    'under': letters_under,
    'aura': place(sign['aura']), 'sign': place(sign['sign']), 'core': place(sign['core']),
    'letters': letters, 'reflect': reflect, 'clip': '',
    # where things stand, in the file's own units (measured from the letters' clip paths): the capitals' top and
    # foot, the left edge of the L's stem
    'top': 185.5, 'foot': 219.6, 'stem': 252.2,
}
ts = ['// The brandbook\'s logo as inline SVG markup: written by tools/logo/steel.py from the club\'s «01_Logo Dark.svg»',
      '// (HotLand.pdf, 2026-11-30). Not edited by hand: run the tool again if the club sends new files. Parts in the file\'s',
      '// own units; `defs` holds the gradients and clips they point to (ids hx…, hy…), set into a page once.',
      '/* eslint-disable */',
      f'export const logoSteel = {json.dumps(out, ensure_ascii=False)} as const;']
open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(ts) + '\n')
print('written', OUT, {kk: (len(vv) if isinstance(vv, str) else vv) for kk, vv in out.items()})
