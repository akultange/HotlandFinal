"""The karaoke hall's drawing for the line-art set (src/data/lineart.ts, 'mic'), built the way the set is (engine.py;
the turned and swept parts as the hookah's, tools/lineart/hookah.py).

A singer's microphone on its stand, alone on the stage, in the pool of a spotlight: the heavy round base, the pole
with its clutch, the microphone tilted to where the singer will stand, its ball grille, the cable falling from it and
lying in a loose loop on the floor. The light comes down on it from above, amber, the drawing's one light.

    python3 tools/lineart/mic.py > /tmp/mic.ts      the entry for lineart.ts (and /tmp/mic-preview.svg)
"""
import math
import sys

import numpy as np
import trimesh

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from engine import Camera, Line, Scene, circle3, fmt, group, preview_svg, smooth, ts
import hookah
from hookah import revolve, tube

BOX = (480, 600)
cam = Camera(yaw=0.0, pitch=12.5, scale=0.39, cx=250.0, cy=556.0)
V = cam.view
hookah.V = V            # (the outlines are found for this drawing's eye: the same camera, so the same view)


def edge_lines(mesh, w=1, min_len=3.0, smooth_it=2):
    return hookah.edge_lines(mesh, w, min_len, smooth_it)


# ---------- the parts (millimetres; the floor is y = 0) ----------
BASE = [(0.0, 0.0), (150.0, 0.0), (152.0, 6.0), (150.0, 12.0), (136.0, 24.0), (34.0, 30.0), (22.0, 40.0), (0.0, 40.0)]
POLE_R, POLE_Y0, POLE_Y1 = 11.0, 40.0, 1150.0
CLUTCH_Y = 760.0
POLE = [(0.0, POLE_Y0), (POLE_R, POLE_Y0), (POLE_R, CLUTCH_Y - 26), (18.0, CLUTCH_Y - 20), (18.0, CLUTCH_Y + 20),
        (8.5, CLUTCH_Y + 26), (8.5, POLE_Y1), (0.0, POLE_Y1)]
TILT = 24.0                                   # the microphone leans this much towards the singer (the left)
TOP = np.array([0.0, POLE_Y1 + 6, 0.0])       # the clip's pivot
# the microphone itself, along its own axis (y), its foot at the clip
MIC = [(0.0, 0.0), (15.0, 0.0), (17.0, 8.0), (19.0, 120.0), (24.0, 150.0), (26.0, 160.0), (27.0, 166.0), (0.0, 166.0)]
BALL_C, BALL_R = 196.0, 33.0                  # the grille's ball, above the body


def lean(p):
    """Mic coordinates (its axis y, its foot at the origin) to the world: tilted towards the left about the clip."""
    p = np.asarray(p, float)
    R = trimesh.transformations.rotation_matrix(math.radians(TILT), [0, 0, 1])[:3, :3]
    return p @ R.T + TOP


