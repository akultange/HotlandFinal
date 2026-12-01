"""The hookah lounge's drawing for the line-art set (src/data/lineart.ts, 'hookah'), built the way the set is: the
objects in 3D, projected through the set's one camera (a near elevation, looking down 12.5 degrees, a long lens:
parallel projection), the hidden lines removed (engine.py).

A tall hookah standing on the floor: a round glass base with its water line, a turned steel stem ringed with beads, a
wide tray, the clay bowl on top with its coals alight (the drawing's one light, amber, as the cigar's ember is), a
thread of smoke rising from them, and the hose falling from its port in a long loop to the floor, its mouthpiece
resting there. (2026-12-01: the club's rooms drawn for the lists that name them, Luka: "maybe we need the same
linear illustration as we have in a few places".)

    python3 tools/lineart/hookah.py > /tmp/hookah.ts      the entry for lineart.ts (and /tmp/hookah-preview.svg)
"""
import math
import sys

import numpy as np
import trimesh

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from engine import Camera, Line, Scene, circle3, fmt, group, outline, plen, preview_svg, smooth, ts

BOX = (480, 600)
cam = Camera(yaw=0.0, pitch=12.5, scale=0.62, cx=226.0, cy=560.0)
V = cam.view


def revolve(profile, sections=160):
    """A surface of revolution about the vertical (y) axis from a profile of (radius, height) points."""
    prof = np.asarray(profile, float)
    m = trimesh.creation.revolve(prof[:, [0, 1]], sections=sections)
    # trimesh revolves about z: turn its z into our y (and its y into -z)
    R = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]], float)
    m.apply_transform(R)
    return m


def edge_lines(mesh, w=1, min_len=4.0, smooth_it=2):
    """A solid's outline as Lines carrying the surface's normals, so the ray from each point towards the eye starts
    just clear of the surface it grazes (else the solid hides its own outline)."""
    out = []
    for c in outline(mesh, mesh.vertex_normals, V, min_len=min_len):
        if smooth_it:
            c = smooth(c, smooth_it)
        _, _, tri = mesh.nearest.on_surface(c)
        out.append(Line(c, w, mesh.face_normals[tri]))
    return out


def rings(profile, idx, w=2):
    """Lines round the solid at the given profile points (the turned work's edges and beads)."""
    out = []
    for i in idx:
        r, y = profile[i]
        c = circle3([0, y, 0], r, normal=(0, 1, 0), n=220)
        n = c - np.array([0, y, 0])
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        out.append(Line(c, w, n))
    return out


# ---------- the parts (millimetres; the floor is y = 0) ----------
# the glass base: a round belly, a short neck
BASE = [(0.0, 0.0), (58.0, 0.0), (66.0, 3.0), (84.0, 24.0), (104.0, 62.0), (112.0, 100.0), (106.0, 140.0),
        (86.0, 176.0), (56.0, 204.0), (36.0, 220.0), (31.0, 234.0), (31.0, 242.0), (0.0, 242.0)]
WATER_Y = 118.0
# the stem: a grommet, then turned steel with three beads, the port for the hose between the first two
STEM = [(0.0, 242.0), (34.0, 242.0), (34.0, 256.0), (16.0, 262.0), (14.0, 300.0), (24.0, 312.0), (24.0, 320.0),
        (13.0, 332.0), (12.0, 392.0), (20.0, 402.0), (20.0, 410.0), (12.0, 420.0), (11.0, 500.0), (22.0, 512.0),
        (22.0, 520.0), (11.0, 532.0), (10.0, 600.0), (16.0, 608.0), (16.0, 616.0), (0.0, 616.0)]
# the tray: wide and shallow, its rim turned up
TRAY = [(0.0, 616.0), (14.0, 616.0), (86.0, 622.0), (96.0, 628.0), (98.0, 633.0), (94.0, 634.0), (84.0, 628.0),
        (16.0, 624.0), (0.0, 624.0)]
