#!/usr/bin/env python3
"""Keep a drawing's lines inside its frame.

The rooms are drawn in perspective (party.py), and a line that runs past the camera comes out with an end far off
the sheet: the bar's edge in the bachelor party's room started 15,000 units to the left of a sheet 960 wide. The
sheet's frame hides it, so nothing showed; but a browser lays out the whole line, and on a phone the page then carried
a layer for it 17,000 px wide (2026-12-09, looking into Safari reloading the home page on a hard flick).

This cuts every line of an SVG at its frame (the viewBox and a margin, so a round line end never shows at the
cut). What lies inside is left exactly as it was written; a line is rewritten only if some of it lies outside.

Filled shapes with straight sides are cut too (the bachelor room's mirror, shelves and bottles ran on to the same
far left: with them the drawing was 15,159 units wide and 3,476 tall on a sheet of 960 by 540, and on an iPhone the
page was killed as the parties came on screen, 2026-12-09). A shape's light is a gradient laid across the shape's
own box, and a cut changes the box: so a cut shape gets a gradient of its own, the same one pinned to the box the
shape had before the cut, and it looks as it did. A shape wholly outside the frame is left out.

    python3 tools/lineart/clip.py public/media/party-line-*.svg      (rewrites the files in place)

party.py runs it on everything it writes.
"""
import re
import sys

PAD = 48.0
EPS = 0.06
TOKEN = re.compile(r'([MLlHhVvZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)')
OTHER = re.compile(r'[ACQSTacqstm]')


def fmt(v):
    s = f'{v:.1f}'
    if s.endswith('.0'):
        s = s[:-2]
    if s == '-0':
        s = '0'
    return s


def subpaths(d):
    """The path as [(points, closed)], in absolute coordinates. None if it uses a command this does not read."""
    if OTHER.search(d):
        return None
    out, pts, x, y, sx, sy, cmd, nums = [], [], 0.0, 0.0, 0.0, 0.0, None, []

    def flush(closed=False):
        nonlocal pts
        if len(pts) > 1 or (pts and closed):
            out.append((pts, closed))
        pts = []

    def take():
        nonlocal x, y, sx, sy, cmd, nums
        need = {'M': 2, 'L': 2, 'l': 2, 'H': 1, 'h': 1, 'V': 1, 'v': 1}.get(cmd, 0)
        while need and len(nums) >= need:
            a = nums[:need]
            nums = nums[need:]
            if cmd == 'M':
                flush()
                x, y = a
                sx, sy = x, y
                pts.append((x, y))
                cmd = 'L'          # further pairs after a moveto are lines
                continue
            if cmd == 'L':
                x, y = a
            elif cmd == 'l':
                x, y = x + a[0], y + a[1]
            elif cmd == 'H':
                x = a[0]
            elif cmd == 'h':
                x += a[0]
            elif cmd == 'V':
                y = a[0]
            elif cmd == 'v':
                y += a[0]
            if not pts:
                pts.append((sx, sy))
            pts.append((x, y))

    for m in TOKEN.finditer(d):
        if m.group(1):
            take()
            c = m.group(1)
            if c in 'Zz':
                flush(closed=True)
                x, y = sx, sy
                cmd = None
            else:
                cmd = c
                nums = []
        else:
            nums.append(float(m.group(2)))
            take()
    take()
    flush()
    return out


def seg(p, q, box):
    """A segment cut to the box (Liang-Barsky), or None if it lies outside."""
    x0, y0, x1, y1 = box
    dx, dy = q[0] - p[0], q[1] - p[1]
    t0, t1 = 0.0, 1.0
    for pp, qq in ((-dx, p[0] - x0), (dx, x1 - p[0]), (-dy, p[1] - y0), (dy, y1 - p[1])):
        if pp == 0:
            if qq < 0:
                return None
            continue
        t = qq / pp
        if pp < 0:
            if t > t1:
                return None
            t0 = max(t0, t)
        else:
            if t < t0:
                return None
            t1 = min(t1, t)
    return (p[0] + t0 * dx, p[1] + t0 * dy), (p[0] + t1 * dx, p[1] + t1 * dy)


