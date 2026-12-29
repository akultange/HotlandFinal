"""The site's typeface, cut to what the site uses. One family, TikTok Sans (SIL Open Font License), in two cuts: the heavy narrow
one for what is said large, the plain one for what is read.

    npm pack @fontsource-variable/tiktok-sans && tar xzf fontsource-variable-tiktok-sans-*.tgz
    python3 tools/type/cut.py package/files

Writes public/fonts, src/data/fonts.json (their addresses) and src/data/letters.json (how far each heavy letter advances, in em).
Needs fonttools and brotli."""

import hashlib
import json
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
FONTS, SOURCE = ROOT / "public/fonts", Path(sys.argv[1])
ALPHABETS = {
    "cyr": ("cyrillic", "0301,0400-045F,0490-0491,2116"),
    "lat": ("latin", "0020-007E,00A0-00FF,2009-200B,2010-2014,2018-201E,2022,2026,202F,2039-203A,20AC,20BD,2212"),
}
CUTS = {
    "display": {"wdth": 75, "wght": 900, "opsz": 36, "slnt": 0},
    "text": {"wdth": 88, "wght": (400, 500, 700), "opsz": 16, "slnt": 0},
}

addresses, letters = {}, {}
for old in FONTS.glob("hotland-*.woff2"):
    old.unlink()
for cut, place in CUTS.items():
    for name, (file, signs) in ALPHABETS.items():
        font = instancer.instantiateVariableFont(TTFont(SOURCE / f"tiktok-sans-{file}-standard-normal.woff2"), place)
        # a hyphen that never breaks is drawn as a hyphen
        for table in font["cmap"].tables:
            if 0x2D in table.cmap:
                table.cmap.setdefault(0x2011, table.cmap[0x2D])
        if "gvar" in font:
            for glyph in font.getGlyphOrder():
                font["gvar"].variations.setdefault(glyph, [])
        how = subset.Options()
        how.layout_features = ["kern", "ccmp", "locl", "pnum", "tnum", "mark", "mkmk"]
        how.flavor, how.hinting, how.name_IDs = "woff2", False, [0, 1, 2, 13, 14]
        cutter = subset.Subsetter(how)
        cutter.populate(unicodes=subset.parse_unicodes(signs))
        cutter.subset(font)
        if cut == "display":
            letters |= {chr(k): font["hmtx"][v][0] / 1000 for k, v in font.getBestCmap().items()}
        font.flavor = "woff2"
        out = FONTS / "cut.woff2"
        font.save(out)
        out = out.rename(FONTS / f"hotland-{cut}-{name}.{hashlib.sha256(out.read_bytes()).hexdigest()[:8]}.woff2")
        addresses[f"{cut}-{name}"] = f"/fonts/{out.name}"

for file, what in (("fonts", addresses), ("letters", letters)):
    (ROOT / f"src/data/{file}.json").write_text(json.dumps(what, ensure_ascii=False, indent=2) + "\n")
print(*addresses.values(), sep="\n")