# the clay bowl: a foot, then the cup flaring to its rim
BOWL = [(0.0, 624.0), (16.0, 624.0), (18.0, 640.0), (13.0, 652.0), (16.0, 664.0), (34.0, 700.0), (38.0, 712.0),
        (36.0, 714.0), (0.0, 714.0)]
TOP_Y = 714.0
PORT_Y, PORT_X = 362.0, 12.0


def hose_path():
    """From the port out to the right, falling in a long loop to the floor, its mouthpiece resting there."""
    k = np.array([
        [PORT_X, PORT_Y, 0.0], [44.0, PORT_Y + 2, 6.0], [92.0, PORT_Y - 14, 22.0], [140.0, PORT_Y - 60, 46.0],
        [170.0, PORT_Y - 140, 70.0], [176.0, PORT_Y - 230, 92.0], [160.0, PORT_Y - 300, 112.0], [118.0, PORT_Y - 338, 132.0],
        [70.0, 12.0, 150.0], [24.0, 10.0, 160.0], [-20.0, 10.0, 164.0],
    ])
    # a smooth curve through the knots (Catmull-Rom)
    pts = []
    for i in range(len(k) - 1):
        p0, p1, p2, p3 = k[max(i - 1, 0)], k[i], k[i + 1], k[min(i + 2, len(k) - 1)]
        for t in np.linspace(0, 1, 24, endpoint=False):
            t2, t3 = t * t, t * t * t
            pts.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    pts.append(k[-1])
    return np.array(pts)


