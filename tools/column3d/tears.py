# Copies the six tears of the site's prints (styles/cut.css, --tear-N and --tear-N-in) into src/column3d/tears.js,
# so the column's prints are torn exactly as every print on the site.   python3 tools/column3d/tears.py
import re, urllib.parse, json
css = open('src/styles/cut.css').read()
tears = {}
for m in re.finditer(r"--tear-(\d)(-in)?:\s*url\(\"data:image/svg\+xml,([^\"]+)\"\)", css):
    d = re.search(r"d='([^']+)'", urllib.parse.unquote(m.group(3))).group(1)
    tears.setdefault(int(m.group(1)), {})['in' if m.group(2) else 'out'] = d
head = ["// The six tears the site's prints are torn along (styles/cut.css, drawn by tools/cut/tear.mjs), as path data in",
        "// a 1000 x 1000 box stretched over the print: the paper ends at `out`, the printed picture at `in`, and the paper's",
        "// white fibre shows between. Copied from cut.css by tools/column3d/tears.py; run it again if the tears change."]
open('src/column3d/tears.js', 'w').write("\n".join(head + ["export const TEARS = " + json.dumps([tears[k] for k in sorted(tears)], indent=0) + ";", ""]))
print(len(tears), 'tears')