def poly(pts, box):
    """A closed shape cut to the box (Sutherland-Hodgman)."""
    x0, y0, x1, y1 = box
    edges = (
        (lambda p: p[0] >= x0, lambda a, b: (x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0]))),
        (lambda p: p[0] <= x1, lambda a, b: (x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0]))),
        (lambda p: p[1] >= y0, lambda a, b: (a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0)),
        (lambda p: p[1] <= y1, lambda a, b: (a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1)),
    )
    out = list(pts)
    for inside, cut in edges:
        src, out = out, []
        if not src:
            break
        a = src[-1]
        for b in src:
            if inside(b):
                if not inside(a):
                    out.append(cut(a, b))
                out.append(b)
            elif inside(a):
                out.append(cut(a, b))
            a = b
    return out


def write(pts, closed=False):
    """Points as path data: a moveto, then relative lines between the rounded points (so rounding never adds up)."""
    r = [(round(x, 1), round(y, 1)) for x, y in pts]
    out = [f'M{fmt(r[0][0])} {fmt(r[0][1])}']
    for a, b in zip(r, r[1:]):
        dx, dy = fmt(b[0] - a[0]), fmt(b[1] - a[1])
        out.append('l' + dx + (dy if dy.startswith('-') else ' ' + dy))
    return ''.join(out) + ('Z' if closed else '')


def clip_d(d, box):
    """The path's data cut to the box. Each stretch (from one M to the next) that lies inside is kept as written;
    the same string comes back if all of it is inside, or if it can't be read."""
    if OTHER.search(d) or not d.lstrip().startswith('M'):
        return d
    x0, y0, x1, y1 = box
    inside = lambda pts: all(x0 - EPS <= x <= x1 + EPS and y0 - EPS <= y <= y1 + EPS for x, y in pts)
    parts, changed = [], False
    for piece in re.findall(r'M[^M]*', d):
        subs = subpaths(piece)
        if subs is None:
            return d
        # (a closed shape is a filled one, and its light is laid across its own box: cut, the box and so the light
        # would change. Filled shapes are few and are left as they are.)
        if all(inside(pts) for pts, _ in subs) or any(closed for _, closed in subs):
            parts.append(piece)
            continue
        changed = True
        for pts, closed in subs:
            if inside(pts):
                parts.append(write(pts, closed))
                continue
            if closed:
                cut = poly(pts, box)
                if len(cut) >= 3:
                    parts.append(write(cut, True))
                continue
            run = []
            for a, b in zip(pts, pts[1:]):
                s = seg(a, b, box)
                if s is None:
                    if len(run) > 1:
                        parts.append(write(run))
                    run = []
                    continue
                p, q = s
                if run and abs(run[-1][0] - p[0]) < 1e-6 and abs(run[-1][1] - p[1]) < 1e-6:
                    run.append(q)
                else:
                    if len(run) > 1:
                        parts.append(write(run))
                    run = [p, q]
            if len(run) > 1:
                parts.append(write(run))
    if not changed:
        return d
    # (a path with nothing left inside keeps a point, so anything that refers to it still finds a path)
    return ''.join(parts) or f'M{fmt(x0)} {fmt(y0)}'


GRADIENT = re.compile(r'<(linearGradient|radialGradient)\b([^>]*)>')
ATTR = re.compile(r'([\w:-]+)="([^"]*)"')


def num(v):
    s = f'{v:.4f}'.rstrip('0').rstrip('.')
    return '0' if s in ('', '-0') else s


def part(v, default):
    """A gradient's coordinate as a part of the box: .5 or 50%."""
    if v is None:
        return default
    v = v.strip()
    return float(v[:-1]) / 100 if v.endswith('%') else float(v)