def tube(path, r, sections=28):
    """A tube along a path (parallel-transport frames), closed at both ends."""
    T = np.gradient(path, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    n = np.cross(T[0], [0, 1, 0])
    if np.linalg.norm(n) < 1e-6:
        n = np.cross(T[0], [1, 0, 0])
    n /= np.linalg.norm(n)
    N = [n]
    for i in range(1, len(T)):
        v = np.cross(T[i - 1], T[i])
        s = np.linalg.norm(v)
        if s < 1e-9:
            N.append(N[-1])
            continue
        a = math.atan2(s, np.dot(T[i - 1], T[i]))
        v /= s
        nn = N[-1]
        nn = nn * math.cos(a) + np.cross(v, nn) * math.sin(a) + v * np.dot(v, nn) * (1 - math.cos(a))
        N.append(nn / np.linalg.norm(nn))
    N = np.array(N)
    B = np.cross(T, N)
    ang = np.linspace(0, 2 * math.pi, sections, endpoint=False)
    verts = (path[:, None, :] + r * (np.cos(ang)[None, :, None] * N[:, None, :] + np.sin(ang)[None, :, None] * B[:, None, :])).reshape(-1, 3)
    faces = []
    m = len(path)
    for i in range(m - 1):
        for j in range(sections):
            a, b = i * sections + j, i * sections + (j + 1) % sections
            c, d = a + sections, b + sections
            faces += [[a, c, b], [b, c, d]]
    cap0, cap1 = len(verts), len(verts) + 1
    verts = np.vstack([verts, path[0], path[-1]])
    for j in range(sections):
        faces.append([cap0, (j + 1) % sections, j])
        faces.append([cap1, (m - 1) * sections + j, (m - 1) * sections + (j + 1) % sections])
    m = trimesh.Trimesh(verts, np.array(faces), process=True)
    m.fix_normals()
    return m


def main():
    sc = Scene(cam)
    lines = []
    parts = {}
    for name, prof in (('base', BASE), ('stem', STEM), ('tray', TRAY), ('bowl', BOWL)):
        m = revolve(prof)
        parts[name] = m
        sc.solid(m)
        lines += edge_lines(m)
    # the turned work's edges and beads (detail), the base's neck and foot
    lines += rings(STEM, [2, 3, 5, 6, 9, 10, 13, 14, 16, 17], 2)
    lines += rings(BASE, [1, 10], 2)
    lines += rings(TRAY, [3, 4], 1)
    lines += rings(BOWL, [2, 3, 5], 2)
    # the bowl's rim, seen from above, and the foil on it
    rim = circle3([0, TOP_Y, 0], 37.0, n=220)
    lines.append(Line(rim, 1, np.tile([0, 1.0, 0], (len(rim), 1))))
    lines.append(Line(circle3([0, TOP_Y + .5, 0], 30.0, n=220), 3, None, hide=False))
    # the water line in the glass (seen through it: never hidden by the glass itself)
    rw = 111.0
    lines.append(Line(circle3([0, WATER_Y, 0], rw, n=260), 2, None, hide=False))
    # the glass's highlight: a long fine stroke down its left shoulder
    hl = np.array([[-90.0 + 6 * math.sin(t), 40.0 + 120 * t, 52.0] for t in np.linspace(0, 1, 40)])
    lines.append(Line(hl, 3, None, hide=False))
    # the hose, its port and its mouthpiece
    hp = hose_path()
    hose = tube(hp, 8.5)
    sc.solid(hose)
    lines += edge_lines(hose)
    # the hose's wrap: fine rings along it (hint)
    T = np.gradient(hp, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    for i in range(10, len(hp) - 10, 14):
        c = circle3(hp[i], 8.7, normal=T[i], n=60)
        n = c - hp[i]
        n /= np.linalg.norm(n, axis=1, keepdims=True)
        lines.append(Line(c, 3, n))
    # the mouthpiece: a short tapered steel piece at the hose's end, lying on the floor
    end, dirn = hp[-1], (hp[-1] - hp[-6]) / np.linalg.norm(hp[-1] - hp[-6])
    mp_prof = [(0.0, 0.0), (9.5, 0.0), (9.5, 8.0), (6.5, 14.0), (5.0, 58.0), (6.0, 62.0), (0.0, 62.0)]
    mp = revolve(mp_prof, 64)
    # turn its axis (y) onto the hose's direction and set it at the hose's end
    yv = np.array([0, 1.0, 0])
    ax = np.cross(yv, dirn)
    s = np.linalg.norm(ax)
    if s > 1e-9:
        ax /= s
        ang = math.atan2(s, np.dot(yv, dirn))
        mp.apply_transform(trimesh.transformations.rotation_matrix(ang, ax))
    mp.apply_translation(end)
    sc.solid(mp)
    lines += edge_lines(mp, min_len=2.0, smooth_it=0)
    # the port: a short steel spout from the stem to the hose
    port = tube(np.array([[0.0, PORT_Y, 0.0], [PORT_X + 6, PORT_Y + 1, 0.0]]), 7.0, 24)
    sc.solid(port)

    sc.build()
    W = {1: [], 2: [], 3: []}
    for ln in lines:
        for q, _, _ in sc.runs(ln):
            W[ln.w].append(q)

    # smoke: a thread rising from the coals, then a fainter second (drawn in the drawing's own plane)
    top = cam.proj(np.array([0.0, TOP_Y + 8, 0.0]))
    t = np.linspace(0, 1, 120)
    s1 = np.stack([top[0] + 4 + 16 * np.sin(t * 7.0) * t + 10 * t, top[1] - 8 - 300 * t], -1)
    s2 = np.stack([top[0] - 6 - 12 * np.sin(t * 6.0 + 1.2) * t - 4 * t, top[1] - 10 - 220 * t], -1)
    W[3] += [s1, s2]

    C, D, H = group(W[1]), group(W[2]), group(W[3], tol=0.12)

    # the light: the coals' glow on the bowl's top (and a breath of it on the tray), amber as the cigar's ember
    cx, cy = cam.proj(np.array([0.0, TOP_Y + 4, 0.0]))
    tx, ty = cam.proj(np.array([0.0, 628.0, 30.0]))
    fx, fy = cam.proj(np.array([20.0, 0.0, 40.0]))
    defs = (f'<radialGradient id="{{id}}-e" cx="{fmt(cx)}" cy="{fmt(cy)}" r="46" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#ffdcab" stop-opacity=".62"/><stop offset=".32" stop-color="#e3963a" stop-opacity=".26"/>'
            '<stop offset="1" stop-color="#e3963a" stop-opacity="0"/></radialGradient>'
            f'<radialGradient id="{{id}}-t" cx="{fmt(tx)}" cy="{fmt(ty)}" r="70" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#e3963a" stop-opacity=".16"/><stop offset="1" stop-color="#e3963a" stop-opacity="0"/></radialGradient>'
            f'<radialGradient id="{{id}}-s" cx="{fmt(fx)}" cy="{fmt(fy)}" r="1" gradientTransform="translate({fmt(fx)} {fmt(fy)}) scale(150 26) translate({fmt(-fx)} {fmt(-fy)})" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>')
    shade = f'<ellipse cx="{fmt(fx)}" cy="{fmt(fy)}" rx="150" ry="26" fill="url(#{{id}}-s)"/>'
    # three coals: small rounded blocks on the foil, their edges drawn in the ember's amber
    coals = ''
    for dx, dz in ((-14.0, 4.0), (8.0, -6.0), (16.0, 10.0)):
        c0 = np.array([dx, TOP_Y + 1.0, dz])
        q = cam.proj(np.array([c0 + [-7, 0, -5], c0 + [7, 0, -5], c0 + [7, 0, 5], c0 + [-7, 0, 5], c0 + [-7, 0, -5]]))
        qt = cam.proj(np.array([c0 + [-7, 7, 5], c0 + [7, 7, 5], c0 + [7, 7, -5]]))
        d = 'M' + ' L'.join(f'{fmt(x)} {fmt(y)}' for x, y in q)
        d2 = 'M' + ' L'.join(f'{fmt(x)} {fmt(y)}' for x, y in [q[3], qt[0], qt[1], q[2]])
        coals += f'<path class="la-g" d="{d}" stroke="#e3963a" stroke-width="1.6" stroke-opacity=".85"/>'
        coals += f'<path class="la-g" d="{d2}" stroke="#ffb35c" stroke-width="1.2" stroke-opacity=".7"/>'
    light = (f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="46" fill="url(#{{id}}-e)"/>'
             f'<ellipse cx="{fmt(tx)}" cy="{fmt(ty)}" rx="70" ry="16" fill="url(#{{id}}-t)"/>' + coals)
    return C, D, H, defs, shade, light


if __name__ == '__main__':
    C, D, H, defs, shade, light = main()
    print("""  // The hookah lounge: a tall hookah on the floor, its round glass base with the water line, the turned steel stem
  // ringed with beads, the wide tray, the clay bowl with its coals alight (amber, the drawing's one light) and a thread
  // of smoke rising, the hose falling from its port in a long loop to the floor, its mouthpiece resting there.
  // (tools/lineart/hookah.py)
  hookah: {
    box: [%d, %d],
    alt: { ru: 'Кальян: стеклянная колба, стальной ствол, на чаше тлеют угли, шланг лежит на полу', en: 'A hookah: a glass base, a steel stem, coals glowing on the bowl, the hose lying on the floor' },
    lines: {""" % BOX)
    print(f"      contour: [{ts(C)}],")
    print(f"      detail: [{ts(D)}],")
    print(f"      hint: [{ts(H)}],")
    print("    },")
    print(f"    defs: '{defs}',")
    print(f"    shade: '{shade}',")
    print(f"    light: '{light}',")
    print("  },")
    open('/tmp/hookah-preview.svg', 'w').write(preview_svg(BOX, [(1, [C]), (2, [D]), (3, [H])],
                                                           extra_back=f'<g>{shade}</g><g>{light}</g>'.replace('{id}', 'pv'),
                                                           defs=defs.replace('{id}', 'pv'), width=600))
    sys.stderr.write(f'contour {C[1]}, detail {D[1]}, hint {H[1]}, size {len(C[0]) + len(D[0]) + len(H[0]) + len(defs) + len(light)}\n')