def main():
    sc = Scene(cam)
    lines = []
    base, pole = revolve(BASE), revolve(POLE)
    for m in (base, pole):
        sc.solid(m)
        lines += edge_lines(m)
    lines += hookah.rings(BASE, [2, 4], 2)
    lines += hookah.rings(POLE, [3, 4], 2)
    # the microphone: its body turned, its ball a sphere, both leaned about the clip
    body = revolve(MIC, 120)
    body.apply_transform(trimesh.transformations.rotation_matrix(math.radians(TILT), [0, 0, 1]))
    body.apply_translation(TOP)
    ball = trimesh.creation.icosphere(subdivisions=4, radius=BALL_R)
    ball.apply_translation(lean([0.0, BALL_C, 0.0]))
    clip = tube(np.array([TOP + [-4, -14, 0], TOP + [4, 16, 0]]), 13.0, 32)
    for m in (body, ball, clip):
        sc.solid(m)
        lines += edge_lines(m, min_len=2.0)
    # the body's joints, and the band where the grille meets it
    for i in (2, 3, 4):
        r, y = MIC[i]
        c = lean(circle3([0, y, 0], r, n=160))
        ax = lean([0, 1.0, 0]) - lean([0, 0.0, 0])
        n = c - lean([0, y, 0])
        n /= np.linalg.norm(n, axis=1, keepdims=True)
        lines.append(Line(c, 2, n))
    # the grille: rings of latitude and lines of longitude on the ball's face (only its front shows)
    cball = lean([0.0, BALL_C, 0.0])
    axis = lean([0, 1.0, 0]) - lean([0, 0.0, 0])
    axis /= np.linalg.norm(axis)
    side = np.cross(axis, [0, 0, 1.0])
    side /= np.linalg.norm(side)
    fwd = np.cross(side, axis)
    for lat in np.linspace(-0.8, 0.8, 7):
        a = np.linspace(0, 2 * math.pi, 140)
        r = BALL_R * math.cos(math.asin(lat)) * 1.004
        pts = cball + axis * (BALL_R * lat * 1.004) + r * (np.cos(a)[:, None] * side + np.sin(a)[:, None] * fwd)
        n = (pts - cball) / BALL_R
        lines.append(Line(pts, 3, n))
    for lon in np.linspace(0, math.pi, 7, endpoint=False):
        t = np.linspace(-math.pi / 2 * .92, math.pi / 2 * .92, 80)
        d = math.cos(lon) * side + math.sin(lon) * fwd
        pts = cball + BALL_R * 1.004 * (np.sin(t)[:, None] * axis + np.cos(t)[:, None] * d)
        n = (pts - cball) / BALL_R
        lines.append(Line(pts, 3, n))
        pts2 = cball + BALL_R * 1.004 * (np.sin(t)[:, None] * axis - np.cos(t)[:, None] * d)
        lines.append(Line(pts2, 3, (pts2 - cball) / BALL_R))
    # the cable: from the microphone's foot down beside the pole, then a loose loop on the floor
    foot = lean([0.0, 2.0, 0.0])
    k = np.array([foot + [0, -6, 6], foot + [30, -90, 26], [40.0, 900.0, 34.0], [30.0, 600.0, 30.0], [26.0, 330.0, 34.0],
                  [40.0, 120.0, 60.0], [90.0, 12.0, 150.0], [200.0, 6.0, 190.0], [290.0, 6.0, 120.0], [260.0, 6.0, 40.0],
                  [170.0, 6.0, 30.0], [120.0, 6.0, 90.0], [150.0, 6.0, 210.0], [260.0, 6.0, 260.0], [380.0, 6.0, 230.0]])
    pts = []
    for i in range(len(k) - 1):
        p0, p1, p2, p3 = k[max(i - 1, 0)], k[i], k[i + 1], k[min(i + 2, len(k) - 1)]
        for t in np.linspace(0, 1, 26, endpoint=False):
            t2, t3 = t * t, t * t * t
            pts.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    pts.append(k[-1])
    cable = tube(np.array(pts), 4.2, 20)
    sc.solid(cable)
    lines += edge_lines(cable, min_len=2.0)

    sc.build()
    W = {1: [], 2: [], 3: []}
    for ln in lines:
        for q, _, _ in sc.runs(ln):
            W[ln.w].append(q)
    # the stage's boards under the light, a few long lines (hint)
    for z in (-260.0, -120.0, 40.0, 200.0, 330.0):
        a = cam.proj(np.array([[-520.0, 0.0, z], [620.0, 0.0, z]]))
        W[3].append(a)
    C, D, H = group(W[1]), group(W[2]), group(W[3], tol=0.12)

    # the light: a spotlight from above, its cone down onto the stage and its pool round the base, amber
    px, py = cam.proj(np.array([0.0, 0.0, 30.0]))
    top_l, top_r = cam.proj(np.array([-60.0, 1500.0, 0.0])), cam.proj(np.array([60.0, 1500.0, 0.0]))
    bot_l, bot_r = cam.proj(np.array([-290.0, 0.0, 30.0])), cam.proj(np.array([290.0, 0.0, 30.0]))
    hx, hy = cam.proj(lean([0.0, BALL_C, 0.0]))
    defs = (f'<linearGradient id="{{id}}-c" x1="0" y1="{fmt(top_l[1])}" x2="0" y2="{fmt(py)}" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#e3963a" stop-opacity="0"/><stop offset=".6" stop-color="#e3963a" stop-opacity=".045"/>'
            '<stop offset="1" stop-color="#ffdcab" stop-opacity=".11"/></linearGradient>'
            f'<radialGradient id="{{id}}-p" cx="{fmt(px)}" cy="{fmt(py)}" r="1" gradientTransform="translate({fmt(px)} {fmt(py)}) scale(150 26) translate({fmt(-px)} {fmt(-py)})" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#ffdcab" stop-opacity=".42"/><stop offset=".5" stop-color="#e3963a" stop-opacity=".16"/>'
            '<stop offset="1" stop-color="#e3963a" stop-opacity="0"/></radialGradient>'
            f'<radialGradient id="{{id}}-h" cx="{fmt(hx)}" cy="{fmt(hy)}" r="26" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#ffdcab" stop-opacity=".35"/><stop offset="1" stop-color="#ffdcab" stop-opacity="0"/></radialGradient>'
            f'<radialGradient id="{{id}}-s" cx="{fmt(px)}" cy="{fmt(py)}" r="1" gradientTransform="translate({fmt(px)} {fmt(py)}) scale(70 12) translate({fmt(-px)} {fmt(-py)})" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>')
    shade = f'<ellipse cx="{fmt(px)}" cy="{fmt(py)}" rx="70" ry="12" fill="url(#{{id}}-s)"/>'
    cone = f'M{fmt(top_l[0])} {fmt(top_l[1])}L{fmt(top_r[0])} {fmt(top_r[1])}L{fmt(bot_r[0])} {fmt(bot_r[1])}L{fmt(bot_l[0])} {fmt(bot_l[1])}z'
    light = (f'<path d="{cone}" fill="url(#{{id}}-c)"/>'
             f'<ellipse cx="{fmt(px)}" cy="{fmt(py)}" rx="150" ry="26" fill="url(#{{id}}-p)"/>'
             f'<circle cx="{fmt(hx)}" cy="{fmt(hy)}" r="26" fill="url(#{{id}}-h)"/>')
    return C, D, H, defs, shade, light


