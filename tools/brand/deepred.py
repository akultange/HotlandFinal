# The deeper red (the review call of 15 December, phase 2): the club's new glow for the logo's slit (Levonika's test,
# «Glow»: HotLand_Glow.pdf), deeper and warmer than the slit's art had it, with no pink in it: a white-hot middle, its
# edge about #e50e07, the light round it #cc130c to #960c08 to #5c0804 into the stone. The slit's own drawings
# (the needle, data/art.ts signGlow and its copies) keep their shape and their light; only their reds turn: to the
# glow's hue (3°, as the club's lily glow already is), richer where they were pale or pink, a step deeper in the aura.
# The white-hot middle stays as it was. Run once; it rewrites the files in place.
import colorsys, re, sys

def turn(hexs):
    r, g, b = (int(hexs[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    hd = h * 360
    if s < 0.08 or (20 < hd < 330): return hexs            # not a red
    if v > 0.9 and s < 0.45: return hexs                   # the white-hot middle
    s2 = s + (1 - s) * 0.5 if s < 0.9 else s
    v2 = v * (0.92 if v > 0.5 else 0.85)
    r2, g2, b2 = colorsys.hsv_to_rgb(3 / 360, s2, v2)
    return '%02x%02x%02x' % tuple(round(c * 255) for c in (r2, g2, b2))

def turn_text(t):
    return re.sub(r'(#|%23)([0-9a-fA-F]{6})\b', lambda m: m.group(1) + turn(m.group(2).lower()), t)

if __name__ == '__main__':
    for f in sys.argv[1:]:
        s = open(f).read()
        if f.endswith('global.css'):
            # only the needle's two drawings in the stylesheet
            def sub(m): return turn_text(m.group(0))
            s2 = re.sub(r"--needle(-h)?: url\(\"data:image/svg\+xml,[^\"]+\"\);", sub, s)
        elif f.split('/')[-1] == 'art.ts':
            # only the slit (signGlow), not the logos or the lily (already the warm red)
            i = s.index('export const signGlow'); j = s.index('\n', i)
            s2 = s[:i] + turn_text(s[i:j]) + s[j:]
        else:
            s2 = turn_text(s)
        n = sum(1 for a, b in zip(re.findall(r'(?:#|%23)[0-9a-fA-F]{6}', s), re.findall(r'(?:#|%23)[0-9a-fA-F]{6}', s2)) if a.lower() != b.lower())
        open(f, 'w').write(s2)
        print(f, 'colours turned', n)