def shapes(text, box):
    """Filled shapes with straight sides, cut to the box; each cut shape's gradient pinned to the box it had."""
    grads = {}
    for g in GRADIENT.finditer(text):
        a = dict(ATTR.findall(g.group(2)))
        if 'id' in a:
            grads[a['id']] = (g.group(1), a)

    def resolved(gid):
        """A gradient's own attributes, with those it takes from the one it refers to."""
        kind, a = grads[gid]
        seen, out = {gid}, dict(a)
        ref = a.get('href') or a.get('xlink:href')
        while ref and ref[1:] in grads and ref[1:] not in seen:
            seen.add(ref[1:])
            for k, v in grads[ref[1:]][1].items():
                out.setdefault(k, v)
            ref = grads[ref[1:]][1].get('href') or grads[ref[1:]][1].get('xlink:href')
        return kind, out

    x0, y0, x1, y1 = box
    made, count = [], [0]

    def own(gid, bx, by, bw, bh):
        kind, a = resolved(gid)
        if a.get('gradientUnits', 'objectBoundingBox') != 'objectBoundingBox':
            return None
        count[0] += 1
        new = f'{gid}-k{count[0]}'
        at = (('x1', 0), ('y1', 0), ('x2', 1), ('y2', 0)) if kind == 'linearGradient' else (('cx', .5), ('cy', .5), ('r', .5))
        coords = ''.join(f' {k}="{num(part(a.get(k), d))}"' for k, d in at)
        if kind == 'radialGradient':
            coords += ''.join(f' {k}="{num(part(a[k], 0))}"' for k in ('fx', 'fy', 'fr') if k in a)
        turn = f'matrix({num(bw)} 0 0 {num(bh)} {num(bx)} {num(by)})' + (' ' + a['gradientTransform'] if a.get('gradientTransform') else '')
        made.append(f'<{kind} id="{new}" href="#{gid}" gradientUnits="userSpaceOnUse"{coords} gradientTransform="{turn}"/>')
        return new

    def one(m):
        tag = m.group(0)
        d = re.search(r'\sd="([^"]+)"', tag)
        if not d or OTHER.search(d.group(1)) or re.search(r'\s(?:mask|clip-path)=', tag):
            return tag
        subs = subpaths(d.group(1))
        if not subs or not all(closed for _, closed in subs):
            return tag
        pts = [p for sub, _ in subs for p in sub]
        # (a hair's allowance: a point written at the frame's edge reads back a rounding error outside it)
        if all(x0 - EPS <= x <= x1 + EPS and y0 - EPS <= y <= y1 + EPS for x, y in pts):
            return tag
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        bx, by, bw, bh = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
        cut = [c for c in (poly(sub, box) for sub, _ in subs) if len(c) >= 3]
        if not cut:
            return ''
        tag = tag[:d.start(1)] + ''.join(write(c, True) for c in cut) + tag[d.end(1):]
        fill = re.search(r'fill[=:]\s*"?url\(#([^)]+)\)', tag)
        if fill and fill.group(1) in grads and bw > 0 and bh > 0:
            new = own(fill.group(1), bx, by, bw, bh)
            if new:
                tag = tag[:fill.start(1)] + new + tag[fill.end(1):]
        return tag

    text = re.sub(r'<path\b[^>]*?/>', one, text)
    if made:
        text = text.replace('</defs>', ''.join(made) + '</defs>', 1)
    return text


def clip_svg(text, pad=PAD):
    """An SVG's text with every path cut to its viewBox and a margin."""
    m = re.search(r'viewBox="\s*(-?[\d.]+)[ ,]+(-?[\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)\s*"', text)
    if not m:
        return text
    vx, vy, vw, vh = (float(g) for g in m.groups())
    box = (vx - pad, vy - pad, vx + vw + pad, vy + vh + pad)
    text = shapes(text, box)
    return re.sub(r'(<path\b[^>]*?\sd=")([^"]+)(")', lambda p: p.group(1) + clip_d(p.group(2), box) + p.group(3), text)


if __name__ == '__main__':
    for name in sys.argv[1:]:
        with open(name, encoding='utf8') as f:
            before = f.read()
        after = clip_svg(before)
        if after != before:
            with open(name, 'w', encoding='utf8') as f:
                f.write(after)
        print(f'{name}: {len(before)} -> {len(after)} bytes' + ('' if after != before else ' (all inside already)'))