if __name__ == '__main__':
    C, D, H, defs, shade, light = main()
    print("""  // The karaoke hall: a singer's microphone on its stand, alone on the stage in the pool of a spotlight: the heavy
  // round base, the pole with its clutch, the microphone tilted to where the singer will stand, its ball grille, the
  // cable falling from it into a loose loop on the boards. The light comes down from above, amber. (tools/lineart/mic.py)
  mic: {
    box: [%d, %d],
    alt: { ru: 'Микрофон на стойке в луче прожектора, кабель свернулся на сцене', en: 'A microphone on its stand in a spotlight, its cable coiled on the stage' },
    lines: {""" % BOX)
    print(f"      contour: [{ts(C)}],")
    print(f"      detail: [{ts(D)}],")
    print(f"      hint: [{ts(H)}],")
    print("    },")
    print(f"    defs: '{defs}',")
    print(f"    shade: '{shade}',")
    print(f"    light: '{light}',")
    print("  },")
    open('/tmp/mic-preview.svg', 'w').write(preview_svg(BOX, [(1, [C]), (2, [D]), (3, [H])],
                                                        extra_back=f'<g>{shade}</g><g>{light}</g>'.replace('{id}', 'pv'),
                                                        defs=defs.replace('{id}', 'pv'), width=600))
    sys.stderr.write(f'contour {C[1]}, detail {D[1]}, hint {H[1]}, size {len(C[0]) + len(D[0]) + len(H[0]) + len(defs) + len(light)}\n')
