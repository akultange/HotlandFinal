"""The occasions' stage (Parties.astro, «Ваш праздник, ваш сценарий»): four drawings, in place of the photographs
(party-scene-*.webp) whose line of red light behind the booth Luka did not want (2026-12-09: "I don't like these images
because of that red line; instead of regenerating all four, line art like in other parts of the site, but more complex
and more realistic, not just illustration vibes").

Each occasion in a room of its own, in the same hand, the same black and the same kinds of light (the same day, Luka:
"on next ones i dont like that we have same atmosphere same background, brainstorm and make other s look kinda
different but cool and consistent"); in each, the club's red in one place and the lily set in what stands nearest:

    birthday    the booth: the round concrete table under its spot, the curved booth in channel-tufted velvet behind
                it in its red light, the side tables in the half dark; on the table the black glazed cake with the
                sparkler burning in it, two coupes of champagne
    bachelor    the bar (ROOMS['bar']): black marble, the back bar's shelves of bottles lit amber from beneath, three
                pendants low over it, a line of the club's red under its fluted front; on the counter two cut-crystal
                tumblers of whisky with their ice, the cigar on its ashtray, the steel lighter
    corporate   the banquet (ROOMS['banquet']): the end of a long table of black lacquer down the hall, high-backed
                velvet chairs down both sides, candles in silver sticks on a runner of the club's red, a chandelier in
                white and gold, the host's chair at the head against panelling in a wash of red; at the near end the
                ice bucket with the magnum, nine coupes round it
    hire        the stage (ROOMS['stage']): the club's own table, as in the booth, before the main stage, a round
                platform with the pole in the one spot, the curtain of red velvet drawn open on the dark, small
                tables with candles in the half dark; on the table the club's key on its ring with the steel lily, one
                coupe

Unlike the rest of the set (one parallel camera), these are drawn through a lens: a 50 mm view from a standing eye a
couple of metres off (the banquet's a longer lens, from further down the hall), so the rooms fall back as rooms do.
Built in 3D and drawn by engine.py's draughtsman, taught perspective here (the eye is a point: a form's outline is
where it turns from the eye, and a line is hidden when anything solid stands between it and the eye). Glass hides
nothing: its lines are drawn front and back.

    python3 tools/lineart/party.py birthday      public/media/party-line-1-birthday.svg (and a preview, /tmp/party-birthday.svg)
    (bachelor, corporate, hire likewise: party-line-2-bachelor, -3-corporate, -4-club)
"""
import math
import sys

import numpy as np

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from engine import (Field, Line, Placed, Scene, circle3, fmt, group, join_segments, path, plen, preview_svg, rot, sd_round_box, sd_round_cone,
                    chaikin, resample, smax, smin, smooth, ts)
from clip import clip_svg

BOX = (960, 540)


# ---------- the lens ----------

class Lens:
    """A pinhole camera: the eye at a point, looking at a target; vfov in degrees over the drawing's height."""

    def __init__(self, eye, target, vfov, W, H, shift=(0.0, 0.0)):
        self.eye = np.asarray(eye, float)
        f = np.asarray(target, float) - self.eye
        self.f = f / np.linalg.norm(f)
        r = np.cross(self.f, [0, 1.0, 0])
        self.r = r / np.linalg.norm(r)
        self.u = np.cross(self.r, self.f)
        self.F = (H / 2) / math.tan(math.radians(vfov) / 2)
        self.cx, self.cy = W / 2 + shift[0], H / 2 + shift[1]
        self.view = -self.f            # (for code that wants one direction: the axis)
        self.s = self.F / np.linalg.norm(np.asarray(target, float) - self.eye)   # px per mm at the target

    def proj(self, p):
        d = np.asarray(p, float) - self.eye
        x, y, z = d @ self.r, d @ self.u, d @ self.f
        return np.stack([self.cx + self.F * x / z, self.cy - self.F * y / z], -1)

    def dirs(self, p):
        v = self.eye - np.asarray(p, float)
        return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class LensScene(Scene):
    def visible(self, pts, normals=None, eps=0.8, eps_n=0.6):
        if self.ray is None or not len(pts):
            return np.ones(len(pts), bool)
        d = self.cam.dirs(pts)
        o = pts + d * eps
        if normals is not None:
            o = o + normals * eps_n
        return ~self.ray.intersects_any(o, d)


def outline_eye(mesh, normals, eye, min_len=6.0):
    """engine.outline, through a lens: where n.(eye - p) = 0."""
    V, F = mesh.vertices, mesh.faces
    g = np.sum(normals * (eye - V), 1)
    s = g[F] > 0
    mixed = np.where(s.any(1) & ~s.all(1))[0]
    segs = []
    for f in mixed:
        idx = F[f]
        pts = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            ia, ib = idx[a], idx[b]
            if (g[ia] > 0) != (g[ib] > 0):
                t = g[ia] / (g[ia] - g[ib])
                pts.append(V[ia] + t * (V[ib] - V[ia]))
        if len(pts) == 2:
            segs.append(np.array(pts))
    chains = join_segments(segs, tol=1e-3)
    return [c for c in chains if len(c) > 2 and np.sum(np.linalg.norm(np.diff(c, axis=0), axis=1)) >= min_len]


def field_lines(field, cam, w=1, min_len=6.0, tag='', smooth_it=2):
    m = field.mesh()
    out = []
    for c in outline_eye(m, field.normals, cam.eye, min_len):
        c = field.snap(c, 2)
        if smooth_it:
            c = smooth(c, smooth_it)
        out.append(Line(c, w, field.grad(c), tag))
    return out


# ---------- forms ----------

def sd_cyl(p, c, R, h, rr=0.0):
    """An upright cylinder round c (its middle), radius R, half-height h, its edges rounded by rr."""
    q = p - c
    d = np.stack([np.hypot(q[:, 0], q[:, 2]) - R + rr, np.abs(q[:, 1]) - h + rr], -1)
    return np.minimum(np.maximum(d[:, 0], d[:, 1]), 0) + np.linalg.norm(np.maximum(d, 0), axis=1) - rr


class Revolved:
    """A glass or a bottle: a surface of revolution about an upright axis at c, its profile r(y) given as points
    (y, r) from the foot up. Its outline through the lens is found exactly, height by height: where the surface turns
    from the eye. It hides nothing (glass) unless asked."""

    def __init__(self, c, prof, n=900):
        self.c = np.asarray(c, float)
        y, r = np.asarray(prof, float).T
        ys = np.linspace(y[0], y[-1], n)
        self.y, self.r = ys, np.interp(ys, y, r)
        dr = np.gradient(self.r, self.y)
        self.nr, self.ny = 1 / np.sqrt(1 + dr * dr), -dr / np.sqrt(1 + dr * dr)    # the profile's outward normal

    def ring(self, y, k=1.0, n=220):
        r = float(np.interp(y, self.y, self.r)) * k
        return circle3(self.c + np.array([0, y, 0]), r, n=n)

    def outline(self, eye, lo=None, hi=None):
        """Two curves, left and right: at each height the points of the circle where n.(eye - p) = 0."""
        phi = np.linspace(0, 2 * math.pi, 721)[:-1]
        cs, sn = np.cos(phi), np.sin(phi)
        sides = {0: [], 1: []}
        for y, r, nr, ny in zip(self.y, self.r, self.nr, self.ny):
            if (lo is not None and y < lo) or (hi is not None and y > hi) or r < 0.3:
                continue
            P = self.c + np.stack([r * cs, np.full_like(cs, y), r * sn], -1)
            N = np.stack([nr * cs, np.full_like(cs, ny), nr * sn], -1)
            g = np.sum(N * (eye - P), 1)
            ch = np.where(np.sign(g) != np.sign(np.roll(g, -1)))[0]
            pts = []
            for i in ch:
                j = (i + 1) % len(phi)
                t = g[i] / (g[i] - g[j])
                pts.append(P[i] + t * (P[j] - P[i]))
            if len(pts) == 2:
                # left and right as the eye sees them
                a, b = pts
                side = np.cross(eye - self.c, [0, 1.0, 0])
                if (a - self.c) @ side < (b - self.c) @ side:
                    a, b = b, a
                sides[0].append(a)
                sides[1].append(b)
        return [np.array(sides[k]) for k in (0, 1) if len(sides[k]) > 2]


# ---------- the stage (millimetres: x right, y up, z towards the eye; the floor y = 0) ----------

TOP_Y, TABLE_R, TABLE_T = 740.0, 600.0, 58.0
BOOTH_C = np.array([0.0, 0.0, -1380.0])      # the booth's centre (its arc runs round this)
BOOTH_R = 1060.0                             # the back's inner face
BOOTH_A = math.radians(71)                   # its arc: +-71 degrees from straight behind
SEAT_Y, SEAT_D, SEAT_H, BACK_T, BACK_TOP = 452.0, 560.0, 128.0, 200.0, 1160.0
CHANNEL = 150.0                              # a channel's width along the back
BULGE = 30.0                                 # how far a channel's roll stands out of the back
END_R = 330.0                                # the back's top corners: the sweep down into its ends
BACK_RT = 88.0                               # the round of the back's edges (its top a bolster, its ends half-round)
SEAT_RT = 46.0                               # the cushion's bullnose
BACK_RM = BOOTH_R + BACK_T / 2               # the back's middle, where its outline in elevation is measured
SIDE_TABLES = [np.array([-1720.0, 0, -1250.0]), np.array([1720.0, 0, -1250.0])]
SIDE_R = 440.0
CURTAIN_Z = -3000.0
SPOT = np.array([0.0, 3800.0, -60.0])        # the spot over the table

lens = Lens(eye=[0, 1390, 2280], target=[0, 840, -140], vfov=27.0, W=BOX[0], H=BOX[1], shift=(0, 22))
# The room a drawing is made in (2026-12-09, Luka, of the four drawings: "I like this line art, but on the next ones I
# don't like that we have the same atmosphere, the same background ... make the others look different but cool and
# consistent"): the birthday keeps the booth; the bachelor party stands at the bar, the corporate night at the long
# table, the whole club before the empty stage. Each has its lens (the same eye, a little more of the room above for
# the rooms with something tall at their back) and its own light; the line, its weights and its lights' manner are the
# same in all four. use() sets the room before a drawing is built: stage_scene, light_sources and compose read it.
ROOM = 'booth'
LENSES = {'booth': lens}


def use(room):
    global lens, ROOM
    ROOM, lens = room, LENSES[room]


def table(p, c=np.zeros(3), R=TABLE_R, foot=True):
    q = p - c
    top = sd_cyl(q, np.array([0, TOP_Y - TABLE_T / 2, 0]), R, TABLE_T / 2, 7)
    col = sd_round_cone(q, np.array([0, 40.0 if foot else 380.0, 0]), np.array([0, TOP_Y - 50, 0]), 92, 78)
    d = smin(top, col, 30)
    if foot:
        d = smin(d, sd_cyl(q, np.array([0, 16.0, 0]), 300, 16, 5), 30)
    return d


def booth_polar(p):
    q = p - BOOTH_C
    r = np.hypot(q[:, 0], q[:, 2])
    th = np.arctan2(q[:, 0], -q[:, 2])          # 0 straight behind, + to the right
    return q, r, th


def sd_rrect(px, py, hx, hy, rc):
    """A rectangle (half-sizes hx, hy) whose corners are rounded by rc (per point, so top and bottom can differ)."""
    qx = np.abs(px) - hx + rc
    qy = np.abs(py) - hy + rc
    return np.minimum(np.maximum(qx, qy), 0) + np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - rc


def back_elev(s, y):
    """The back in elevation, unrolled along its arc (s: mm along the arc at BACK_RM): from the floor to its top, the
    top corners swept down in a wide round into the ends."""
    rc = np.where(y > BACK_TOP / 2, END_R, 0.0)
    return sd_rrect(s, y - BACK_TOP / 2, BOOTH_A * BACK_RM, BACK_TOP / 2, rc)


def back_top_y(s, inset=0.0):
    """The height of the back's edge (in elevation, `inset` in from it) at s along the arc."""
    S = BOOTH_A * BACK_RM - inset
    R = END_R - inset
    x = np.clip(np.abs(s) - (S - R), 0, None)
    return BACK_TOP - END_R + np.sqrt(np.maximum(R * R - x * x, 0))


def channel_bulge(th, d2):
    """The channels' rolls on the back's inner face: full in the field of the back, smoothing out over its rounded top
    and ends (d2: how far inside the elevation's edge)."""
    u = th * BOOTH_R / CHANNEL
    f = np.clip((-d2 - 34) / 150, 0, 1)
    f = f * f * (3 - 2 * f)
    return BULGE * np.abs(np.cos(math.pi * u)) ** 0.6 * f


def booth_back(p):
    q, r, th = booth_polar(p)
    y = q[:, 1]
    d2 = back_elev(th * BACK_RM, y)
    b = channel_bulge(th, d2)
    # through its thickness: from the outer shell in to the inner face, the rolls standing out of it; every edge
    # rounded by BACK_RT
    t = r - BACK_RM
    tc, h = -b / 2, BACK_T / 2 + b / 2
    wx, wy = d2 + BACK_RT, np.abs(t - tc) - h + BACK_RT
    return np.minimum(np.maximum(wx, wy), 0) + np.hypot(np.maximum(wx, 0), np.maximum(wy, 0)) - BACK_RT


SEAT_RS = BOOTH_R - SEAT_D / 2 + 24            # the cushion's middle (it runs 48 mm on into the back, tucked in)


def booth_seat(p):
    q, r, th = booth_polar(p)
    y = q[:, 1]
    s = th * SEAT_RS
    S = BOOTH_A * SEAT_RS - 10
    t = r - SEAT_RS
    # the cushion: one long piece round the arc, a bullnose all round its top and bottom, its top crowned a little
    crown = 7.0 * np.clip(1 - (t / (SEAT_D / 2)) ** 2, 0, 1) * np.clip((S - np.abs(s)) / 120, 0, 1)
    cy = SEAT_Y - SEAT_H / 2 + crown / 2
    h = np.stack([np.full_like(s, S), np.full_like(s, SEAT_D / 2 + 24), SEAT_H / 2 + crown / 2], -1)
    qq = np.abs(np.stack([s, t, y - cy], -1)) - (h - SEAT_RT)
    cushion = np.linalg.norm(np.maximum(qq, 0), axis=-1) + np.minimum(np.max(qq, -1), 0) - SEAT_RT
    # the plinth under it, set back from its front and in from its ends
    py = (SEAT_Y - SEAT_H) / 2
    base = sd_round_box(np.stack([s, t - 40, y - py], -1), np.zeros(3), [S - 46, SEAT_D / 2 - 30, py + 2], 8)
    return np.minimum(cushion, base)


def stage_fields():
    F = []
    F.append(('table', Field(table, [-TABLE_R - 20, -4, -TABLE_R - 20], [TABLE_R + 20, TOP_Y + 6, TABLE_R + 20], 7.0, 'table')))
    for i, c in enumerate(SIDE_TABLES):
        F.append((f'side{i}', Field(lambda p, c=c: table(p, c, SIDE_R, False), c + [-SIDE_R - 20, 300, -SIDE_R - 20], c + [SIDE_R + 20, TOP_Y + 6, SIDE_R + 20], 9.0, f'side{i}')))
    lo = BOOTH_C + [-(BOOTH_R + BACK_T + 40), -4, -(BOOTH_R + BACK_T + 40)]
    hi = BOOTH_C + [(BOOTH_R + BACK_T + 40), BACK_TOP + 20, -(BOOTH_R - SEAT_D) * math.cos(BOOTH_A) + 200]
    F.append(('back', Field(booth_back, lo, hi, 5.0, 'back')))
    F.append(('seat', Field(booth_seat, lo, [hi[0], SEAT_Y + 30, hi[2]], 8.0, 'seat')))
    return F


def snap_on(field, pts, it=4):
    q = field.snap(np.asarray(pts, float), it)
    return q, field.grad(q)


def on_back(P, th, y, r=None, off=0.0):
    """Points on the back's inner face at angles th and heights y (snapped onto it), lifted `off` along its normal."""
    th, y = np.broadcast_arrays(np.asarray(th, float), np.asarray(y, float))
    r = BOOTH_R - 2 if r is None else r
    pts = np.stack([BOOTH_C[0] + r * np.sin(th), y, BOOTH_C[2] - r * np.cos(th)], -1)
    q, n = snap_on(P['back'], pts, 6)
    return q + n * off, n


def rrect_path(hx, hy, rc, n=900):
    """The outline of a rounded rectangle (half-sizes hx, hy, corners rc), from (-hx, +hy) round the -y side to (hx, hy):
    the three sides of a cushion we can see (its back, the +y side, left open)."""
    pts = []
    L = [('v', -hx, hy - rc, -hy + rc), ('c', -hx + rc, -hy + rc, math.pi, 1.5 * math.pi),
         ('h', -hx + rc, hx - rc, -hy), ('c', hx - rc, -hy + rc, 1.5 * math.pi, 2 * math.pi), ('v', hx, -hy + rc, hy - rc)]
    for seg in L:
        if seg[0] == 'v':
            _, x, y0, y1 = seg
            for y in np.linspace(y0, y1, 60):
                pts.append((x, y))
        elif seg[0] == 'h':
            _, x0, x1, y = seg
            for x in np.linspace(x0, x1, 400):
                pts.append((x, y))
        else:
            _, cx, cy, a0, a1 = seg
            for a in np.linspace(a0, a1, 40):
                pts.append((cx + rc * math.cos(a), cy + rc * math.sin(a)))
    return np.array(pts)


def booth_lines(P):
    """The booth beyond its outlines: the seams between its channels and the crests of their rolls, the welt along its
    top, the line where the cushion meets the rolls, the cushion's piping round its top and bottom, the plinth."""
    out = []
    back, seat = P['back'], P['seat']
    n_ch = int(BOOTH_A * BOOTH_R / CHANNEL) + 1
    for k in range(-n_ch, n_ch + 1):
        # the seam between two channels: from the cushion up to where the rolls smooth out into the top
        th = (k + 0.5) * CHANNEL / BOOTH_R
        top = float(back_top_y(th * BACK_RM, 70))
        if abs(th) * BACK_RM > BOOTH_A * BACK_RM - 150 or top < SEAT_Y + 120:
            continue
        ys = np.linspace(SEAT_Y + 4, top, 60)
        q, n = on_back(P, th, ys)
        # (lifted a little off the crease: the mesh that hides things cannot follow a stitched seam into its fold)
        out.append(Line(q + n * 4.0, 2, n, 'seam'))
    for k in range(-n_ch, n_ch + 1):
        # the crest of each roll, and its shoulders either side, where the light runs down it
        for sh, tag, w in ((0.0, 'crest', 3), (-0.27, 'shoulder', 3), (0.27, 'shoulder', 3)):
            th = (k + sh) * CHANNEL / BOOTH_R
            top = float(back_top_y(th * BACK_RM, 120))
            if abs(th) * BACK_RM > BOOTH_A * BACK_RM - 190 or top < SEAT_Y + 160:
                continue
            ys = np.linspace(SEAT_Y + 34, top, 40)
            q, n = on_back(P, th, ys, r=BOOTH_R - 40)
            out.append(Line(q + n * 1.4, w, n, tag))
    # the welt where the inner face turns over into the top: up the left end, along the top, down the right end
    S = BOOTH_A * BACK_RM
    ss = np.concatenate([np.full(30, -S + 28), np.linspace(-S + 28, S - 28, 900), np.full(30, S - 28)])
    ys = np.concatenate([np.linspace(SEAT_Y + 20, BACK_TOP - END_R, 30), back_top_y(np.linspace(-S + 28, S - 28, 900), 28),
                         np.linspace(BACK_TOP - END_R, SEAT_Y + 20, 30)])
    th = ss / BACK_RM
    pts = np.stack([BOOTH_C[0] + (BOOTH_R + 30) * np.sin(th), ys, BOOTH_C[2] - (BOOTH_R + 30) * np.cos(th)], -1)
    q, n = snap_on(back, pts, 8)
    out.append(Line(q + n * 1.2, 2, n, 'welt'))
    # where the cushion's top meets the rolls
    th = np.linspace(-BOOTH_A + 0.05, BOOTH_A - 0.05, 900)
    q, n = on_back(P, th, np.full_like(th, SEAT_Y + 5))
    out.append(Line(q + n * 1.0, 2, n, 'seat-joint'))
    # the cushion's piping, round its top and its bottom: along its front and back along its ends
    S2 = BOOTH_A * SEAT_RS - 10
    rp = rrect_path(S2 - 14, SEAT_D / 2 + 24 - 14, SEAT_RT - 14)
    keep = rp[:, 1] < SEAT_D / 2 - 30
    rp = rp[keep]
    for y, tag in ((SEAT_Y + 2 - 14, 'piping'), (SEAT_Y - SEAT_H + 14, 'piping-low')):
        th = rp[:, 0] / SEAT_RS
        r = SEAT_RS + rp[:, 1]
        pts = np.stack([BOOTH_C[0] + r * np.sin(th), np.full(len(rp), y), BOOTH_C[2] - r * np.cos(th)], -1)
        q, n = snap_on(seat, pts, 8)
        out.append(Line(q + n * 1.0, 2, n, tag))
    # the plinth: its top in the cushion's shadow, and where it stands on the floor
    for y, w in ((SEAT_Y - SEAT_H - 6, 3), (3.0, 3)):
        th = np.linspace(-BOOTH_A + 0.07, BOOTH_A - 0.07, 400)
        r = SEAT_RS - SEAT_D / 2 + 30 + 40 + 1
        out.append(Line(np.stack([BOOTH_C[0] + r * np.sin(th), np.full_like(th, y), BOOTH_C[2] - r * np.cos(th)], -1), w, None, 'plinth'))
    return out


def stage_lines(P):
    """The stage's own lines beyond its outlines: the table's rims, the booth's seams, the curtain."""
    out = []
    # the table's top rim and the foot of its edge (round, so not outlines but creases)
    rim = circle3([0, TOP_Y - 1.5, 0], TABLE_R - 2, n=720)
    nrm = rim - [0, TOP_Y, 0]
    nrm = nrm / np.linalg.norm(nrm, axis=1, keepdims=True) * 0.55 + [0, 0.83, 0]
    out.append(Line(rim, 1, nrm, 'table-rim'))
    out.append(Line(circle3([0, TOP_Y - TABLE_T + 2, 0], TABLE_R - 2, n=720), 2, None, 'table-foot'))
    for c in SIDE_TABLES:
        out.append(Line(circle3(c + [0, TOP_Y - 1.5, 0], SIDE_R - 2, n=480), 2, None, 'side-rim'))
    out += booth_lines(P)
    # the slab's edge, as an engraver would cut it: two lines round its rounded face, closer towards its foot
    for f in (0.42, 0.74):
        out.append(Line(circle3([0, TOP_Y - TABLE_T * f, 0], TABLE_R + 0.6, n=720), 3, None, 'edge'))
    # the concrete: its pits and a hairline or two on the top, as fair-faced concrete has
    rng = np.random.default_rng(31)
    for _ in range(80):
        a, r = rng.uniform(0, 2 * math.pi), TABLE_R * math.sqrt(rng.uniform(0.02, 0.97))
        c = np.array([r * math.cos(a), TOP_Y + 0.3, r * math.sin(a)])
        out.append(Line(circle3(c, rng.uniform(1.4, 3.4), n=7), 3, None, 'pit'))
    for _ in range(4):
        a, r = rng.uniform(0, 2 * math.pi), TABLE_R * math.sqrt(rng.uniform(0.2, 0.9))
        c = np.array([r * math.cos(a), TOP_Y + 0.3, r * math.sin(a)])
        pts = [c]
        h = rng.uniform(0, 2 * math.pi)
        for k in range(8):
            h += rng.normal(0, .35)
            pts.append(pts[-1] + [math.cos(h) * 11, 0, math.sin(h) * 11])
        out.append(Line(np.array(pts), 3, None, 'hairline'))
    # the column's collar under the slab
    out.append(Line(circle3([0, TOP_Y - TABLE_T - 26, 0], 86, n=240), 2, None, 'collar'))
    # the curtain at the back: its folds, faint, running down out of the dark
    rng = np.random.default_rng(11)
    x = -3400.0
    while x < 3400:
        ys = np.linspace(0, 3800, 70)
        ph, amp = rng.uniform(0, 6), rng.uniform(4, 16)
        for off in (0.0, rng.uniform(18, 34)):
            wob = np.sin(ys / 820 + ph) * amp + off + np.clip((900 - ys) / 900, 0, 1) ** 2 * rng.uniform(-30, 30)
            pts = np.stack([x + wob, ys, np.full_like(ys, CURTAIN_Z)], -1)
            out.append(Line(pts, 3, None, 'curtain'))
        x += rng.uniform(110, 230)
    return out


def roll_edge(ln):
    """An outline of the back that lies on its inner face (the side of a roll turning from the eye, near the ends)."""
    q, r, th = booth_polar(ln.p)
    d2 = back_elev(th * BACK_RM, q[:, 1])
    return np.median(r) < BOOTH_R + 14 and np.median(d2) < -60


def stage_scene(objs=(), solids=()):
    """The room with what stands on its table (objs: (name, Field) pairs; solids: meshes that hide but draw no
    outline of their own): the scene that hides lines, the fields by name, and every line so far."""
    if ROOM != 'booth':
        return ROOMS[ROOM]['scene'](objs, solids)
    F = stage_fields() + list(objs)
    sc = LensScene(lens)
    for _, f in F:
        sc.solid(f.mesh())
    for m in solids:
        sc.solid(m)
    sc.build()
    P = dict(F)
    lines = []
    for n, f in F:
        for ln in field_lines(f, lens, 1, min_len=4, tag=n):
            if n == 'back' and roll_edge(ln):
                ln.w, ln.tag = 2, 'roll-edge'
            lines.append(ln)
    lines += stage_lines(P)
    for c in CANDLES:
        lines += candle_lines(c)
    lines += lily_lines()
    return sc, P, lines


def light_sources(**more):
    """The spot over the table, the candles on the side tables, and whatever burns on the table (in the booth; the
    other rooms have lights of their own, ROOMS)."""
    if ROOM != 'booth':
        srcs = ROOMS[ROOM]['lights']()
        srcs.update(more)
        return srcs
    srcs = {'spot': (SPOT, 4200.0, 0.3)}
    for i, c in enumerate(CANDLES):
        srcs[f'candle{i}'] = (c + [0, 56, 0], 520.0, 0.12)
    srcs.update(more)
    return srcs


# ---------- light ----------

VELVET = ('seam', 'crest', 'shoulder', 'welt', 'seat-joint', 'piping', 'piping-low', 'roll-edge')


def velvet_k(P3):
    """How much of the booth's red a point on the velvet shows: more up the back and towards its middle, where the
    light from behind the booth's roll and the spot's spill fall."""
    q = P3 - BOOTH_C
    th = np.arctan2(q[:, 0], -q[:, 2])
    up = np.clip((P3[:, 1] - SEAT_Y + 120) / (BACK_TOP - SEAT_Y + 120), 0, 1)
    return np.clip((0.35 + 0.65 * up ** 1.4) * (0.55 + 0.45 * np.cos(th * 1.1)), 0, 1)


def catch(sc, lines, srcs):
    """Each line drawn in its weights; the pieces facing a light, kept as strokes of that light. The velvet's lines
    are kept besides as strokes of its red."""
    W = {1: [], 2: [], 3: []}
    lit = {k: [] for k in srcs}
    lit['velvet'] = []
    for ln in lines:
        for q, P3, N in sc.runs(ln, min_px=1.0):
            W[ln.w].append(q)
            if ln.tag in VELVET:
                k = velvet_k(P3)
                lit['velvet'].append((q, float(np.mean(k)), ln.tag))
            if N is None or ln.w == 3:
                continue
            for name, (src, reach, k0) in srcs.items():
                L = src - P3
                dist = np.linalg.norm(L, axis=1)
                L = L / dist[:, None]
                k = np.sum(N * L, 1) * np.clip(1.3 - dist / reach, 0, 1)
                on = k > k0
                cur = []
                for i, v in enumerate(list(on) + [False]):
                    if v:
                        cur.append(i)
                    elif cur:
                        if len(cur) > 2 and plen(q[cur[0]:cur[-1] + 1]) > 2:
                            lit[name].append((q[cur[0]:cur[-1] + 1], float(np.mean(k[cur]))))
                        cur = []
    return W, lit


def strokes(items, color, wmin, wmax, omin, omax, levels=4):
    """Strokes of a light, in a few weights: the pieces of each weight in one path (the drawing is sent whole in the
    page, twice over: it has to be light)."""
    groups = {}
    for seg, k in items:
        q = round(min(1, max(0, k)) * (levels - 1)) / (levels - 1)
        groups.setdefault(q, []).append(path(seg, .12))
    out = []
    for q, ds in sorted(groups.items()):
        w = wmin + (wmax - wmin) * q
        o = omin + (omax - omin) * q
        out.append(f'<path class="la-g" d="{"".join(ds)}" stroke-width="{w:.2f}" stroke-opacity="{o:.2f}" style="stroke:{color}"/>')
    return ''.join(out)


def grouped(items):
    """Paths of light drawn in a handful of styles: items (d, attrs), the same attrs merged into one path."""
    groups = {}
    for d, attrs in items:
        groups.setdefault(attrs, []).append(d)
    return ''.join(f'<path class="la-g" d="{"".join(ds)}" {attrs}/>' for attrs, ds in groups.items())


# ---------- glass ----------

def coupe(c, fill=0.72):
    """A champagne coupe 148 mm tall: its foot, its stem with a knop, its wide bowl; the champagne to `fill` of the bowl."""
    prof = [(0, 41), (1.5, 41.5), (3.2, 40), (4.5, 30), (6.5, 14), (9, 7.5), (14, 5.2), (40, 4.2), (60, 4.4), (66, 5.6),
            (70, 4.4), (88, 4.0), (94, 5.5), (97, 9), (99, 16), (101.5, 24), (105, 32), (111, 41), (118, 48.5),
            (126, 54), (134, 57.5), (142, 59.6), (148, 60.2)]
    g = Revolved(c, prof)
    liq_y = 97 + (148 - 97) * fill * 0.86
    return g, liq_y


def glass_lines(g, eye, liq_y=None, tag='coupe', wall=1.8):
    """A glass's lines: its rim (and the rim's inner edge), its outline (outer, and the inner wall where it shows), the
    foot's rims; the liquid's surface and meniscus; a reflection or two."""
    out = []
    top = g.y[-1]
    out.append(Line(g.ring(top - 0.3), 1, None, tag + '-rim'))
    out.append(Line(g.ring(top - 0.6, k=(g.r[-1] - wall) / g.r[-1]), 2, None, tag + '-rim-in'))
    for side in g.outline(eye):
        out.append(Line(side, 1, None, tag + '-side'))
    # the foot: its rim and the step where the stem rises
    out.append(Line(g.ring(1.0), 1, None, tag + '-foot'))
    out.append(Line(g.ring(4.2), 2, None, tag + '-foot-in'))
    if liq_y is not None:
        k = 1 - wall / float(np.interp(liq_y, g.y, g.r))
        out.append(Line(g.ring(liq_y, k=k), 2, None, tag + '-liquid'))
        out.append(Line(g.ring(liq_y + 0.8, k=k * 0.985), 3, None, tag + '-meniscus'))
    return out


def bubbles(g, liq_y, rng, n=7):
    out = []
    for _ in range(n):
        y = rng.uniform(100, liq_y - 3)
        r = float(np.interp(y, g.y, g.r)) * rng.uniform(.05, .6)
        a = rng.uniform(0, 2 * math.pi)
        c = g.c + [r * math.cos(a), y, r * math.sin(a)]
        out.append(Line(circle3(c, rng.uniform(.6, 1.2), normal=lens.dirs(c), n=10), 3, None, 'bubble'))
    return out


def gleam(g, c, y0=110, y1=142):
    """A gleam down a bowl, on its side towards the spot, a little off its middle."""
    side = np.cross([0, 1.0, 0], lens.dirs(c[None])[0]); side /= np.linalg.norm(side)
    tow = lens.dirs(c[None])[0] * [1, 0, 1]; tow /= np.linalg.norm(tow)
    ys = np.linspace(y0, y1, 12)
    rr = np.interp(ys, g.y, g.r) + 0.5
    dirv = -side * 0.55 + tow * 0.83
    return [Line(np.stack([c[0] + dirv[0] * rr, c[1] + ys, c[2] + dirv[2] * rr], -1), 3, None, 'gleam')]


def streams(g, ly, rng, y0=100):
    """Two threads of bubbles rising from the bottom of a bowl."""
    out = []
    for k in range(2):
        x0 = rng.uniform(-6, 6)
        for y in np.arange(y0, ly - 4, rng.uniform(4.5, 6.5)):
            c = g.c + [x0 + math.sin(y * .3) * .8, y, rng.uniform(-3, 3)]
            out.append(Line(circle3(c, .5 + (y - y0) * .012, normal=lens.dirs(c), n=8), 3, None, 'bubble'))
    return out


def champagne(glasses):
    """The champagne's surface in each glass, lit."""
    out = ''
    for g, ly in glasses:
        k = 1 - 1.8 / float(np.interp(ly, g.y, g.r))
        q = lens.proj(g.ring(ly, k=k))
        out += f'<path class="la-g" d="{path(q)}" stroke="#ffe2a8" stroke-width=".9" stroke-opacity=".75"/>'
    return out


def shadow(c, rx, ry, dy=1.0):
    """A soft shadow on the table under a thing standing at c (rx, ry in the drawing's px)."""
    s2 = lens.proj(np.asarray(c, float)[None])[0]
    return f'<ellipse cx="{fmt(s2[0])}" cy="{fmt(s2[1] + dy)}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="url(#{{id}}-sh)"/>'


# ---------- the side tables' candles ----------

CANDLES = [SIDE_TABLES[0] + [330.0, TOP_Y, 90.0], SIDE_TABLES[1] + [-330.0, TOP_Y, 70.0]]


def candle_lines(c):
    """A candle in a smoked glass: its rim, its sides, its base, the wax's top and the wick."""
    g = Revolved(c, [(0, 34), (2, 36), (80, 37.5), (84, 37.8)])
    out = [Line(g.ring(83.5), 1, None, 'candle-rim'), Line(g.ring(1.0), 1, None, 'candle-foot'),
           Line(g.ring(83, k=.92), 3, None, 'candle-rim-in'), Line(g.ring(34, k=.9), 2, None, 'wax')]
    for side in g.outline(lens.eye):
        out.append(Line(side, 1, None, 'candle-side'))
    out.append(Line(np.array([c + [0, 34, 0], c + [1.5, 47, 0]]), 2, None, 'wick'))
    return out


def candle_light(c):
    """The flame, its glow, and the glass lit from inside."""
    f = lens.proj(np.array([c + [1.5, 56, 0]]))[0]
    fl = (f'<path d="M{fmt(f[0])} {fmt(f[1] - 9)}c2.2 3.2 3 6 1.8 8.2-.8 1.4-2.8 1.6-3.8.2-1.1-1.9-.6-4.6 2-8.4z" fill="#fff2d6"/>'
          f'<circle cx="{fmt(f[0])}" cy="{fmt(f[1])}" r="34" fill="url(#{{id}}-candle)"/>')
    g = Revolved(c, [(0, 34), (2, 36), (80, 37.5), (84, 37.8)])
    body = ''
    for y, k in ((60, .9), (40, .95)):
        q = lens.proj(g.ring(y, k=k))
        body += f'<path class="la-g" d="{path(q)}" stroke="#ffc884" stroke-width=".7" stroke-opacity=".45"/>'
    return fl + body


# ---------- the birthday ----------

CAKE = np.array([-128.0, TOP_Y, 28.0])
CAKE_R, CAKE_H, BOARD_R = 126.0, 116.0, 152.0
COUPES_B = [np.array([182.0, TOP_Y, 18.0]), np.array([306.0, TOP_Y, 134.0])]


def cake(p):
    q = p - CAKE
    body = sd_cyl(q, np.array([0, 5 + CAKE_H / 2, 0]), CAKE_R, CAKE_H / 2, 16)
    board = sd_cyl(q, np.array([0, 2.5, 0]), BOARD_R, 2.5, 1)
    return np.minimum(body, board)


def sparkler():
    """The sparkler: a wire up out of the cake, its burning end, and the sparks: each thrown out from the burning end
    and falling as it goes, some forking once at their end."""
    base = CAKE + [6, 5 + CAKE_H, -4]
    tip = base + [10, 205, 6]
    rng = np.random.default_rng(23)
    sparks = []
    burn = tip + [0, -16, 0]
    for i in range(92):
        v = rng.normal(size=3)
        v[1] = abs(v[1]) * 0.6 + 0.15 if rng.uniform() < 0.7 else v[1] * 0.6
        v /= np.linalg.norm(v)
        o = burn + (tip - burn) * rng.uniform(0, 1)
        L = rng.uniform(40, 175) * (1.2 if v[1] > 0.4 else 1)
        ts_ = np.linspace(0, 1, 14)
        pts = o + np.outer(ts_ * L, v) + np.outer(ts_ ** 2, [0, -L * 0.22, 0])
        k = 1 - min(1, L / 190)
        sparks.append((pts, k))
        if rng.uniform() < 0.4:
            end = pts[-1]
            for _ in range(rng.integers(2, 4)):
                w = v + rng.normal(size=3) * 0.7
                w /= np.linalg.norm(w)
                l2 = rng.uniform(10, 34)
                sparks.append((end + np.outer(np.linspace(0, 1, 5) * l2, w), 0.2))
    return base, tip, burn, sparks


def birthday():
    sc, P, lines = stage_scene([('cake', Field(cake, CAKE + [-BOARD_R - 10, -2, -BOARD_R - 10], CAKE + [BOARD_R + 10, CAKE_H + 12, BOARD_R + 10], 3.0, 'cake'))])
    # the cake: its glaze's top edge where it rounds over, the drips down its side, the board's rim, reflections
    lines.append(Line(circle3(CAKE + [0, 5 + CAKE_H - 1, 0], CAKE_R - 14, n=360), 2, None, 'cake-top'))
    a = np.linspace(0, 2 * math.pi, 400)
    drip = 10 + 7 * np.abs(np.sin(a * 9)) ** 3 + 4 * np.abs(np.sin(a * 23 + 1)) ** 4
    lines.append(Line(np.stack([CAKE[0] + (CAKE_R + .4) * np.cos(a), CAKE[1] + 5 + CAKE_H - 6 - drip, CAKE[2] + (CAKE_R + .4) * np.sin(a)], -1), 3, None, 'drip'))
    lines.append(Line(circle3(CAKE + [0, 5.2, 0], BOARD_R - 1, n=360), 2, None, 'board'))
    for a in (-0.62, -0.54, 0.4):
        ys = np.linspace(CAKE[1] + 22, CAKE[1] + CAKE_H - 8, 12)
        side = lens.r * math.sin(a) + lens.dirs(CAKE[None])[0] * math.cos(a)
        side = side / np.linalg.norm(side[[0, 2]])
        pts = np.stack([CAKE[0] + side[0] * (CAKE_R + .3) + 0 * ys, ys, CAKE[2] + side[2] * (CAKE_R + .3) + 0 * ys], -1)
        lines.append(Line(pts, 3, None, 'glaze'))
    # the coupes, a gleam down each bowl, and the streams of bubbles rising from the bottom of each
    rng = np.random.default_rng(4)
    glasses = []
    for c in COUPES_B:
        g, ly = coupe(c)
        glasses.append((g, ly))
        lines += glass_lines(g, lens.eye, ly)
        lines += bubbles(g, ly, rng)
        lines += gleam(g, c)
    for g, ly in glasses:
        lines += streams(g, ly, rng)
    # the sparkler's wire
    base, tip, burn, sparks = sparkler()
    lines.append(Line(np.array([base, burn]), 1, None, 'wire'))
    W, lit = catch(sc, lines, light_sources(spark=(burn, 700.0, 0.16)))
    return W, lit, dict(glasses=glasses, burn=burn, tip=tip, sparks=sparks)


def birthday_light(lit, extra):
    light, shade = '', ''
    b = lens.proj(extra['burn'][None])[0]
    sp = strokes(lit.get('spark', []), '#ffcf8a', .6, 1.0, .35, .9)
    items = []
    for pts, k in extra['sparks']:
        q = lens.proj(pts)
        kq = round(k * 3) / 3
        items.append((path(q, .12), f'stroke-width="{.55 + .5 * kq:.2f}" stroke-opacity="{.45 + .5 * kq:.2f}" style="stroke:#ffe6b8"'))
    sparks = grouped(items)
    glow = (f'<circle cx="{fmt(b[0])}" cy="{fmt(b[1])}" r="70" fill="url(#{{id}}-glow)"/>'
            f'<circle cx="{fmt(b[0])}" cy="{fmt(b[1])}" r="3.2" fill="#fffaf0"/>')
    # the sparkler's reflection in the glaze on the cake's top
    rf = lens.proj((CAKE + [-34, 5 + CAKE_H + .5, 46])[None])[0]
    refl = f'<ellipse cx="{fmt(rf[0])}" cy="{fmt(rf[1])}" rx="5" ry="1.3" fill="#ffe7c2" opacity=".7"/>'
    top2 = lens.proj(circle3(CAKE + [8, 5 + CAKE_H + .5, -30], 46, n=60))
    tc = top2.mean(0)
    refl += f'<ellipse cx="{fmt(tc[0])}" cy="{fmt(tc[1])}" rx="{fmt((top2[:, 0].max() - top2[:, 0].min()) / 2)}" ry="{fmt((top2[:, 1].max() - top2[:, 1].min()) / 2)}" fill="url(#{{id}}-pool)" opacity=".8"/>'
    light += champagne(extra['glasses'])
    shade += shadow(CAKE, 60, 10) + ''.join(shadow(g.c, 24, 5) for g, _ in extra['glasses'])
    leaf = ''
    lrng = np.random.default_rng(17)
    for _ in range(9):
        a, r = lrng.uniform(0.3, 2.9), lrng.uniform(.62, .95) * (CAKE_R - 16)
        c3 = CAKE + [r * math.cos(a), 5 + CAKE_H + .6, r * math.sin(a)]
        quad = np.array([c3 + [lrng.uniform(-9, -4), 0, lrng.uniform(-6, -2)], c3 + [lrng.uniform(3, 8), 0, lrng.uniform(-7, -2)],
                         c3 + [lrng.uniform(4, 9), 0, lrng.uniform(2, 6)], c3 + [lrng.uniform(-7, -2), 0, lrng.uniform(2, 7)]])
        q = lens.proj(quad)
        leaf += f'<path d="M{fmt(q[0][0])} {fmt(q[0][1])}' + ''.join(f'L{fmt(x)} {fmt(y)}' for x, y in q[1:]) + 'Z" fill="#e9c27e" fill-opacity=".55" stroke="#ffe0a6" stroke-width=".4" stroke-opacity=".7"/>'
    light += refl + leaf + sp + sparks + glow
    return light, shade


# ---------- the bachelor party ----------

# (the things on the table are drawn a size up from life, as the photographs had them: at life size a tumbler is a
# speck on a table a metre and a bit across)
TUMBLERS = [np.array([-262.0, TOP_Y, -2.0]), np.array([-104.0, TOP_Y, 118.0])]
TUMBLER_PROF = [(0, 50.0), (1.8, 52.2), (3.8, 52.8), (78, 54.8), (117, 56.4), (119.5, 56.5)]
BASE_T, WALL_T, WHISKY_Y = 22.0, 4.0, 50.0
T_TOP, T_RIM = 119.5, 56.5
ASH, ASH_R, ASH_H = np.array([176.0, TOP_Y, -58.0]), 122.0, 38.0
ASH_BOWL_R, ASH_BOWL_D = 90.0, 19.0
NOTCH_Y = ASH_H - 11.0                      # the bottom of each rest
CIGAR_PHI = math.radians(142)               # the rest the cigar lies in: towards the front, to the left
CIGAR_R, CIGAR_L, ASH_L = 13.2, 196.0, 19.0
LIGHTER = np.array([352.0, TOP_Y, 150.0])
LIGHTER_H = np.array([25.0, 37.5, 8.6])     # a steel lighter's half-sizes
LIGHTER_R = rot([0, 1, 0], 28)              # turned a little towards us


def tumbler(c):
    return Revolved(c, TUMBLER_PROF)


def rest_dir(phi):
    return np.array([math.cos(phi), 0.0, math.sin(phi)])


def ashtray(p):
    q = p - ASH
    body = sd_cyl(q, np.array([0, ASH_H / 2, 0]), ASH_R, ASH_H / 2, 7)
    Rb = (ASH_BOWL_R ** 2 + ASH_BOWL_D ** 2) / (2 * ASH_BOWL_D)
    bowl = np.linalg.norm(q - [0, ASH_H - ASH_BOWL_D + Rb, 0], axis=1) - Rb
    d = smax(body, -bowl, 5)
    for k in range(4):
        u = rest_dir(math.radians(45) + k * math.pi / 2 + (CIGAR_PHI - math.radians(135)))
        notch = sd_round_cone(q, u * 76 + [0, NOTCH_Y + 15, 0], u * 148 + [0, NOTCH_Y + 15, 0], 15, 15)
        d = smax(d, -notch, 3)
    return d


def cigar_axis():
    """The cigar in its rest: its foot (the lit end) up over the bowl, its body across the rest, its head down on the
    table: the axis from the foot to the head, and the two."""
    u = rest_dir(CIGAR_PHI)
    n_pt = ASH + u * 112 + [0, NOTCH_Y + CIGAR_R + 1.5, 0]         # where it lies in the rest
    head = ASH + u * (112 + 118) + [0, CIGAR_R, 0]                 # its head on the table
    ax = head - n_pt
    ax /= np.linalg.norm(ax)
    foot = head - ax * CIGAR_L
    return foot, head, ax


def cigar(p):
    foot, head, ax = cigar_axis()
    burn = foot + ax * ASH_L
    body = sd_round_cone(p, burn + ax * 2, head - ax * 7, CIGAR_R, CIGAR_R - 0.6)
    capped = smax(body, -((p - burn) @ ax), 1.0)                    # cut square at the burning end
    ash = sd_round_cone(p, foot + ax * 4, burn + ax * 0.5, CIGAR_R - 1.2, CIGAR_R - 0.2)
    return np.minimum(capped, ash)


def lighter(p):
    return sd_round_box(p, LIGHTER + [0, LIGHTER_H[1], 0], LIGHTER_H, 2.6, LIGHTER_R)


def facing(c, pts, eps=0.04):
    """Which points on an upright surface of revolution about c face the eye."""
    n = (pts - c) * [1, 0, 1]
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return np.sum(n * lens.dirs(pts), 1) > eps


def runs_of(mask):
    out, cur = [], []
    for i, v in enumerate(list(mask) + [False]):
        if v:
            cur.append(i)
        elif cur:
            if len(cur) > 2:
                out.append(cur)
            cur = []
    return out


def tumbler_lines(g, rng):
    """A cut-crystal tumbler: its rim, its outline, its heavy base seen through the glass, the diamond cutting round
    its lower part (on the side towards us), the whisky's surface, and the ice."""
    out = [Line(g.ring(T_TOP - .3), 1, None, 'tumbler-rim'), Line(g.ring(T_TOP - .6, k=(T_RIM - WALL_T) / T_RIM), 2, None, 'tumbler-rim-in')]
    for side in g.outline(lens.eye):
        out.append(Line(side, 1, None, 'tumbler-side'))
    out.append(Line(g.ring(0.8), 1, None, 'tumbler-foot'))
    rf = float(np.interp(BASE_T, g.y, g.r))
    out.append(Line(g.ring(BASE_T, k=(rf - WALL_T) / rf), 2, None, 'tumbler-floor'))
    out.append(Line(g.ring(BASE_T - 5, k=(rf - WALL_T - 3) / rf), 3, None, 'tumbler-floor-in'))
    out.append(Line(g.ring(3.8, k=.985), 3, None, 'tumbler-foot-in'))
    # the cutting: two families of facets crossing, from the foot to a band a little over half way up, and a ring of
    # flutes above the band
    N, y0, y1 = 20, 5.0, 70.0
    ys = np.linspace(y0, y1, 50)
    for k in range(N):
        for sgn in (1, -1):
            a = k * 2 * math.pi / N + sgn * (ys - y0) / (y1 - y0) * (2 * math.pi / N) * 1.0
            rr = np.interp(ys, g.y, g.r) + 0.25
            pts = g.c + np.stack([rr * np.cos(a), ys, rr * np.sin(a)], -1)
            for run in runs_of(facing(g.c, pts)):
                out.append(Line(pts[run], 3, None, 'cut'))
    for yb in (y1 + 2, y1 + 6):
        band = g.ring(yb, k=1.006)
        for run in runs_of(facing(g.c, band)):
            out.append(Line(band[run], 3, None, 'cut-band'))
    # the whisky
    k = 1 - WALL_T / float(np.interp(WHISKY_Y, g.y, g.r))
    out.append(Line(g.ring(WHISKY_Y, k=k), 2, None, 'whisky'))
    out.append(Line(g.ring(WHISKY_Y + .9, k=k * .985), 3, None, 'whisky-meniscus'))
    return out


def ice_cube(c, size, R, liq_y, rng):
    """A clear cube of ice, its corners worn round: its faces' edges, front ones finer than those seen through it, and
    through the whisky fainter still; a crack and a few bubbles caught inside."""
    h = size / 2
    out, under = [], []
    for ax in range(3):
        for sg in (1, -1):
            nrm = np.zeros(3); nrm[ax] = sg
            u = np.zeros(3); u[(ax + 1) % 3] = 1
            v = np.zeros(3); v[(ax + 2) % 3] = 1
            # the face as a rounded square, in the cube's frame
            rc = 5.5
            t = np.linspace(0, 2 * math.pi, 120)
            sq = np.stack([np.clip(np.cos(t) * 1.6, -1, 1), np.clip(np.sin(t) * 1.6, -1, 1)], -1) * (h - rc)
            sq = sq + np.stack([np.cos(t), np.sin(t)], -1) * rc * (np.abs(np.stack([np.cos(t), np.sin(t)], -1)) > 0) * 0
            # a proper rounded square: corners as quarter circles
            pts2 = []
            for (sx, sy, a0) in ((1, 1, 0), (-1, 1, .5 * math.pi), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)):
                for a in np.linspace(a0, a0 + .5 * math.pi, 8):
                    pts2.append((sx * (h - rc) + rc * math.cos(a), sy * (h - rc) + rc * math.sin(a)))
            pts2.append(pts2[0])
            pts2 = np.array(pts2)
            local = nrm * h + np.outer(pts2[:, 0], u) + np.outer(pts2[:, 1], v)
            world = c + local @ R.T
            n_w = R @ nrm
            front = float(n_w @ lens.dirs(c[None])[0]) > 0
            # split at the whisky's surface
            below = world[:, 1] < liq_y
            for run in runs_of(~below):
                out.append(Line(world[run], 1 if front else 2, None, 'ice', hide=True))
            for run in runs_of(below):
                under.append((world[run], front))
    # a crack, and bubbles caught in the middle
    a = c + R @ np.array([-h * .5, h * .2, h * .3])
    pts = [a]
    for _ in range(6):
        pts.append(pts[-1] + R @ (rng.normal(size=3) * [3.5, 2.5, 3.5] + [3.5, -1, -1]))
    out.append(Line(np.array(pts), 3, None, 'ice-crack'))
    for _ in range(5):
        b = c + R @ (rng.uniform(-.35, .35, 3) * size)
        out.append(Line(circle3(b, rng.uniform(.5, 1.1), normal=lens.dirs(b), n=8), 3, None, 'ice-bubble'))
    return out, under


def ashtray_lines(P):
    """The ashtray's creases (its outline comes from its solid): the top's outer edge and the bowl's rim, broken by the
    rests; each rest's curve; a few flakes of ash in the bowl."""
    out = []
    f = P['ashtray']
    rests = [math.radians(45) + k * math.pi / 2 + (CIGAR_PHI - math.radians(135)) for k in range(4)]
    a = np.linspace(0, 2 * math.pi, 600)
    off = np.min(np.abs(((a[:, None] - np.array(rests)[None]) + math.pi) % (2 * math.pi) - math.pi), 1)
    for r, w, tag, gap in ((ASH_R - 3.5, 1, 'ash-edge', .17), (ASH_BOWL_R + 2.5, 2, 'ash-bowl', .2)):
        pts = ASH + np.stack([r * np.cos(a), np.full_like(a, ASH_H - .5), r * np.sin(a)], -1)
        keep = off > gap
        for run in runs_of(keep):
            q = f.snap(pts[run], 6)
            out.append(Line(q, w, f.grad(q), tag))
    # its foot, where its side stands on the table
    pts = ASH + np.stack([(ASH_R - 1.5) * np.cos(a), np.full_like(a, 2.2), (ASH_R - 1.5) * np.sin(a)], -1)
    q = f.snap(pts, 6)
    out.append(Line(q, 1, f.grad(q), 'ash-foot'))
    # each rest: the U it cuts through the rim, where it leaves the outer wall and where it opens into the bowl
    for phi in rests:
        u = rest_dir(phi)
        side = np.array([-u[2], 0, u[0]])
        for r0, w in ((ASH_R + 2, 1), (ASH_BOWL_R + 6, 2)):
            ps = np.linspace(math.pi * 1.02, math.pi * 1.98, 50)
            ctr = ASH + u * r0 + [0, NOTCH_Y + 15, 0]
            pts = ctr + np.outer(np.cos(ps) * 15.3, side) + np.outer(np.sin(ps) * 15.3, [0, 1.0, 0])
            pts = pts[pts[:, 1] < ASH[1] + ASH_H + .5]
            if len(pts) > 3:
                q = f.snap(pts, 8)
                out.append(Line(q, w, f.grad(q), 'ash-rest'))
    rng = np.random.default_rng(5)
    for _ in range(7):
        c = ASH + [rng.uniform(-38, 38), ASH_H - ASH_BOWL_D + 1.5, rng.uniform(-38, 38)]
        c = f.snap(c[None], 6)[0] + [0, .8, 0]
        k = rng.uniform(2, 5)
        t = np.linspace(0, 2 * math.pi, 9)
        pts = c + np.stack([np.cos(t) * k * rng.uniform(.7, 1.3, 9), np.zeros(9), np.sin(t) * k * rng.uniform(.7, 1.3, 9)], -1)
        out.append(Line(pts, 3, None, 'ash-flake'))
    return out


def cigar_lines(P):
    """The cigar's own lines: the ring where it burns, the ash's ridges, the band near its head, the cap, the
    wrapper's seam winding round it, and a vein or two."""
    foot, head, ax = cigar_axis()
    out = []
    side = np.cross(ax, [0, 1.0, 0]); side /= np.linalg.norm(side)
    up = np.cross(side, ax)

    def ring(t, r, tag, w=2, n=160):
        c = foot + ax * t
        a = np.linspace(0, 2 * math.pi, n)
        pts = c + np.outer(np.cos(a) * r, side) + np.outer(np.sin(a) * r, up)
        nrm = (pts - c) / r
        return Line(pts, w, nrm, tag)

    out.append(ring(ASH_L + .3, CIGAR_R + .25, 'ember', 2))
    rng = np.random.default_rng(9)
    for t in np.linspace(5, ASH_L - 3, 4):
        a = np.linspace(0, 2 * math.pi, 120)
        rr = CIGAR_R - 0.6 + rng.normal(0, .25, 120).cumsum() * 0.05
        c = foot + ax * (t + rng.normal(0, .8))
        pts = c + np.outer(np.cos(a) * rr, side) + np.outer(np.sin(a) * rr, up)
        out.append(Line(pts, 3, (pts - c) / CIGAR_R, 'ash-ridge'))
    for t in (CIGAR_L - 40, CIGAR_L - 21):
        out.append(ring(t, CIGAR_R - .1, 'band', 2))
    out.append(ring(CIGAR_L - 11, CIGAR_R - .5, 'cap', 3))
    # the wrapper's seam, winding from the band down to the burning end
    t = np.linspace(ASH_L + 2, CIGAR_L - 42, 300)
    a = t / 38.0 * 2 * math.pi + 1.0
    rr = CIGAR_R + .15
    pts = foot + np.outer(t, ax) + np.outer(np.cos(a) * rr, side) + np.outer(np.sin(a) * rr, up)
    out.append(Line(pts, 3, (pts - foot - np.outer(t, ax)) / rr, 'wrapper'))
    for a0 in (2.2, 3.4):
        t = np.linspace(ASH_L + 8, CIGAR_L - 46, 40)
        a = a0 + np.sin(t / 23) * .12
        pts = foot + np.outer(t, ax) + np.outer(np.cos(a) * rr, side) + np.outer(np.sin(a) * rr, up)
        out.append(Line(pts, 3, (pts - foot - np.outer(t, ax)) / rr, 'vein'))
    return out


def lighter_lines(P):
    """The lighter's edges (a box worn smooth), the line where the lid closes, the hinge on its side."""
    out = []
    R, H, c = LIGHTER_R, LIGHTER_H, LIGHTER + [0, LIGHTER_H[1], 0]
    f = P['lighter']
    # every edge of the box, set in from its corners, snapped onto the rounded edge
    corners = np.array([[sx, sy, sz] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)], float)
    for i in range(8):
        for j in range(i + 1, 8):
            d = corners[j] - corners[i]
            if np.count_nonzero(d) != 1:
                continue
            a, b = corners[i] * H, corners[j] * H
            ax_ = np.nonzero(d)[0][0]
            t = np.linspace(0, 1, 60)
            pts = a + np.outer(t, b - a)
            pts[:, ax_] = np.clip(pts[:, ax_], -H[ax_] + 2.6, H[ax_] - 2.6)
            pts = c + (pts * (1 - .6 / H)) @ R.T
            q = f.snap(pts, 5)
            out.append(Line(q, 2, f.grad(q), 'steel-edge'))
    # the lid's line, round the case a third of the way down from its top
    y = 2 * H[1] * .64 - H[1]
    loop = np.array([[-H[0], y, -H[2]], [H[0], y, -H[2]], [H[0], y, H[2]], [-H[0], y, H[2]], [-H[0], y, -H[2]]])
    pts = np.concatenate([np.linspace(loop[i], loop[i + 1], 40) for i in range(4)])
    pts = c + (pts * [1.02, 1, 1.05]) @ R.T
    q = f.snap(pts, 5)
    out.append(Line(q, 2, f.grad(q), 'lid'))
    # the grain of the brushed steel down its face
    for x0 in np.linspace(-H[0] + 5, H[0] - 5, 7):
        pts = np.array([c + R @ np.array([x0, y, H[2] + .35]) for y in np.linspace(-H[1] + 5, y - 3 if False else H[1] - 5, 12)])
        out.append(Line(pts, 3, None, 'grain'))
    # the hinge: a barrel down the back edge of its right side, in knuckles
    hc = np.array([H[0] - 1.5, 0, -H[2] - .6])
    for yy in np.linspace(y - 9, y + 9, 5):
        a = c + R @ (hc + [0, yy, 0])
        out.append(Line(np.array([a + R @ [0, -1.6, 0], a + R @ [0, 1.6, 0]]), 3, None, 'hinge'))
    return out


def smoke(rng, start):
    """The cigar's smoke: three threads from the burning end, rising, twisting round each other, opening out."""
    threads = []
    ph0 = rng.uniform(0, 6)
    for k in range(5):
        t = np.linspace(0, 1, 220)
        h = t * 760 * (1 - .08 * k)
        amp = 2 + (46 + 14 * k) * t ** 1.5
        x = amp * np.sin(t * (7.0 + .6 * k) + ph0 + k * 1.3) + 34 * t ** 2 * np.sin(t * 3 + k)
        z = amp * .6 * np.cos(t * (5.6 + .5 * k) + ph0 + k * 1.1)
        # a curl, where the thread folds over on itself, part way up
        c0 = .42 + .07 * k
        curl = np.exp(-((t - c0) / .05) ** 2)
        x += curl * 16 * np.sin((t - c0) * 60 + k)
        h -= curl * 10 * np.cos((t - c0) * 60 + k)
        pts = start + np.stack([x - 40 * t ** 1.4, h, z], -1)
        threads.append(pts)
    return threads


def bachelor():
    use('bar')
    objs = [('ashtray', Field(ashtray, ASH + [-ASH_R - 6, -2, -ASH_R - 6], ASH + [ASH_R + 6, ASH_H + 4, ASH_R + 6], 1.8, 'ashtray'))]
    foot, head, ax = cigar_axis()
    lo, hi = np.minimum(foot, head) - 16, np.maximum(foot, head) + 16
    objs.append(('cigar', Field(cigar, lo, hi, 1.0, 'cigar')))
    objs.append(('lighter', Field(lighter, LIGHTER + [-38, -2, -38], LIGHTER + [38, 80, 38], 1.0, 'lighter')))
    sc, P, lines = stage_scene(objs)
    rng = np.random.default_rng(12)
    glasses, ices, unders = [], [], []
    for i, c in enumerate(TUMBLERS):
        g = tumbler(c)
        glasses.append(g)
        lines += tumbler_lines(g, rng)
        # one big clear cube in each, floating tipped over on an edge, so that its top and two of its sides show
        Rz = rot([0, 1, 0], 38 - 20 * i) @ rot([1, 0, 0], 31 - 4 * i) @ rot([0, 0, 1], 12 + 10 * i)
        ic = c + [1 - 4 * i, BASE_T + 38.0, -2 + 3 * i]
        il, iu = ice_cube(ic, 54.0, Rz, c[1] + WHISKY_Y, rng)
        lines += il
        unders += iu
        ices.append((ic, 54.0, Rz))
        lines += gleam(g, c, 30, 110)
    lines += ashtray_lines(P)
    lines += cigar_lines(P)
    lines += lighter_lines(P)
    ember = foot + ax * (ASH_L * .6)
    W, lit = catch(sc, lines, light_sources(ember=(ember, 260.0, 0.1)))
    return W, lit, dict(glasses=glasses, ices=ices, unders=unders, ember=ember, foot=foot, head=head, ax=ax, smoke=smoke(rng, foot + ax * 3 + [0, 6, 0]))


def bachelor_light(lit, extra):
    light, shade = '', ''
    # the whisky, amber in the glass, and the light it throws down onto the concrete
    for g in extra['glasses']:
        rin = float(np.interp(WHISKY_Y, g.y, g.r)) - WALL_T
        rf = float(np.interp(BASE_T, g.y, g.r))
        body = np.vstack([lens.proj(g.ring(WHISKY_Y, k=rin / float(np.interp(WHISKY_Y, g.y, g.r)), n=90)),
                          lens.proj(g.ring(BASE_T, k=(rf - WALL_T) / rf, n=90))])
        hull = convex_hull(body)
        light += f'<path d="{path(hull, closed=True)}" fill="url(#{{id}}-whisky)"/>'
        base = np.vstack([lens.proj(g.ring(BASE_T, k=.92, n=60)), lens.proj(g.ring(1.0, n=60))])
        light += f'<path d="{path(convex_hull(base), closed=True)}" fill="#e0a050" fill-opacity=".1"/>'
        surf = lens.proj(g.ring(WHISKY_Y, k=1 - WALL_T / 55, n=120))
        light += f'<path class="la-g" d="{path(surf)}" stroke="#ffc678" stroke-width=".8" stroke-opacity=".7"/>'
        cz = lens.proj((g.c + [0, 0, 46])[None])[0]
        shade += shadow(g.c, 34, 8)
        light += f'<ellipse cx="{fmt(cz[0])}" cy="{fmt(cz[1])}" rx="27" ry="5.6" fill="url(#{{id}}-caustic)"/>'
    # the ice under the whisky: seen through it, its edges gone amber, the whisky paler where the ice displaces it
    for pts, front in extra['unders']:
        q = lens.proj(pts)
        light += f'<path class="la-g" d="{path(q)}" stroke="#ffe3b8" stroke-width="{.8 if front else .55}" stroke-opacity="{.6 if front else .32}"/>'
    for c, size, R in extra['ices']:
        corners = np.array([c + R @ (np.array([sx, sy, sz]) * size / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)])
        corners[:, 1] = np.minimum(corners[:, 1], TUMBLERS[0][1] + WHISKY_Y)
        light += f'<path d="{path(convex_hull(lens.proj(corners)), closed=True)}" fill="#fff6e8" fill-opacity=".09"/>'
    # the ice: the spot caught along the edges of its top, and a cold glow in it
    for c, size, R in extra['ices']:
        h = size / 2
        top_axis = int(np.argmax(np.abs(R[1, :])))
        sg = np.sign(R[1, top_axis])
        nrm = np.zeros(3); nrm[top_axis] = sg
        u = np.zeros(3); u[(top_axis + 1) % 3] = 1
        v = np.zeros(3); v[(top_axis + 2) % 3] = 1
        for e0, e1, o in ((u + v, u - v, .85), (u + v, -u + v, .6), (-u - v, u - v, .35)):
            a = c + R @ (nrm * h + e0 * (h - 6))
            b = c + R @ (nrm * h + e1 * (h - 6))
            q = lens.proj(np.linspace(a, b, 12))
            light += f'<path class="la-g" d="{path(q)}" stroke="#fffaf0" stroke-width=".9" stroke-opacity="{o:.2f}"/>'
        corner = lens.proj((c + R @ (nrm * h + (u + v) * (h - 6)))[None])[0]
        light += f'<circle cx="{fmt(corner[0])}" cy="{fmt(corner[1])}" r="5" fill="url(#{{id}}-glint)"/>'
    # the cigar: its wrapper's brown, its band's gold, the ash grey at its end
    foot, head, ax = extra['foot'], extra['head'], extra['ax']
    side = np.cross(ax, [0, 1.0, 0]); side /= np.linalg.norm(side)
    up = np.cross(side, ax)

    def tube(t0, t1, r, n=48):
        a = np.linspace(0, 2 * math.pi, n)
        ring = lambda t: foot + ax * t + np.outer(np.cos(a) * r, side) + np.outer(np.sin(a) * r, up)
        return convex_hull(lens.proj(np.vstack([ring(t0), ring(t1)])))
    light += f'<path d="{path(tube(ASH_L + 1, CIGAR_L - 6, CIGAR_R), closed=True)}" fill="#6b4126" fill-opacity=".34"/>'
    light += f'<path d="{path(tube(CIGAR_L - 40, CIGAR_L - 21, CIGAR_R + .2), closed=True)}" fill="#d9ae5e" fill-opacity=".5"/>'
    light += f'<path d="{path(tube(3, ASH_L, CIGAR_R - .6), closed=True)}" fill="#a39b92" fill-opacity=".42"/>'
    # the lighter: brushed steel, the spot running down its face in a band, its top edge bright
    R, H, c = LIGHTER_R, LIGHTER_H, LIGHTER + [0, LIGHTER_H[1], 0]
    face = [c + R @ np.array([x, y, H[2] + .3]) for x, y in ((-H[0] + 2, -H[1] + 2), (H[0] - 2, -H[1] + 2), (H[0] - 2, H[1] - 2), (-H[0] + 2, H[1] - 2))]
    fq = lens.proj(np.array(face))
    light += f'<path d="{path(np.vstack([fq, fq[:1]]), closed=True)}" fill="url(#{{id}}-steel)"/>'
    for x0, o in ((-H[0] * .42, .55), (-H[0] * .3, .3), (H[0] * .55, .18)):
        q = lens.proj(np.array([c + R @ np.array([x0, y, H[2] + .4]) for y in np.linspace(-H[1] + 4, H[1] - 4, 10)]))
        light += f'<path class="la-g" d="{path(q)}" stroke="#ffffff" stroke-width=".8" stroke-opacity="{o:.2f}"/>'
    q = lens.proj(np.array([c + R @ np.array([x, H[1] - .4, H[2] - 1.2]) for x in np.linspace(-H[0] + 3, H[0] - 3, 10)]))
    light += f'<path class="la-g" d="{path(q)}" stroke="#fffaf0" stroke-width="1" stroke-opacity=".8"/>'
    # the ashtray's polished side: the room's light lying along it in a band
    a = np.linspace(math.radians(40), math.radians(150), 60)
    for yy, o in ((ASH_H * .62, .42), (ASH_H * .5, .16)):
        q = lens.proj(ASH + np.stack([(ASH_R + .4) * np.cos(a), np.full_like(a, yy), (ASH_R + .4) * np.sin(a)], -1))
        light += f'<path class="la-g" d="{path(q)}" stroke="url(#{{id}}-band)" stroke-width="1" stroke-opacity="{o}"/>'
    x0, x1 = lens.proj(ASH + [[(ASH_R) * math.cos(a[-1]), 0, (ASH_R) * math.sin(a[-1])], [(ASH_R) * math.cos(a[0]), 0, (ASH_R) * math.sin(a[0])]])[:, 0]
    defs_x = (x0, x1)
    # the ember, and its glow on the ash and the bowl
    e = lens.proj(extra['ember'][None])[0]
    ring = lens.proj(extra['foot'] + extra['ax'] * (ASH_L + .3))
    light += (f'<circle cx="{fmt(e[0])}" cy="{fmt(e[1])}" r="40" fill="url(#{{id}}-ember)"/>'
              f'<circle cx="{fmt(ring[0][0] if ring.ndim > 1 else ring[0])}" cy="{fmt(ring[0][1] if ring.ndim > 1 else ring[1])}" r="2.4" fill="#ffb070" fill-opacity=".9"/>')
    light += strokes(lit.get('ember', []), '#ff8a4a', .6, 1.1, .35, .85)
    # the smoke: up out of the dark into the spot, and gone
    sm = ''
    for i, pts in enumerate(extra['smoke']):
        q = lens.proj(pts)
        sm += f'<path class="la-g" d="{path(q, .15)}" stroke="url(#{{id}}-smoke)" stroke-width="{1.1 - .15 * i:.2f}"/>'
    y0 = lens.proj(extra['smoke'][0][:1])[0][1]
    y1 = lens.proj(extra['smoke'][0][-1:])[0][1]
    light += sm
    shade += shadow(ASH, 62, 12) + shadow(LIGHTER, 16, 4)
    defs = (f'<linearGradient id="{{id}}-band" gradientUnits="userSpaceOnUse" x1="{fmt(defs_x[0])}" y1="0" x2="{fmt(defs_x[1])}" y2="0">'
            '<stop offset="0" stop-color="#fffaf0" stop-opacity="0"/><stop offset=".45" stop-color="#fffaf0" stop-opacity="1"/><stop offset="1" stop-color="#fffaf0" stop-opacity="0"/></linearGradient>'
            f'<linearGradient id="{{id}}-smoke" gradientUnits="userSpaceOnUse" x1="0" y1="{fmt(y0)}" x2="0" y2="{fmt(y1)}">'
            '<stop offset="0" stop-color="#fff1e0" stop-opacity=".0"/><stop offset=".05" stop-color="#fff1e0" stop-opacity=".75"/>'
            '<stop offset=".45" stop-color="#ffe9d2" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9d2" stop-opacity="0"/></linearGradient>')
    return light, shade, defs


def convex_hull(pts):
    pts = sorted(map(tuple, np.round(pts, 3)))
    if len(pts) < 3:
        return np.array(pts)

    def half(ps):
        h = []
        for p in ps:
            while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(p)
        return h
    lower, upper = half(pts), half(pts[::-1])
    return np.array(lower[:-1] + upper[:-1] + [lower[0]])


# ---------- the corporate night ----------

BUCKET = np.array([-14.0, TOP_Y, -112.0])
BK_PROF = [(0, 100.0), (3, 103.0), (9, 103.5), (12, 99.5), (17, 99.5), (21, 104.0), (232, 121.0), (238, 124.5),
           (243, 127.5), (249, 127.5), (254, 125.0), (256, 121.0)]
BK_TOP, BK_FILL, BK_WALL = 256.0, 226.0, 3.2
BK_HANDLE_Y = 196.0
MAGNUM_O = BUCKET + [-16.0, 18.0, 8.0]                  # where the magnum's foot stands on the bucket's floor
MAGNUM_R = rot([1, 0, 1], -19.0)                         # leaning back and to the right, against the rim
CORP_COUPES = []
for r_, angs in ((230.9, (162.6, 122.2, 54.7, -5.0)), (445.3, (149.4, 120.0, 85.9, 63.1, 32.3))):
    for a_ in angs:
        CORP_COUPES.append(BUCKET * [1, 1, 1] + [r_ * math.cos(math.radians(a_)), 0.0, r_ * math.sin(math.radians(a_))])


def bucket_r(y):
    ys, rs = np.array(BK_PROF).T
    return np.interp(y, ys, rs)


def sd_torus(q, R, r):
    """A torus in its own frame: round the y axis, major radius R, minor r."""
    return np.hypot(np.hypot(q[:, 0], q[:, 2]) - R, q[:, 1]) - r


def bucket(p):
    q = p - BUCKET
    r = np.hypot(q[:, 0], q[:, 2])
    y = q[:, 1]
    ro = bucket_r(y)
    outer = np.maximum(np.maximum(r - ro, -y), y - BK_TOP)
    wall = np.maximum(outer, (ro - BK_WALL) - r)
    fill = np.maximum(outer, y - BK_FILL)                # (the ice, packed in to below the rim, is the solid's top)
    d = np.minimum(wall, fill)
    # the ring handles, hanging either side from their bosses
    for sx in (-1, 1):
        rb = float(bucket_r(BK_HANDLE_Y))
        boss = np.hypot(np.hypot(q[:, 1] - BK_HANDLE_Y, q[:, 2]), np.maximum(np.abs(q[:, 0] - sx * (rb + 4)) - 5, 0)) - 7
        hq = np.stack([q[:, 2], q[:, 0] - sx * (rb + 9.5), q[:, 1] - (BK_HANDLE_Y - 25)], -1)   # ring in the y-z plane
        ring = sd_torus(hq, 25.0, 3.4)
        d = np.minimum(d, np.minimum(boss, ring))
    return d


def magnum_local(q):
    """A magnum of champagne, in its own frame (its axis up y, its foot at 0): 1.5 l, 400 mm tall."""
    body = sd_cyl(q, np.array([0, 136.0, 0]), 58.0, 132.0, 12.0)
    shoulder = sd_round_cone(q, np.array([0, 262.0, 0]), np.array([0, 338.0, 0]), 50.0, 17.5)
    d = smin(body, shoulder, 38.0)
    neck = sd_round_cone(q, np.array([0, 330.0, 0]), np.array([0, 394.0, 0]), 17.6, 16.4)
    d = smin(d, neck, 8.0)
    lip = sd_torus(q - [0, 391.0, 0], 16.2, 3.6)
    cap = sd_cyl(q, np.array([0, 397.5, 0]), 15.5, 3.0, 1.2)
    return np.minimum(np.minimum(d, lip), cap)


def ice_heap(seed=21, n=13):
    """Ice heaped round the bottle where it leaves the bucket: cubes round its neck, tumbled."""
    rng = np.random.default_rng(seed)
    ax = MAGNUM_R @ np.array([0, 1.0, 0])
    t = (BK_FILL + 6 - 18) / ax[1]
    at = MAGNUM_O + ax * t                                 # where the bottle's axis meets the ice
    cubes = []
    tries = 0
    while len(cubes) < n and tries < 2000:
        tries += 1
        a = rng.uniform(0, 2 * math.pi)
        rr = rng.uniform(82, 112)
        c = np.array([at[0] + rr * math.cos(a), BUCKET[1] + BK_FILL + rng.uniform(-2, 14), at[2] + rr * math.sin(a)])
        if np.hypot(c[0] - BUCKET[0], c[2] - BUCKET[2]) > float(bucket_r(BK_FILL)) - 26:
            continue
        sz = rng.uniform(34, 46)
        if any(np.linalg.norm(c - c2) < (sz + s2) * .52 for c2, s2, _ in cubes):
            continue
        R = rot(rng.normal(size=3), rng.uniform(15, 60))
        cubes.append((c, sz, R))
    return cubes


ICE = ice_heap()


def ice_field(p):
    d = None
    for c, sz, R in ICE:
        di = sd_round_box(p, c, [sz / 2] * 3, 5.0, R)
        d = di if d is None else np.minimum(d, di)
    return d


def bucket_lines(P):
    """The bucket's own lines: the beads of its foot and rim, the inside of the rim above the ice, the drops of water
    standing on its side."""
    out = []
    f = P['bucket']
    for y, w, k in ((250.0, 1, 1.0), (240.5, 2, 1.0), (14.5, 2, 1.0), (5.5, 2, 1.0), (21.5, 3, 1.0)):
        pts = BUCKET + np.stack([np.cos(np.linspace(0, 2 * math.pi, 600)) * (float(bucket_r(y)) + .2) * k, np.full(600, y),
                                 np.sin(np.linspace(0, 2 * math.pi, 600)) * (float(bucket_r(y)) + .2) * k], -1)
        q = f.snap(pts, 6)
        out.append(Line(q, w, f.grad(q), 'bucket-bead'))
    # the inner face of the rim, down to the ice
    a = np.linspace(0, 2 * math.pi, 600)
    ri = float(bucket_r(BK_TOP - 6)) - BK_WALL - .3
    out.append(Line(BUCKET + np.stack([ri * np.cos(a), np.full_like(a, BK_FILL + 2), ri * np.sin(a)], -1), 2, None, 'bucket-in'))
    # drops of water standing on its side, on the side towards us
    rng = np.random.default_rng(8)
    for _ in range(70):
        y = rng.uniform(30, 225)
        a = rng.uniform(math.radians(25), math.radians(155))
        r = float(bucket_r(y)) + .6
        c = BUCKET + [r * math.cos(a), y, r * math.sin(a)]
        nrm = np.array([math.cos(a), 0, math.sin(a)])
        sz = rng.uniform(.9, 2.6)
        out.append(Line(circle3(c, (sz * .8, sz), normal=nrm, n=10, up=[0, 1, 0]), 3, None, 'drop'))
    return out


def magnum_lines(F):
    """The magnum's: the foil's edge round its shoulder, the cage's wires over the cork, the lip's bead, the collar."""
    out = []
    a = np.linspace(0, 2 * math.pi, 400)
    # the foil's torn edge, scalloped, round the top of the shoulder
    y = 304 + 4 * np.sin(a * 9) + 2.5 * np.sin(a * 23 + 1)
    r_at = lambda yy: np.interp(yy, [262, 300, 320, 338], [56, 36, 24, 17.6])
    pts = np.stack([r_at(y) * np.cos(a), y, r_at(y) * np.sin(a)], -1)
    q = F.snap(F.world(pts), 6)
    out.append(Line(q, 2, F.grad(q), 'foil'))
    # the collar label, a band round the neck
    for yy in (342.0, 362.0):
        pts = np.stack([17.9 * np.cos(a), np.full_like(a, yy), 17.9 * np.sin(a)], -1)
        q = F.snap(F.world(pts), 6)
        out.append(Line(q, 2, F.grad(q), 'collar'))
    # the cage: the plate on the cork, four legs down to the wire round the lip, and that wire
    for k in range(4):
        b = k * math.pi / 2 + .4
        leg = np.stack([np.linspace(14.5, 17.2, 12) * math.cos(b), np.linspace(399.5, 386.0, 12), np.linspace(14.5, 17.2, 12) * math.sin(b)], -1)
        q = F.snap(F.world(leg), 6)
        out.append(Line(F.world(leg) + 0 * q, 3, None, 'cage'))
    out.append(Line(F.world(np.stack([19.4 * np.cos(a), np.full_like(a, 386.0), 19.4 * np.sin(a)], -1)), 2, None, 'cage-wire'))
    out.append(Line(F.world(np.stack([12.0 * np.cos(a), np.full_like(a, 400.6), 12.0 * np.sin(a)], -1)), 3, None, 'cage-plate'))
    return out


def ice_lines(P):
    """Each cube's edges where they show (the rest of each is hidden by the others and by the bottle)."""
    out = []
    f = P['ice']
    for c, sz, R in ICE:
        h = sz / 2
        corners = np.array([[sx, sy, sz_] for sx in (-1, 1) for sy in (-1, 1) for sz_ in (-1, 1)], float)
        for i in range(8):
            for j in range(i + 1, 8):
                d = corners[j] - corners[i]
                if np.count_nonzero(d) != 1:
                    continue
                pts = np.linspace(corners[i], corners[j], 30) * (h - 1.5)
                ax_ = np.nonzero(d)[0][0]
                pts[:, ax_] *= (h - 5) / (h - 1.5)
                world = c + pts @ R.T
                q = f.snap(world, 6)
                out.append(Line(q, 2, f.grad(q), 'ice-edge'))
    return out


def corporate():
    use('banquet')
    mag = Placed(Field(magnum_local, [-62, -2, -62], [62, 404, 62], 2.0, 'magnum'), MAGNUM_R, MAGNUM_O)
    objs = [('bucket', Field(bucket, BUCKET + [-170, -2, -140], BUCKET + [170, BK_TOP + 4, 140], 1.6, 'bucket')),
            ('magnum', mag),
            ('ice', Field(ice_field, BUCKET + [-150, BK_FILL - 40, -150], BUCKET + [150, BK_FILL + 50, 150], 1.4, 'ice'))]
    sc, P, lines = stage_scene(objs)
    lines += bucket_lines(P)
    lines += magnum_lines(mag)
    lines += ice_lines(P)
    rng = np.random.default_rng(6)
    glasses = []
    for c in CORP_COUPES:
        g, ly = coupe(c)
        glasses.append((g, ly))
        lines += glass_lines(g, lens.eye, ly)
        lines += bubbles(g, ly, rng, n=5)
        lines += gleam(g, c)
    for g, ly in glasses:
        lines += streams(g, ly, rng)
    W, lit = catch(sc, lines, light_sources())
    return W, lit, dict(glasses=glasses, mag=mag)


def body_fill(rings, color='#050506', o=.94):
    """A solid's body, filled: the hull of its rings in the drawing."""
    return f'<path d="{path(convex_hull(lens.proj(np.vstack(rings))), closed=True)}" fill="{color}" fill-opacity="{o}"/>'


def corporate_light(lit, extra):
    light, shade = '', ''
    # the bottle's black glass and the bucket's steel, solid (under the spot's light, which falls on them)
    mag = extra['mag']
    a = np.linspace(0, 2 * math.pi, 90)
    under = ''
    for y0, y1, r0, r1 in ((150, 262, 58.5, 58.5), (262, 300, 58.5, 40), (300, 338, 40, 18.5), (338, 401, 18.5, 18.5)):
        under += body_fill([mag.world(np.stack([r0 * np.cos(a), np.full_like(a, y0), r0 * np.sin(a)], -1)),
                            mag.world(np.stack([r1 * np.cos(a), np.full_like(a, y1), r1 * np.sin(a)], -1))], '#0a0d0b', .96)
    under += body_fill([circle3(BUCKET + [0, BK_TOP - 2, 0], float(bucket_r(BK_TOP - 2)), n=90), circle3(BUCKET, 103.5, n=90)], '#0b0b0d', .9)
    light += champagne(extra['glasses'])
    for g, _ in extra['glasses']:
        shade += shadow(g.c, 24, 5)
    shade += shadow(BUCKET, 66, 13)
    # the steel: the spot down the bucket's front in a bright band and a soft one, the booth's red round its sides
    def streak(a_deg, color, w, o, y0=26, y1=236):
        a = math.radians(a_deg)
        ys = np.linspace(y0, y1, 30)
        rr = bucket_r(ys) + .5
        q = lens.proj(BUCKET + np.stack([rr * math.cos(a), ys, rr * math.sin(a)], -1))
        return f'<path class="la-g" d="{path(q)}" stroke-width="{w}" stroke-opacity="{o}" style="stroke:{color}"/>'
    light += streak(103, '#ffffff', 1.6, .55) + streak(97, '#ffffff', .6, .5) + streak(72, '#fff4e4', .9, .28)
    light += streak(152, 'var(--la-red)', 1.2, .55) + streak(24, 'var(--la-red)', 1.2, .5) + streak(160, 'var(--la-red)', .6, .35)
    # the drops catch the light: a point of it in each of the larger ones
    rng = np.random.default_rng(8)
    for _ in range(70):
        y = rng.uniform(30, 225)
        a = rng.uniform(math.radians(25), math.radians(155))
        sz = rng.uniform(.9, 2.6)
        if sz > 1.8:
            r = float(bucket_r(y)) + .8
            q = lens.proj((BUCKET + [r * math.cos(a), y + sz * .4, r * math.sin(a)])[None])[0]
            light += f'<circle cx="{fmt(q[0])}" cy="{fmt(q[1])}" r=".55" fill="#ffffff" fill-opacity=".8"/>'
    # the bottle: black glass, the spot running down its shoulder and neck in one long gleam, the red on its far edge
    def bottle_streak(phi, color, w, o, y0=262, y1=392):
        ys = np.linspace(y0, y1, 50)
        pts = []
        for y in ys:
            d = np.array([math.cos(phi), 0, math.sin(phi)])
            p0 = mag.world(np.array([d * 80 + [0, y, 0]]))[0]
            q = mag.snap(p0[None], 10)[0]
            pts.append(q)
        q = lens.proj(np.array(pts))
        return f'<path class="la-g" d="{path(q)}" stroke-width="{w}" stroke-opacity="{o}" style="stroke:{color}"/>'
    light += bottle_streak(math.radians(118), '#ffffff', 1.4, .7) + bottle_streak(math.radians(100), '#ffffff', .6, .4)
    light += bottle_streak(math.radians(20), 'var(--la-red)', 1.2, .6) + bottle_streak(math.radians(205), 'var(--la-red)', .8, .4)
    # the foil, gold
    a = np.linspace(0, 2 * math.pi, 80)
    pts = []
    for yy in (306.0, 396.0):
        r_ = 17.8 if yy > 340 else 34.0
        pts.append(mag.world(np.stack([r_ * np.cos(a), np.full_like(a, yy), r_ * np.sin(a)], -1)))
    neck = np.vstack([mag.world(np.stack([17.8 * np.cos(a), np.full_like(a, yy), 17.8 * np.sin(a)], -1)) for yy in (330.0, 398.0)])
    light += f'<path d="{path(convex_hull(lens.proj(neck)), closed=True)}" fill="#d6ae5a" fill-opacity=".34"/>'
    sh = np.vstack([mag.world(np.stack([r_ * np.cos(a), np.full_like(a, yy), r_ * np.sin(a)], -1)) for yy, r_ in ((306.0, 34.5), (330.0, 19.0))])
    light += f'<path d="{path(convex_hull(lens.proj(sh)), closed=True)}" fill="#d6ae5a" fill-opacity=".22"/>'
    # the ice: glints on its tops
    for c, sz, R in ICE:
        up = R.T @ np.array([0, 1.0, 0])
        k = int(np.argmax(np.abs(up)))
        nrm = np.zeros(3); nrm[k] = np.sign(up[k])
        q = lens.proj((c + R @ (nrm * sz / 2) + [0, 1.5, 0])[None])[0]
        light += f'<circle cx="{fmt(q[0])}" cy="{fmt(q[1])}" r="4" fill="url(#{{id}}-glint)" opacity=".8"/>'
    return light, shade, '', under


# ---------- the whole club ----------

def lily_poly(length, n=420):
    """The club's lily (brand/lily.svg) as a closed outline, in mm: its foot at the origin, its flower up +v, across +u."""
    from svgpathtools import parse_path
    d = ('M26.59,124.45c-1.48,5.57-2.04,10.77-2.77,16.54-.58-6.4-1.57-12.57-3.22-18.83l-3.26-12.26c-1.43-5.42-2.59-10.76'
         '-3.2-16.36-1-9.1,1.09-18.55-4.42-25.23-1.31-1.58-3.38-2.17-5.49-1.83-1.72.28-2.94,1.84-4.23,3.59.45-2.69,3.03-4.59'
         ',5.95-4.77,7.68-.47,12.16,10.04,12.26,17.7l.16,12.92c.11,9.05,1.84,17.76,3.51,26.64l1.59,8.49c.12-7.33-.15-14.12-.4'
         '-21.12l-.27-7.41-1.28-35.05c-.19-5.24.27-10.21.47-15.45l1.08-28.31.7-23.71.36,3.25.14,7.02.57,17.82,1.4,37.88-1.41'
         ',37.93-.71,26.27.36.31,3.64-20.72c1.29-7.33,1.63-14.47,1.32-21.89l.2-3.78c.36-6.92,2.23-15.44,8.75-18.17,3.95-1.67'
         ',8.72.14,9.62,4.36-1.23-1.65-2.31-3.28-4.35-3.74-5.42-1.24-8.53,5.42-9.06,10.64l-.37,3.64c-.11,4.28-.02,8.36-.48,1'
         '2.6-.67,6.13-2.09,11.93-3.67,17.88L26.59,124.45Z')
    pth = parse_path(d)
    pts = np.array([pth.point(t) for t in np.linspace(0, 1, n)])
    k = length / 141.0
    return np.stack([(pts.real - 24.0) * k, (141.0 - pts.imag) * k], -1)


# The club's lily in steel, standing on a round steel base: a heavy thing, like a trophy. The club's key hangs on it by
# its ring, from the curl of the lily's right-hand petal: an old key in black iron, drawn big, the main thing in the
# drawing (Luka, 2026-12-09: "keys must be bigger af, that's the main accent"; and of the versions, the key hung on the
# lily in line was the better one); it leans from the ring down to the table, its bit resting there. A coupe stands to
# one side; the rest of the table is empty.
LILY_H, LILY_T, LILY_BOLD = 400.0, 12.0, 1.6
LILY = lily_poly(LILY_H)


def offset_poly(poly, d):
    """A closed outline moved out by d along its normals (out: away from its inside)."""
    e = np.gradient(poly, axis=0)
    n = np.stack([e[:, 1], -e[:, 0]], -1)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    probe = poly + n * .3
    if np.mean(sd_poly2(probe[:, 0], probe[:, 1], poly) < 0) > .5:
        n = -n
    return poly + n * d


STAND = np.array([-60.0, TOP_Y, 40.0])                      # the middle of the base, on the table
STAND_R, STAND_HT = 72.0, 16.0
STAND_YAW = rot([0, 1, 0], -24.0)                           # the lily turned a little from facing us
LU, LV, LW = STAND_YAW @ [1.0, 0, 0], np.array([0, 1.0, 0]), STAND_YAW @ [0, 0, 1.0]   # across it, up it, through it
LILY_O = STAND + [0, STAND_HT - 6, 0]                       # its foot, sunk in the base

TIP = LILY[np.argmax(LILY[:, 0])]                           # the curl of the right-hand petal
RING_R, RING_W = 30.0, 2.4
RING_C = LILY_O + LU * (TIP[0] - 3.0) + LV * (TIP[1] - RING_R + RING_W + 2.0)   # hung from the curl, its plane through the lily
RING_N = LU
KEY_LEN, SHANK_R, BOW_R, BOW_W = 290.0, 8.0, 36.0, 5.6
KB = 1.6                                                    # the bit and the collars, scaled with the key
_link = RING_C - LV * (RING_R - .5)                          # where the key's bow hangs in the ring
_drop = (_link[1] - BOW_R * .55) - (TOP_Y + SHANK_R + 1.0)
_th = math.asin(min(.95, _drop / (KEY_LEN - 4)))
_flat = LW * math.cos(math.radians(38)) + LU * math.sin(math.radians(38))
KEY_DIR = -LV * math.sin(_th) + _flat * math.cos(_th)         # from the bow down to the bit on the table
KEY_SIDE = np.cross(KEY_DIR, LV); KEY_SIDE /= np.linalg.norm(KEY_SIDE)
KEY_UP = np.cross(KEY_SIDE, KEY_DIR)
KEY_BOW = _link + KEY_DIR * BOW_R                            # the bow's middle
HIRE_COUPE = np.array([286.0, TOP_Y, -96.0])


def sd_poly2(px, py, poly):
    """A closed polygon's signed distance in 2D (negative inside)."""
    a, b = poly[:-1], poly[1:]
    d2 = np.full(px.shape, np.inf)
    inside = np.zeros(px.shape, bool)
    for (ax, ay), (bx, by) in zip(a, b):
        ex, ey = bx - ax, by - ay
        wx, wy = px - ax, py - ay
        L = ex * ex + ey * ey
        t = np.clip((wx * ex + wy * ey) / L, 0, 1) if L > 0 else 0 * px
        dx, dy = wx - ex * t, wy - ey * t
        d2 = np.minimum(d2, dx * dx + dy * dy)
        inside ^= ((ay > py) != (by > py)) & (px < (bx - ax) * (py - ay) / (by - ay + 1e-12) + ax)
    d = np.sqrt(d2)
    return np.where(inside, -d, d)


def stand(p):
    q = p - LILY_O
    u, v, w = q @ LU, q @ LV, q @ LW
    d2 = sd_poly2(u, v, LILY) - LILY_BOLD                   # (the mark's strokes made bolder, as cut from plate)
    rt = 2.6
    wx, wy = d2 + rt, np.abs(w) - LILY_T / 2 + rt
    plate = np.minimum(np.maximum(wx, wy), 0) + np.hypot(np.maximum(wx, 0), np.maximum(wy, 0)) - rt
    base = sd_cyl(p - STAND, np.array([0, STAND_HT / 2, 0]), STAND_R, STAND_HT / 2, 3.0)
    return smin(plate, base, 5.0)


def key(p):
    """The old key in its own frame: its bow a ring, collars where it meets the shank, the shank, and at its end the
    bit, a flat flag with its wards cut."""
    q = p - KEY_BOW
    along, across, up = q @ KEY_DIR, q @ KEY_SIDE, q @ KEY_UP
    bow = np.hypot(np.hypot(along, across) - BOW_R, up) - BOW_W
    shank = sd_round_cone(np.stack([along, across, up], -1), np.array([BOW_R + 2, 0, 0]), np.array([KEY_LEN, 0, 0]), SHANK_R + .4, SHANK_R)
    d = smin(bow, shank, 3.0)
    for t0, r0 in ((BOW_R + 6 * KB, SHANK_R + 2.4 * KB), (BOW_R + 15 * KB, SHANK_R + 1.6 * KB), (KEY_LEN - 42 * KB, SHANK_R + 1.2 * KB)):
        col = np.hypot(np.hypot(across, up) - r0 + 1.6 * KB, np.maximum(np.abs(along - t0) - 2.2 * KB, 0)) - 1.6 * KB
        d = smin(d, col, 1.5 * KB)
    # (a ridge round the bow's inside, as a smith would leave it)
    bc = np.stack([along - (KEY_LEN - 16 * KB), across - 14.0 * KB, up], -1)
    bit = sd_round_box(bc, np.zeros(3), [14.0 * KB, 12.0 * KB, 2.8 * KB], 1.0 * KB)
    for a0, c0, hw, hd in ((-7.5, 17.0, 2.2, 10.0), (0.5, 20.0, 2.0, 7.5), (7.5, 15.0, 2.0, 12.0), (0.0, 27.0, 4.0, 2.2)):
        cut = sd_round_box(np.stack([along - (KEY_LEN - 16 * KB) - a0 * KB, across - c0 * KB, up], -1), np.zeros(3), [hw * KB, hd * KB, 5.0 * KB], .4 * KB)
        bit = smax(bit, -cut, .6 * KB)
    return smin(d, bit, 1.0 * KB)


def small_key(p):
    """The other key: a modern one, flat, its head round with a hole for the ring, its blade cut."""
    q = p - SMALL_TOP
    a, c, f = q @ SMALL_DIR, q @ SMALL_SIDE, q @ SMALL_FACE
    head = np.hypot(np.maximum(np.hypot(a - 30, c) - 26, 0), 0) + 0 * a
    head = np.hypot(a - 30, c) - 26
    hole = np.hypot(a - 12, c) - 7
    blade = sd_round_box(np.stack([a - 100, c + 4, f], -1), np.zeros(3), [48, 10, 2.6], 1.2)[..., None][..., 0]
    teeth = np.full_like(a, 1e9)
    for k in range(6):
        tooth = sd_round_box(np.stack([a - (70 + k * 11), c - 9.5, f], -1), np.zeros(3), [3.2, 3.2 + 1.5 * (k % 2), 5], .8)
        teeth = np.minimum(teeth, tooth)
    plate = smin(head, sd_round_box(np.stack([a - 56, c, f], -1), np.zeros(3), [8, 9, 2.6], 1.0), 4)
    flat = np.maximum(plate, np.abs(f) - 2.6)
    flat = smax(flat, -hole, 1.0)
    blade = smax(blade, -teeth, .6)
    return np.minimum(flat, blade)


def split_ring(p):
    q = p - RING_C
    e1 = np.cross(RING_N, LV); e1 /= np.linalg.norm(e1)
    e2 = np.cross(RING_N, e1)
    return np.hypot(np.hypot(q @ e1, q @ e2) - RING_R, q @ RING_N) - RING_W


def hire():
    use('stage')
    ends = np.array([KEY_BOW, KEY_BOW + KEY_DIR * KEY_LEN])
    lo, hi = ends.min(0) - 70, ends.max(0) + 70
    lo[1] = max(lo[1], TOP_Y - 2)
    corners = LILY_O + np.array([LU * u + LV * v + LW * w for u in (-60, 60) for v in (-12, LILY_H + 6) for w in (-12, 12)])
    slo = np.minimum(corners.min(0), STAND - [STAND_R + 4, 2, STAND_R + 4])
    shi = np.maximum(corners.max(0), STAND + [STAND_R + 4, STAND_HT + 2, STAND_R + 4])
    objs = [('stand', Field(stand, slo, shi, 1.1, 'stand')),
            ('key', Field(key, lo, hi, .9, 'key')),
            ('ring', Field(split_ring, RING_C - 40, RING_C + 40, .55, 'ring'))]
    sc, P, lines = stage_scene(objs)
    rng = np.random.default_rng(3)
    g, ly = coupe(HIRE_COUPE)
    lines += glass_lines(g, lens.eye, ly)
    lines += bubbles(g, ly, rng)
    lines += gleam(g, HIRE_COUPE)
    lines += streams(g, ly, rng)
    f = P['stand']
    # the lily's faces: the edge of its front face (the side we see), and the grain of the brushed steel up it
    edge = offset_poly(LILY, LILY_BOLD - 1.2)
    front = LILY_O + np.outer(edge[:, 0], LU) + np.outer(edge[:, 1], LV) + LW * (LILY_T / 2 + .2)
    if (LW @ lens.dirs(LILY_O[None])[0]) < 0:
        front = front - LW * (LILY_T + .4)
    q = f.snap(front, 6)
    lines.append(Line(q, 2, f.grad(q), 'lily-face'))
    for u0 in np.linspace(-4.0, 4.0, 3):
        vs = np.linspace(8, LILY_H * .86, 60)
        pts = LILY_O + LU * u0 + np.outer(vs, LV) + LW * (LILY_T / 2 + .3) * np.sign(LW @ lens.dirs(LILY_O[None])[0])
        inside = sd_poly2(np.full(len(vs), u0), vs, LILY) - LILY_BOLD < -2.0
        for run in runs_of(inside):
            lines.append(Line(pts[run], 3, None, 'grain'))
    # the base: its top edge, and the line where it stands on the table
    a = np.linspace(0, 2 * math.pi, 500)
    for y, w_ in ((STAND_HT - .6, 2), (1.2, 1)):
        pts = STAND + np.stack([(STAND_R - .8) * np.cos(a), np.full_like(a, y), (STAND_R - .8) * np.sin(a)], -1)
        q = f.snap(pts, 6)
        lines.append(Line(q, w_, f.grad(q), 'stand-edge'))
    W, lit = catch(sc, lines, light_sources())
    return W, lit, dict(glasses=[(g, ly)], front=front)


def hire_light(lit, extra):
    light, shade = '', ''
    light += champagne(extra['glasses'])
    shade += shadow(HIRE_COUPE, 24, 5) + shadow(STAND, 40, 9)
    shade += shadow(KEY_BOW + KEY_DIR * (KEY_LEN - 16 * KB), 26, 5)
    # the lily's steel: its face catching the spot in a soft band up it, and its edges bright where they face up
    front = extra['front']
    q = lens.proj(front)
    light += f'<path d="{path(q, closed=True)}" fill="url(#{{id}}-steel)"/>'
    edge = offset_poly(LILY, LILY_BOLD - 1.2)
    n2 = offset_poly(LILY, 1.0) - LILY
    n2 /= np.maximum(np.linalg.norm(n2, axis=1, keepdims=True), 1e-9)
    k = n2[:, 1]                                         # how far each bit of edge faces up (to the spot)
    for run in runs_of(k > .5):
        if len(run) > 3:
            light += f'<path class="la-g" d="{path(q[run])}" stroke="#ffffff" stroke-width="1.1" stroke-opacity="{.3 + .55 * float(np.mean(k[run])):.2f}"/>'
    for run in runs_of(k < -.55):
        if len(run) > 3:
            light += f'<path class="la-g" d="{path(q[run])}" stroke-width=".9" stroke-opacity=".45" style="stroke:var(--la-red)"/>'
    # the base: a band of light round its front
    a = np.linspace(math.radians(35), math.radians(150), 50)
    qb = lens.proj(STAND + np.stack([(STAND_R + .4) * np.cos(a), np.full_like(a, STAND_HT * .55), (STAND_R + .4) * np.sin(a)], -1))
    light += f'<path class="la-g" d="{path(qb)}" stroke="#ffffff" stroke-width="1" stroke-opacity=".38"/>'
    # the key: black iron, a dull gleam along the top of its shank and round its bow
    t = np.linspace(BOW_R + 26, KEY_LEN - 50, 40)
    side_up = KEY_UP * .7 + LV * .3; side_up /= np.linalg.norm(side_up)
    pts = KEY_BOW + np.outer(t, KEY_DIR) + side_up * (SHANK_R - .4)
    light += f'<path class="la-g" d="{path(lens.proj(pts))}" stroke="#fff4e4" stroke-width="1.1" stroke-opacity=".6"/>'
    a = np.linspace(math.radians(100), math.radians(250), 50)
    pts = KEY_BOW + np.outer(np.cos(a) * (BOW_R + BOW_W * .3), KEY_DIR) + np.outer(np.sin(a) * (BOW_R + BOW_W * .3), KEY_SIDE) + KEY_UP * (BOW_W * .8)
    light += f'<path class="la-g" d="{path(lens.proj(pts))}" stroke="#fff4e4" stroke-width="1.2" stroke-opacity=".65"/>'
    # the iron's red edge, from the booth behind: down the side of the shank away from the spot
    edge = np.cross(KEY_DIR, lens.dirs(KEY_BOW[None])[0]); edge /= np.linalg.norm(edge)
    if edge[1] > 0:
        edge = -edge
    pts = KEY_BOW + np.outer(t, KEY_DIR) + edge * (SHANK_R - .7)
    light += f'<path class="la-g" d="{path(lens.proj(pts))}" stroke-width=".8" stroke-opacity=".45" style="stroke:var(--la-red)"/>'
    # the ring: a point of light where it turns over the petal
    qr = lens.proj((RING_C + LV * (RING_R + RING_W * .6))[None])[0]
    light += f'<circle cx="{fmt(qr[0])}" cy="{fmt(qr[1])}" r="5" fill="url(#{{id}}-glint)"/>'
    return light, shade


# ---------- the lily ----------

def lily_lines(center=np.array([0.0, TOP_Y + 0.4, 468.0]), length=128.0):
    """The club's lily (brand/lily.svg), set flat in the table's top near its edge, its stem towards us."""
    from svgpathtools import parse_path
    d = ('M26.59,124.45c-1.48,5.57-2.04,10.77-2.77,16.54-.58-6.4-1.57-12.57-3.22-18.83l-3.26-12.26c-1.43-5.42-2.59-10.76'
         '-3.2-16.36-1-9.1,1.09-18.55-4.42-25.23-1.31-1.58-3.38-2.17-5.49-1.83-1.72.28-2.94,1.84-4.23,3.59.45-2.69,3.03-4.59'
         ',5.95-4.77,7.68-.47,12.16,10.04,12.26,17.7l.16,12.92c.11,9.05,1.84,17.76,3.51,26.64l1.59,8.49c.12-7.33-.15-14.12-.4'
         '-21.12l-.27-7.41-1.28-35.05c-.19-5.24.27-10.21.47-15.45l1.08-28.31.7-23.71.36,3.25.14,7.02.57,17.82,1.4,37.88-1.41'
         ',37.93-.71,26.27.36.31,3.64-20.72c1.29-7.33,1.63-14.47,1.32-21.89l.2-3.78c.36-6.92,2.23-15.44,8.75-18.17,3.95-1.67'
         ',8.72.14,9.62,4.36-1.23-1.65-2.31-3.28-4.35-3.74-5.42-1.24-8.53,5.42-9.06,10.64l-.37,3.64c-.11,4.28-.02,8.36-.48,1'
         '2.6-.67,6.13-2.09,11.93-3.67,17.88L26.59,124.45Z')
    pth = parse_path(d)
    pts = np.array([pth.point(t) for t in np.linspace(0, 1, 900)])
    xy = np.stack([pts.real, pts.imag], -1)
    xy -= [24.0, 70.5]
    k = length / 141.0
    # lying flat: the artwork's x across the table, its y away from us (its foot, at the bottom, nearest)
    p3 = np.stack([center[0] + xy[:, 0] * k, np.full(len(xy), center[1]), center[2] + xy[:, 1] * k], -1)
    return [Line(p3, 2, np.repeat([[0, 1.0, 0]], len(p3), 0), 'lily')]


# ---------- the bar: the bachelor party's room ----------
# A long bar of black marble, its front fluted, a line of the club's red under its lip; behind it the bartender's
# aisle and the back bar: a low cabinet and over it glass shelves of bottles against smoked mirror between brass
# uprights, each shelf lit amber from beneath, so the bottles glow; three pendants low over the counter, the middle one
# over what stands on it. The counter's top stands where the table's did (TOP_Y), so what stands on it stands as it did.

BAR_X = 4800.0                                  # half its length: it runs out of the picture both ways
BAR_BACK, BAR_LIP = -430.0, 330.0               # the top's back edge and its front lip
BAR_T = 70.0                                    # the slab's thickness
APRON_Z = 286.0                                 # the fluted front, set in under the lip
FLUTE = 46.0                                    # a flute's width
CAB_Z0, CAB_Z1, CAB_Y = -1660.0, -1290.0, 810.0 # the back cabinet: its back, its front, its top
WALL_Z = -1700.0                                # the back wall: smoked mirror between brass uprights
SHELF_Y = (1160.0, 1510.0, 1860.0)              # the glass shelves over the cabinet
SHELF_D = 250.0
UPRIGHTS = (-2700.0, -1350.0, 0.0, 1350.0, 2700.0)
PENDANTS = (-940.0, 0.0, 940.0)
PEND_Z, PEND_Y = -150.0, 1300.0                 # their rims
PEND_PROF = [(0, 150.0), (5, 149.0), (34, 138.0), (78, 106.0), (116, 64.0), (138, 32.0), (150, 15.0), (166, 11.0)]
BAR_YAW = 22.0                                  # the bar turned from square to us, its far end to the right
BAR_R = rot([0, 1, 0], BAR_YAW)                 # local (the bar's own axes) to the room: world = local @ BAR_R.T
to_room = lambda q: np.asarray(q, float) @ BAR_R.T
to_bar = lambda p: np.asarray(p, float) @ BAR_R
LENSES['bar'] = Lens(eye=[0, 1390, 2280], target=[0, 905, -140], vfov=27.0, W=BOX[0], H=BOX[1], shift=(0, 22))

# a bottle's profile (height, radius), foot up: whisky, wine, cognac, gin, decanter, champagne, liqueur
BOTTLES = {
    'whisky': [(0, 40.0), (3, 42.0), (196, 42.0), (214, 38.0), (232, 20.0), (244, 15.0), (292, 15.0), (296, 17.0), (304, 17.0)],
    'wine': [(0, 37.0), (2, 38.0), (196, 38.0), (222, 32.0), (240, 17.0), (252, 14.0), (306, 14.0), (310, 15.5), (316, 15.5)],
    'cognac': [(0, 56.0), (4, 60.0), (92, 66.0), (124, 60.0), (146, 30.0), (156, 18.0), (196, 17.0), (200, 19.0), (210, 19.0)],
    'gin': [(0, 41.0), (2, 42.0), (226, 42.0), (240, 34.0), (254, 19.0), (296, 18.0), (300, 20.0), (306, 20.0)],
    'decanter': [(0, 58.0), (8, 63.0), (74, 70.0), (112, 62.0), (134, 30.0), (150, 24.0), (178, 24.0), (184, 34.0), (196, 34.0), (202, 22.0)],
    'champagne': [(0, 46.0), (3, 47.0), (164, 47.0), (206, 30.0), (238, 17.0), (300, 15.0), (304, 17.0), (312, 17.0)],
    'liqueur': [(0, 46.0), (4, 48.0), (150, 44.0), (176, 30.0), (196, 17.0), (232, 16.0), (236, 18.0), (244, 18.0)],
}


def bar_rows(seed=5):
    """What stands on the back bar: (kind, centre) for every bottle, a row on the cabinet top and on each shelf, kinds
    and gaps varied as a bar's are, none hiding another."""
    rng = np.random.default_rng(seed)
    kinds = list(BOTTLES)
    out = []
    for y, z, x0, x1 in [(CAB_Y, -1430.0, -3900, 3900)] + [(y + 10.0, WALL_Z + SHELF_D * .52, -3500, 3500) for y in SHELF_Y]:
        x = x0 + rng.uniform(0, 120)
        while x < x1:
            k = kinds[rng.integers(len(kinds))]
            r = max(r for _, r in BOTTLES[k])
            x += r
            out.append((k, np.array([x, y, z + rng.uniform(-20, 20)])))
            x += r + rng.uniform(60, 220) + (rng.uniform(300, 640) if rng.uniform() < .14 else 0)
    return out


BAR_BOTTLES = bar_rows()


def bar_solids():
    """The counter, the back cabinet and the shelves: they hide what stands behind them; their edges are drawn as
    lines of their own (bar_lines), crisper than a mesh's outline."""
    def counter(p):
        top = sd_round_box(p, np.array([0, TOP_Y - BAR_T / 2, (BAR_BACK + BAR_LIP) / 2]), np.array([BAR_X, BAR_T / 2, (BAR_LIP - BAR_BACK) / 2]), 16)
        apron = sd_round_box(p, np.array([0, (TOP_Y - BAR_T) / 2, APRON_Z - 40]), np.array([BAR_X, (TOP_Y - BAR_T) / 2 + 1, 40]), 3)
        return np.minimum(top, apron)

    def cabinet(p):
        return sd_round_box(p, np.array([0, CAB_Y / 2, (CAB_Z0 + CAB_Z1) / 2]), np.array([BAR_X, CAB_Y / 2, (CAB_Z1 - CAB_Z0) / 2]), 6)

    def shelves(p):
        d = np.full(len(p), 1e9)
        for y in SHELF_Y:
            d = np.minimum(d, sd_round_box(p, np.array([0, y, WALL_Z + SHELF_D / 2]), np.array([3700, 9, SHELF_D / 2]), 3))
        return d
    def turned(f, lo, hi, step, name):
        # a field in the bar's axes, meshed there and its mesh turned into the room
        m = Field(f, lo, hi, step, name).mesh().copy()
        m.vertices = to_room(m.vertices)
        return m
    out = [turned(counter, [-BAR_X - 10, -4, BAR_BACK - 10], [BAR_X + 10, TOP_Y + 4, BAR_LIP + 10], 14.0, 'counter'),
           turned(cabinet, [-BAR_X - 10, -4, CAB_Z0 - 10], [BAR_X + 10, CAB_Y + 4, CAB_Z1 + 10], 16.0, 'cabinet'),
           turned(shelves, [-3720, SHELF_Y[0] - 14, WALL_Z - 4], [3720, SHELF_Y[-1] + 14, WALL_Z + SHELF_D + 4], 6.0, 'shelves')]
    # the bottles, as solids too: a lower bottle's neck stands in front of nothing, but the counter's objects stand in
    # front of the bottles, and the bottles in front of the mirror
    for k, c in BAR_BOTTLES:
        prof = np.array(BOTTLES[k])

        def f(p, c=c, prof=prof):
            q = p - c
            r = np.interp(q[:, 1], prof[:, 0], prof[:, 1], left=0, right=0)
            d = np.hypot(q[:, 0], q[:, 2]) - r
            return np.maximum(d, np.maximum(-q[:, 1], q[:, 1] - prof[-1, 0]))
        R = prof[:, 1].max()
        out.append(turned(f, c + [-R - 6, -2, -R - 6], c + [R + 6, prof[-1, 0] + 2, R + 6], 6.0, 'bottle'))
    # the pendants' shades (open below: a shell), in front of the back bar
    prof = np.array(PEND_PROF)
    for x in PENDANTS:
        c = np.array([x, PEND_Y, PEND_Z])

        def f(p, c=c, prof=prof):
            q = p - c
            r = np.interp(q[:, 1], prof[:, 0], prof[:, 1], left=-1, right=-1)
            d = np.abs(np.hypot(q[:, 0], q[:, 2]) - r) - 2.5
            return np.maximum(d, np.maximum(-q[:, 1], q[:, 1] - prof[-1, 0]))
        R = prof[:, 1].max()
        out.append(turned(f, c + [-R - 8, -2, -R - 8], c + [R + 8, prof[-1, 0] + 2, R + 8], 4.0, 'shade'))
    return out


def bottle_lines(k, c, eye):
    g = Revolved(c, BOTTLES[k], n=360)
    out = [Line(side, 2, None, 'bottle') for side in g.outline(eye)]
    # the foot's front, the shoulder's turn, and the label's two edges
    prof = np.array(BOTTLES[k])
    face = lambda y, kk=1.0: [p for p in g.ring(y, k=kk, n=120) if (p - c) @ (eye - c) * np.array([1, 0, 1]).sum() >= 0]
    def front(y, kk=1.0):
        ring = g.ring(y, k=kk, n=160)
        d = (eye - c) * [1, 0, 1]
        keep = (ring - c) @ d >= 0
        return ring[keep]
    out.append(Line(front(2.0), 3, None, 'bottle-foot'))
    body = prof[np.argmax(prof[:, 1]), 0]
    for y in (body * .32, body * .72):
        q = front(y, 1.004)
        if len(q) > 2:
            out.append(Line(q, 3, None, 'bottle-label'))
    return out


def bar_lines(P):
    out = []
    eye = to_bar(lens.eye)                      # (the eye, in the bar's axes: the round things' outlines face it)
    # the counter: its back edge, the lip (its top edge and its underside), the fluted front under it
    xs = np.linspace(-BAR_X, BAR_X, 600)
    line = lambda y, z, w, tag, n=None: Line(np.stack([xs, np.full_like(xs, y), np.full_like(xs, z)], -1), w, None if n is None else np.repeat([n], len(xs), 0), tag)
    out.append(line(TOP_Y, BAR_BACK + 2, 1, 'bar-back'))
    out.append(line(TOP_Y - 3, BAR_LIP - 6, 1, 'bar-lip', [0, .7, .7]))
    out.append(line(TOP_Y - BAR_T + 4, BAR_LIP - 2, 2, 'bar-lip-under'))
    out.append(line(TOP_Y - BAR_T - 2, APRON_Z + 1, 2, 'bar-brass'))
    for x in np.arange(-BAR_X + FLUTE / 2, BAR_X, FLUTE):
        ys = np.linspace(20, TOP_Y - BAR_T - 6, 40)
        out.append(Line(np.stack([np.full_like(ys, x), ys, np.full_like(ys, APRON_Z + 1)], -1), 3, np.repeat([[0, 0, 1.0]], len(ys), 0), 'flute'))
    # the marble: its veins, wandering, a few of them crossing the top
    rng = np.random.default_rng(23)
    for _ in range(16):
        x, z = rng.uniform(-2600, 2600), rng.uniform(BAR_BACK + 30, BAR_LIP - 40)
        h = rng.uniform(-.6, .6) + (math.pi if rng.uniform() < .5 else 0)
        pts = [[x, TOP_Y + .3, z]]
        for _ in range(int(rng.uniform(14, 40))):
            h += rng.normal(0, .22)
            x, z = x + math.cos(h) * 34, min(max(z + math.sin(h) * 14, BAR_BACK + 10), BAR_LIP - 14)
            pts.append([x, TOP_Y + .3, z])
        out.append(Line(np.array(pts), 3, None, 'vein'))
    # the back cabinet: the top's front edge, its doors
    out.append(line(CAB_Y, CAB_Z1 + 1, 1, 'cab-top'))
    out.append(line(CAB_Y - 26, CAB_Z1 + 1, 3, 'cab-rail'))
    for x in np.arange(-3600, 3601, 600):
        ys = np.linspace(40, CAB_Y - 40, 30)
        out.append(Line(np.stack([np.full_like(ys, x), ys, np.full_like(ys, CAB_Z1 + 1)], -1), 2, None, 'cab-door'))
    # the shelves: the glass's front edge, top and under it
    for y in SHELF_Y:
        sx = np.linspace(-3700, 3700, 400)
        for dy, w in ((9, 2), (-9, 3)):
            out.append(Line(np.stack([sx, np.full_like(sx, y + dy), np.full_like(sx, WALL_Z + SHELF_D)], -1), w, None, 'shelf'))
    # the wall: brass uprights between the mirror's panels
    for x in UPRIGHTS:
        ys = np.linspace(CAB_Y, 3200, 60)
        for dx in (-22, 22):
            out.append(Line(np.stack([np.full_like(ys, x + dx), ys, np.full_like(ys, WALL_Z + 1)], -1), 2, None, 'upright'))
    # the bottles
    for k, c in BAR_BOTTLES:
        out += bottle_lines(k, c, eye)
    # the pendants: the cord, the shade, its rim
    for x in PENDANTS:
        c = np.array([x, PEND_Y, PEND_Z])
        # (on the shell's outside: its middle, inside the solid, would be hidden by it)
        g = Revolved(c, [(y, r + 3.2) for y, r in PEND_PROF], n=200)
        out += [Line(side, 1, None, 'pendant') for side in g.outline(eye)]
        out.append(Line(circle3(c + [0, .2, 0], PEND_PROF[0][1] + 3.2, n=220), 1, None, 'pendant-rim'))
        out.append(Line(circle3(c + [0, 34, 0], PEND_PROF[2][1] + 3.6, n=200), 3, None, 'pendant-band'))
        ys = np.linspace(PEND_Y + PEND_PROF[-1][0], 4200, 40)
        out.append(Line(np.stack([np.full_like(ys, x), ys, np.full_like(ys, PEND_Z)], -1), 2, None, 'cord'))
    for ln in out:
        ln.p = to_room(ln.p)
        if ln.n is not None:
            ln.n = to_room(ln.n)
    return out


def bar_scene(objs=(), solids=()):
    F = list(objs)
    sc = LensScene(lens)
    for _, f in F:
        sc.solid(f.mesh())
    for m in list(solids) + bar_solids():
        sc.solid(m)
    sc.build()
    P = dict(F)
    lines = []
    for n, f in F:
        lines += field_lines(f, lens, 1, min_len=4, tag=n)
    lines += bar_lines(P)
    lines += lily_lines(np.array([0.0, TOP_Y + 0.4, 236.0]), 112.0)
    return sc, P, lines


def bar_light_sources():
    srcs = {'spot': (to_room([0.0, PEND_Y - 30, PEND_Z]), 2400.0, 0.3)}
    for i, x in enumerate(PENDANTS):
        if x:
            srcs[f'pend{i}'] = (to_room([x, PEND_Y - 30, PEND_Z]), 1500.0, 0.25)
    return srcs


def bar_light(lit):
    """The bar's own light: the back bar's amber (the glow over each shelf from the light beneath it, the bottles lit
    through), the pendants' cones and pools on the marble, their gleam in it, and the club's red under the lip."""
    P2 = lambda q: lens.proj(to_room(q))
    defs = ('<linearGradient id="{id}-shelfglow" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb35c" stop-opacity=".18"/>'
            '<stop offset=".35" stop-color="#ff9a3c" stop-opacity=".12"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></linearGradient>'
            '<linearGradient id="{id}-bottle" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffbf6a" stop-opacity=".24"/>'
            '<stop offset=".4" stop-color="#e0893a" stop-opacity=".09"/><stop offset="1" stop-color="#e0893a" stop-opacity="0"/></linearGradient>'
            '<linearGradient id="{id}-lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--la-red)" stop-opacity=".3"/>'
            '<stop offset=".25" style="stop-color:var(--la-red)" stop-opacity=".1"/><stop offset=".6" style="stop-color:var(--la-red)" stop-opacity=".025"/><stop offset="1" style="stop-color:var(--la-red)" stop-opacity="0"/></linearGradient>'
            '<radialGradient id="{id}-mirror" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#ffb060" stop-opacity=".07"/>'
            '<stop offset=".6" stop-color="#ff9a3c" stop-opacity=".05"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>')
    # (the back bar's light goes into the dark round the drinks as the booth's does round its table: the same room)
    cx, cy = P2(np.array([[0.0, 1150.0, WALL_Z]]))[0]
    defs += (f'<mask id="{{id}}-bb" maskUnits="userSpaceOnUse" x="0" y="0" width="{BOX[0]}" height="{BOX[1]}">'
             f'<radialGradient id="{{id}}-bbg" gradientUnits="userSpaceOnUse" cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(BOX[0] * .56)}" '
             f'gradientTransform="translate({fmt(cx)} {fmt(cy)}) scale(1 .62) translate({fmt(-cx)} {fmt(-cy)})">'
             '<stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".8"/>'
             '<stop offset="1" stop-color="#fff" stop-opacity=".12"/></radialGradient>'
             f'<rect width="{BOX[0]}" height="{BOX[1]}" fill="url(#{{id}}-bbg)"/></mask>')
    light, shade = '', ''
    # the mirror behind the bottles, warm with their light
    quad = lambda x0, x1, y0, y1, z: P2(np.array([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]))
    light += f'<path d="{path(quad(-4200, 4200, CAB_Y, 2500, WALL_Z), closed=True)}" fill="url(#{{id}}-mirror)"/>'
    # each shelf's light: a band of amber rising up the mirror from the light under the glass, and its line
    for y in (CAB_Y,) + SHELF_Y:
        z = WALL_Z + 2
        light += f'<path d="{path(quad(-4200, 4200, y, y + 240, z), closed=True)}" fill="url(#{{id}}-shelfglow)"/>'
        zz = CAB_Z1 + 2 if y == CAB_Y else WALL_Z + SHELF_D
        yy = y + 4 if y == CAB_Y else y - 12
        q = P2(np.stack([np.linspace(-3700, 3700, 80), np.full(80, yy), np.full(80, zz)], -1))
        light += f'<path class="la-g" d="{path(q)}" stroke="#ffc07a" stroke-width="1.1" stroke-opacity=".7"/>'
    # the bottles, lit through: amber from the foot, and a bright edge where the light comes round them
    for k, c in BAR_BOTTLES:
        g = Revolved(c, BOTTLES[k], n=160)
        sides = g.outline(to_bar(lens.eye))
        if len(sides) < 2:
            continue
        poly = np.vstack([P2(sides[0]), P2(sides[1])[::-1]])
        y0, y1 = P2(c[None])[0][1], P2((c + [0, BOTTLES[k][-1][0], 0])[None])[0][1]
        light += f'<path d="{path(poly, closed=True)}" fill="url(#{{id}}-bottle)"/>'
        q = P2(sides[0])
        light += f'<path class="la-g" d="{path(q[:int(len(q) * .45)])}" stroke="#ffd08a" stroke-width=".7" stroke-opacity=".4"/>'
    light = f'<g mask="url(#{{id}}-bb)">{light}</g>'
    # the red under the lip, falling down the flutes
    light += f'<path d="{path(quad(-BAR_X, BAR_X, TOP_Y - BAR_T - 300, TOP_Y - BAR_T - 4, APRON_Z + 2), closed=True)}" fill="url(#{{id}}-lip)"/>'
    q = P2(np.stack([np.linspace(-BAR_X, BAR_X, 120), np.full(120, TOP_Y - BAR_T - 5), np.full(120, APRON_Z + 6)], -1))
    light += f'<path class="la-g" d="{path(q)}" stroke-width="1.2" stroke-opacity=".85" style="stroke:var(--la-red)"/>'
    # the pendants: each its cone down to the marble and its pool on it, its lamp a glow at the rim
    under = ''
    for i, x in enumerate(PENDANTS):
        main = x == 0
        rim = P2(circle3([x, PEND_Y, PEND_Z], PEND_PROF[0][1] * .92, n=120))
        pool = P2(circle3([x, TOP_Y, PEND_Z + 40], 540 if main else 380, n=160))
        pc = pool.mean(0)
        rx, ry = (pool[:, 0].max() - pool[:, 0].min()) / 2, (pool[:, 1].max() - pool[:, 1].min()) / 2
        l, r = rim[:, 0].min(), rim[:, 0].max()
        ry0 = rim[:, 1].mean()
        under += (f'<path d="M{fmt(l)} {fmt(ry0)}L{fmt(r)} {fmt(ry0)}L{fmt(pc[0] + rx * .9)} {fmt(pc[1])}L{fmt(pc[0] - rx * .9)} {fmt(pc[1])}Z" '
                  f'fill="url(#{{id}}-cone)" filter="url(#{{id}}-blur)" opacity="{1 if main else .6}"/>'
                  f'<ellipse cx="{fmt(pc[0])}" cy="{fmt(pc[1])}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="url(#{{id}}-pool)" opacity="{1 if main else .65}"/>')
        bulb = P2(np.array([[x, PEND_Y + 6, PEND_Z]]))[0]
        under += f'<ellipse cx="{fmt(bulb[0])}" cy="{fmt(bulb[1])}" rx="{fmt((r - l) * .55)}" ry="{fmt((r - l) * .12)}" fill="url(#{{id}}-glow)"/>'
        # its gleam in the polished marble, a little nearer us than the lamp
        gl = P2(np.array([[x, TOP_Y + .5, PEND_Z + 260]]))[0]
        under += f'<ellipse cx="{fmt(gl[0])}" cy="{fmt(gl[1])}" rx="{fmt((r - l) * .5)}" ry="{fmt((r - l) * .07)}" fill="url(#{{id}}-glint)" opacity=".5"/>'
        if not main:
            light += strokes(lit.get(f'pend{i}', []), '#ffd9a6', .6, 1.0, .25, .6)
    # dust in the middle cone
    drng = np.random.default_rng(7)
    motes = []
    for _ in range(40):
        h = drng.uniform(0.05, 0.95)
        y = TOP_Y + 80 + h * (PEND_Y - TOP_Y - 120)
        rad = 60 + 420 * (1 - h)
        a_, r_ = drng.uniform(0, 2 * math.pi), rad * math.sqrt(drng.uniform())
        q = P2(np.array([[r_ * math.cos(a_), y, PEND_Z + r_ * math.sin(a_)]]))[0]
        motes.append((f'M{fmt(q[0])} {fmt(q[1])}h0', f'stroke="#ffe8c8" stroke-width=".9" stroke-opacity="{.4 if drng.uniform() > .5 else .22}"'))
    light += '<!--under-->' + under + grouped(motes)
    return light, shade, defs


ROOMS = {'bar': {'scene': bar_scene, 'lights': bar_light_sources, 'light': bar_light}}


# ---------- the banquet: the corporate night's room ----------
# A long table of black lacquer down the hall, a runner of the club's red velvet along it with a fine gold border, the
# places laid at it; high-backed chairs in velvet down both sides and the host's chair at its head, against the far
# wall's panelling in a wash of red; two chandeliers in white and gold over it, candles in silver sticks in pairs
# down the runner. At the near end, under a third chandelier over us (the spot), the bucket and its coupes. The top
# stands where the round table's did (TOP_Y), so what stands on it stands as it did.

BQ_X = 700.0                                    # the table's half width
BQ_NEAR, BQ_FAR = 700.0, -7400.0                # its ends
BQ_T = 56.0                                     # the top's thickness
CH_Z = tuple(300.0 - 840.0 * i for i in range(9))    # the chairs' middles, down each side
CH_IN = BQ_X + 110.0                            # each back's inner face (the velvet), out from the table's edge
CH_T, CH_HW, CH_TOP, CH_R = 64.0, 265.0, 1420.0, 150.0
HEAD_Z = BQ_FAR - 140.0                         # the host's chair: its back's inner face, at the table's head
HEAD_HW, HEAD_TOP, HEAD_R = 330.0, 1700.0, 220.0
HALL_Z = -8800.0                                # the far wall
CHAND_Z = (-4300.0,)                            # the chandelier over the table
CHAND_Y = 2150.0                                # the level of its arms' cups
CANDLE_Z = (-1240.0, -2920.0, -4600.0, -6280.0)
CANDLE_X = 300.0
RUNNER_X = 215.0
LENSES['banquet'] = Lens(eye=[240, 1300, 4400], target=[60, 1203, -3000], vfov=20.0, W=BOX[0], H=BOX[1])

# a chandelier's body round its upright (y from the arms' cups), its arms out to the cups, the candles in them
CHAND_PROF = [(-250, 0), (-238, 9), (-205, 20), (-160, 36), (-110, 54), (-75, 63), (-45, 60), (-25, 46), (-10, 24), (10, 16),
              (60, 14), (110, 15), (128, 24), (146, 15), (200, 12), (250, 20), (285, 30), (312, 22), (335, 10), (380, 7)]
CHAND_ARM = 412.0
CANDLESTICK = [(0, 58), (4, 58), (8, 52), (14, 36), (22, 22), (30, 15), (60, 12), (70, 18), (78, 12), (150, 10), (160, 16),
               (168, 10), (215, 11), (222, 20), (228, 28), (234, 30), (238, 24), (242, 14)]
WINE = [(0, 38), (1.5, 38.5), (3, 37), (4.5, 28), (6.5, 12), (9, 6), (14, 4.5), (85, 4.0), (92, 5.5), (96, 10), (100, 18),
        (106, 27), (116, 36), (130, 42.5), (148, 44.5), (166, 43), (184, 39.5), (205, 35.5)]


def sd_panel(u, v, cu, cv, hu, hv, r_top, r_bot):
    """A rectangle in (u, v), its top corners rounded by r_top and its bottom ones by r_bot."""
    qu = np.abs(u - cu)
    dv = v - cv
    r = np.where(dv > 0, r_top, r_bot)
    a, b = qu - hu + r, np.abs(dv) - hv + r
    return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - r


def rrect_pts(u0, u1, v0, v1, r, n=28):
    """The outline of a panel with its top corners rounded: up its left side, over its top, down its right."""
    pts = [(u0, v0)]
    pts += [(u0 + r + r * math.cos(a), v1 - r + r * math.sin(a)) for a in np.linspace(math.pi, math.pi / 2, n)]
    pts += [(u1 - r + r * math.cos(a), v1 - r + r * math.sin(a)) for a in np.linspace(math.pi / 2, 0, n)]
    pts.append((u1, v0))
    return resample(np.array(pts, float), 12.0)[0]


def panel_top(u, hw, top, r):
    """How high a rounded-top panel stands at u (its middle at 0)."""
    k = np.abs(u) - (hw - r)
    return np.where(k > 0, top - r + np.sqrt(np.maximum(r * r - k * k, 0)), top)


CHAIRS = [(s, z) for z in CH_Z for s in (-1, 1)]


def banquet_solids():
    """The table, the chairs, the host's chair, the chandeliers' bodies: they hide what stands behind them; their
    edges are drawn as lines of their own (banquet_lines)."""
    def table(p):
        top = sd_round_box(p, np.array([0, TOP_Y - BQ_T / 2, (BQ_NEAR + BQ_FAR) / 2]), np.array([BQ_X, BQ_T / 2, (BQ_NEAR - BQ_FAR) / 2]), 6)
        apron = sd_round_box(p, np.array([0, TOP_Y - BQ_T - 55, (BQ_NEAR + BQ_FAR) / 2]), np.array([BQ_X - 50, 56, (BQ_NEAR - BQ_FAR) / 2 - 50]), 3)
        return np.minimum(top, apron)
    out = [Field(table, [-BQ_X - 10, TOP_Y - BQ_T - 120, BQ_FAR - 10], [BQ_X + 10, TOP_Y + 6, BQ_NEAR + 10], 12.0, 'table').mesh()]
    for s, cz in CHAIRS:
        xc = s * (CH_IN + CH_T / 2)

        def back(p, xc=xc, cz=cz):
            d2 = sd_panel(p[:, 2], p[:, 1], cz, CH_TOP / 2, CH_HW - 8, CH_TOP / 2 - 8, CH_R - 8, 2.0)
            dx = np.abs(p[:, 0] - xc) - (CH_T / 2 - 8)
            return np.minimum(np.maximum(d2, dx), 0) + np.hypot(np.maximum(d2, 0), np.maximum(dx, 0)) - 8
        out.append(Field(back, [xc - CH_T / 2 - 6, -4, cz - CH_HW - 6], [xc + CH_T / 2 + 6, CH_TOP + 6, cz + CH_HW + 6], 10.0, 'chair').mesh())
    zc = HEAD_Z - CH_T / 2

    def head(p):
        d2 = sd_panel(p[:, 0], p[:, 1], 0.0, HEAD_TOP / 2, HEAD_HW - 8, HEAD_TOP / 2 - 8, HEAD_R - 8, 2.0)
        dz = np.abs(p[:, 2] - zc) - (CH_T / 2 - 8)
        return np.minimum(np.maximum(d2, dz), 0) + np.hypot(np.maximum(d2, 0), np.maximum(dz, 0)) - 8
    out.append(Field(head, [-HEAD_HW - 6, -4, zc - CH_T / 2 - 6], [HEAD_HW + 6, HEAD_TOP + 6, zc + CH_T / 2 + 6], 10.0, 'head').mesh())
    prof = np.array(CHAND_PROF)
    for cz in CHAND_Z:
        c = np.array([0.0, CHAND_Y, cz])

        def f(p, c=c):
            q = p - c
            r = np.interp(q[:, 1], prof[:, 0], prof[:, 1], left=0, right=0)
            return np.maximum(np.hypot(q[:, 0], q[:, 2]) - r, np.maximum(prof[0, 0] - q[:, 1], q[:, 1] - prof[-1, 0]))
        R = prof[:, 1].max()
        out.append(Field(f, c + [-R - 6, prof[0, 0] - 4, -R - 6], c + [R + 6, prof[-1, 0] + 4, R + 6], 5.0, 'chandelier').mesh())
    return out


CHAND_TIERS = (                                 # (arms, their start, curve, end in (r, y), the cup's (r, y), its pan, its candle)
    (8, 22.5, ((58.0, -50), (150.0, -178), (336.0, -178), (CHAND_ARM, -28)), (CHAND_ARM, 0.0), 42.0, 92.0),
    (6, 0.0, ((22.0, 150), (80.0, 70), (196.0, 74), (232.0, 150)), (232.0, 170.0), 30.0, 70.0))


def arm_curve(c, phi, ctrl, cup, n=40):
    """One arm of a chandelier: out of its body, down and out in a curve, and up into its cup."""
    t = np.linspace(0, 1, n)[:, None]
    P0, P1, P2, P3 = (np.array(q) for q in ctrl)
    b = (1 - t) ** 3 * P0 + 3 * (1 - t) ** 2 * t * P1 + 3 * (1 - t) * t ** 2 * P2 + t ** 3 * P3
    b = np.vstack([b, [[cup[0], cup[1] - 4.0]]])
    return c + np.stack([b[:, 0] * math.cos(phi), b[:, 1], b[:, 0] * math.sin(phi)], -1)


def chandelier_lines(c):
    out = []
    eye = lens.eye
    g = Revolved(c, CHAND_PROF, n=500)
    out += [Line(side, 1, None, 'chandelier') for side in g.outline(eye)]
    out.append(Line(np.array([c + [0, 335, 0], c + [0, 380, 0]]), 1, None, 'chandelier'))
    for y, w in ((-75, 3), (-45, 2), (128, 3), (285, 3)):
        out.append(Line(g.ring(y, k=1.02), w, None, 'chandelier-ring'))
    # its chain up into the dark
    out.append(Line(np.array([c + [0, 380, 0], c + [0, 3400, 0]]), 2, None, 'chain'))
    cups, lower = [], []
    for tier, (n, a0, ctrl, cp, pan, hc) in enumerate(CHAND_TIERS):
        for k in range(n):
            phi = math.radians(a0 + 360 / n * k)
            out.append(Line(arm_curve(c, phi, ctrl, cp), 1 if tier == 0 else 2, None, 'arm'))
            cup = c + [cp[0] * math.cos(phi), cp[1], cp[0] * math.sin(phi)]
            cups.append((cup, hc))
            if tier == 0:
                lower.append(cup)
            out.append(Line(circle3(cup, pan, n=60), 2, None, 'bobeche'))
            out.append(Line(circle3(cup + [0, 6, 0], pan * .72, n=48), 3, None, 'bobeche-in'))
            sleeve = Revolved(cup + [0, 6, 0], [(0, 13), (hc, 13), (hc + 3, 10)], n=60)
            out += [Line(sd, 2, None, 'sleeve') for sd in sleeve.outline(eye)]
            # drops of crystal hung from the pan's rim
            for da in ((-50, 0, 50) if tier == 0 else (0,)):
                a = phi + math.radians(da)
                top = cup + [pan * math.cos(a), -2, pan * math.sin(a)]
                ln = 88 if tier == 0 else 60
                tip, mid = top + [0, -ln, 0], top + [0, -ln * .52, 0]
                sd_ = np.cross(lens.dirs(mid[None])[0], [0, 1.0, 0]); sd_ /= np.linalg.norm(sd_)
                out.append(Line(np.array([top, mid]), 3, None, 'crystal'))
                out.append(Line(np.array([mid, mid + sd_ * 8 + [0, -16, 0], tip, mid - sd_ * 8 + [0, -16, 0], mid]), 3, None, 'crystal'))
    # its crown: a ring at the top, drops all round it
    out.append(Line(circle3(c + [0, 318, 0], 96.0, n=120), 2, None, 'crown'))
    for k in range(12):
        a = math.radians(15 + 30 * k)
        top = c + [96 * math.cos(a), 316, 96 * math.sin(a)]
        out.append(Line(np.array([top, top + [0, -44, 0]]), 3, None, 'crystal'))
    # swags of crystal from cup to cup
    cups_ = lower
    for k in range(8):
        a, b = cups_[k], cups_[(k + 1) % 8]
        t = np.linspace(0, 1, 30)[:, None]
        pts = a + (b - a) * t + np.array([0, -1.0, 0]) * (70 * 4 * t * (1 - t)) + [0, -10, 0]
        out.append(Line(pts, 3, None, 'swag'))
    # the drops under the bowl
    for k in range(6):
        a = math.radians(60 * k)
        top = c + [26 * math.cos(a), -200, 26 * math.sin(a)]
        out.append(Line(np.array([top, top + [0, -70, 0]]), 3, None, 'crystal'))
    return out, cups


def candlestick_lines(c):
    out = []
    eye = lens.eye
    g = Revolved(c, CANDLESTICK, n=400)
    out += [Line(side, 1, None, 'stick') for side in g.outline(eye)]
    for y, w in ((1.0, 1), (8.0, 2), (70.0, 3), (160.0, 3), (234.0, 2)):
        out.append(Line(g.ring(y), w, None, 'stick-ring'))
    cd = Revolved(c + [0, 242, 0], [(0, 11), (238, 10.5), (244, 8.5)], n=200)
    out += [Line(side, 1, None, 'candle') for side in cd.outline(eye)]
    out.append(Line(cd.ring(243.0), 2, None, 'candle-top'))
    out.append(Line(np.array([c + [0, 486, 0], c + [1.5, 498, 0]]), 2, None, 'wick'))
    return out


def banquet_lines(P):
    out = []
    eye = lens.eye
    T = TOP_Y + .8
    zs = np.linspace(BQ_NEAR, BQ_FAR, 400)
    # the table: its top's edges, the slab's lower edges, the apron's foot
    out.append(Line(np.array([[-BQ_X, T, BQ_NEAR + .8], [BQ_X, T, BQ_NEAR + .8]]), 1, np.array([[0, .7, .7]] * 2), 'table-edge'))
    for s in (-1, 1):
        out.append(Line(np.stack([np.full_like(zs, s * (BQ_X + .8)), np.full_like(zs, T), zs], -1), 1,
                        np.repeat([[s * .7, .7, 0]], len(zs), 0), 'table-edge'))
        out.append(Line(np.stack([np.full_like(zs, s * (BQ_X + .8)), np.full_like(zs, TOP_Y - BQ_T - .8), zs], -1), 2, None, 'table-under'))
        out.append(Line(np.stack([np.full_like(zs, s * (BQ_X - 50 + .8)), np.full_like(zs, TOP_Y - BQ_T - 111), zs], -1), 2, None, 'apron'))
    out.append(Line(np.array([[-BQ_X, TOP_Y - BQ_T - .8, BQ_NEAR + .8], [BQ_X, TOP_Y - BQ_T - .8, BQ_NEAR + .8]]), 2, None, 'table-under'))
    out.append(Line(np.array([[-BQ_X, T, BQ_FAR - .8], [BQ_X, T, BQ_FAR - .8]]), 1, None, 'table-edge'))
    # the runner: down the table, over its near end; a fine border of gold inside its edges
    for s in (-1, 1):
        for x, w, tag in ((s * RUNNER_X, 2, 'runner'), (s * (RUNNER_X - 22), 3, 'runner-trim')):
            run = np.stack([np.full_like(zs, x), np.full_like(zs, TOP_Y + 2.5), zs + np.where(zs > 0, 3.5, 0)], -1)
            drop = np.array([[x, TOP_Y + 2.5, BQ_NEAR + 3.5], [x, TOP_Y - 300, BQ_NEAR + 3.5]])
            out.append(Line(np.vstack([drop[::-1], run]), w, None, tag))
    out.append(Line(np.array([[-RUNNER_X, TOP_Y - 300, BQ_NEAR + 3.5], [RUNNER_X, TOP_Y - 300, BQ_NEAR + 3.5]]), 2, None, 'runner'))
    out.append(Line(np.array([[-RUNNER_X + 22, TOP_Y - 278, BQ_NEAR + 3.6], [RUNNER_X - 22, TOP_Y - 278, BQ_NEAR + 3.6]]), 3, None, 'runner-trim'))
    # the side chairs: the velvet's outline and its channels, and the back's other face where its thickness shows
    for s, cz in CHAIRS:
        n_in = np.array([-s, 0.0, 0.0])
        o = rrect_pts(-CH_HW, CH_HW, 0.0, CH_TOP, CH_R)
        out.append(Line(np.stack([np.full(len(o), s * (CH_IN - .8)), o[:, 1], cz + o[:, 0]], -1), 2, np.repeat([n_in], len(o), 0), 'chair'))
        out.append(Line(np.stack([np.full(len(o), s * (CH_IN + CH_T + .8)), o[:, 1], cz + o[:, 0]], -1), 2, None, 'chair-back'))
        for k in range(1, 4):
            u = -CH_HW + 2 * CH_HW * k / 4
            v1 = float(panel_top(np.array([u]), CH_HW, CH_TOP, CH_R)[0]) - 70
            vs = np.linspace(560.0, v1, 40)
            out.append(Line(np.stack([np.full_like(vs, s * (CH_IN - .8)), vs, np.full_like(vs, cz + u)], -1), 3,
                            np.repeat([n_in], len(vs), 0), 'channel'))
        us = np.linspace(-CH_HW + 20, CH_HW - 20, 30)
        out.append(Line(np.stack([np.full_like(us, s * (CH_IN - .8)), np.full_like(us, 500.0), cz + us], -1), 3, None, 'welt'))
    # the host's chair
    o = rrect_pts(-HEAD_HW, HEAD_HW, 0.0, HEAD_TOP, HEAD_R)
    out.append(Line(np.stack([o[:, 0], o[:, 1], np.full(len(o), HEAD_Z + .8)], -1), 1, np.repeat([[0, 0, 1.0]], len(o), 0), 'head'))
    for k in range(1, 8):
        u = -HEAD_HW + 2 * HEAD_HW * k / 8
        v1 = float(panel_top(np.array([u]), HEAD_HW, HEAD_TOP, HEAD_R)[0]) - 80
        vs = np.linspace(560.0, v1, 40)
        out.append(Line(np.stack([np.full_like(vs, u), vs, np.full_like(vs, HEAD_Z + .8)], -1), 2, np.repeat([[0, 0, 1.0]], len(vs), 0), 'channel'))
    # the far wall's panelling: a dado and tall panels over it, each with its moulding
    for i in range(-3, 3):
        x0, x1 = i * 1100 + 60, (i + 1) * 1100 - 60
        for y0, y1 in ((140.0, 860.0), (1020.0, 3400.0)):
            for d, w in ((0.0, 3), (55.0, 3)):
                q = np.array([[x0 + d, y0 + d], [x1 - d, y0 + d], [x1 - d, y1 - d], [x0 + d, y1 - d], [x0 + d, y0 + d]])
                out.append(Line(resample(np.stack([q[:, 0], q[:, 1], np.full(len(q), HALL_Z)], -1), 40.0)[0], w, None, 'panel'))
    xs = np.linspace(-3300, 3300, 60)
    out.append(Line(np.stack([xs, np.full_like(xs, 950.0), np.full_like(xs, HALL_Z + 30)], -1), 2, None, 'dado'))
    # the chandeliers, the candles, the places laid
    for cz in CHAND_Z:
        ln, _ = chandelier_lines(np.array([0.0, CHAND_Y, cz]))
        out += ln
    for z in CANDLE_Z:
        for s in (-1, 1):
            out += candlestick_lines(np.array([s * CANDLE_X, TOP_Y + 2.5, z]))
    for s, cz in CHAIRS:
        if cz > -500:
            continue
        pc = np.array([s * 470.0, TOP_Y, cz])
        for r, dy, w in ((160.0, 1.2, 2), (148.0, 5.0, 3), (98.0, 9.0, 3)):
            out.append(Line(circle3(pc + [0, dy, 0], r, n=120), w, None, 'plate'))
    return out


def banquet_scene(objs=(), solids=()):
    F = list(objs)
    sc = LensScene(lens)
    for _, f in F:
        sc.solid(f.mesh())
    for m in list(solids) + banquet_solids():
        sc.solid(m)
    sc.build()
    P = dict(F)
    lines = []
    for n, f in F:
        lines += field_lines(f, lens, 1, min_len=4, tag=n)
    lines += banquet_lines(P)
    lines += lily_lines(np.array([0.0, TOP_Y + 0.4, 520.0]), 112.0)
    return sc, P, lines


def banquet_light_sources():
    srcs = {'spot': (np.array([0.0, 2650.0, 420.0]), 4200.0, 0.3)}
    for i, z in enumerate(CHAND_Z):
        srcs[f'ch{i}'] = (np.array([0.0, CHAND_Y + 60, z]), 2900.0, 0.22)
    for i, z in enumerate(CANDLE_Z):
        for j, s in enumerate((-1, 1)):
            srcs[f'cd{i}{j}'] = (np.array([s * CANDLE_X, TOP_Y + 2.5 + 512, z]), 760.0, 0.14)
    return srcs


def banquet_light(lit):
    """The hall's light: the chandeliers in white and gold (their glow, their candles, a glint in each crystal, their
    pools on the lacquer and their gleam in it), the candles down the runner, the runner's red, the red wash on the
    far wall behind the host's chair, and the spot over us falling on the near end."""
    P2 = lens.proj
    defs = ('<radialGradient id="{id}-halo"><stop offset="0" stop-color="#fff6e2" stop-opacity=".28"/><stop offset=".25" stop-color="#f4dfb0" stop-opacity=".12"/>'
            '<stop offset=".6" stop-color="#e9c98a" stop-opacity=".04"/><stop offset="1" stop-color="#e9c98a" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="{id}-bulb"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".2" stop-color="#fff0cf" stop-opacity=".6"/>'
            '<stop offset=".55" stop-color="#f2d197" stop-opacity=".14"/><stop offset="1" stop-color="#f2d197" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="{id}-wpool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff1d6" stop-opacity=".2"/>'
            '<stop offset=".5" stop-color="#f0d9a8" stop-opacity=".08"/><stop offset="1" stop-color="#f0d9a8" stop-opacity="0"/></radialGradient>'
            '<linearGradient id="{id}-runner" x1="0" y1="1" x2="0" y2="0"><stop offset="0" style="stop-color:var(--la-red)" stop-opacity=".26"/>'
            '<stop offset=".6" style="stop-color:var(--la-red)" stop-opacity=".14"/><stop offset="1" style="stop-color:var(--la-red)" stop-opacity=".05"/></linearGradient>')
    light, shade, under = '', '', ''
    # the far wall's red, behind the host's chair, and its rim of it round the chair's back
    c = P2(np.array([[0.0, 1500.0, HALL_Z + 10]]))[0]
    rx = abs(P2(np.array([[2400.0, 1500.0, HALL_Z + 10]]))[0][0] - c[0])
    light += f'<ellipse cx="{fmt(c[0])}" cy="{fmt(c[1])}" rx="{fmt(rx)}" ry="{fmt(rx * .9)}" fill="url(#{{id}}-back)"/>'
    o = rrect_pts(-HEAD_HW, HEAD_HW, 300.0, HEAD_TOP, HEAD_R)
    q = P2(np.stack([o[:, 0] * 1.004, o[:, 1] + 2, np.full(len(o), HEAD_Z - CH_T - 2)], -1))
    light += f'<path class="la-g" d="{path(q[1:-1])}" stroke-width="1.2" stroke-opacity=".7" style="stroke:var(--la-red)"/>'
    # the runner's velvet, the light along it
    poly = P2(np.array([[-RUNNER_X, TOP_Y + 2.5, BQ_NEAR + 3], [RUNNER_X, TOP_Y + 2.5, BQ_NEAR + 3],
                        [RUNNER_X, TOP_Y + 2.5, BQ_FAR], [-RUNNER_X, TOP_Y + 2.5, BQ_FAR]]))
    under += f'<path d="{path(poly, closed=True)}" fill="url(#{{id}}-runner)"/>'
    poly = P2(np.array([[-RUNNER_X, TOP_Y + 2.5, BQ_NEAR + 3.5], [RUNNER_X, TOP_Y + 2.5, BQ_NEAR + 3.5],
                        [RUNNER_X, TOP_Y - 300, BQ_NEAR + 3.5], [-RUNNER_X, TOP_Y - 300, BQ_NEAR + 3.5]]))
    under += f'<path d="{path(poly, closed=True)}" style="fill:var(--la-red)" fill-opacity=".16"/>'
    # the spot over us: its pool round the bucket, a little dust in its light
    pool = P2(circle3([-14.0, TOP_Y, 40.0], 820.0, n=160))
    pc = pool.mean(0)
    rx, ry = (pool[:, 0].max() - pool[:, 0].min()) / 2, (pool[:, 1].max() - pool[:, 1].min()) / 2
    under += f'<ellipse cx="{fmt(pc[0])}" cy="{fmt(pc[1])}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="url(#{{id}}-pool)"/>'
    # the chandeliers
    glints = []
    for i, cz in enumerate(CHAND_Z):
        cc = np.array([0.0, CHAND_Y, cz])
        _, cups = chandelier_lines(cc)
        h = P2(cc[None] + [0, 40, 0])[0]
        R = abs(P2((cc + [CHAND_ARM, 0, 0])[None])[0][0] - P2(cc[None])[0][0])
        light += f'<ellipse cx="{fmt(h[0])}" cy="{fmt(h[1])}" rx="{fmt(R * 2.1)}" ry="{fmt(R * 1.6)}" fill="url(#{{id}}-halo)"/>'
        for cup, hc in cups:
            b = P2((cup + [0, hc + 20, 0])[None])[0]
            rr = max(R * .085, 3.2) * (1 if hc > 80 else .85)
            light += (f'<circle cx="{fmt(b[0])}" cy="{fmt(b[1])}" r="{fmt(rr * 2.6)}" fill="url(#{{id}}-bulb)"/>'
                      f'<path d="M{fmt(b[0])} {fmt(b[1] - rr)}c{fmt(rr * .5)} {fmt(rr * .6)} {fmt(rr * .5)} {fmt(rr * 1.3)} 0 {fmt(rr * 1.6)}'
                      f'c{fmt(-rr * .5)} {fmt(-rr * .3)} {fmt(-rr * .5)} {fmt(-rr)} 0 {fmt(-rr * 1.6)}z" fill="#fffaf0" fill-opacity=".9"/>')
        rng = np.random.default_rng(20 + i)
        for cup, hc in cups[:8]:
            for da in (-50, 0, 50):
                if rng.uniform() < .55:
                    phi = math.atan2(cup[2] - cz, cup[0])
                    a = phi + math.radians(da)
                    t = P2((cup + [42 * math.cos(a), -70, 42 * math.sin(a)])[None])[0]
                    glints.append((f'M{fmt(t[0])} {fmt(t[1])}h0', f'stroke="#ffffff" stroke-width="{1.6 if rng.uniform() < .4 else 1}" stroke-opacity=".85"'))
        # its pool on the lacquer, and its gleam in it
        pool = P2(circle3([0.0, TOP_Y, cz], 1150.0, n=160))
        pc = pool.mean(0)
        rx, ry = (pool[:, 0].max() - pool[:, 0].min()) / 2, (pool[:, 1].max() - pool[:, 1].min()) / 2
        under += f'<ellipse cx="{fmt(pc[0])}" cy="{fmt(pc[1])}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="url(#{{id}}-wpool)"/>'
        gl = P2(np.array([[0.0, TOP_Y + .5, cz + 1500]]))[0]
        under += f'<ellipse cx="{fmt(gl[0])}" cy="{fmt(gl[1])}" rx="{fmt(R * .9)}" ry="{fmt(R * .06)}" fill="url(#{{id}}-glint)" opacity=".35"/>'
        light += strokes(lit.get(f'ch{i}', []), '#f6e7c3', .6, 1.0, .25, .65)
    light += grouped(glints)
    # the candles down the runner
    for i, z in enumerate(CANDLE_Z):
        for j, s in enumerate((-1, 1)):
            f = P2(np.array([[s * CANDLE_X + 1.5, TOP_Y + 2.5 + 512, z]]))[0]
            sz = max(4.0, 1100.0 / np.linalg.norm(np.array([s * CANDLE_X, TOP_Y + 514, z]) - lens.eye) * 9)
            light += (f'<circle cx="{fmt(f[0])}" cy="{fmt(f[1])}" r="{fmt(sz * 3.4)}" fill="url(#{{id}}-candle)"/>'
                      f'<path d="M{fmt(f[0])} {fmt(f[1] - sz)}c{fmt(sz * .3)} {fmt(sz * .4)} {fmt(sz * .38)} {fmt(sz * .75)} {fmt(sz * .22)} {fmt(sz * 1.0)}'
                      f'c{fmt(-sz * .12)} {fmt(sz * .2)} {fmt(-sz * .36)} {fmt(sz * .22)} {fmt(-sz * .48)} {fmt(sz * .03)}'
                      f'c{fmt(-sz * .14)} {fmt(-sz * .26)} {fmt(-sz * .07)} {fmt(-sz * .6)} {fmt(sz * .26)} {fmt(-sz * 1.03)}z" fill="#fff2d6"/>')
            light += strokes(lit.get(f'cd{i}{j}', []), '#ffc884', .6, 1.0, .3, .75)
            # its flame in the lacquer, where the table's top shows it to us
            F3 = np.array([s * CANDLE_X + 1.5, TOP_Y + 2.5 + 512, z])
            M = F3 * [1, -1, 1] + [0, 2 * TOP_Y, 0]
            t = (lens.eye[1] - TOP_Y) / (lens.eye[1] - M[1])
            hit = lens.eye + t * (M - lens.eye)
            if abs(hit[0]) < BQ_X - 20 and BQ_FAR + 20 < hit[2] < BQ_NEAR - 20:
                m = P2(M[None])[0]
                under += f'<ellipse cx="{fmt(m[0])}" cy="{fmt(m[1])}" rx="{fmt(sz * 1.3)}" ry="{fmt(sz * 4.2)}" fill="url(#{{id}}-candle)" opacity=".4"/>'
    # (all of it under what stands on the near end: the bucket's black, the magnum's, the coupes)
    light = under + light + '<!--under-->'
    return light, shade, defs


ROOMS['banquet'] = {'scene': banquet_scene, 'lights': banquet_light_sources, 'light': banquet_light}


# ---------- the stage: the whole club's room ----------
# The club's own table as it stands in the booth (the same concrete, the lily set in it), the tables either side with
# their candles; beyond, the main stage: a round platform with a line of the club's red under its lip, the pole at
# its middle in the one spot, and behind it the curtain of red velvet drawn open on the dark of the backstage, tied
# back, falling to the floor in folds.

PODIUM = np.array([-1450.0, 0.0, -4300.0])      # the round stage's middle, on the floor
POD_R, POD_Y, POD_LIP = 900.0, 480.0, 40.0      # its radius, its floor's height, the lip's thickness
POLE_R, POLE_TOP = 22.0, 5000.0
CUR_Z, CUR_TOP = -6200.0, 5400.0                # the curtain, and where it hangs from
GAP_C = -1870.0                                 # the opening's middle: behind the pole, as the eye sees it
TIE_Y = 950.0                                   # the tie-backs
LENSES['stage'] = Lens(eye=[0, 1390, 2280], target=[0, 960, -140], vfov=27.0, W=BOX[0], H=BOX[1])
# the room beyond the club's table on the other side: small tables in the dark, a candle on each
ROOM_TABLES = [np.array([1300.0, 0, -2900.0]), np.array([2300.0, 0, -4600.0]), np.array([700.0, 0, -5500.0])]
ROOM_R = 300.0
CLUB_CANDLES = CANDLES + [c + [90.0, TOP_Y, 60.0] for c in ROOM_TABLES]


def cocktail(p, c):
    """A small table in the room: a thin round top on a slim column, a flat round foot."""
    q = p - c
    top = sd_cyl(q, np.array([0, TOP_Y - 18, 0]), ROOM_R, 18, 5)
    col = sd_cyl(q, np.array([0, TOP_Y / 2, 0]), 30, TOP_Y / 2 - 10, 0)
    foot = sd_cyl(q, np.array([0, 7.0, 0]), 190, 7, 3)
    return np.minimum(np.minimum(top, col), foot)


def curtain_folds():
    """The curtain's folds, both halves: (points, side, u, k) with u across the half from its inner edge (0) out,
    k the fold's own phase. Each half is drawn open from the middle and tied back: nearly closed at the top, pulled
    out to the tie, and from the tie falling out again to the floor, gathered in at the tie."""
    out = []
    rng = np.random.default_rng(17)
    ys = np.linspace(0.0, 3400.0, 120)
    for side in (-1, 1):
        above = np.clip((ys - TIE_Y) / (CUR_TOP - TIE_Y), 0, 1)
        below = np.clip((TIE_Y - ys) / TIE_Y, 0, 1)
        x_in = GAP_C + side * np.where(ys >= TIE_Y, 760 - 640 * above ** .8, 760 - 120 * below ** 1.5)
        W = np.where(ys >= TIE_Y, 1000 + 4200 * above ** .75, 1000 + 320 * below ** 1.4)
        n = 40
        for k in range(n):
            u = (k + rng.uniform(-.28, .28)) / (n - 1) if k else 0.0
            ph, amp = rng.uniform(0, 6), rng.uniform(6, 22)
            wob = np.sin(ys / 640 + ph) * amp * (0 if k == 0 else 1)
            x = x_in + side * (W * u ** 1.15 + wob)
            out.append((np.stack([x, ys, np.full_like(ys, CUR_Z + 30 * math.sin(k * 1.7))], -1), side, u, k))
    return out


def club_solids():
    """The round stage and its pole: they hide what stands behind them."""
    def podium(p):
        top = sd_cyl(p, PODIUM + [0, POD_Y - POD_LIP / 2, 0], POD_R, POD_LIP / 2, 6)
        body = sd_cyl(p, PODIUM + [0, (POD_Y - POD_LIP) / 2, 0], POD_R - 34, (POD_Y - POD_LIP) / 2 + 1, 2)
        return np.minimum(top, body)
    return [Field(podium, PODIUM + [-POD_R - 12, -4, -POD_R - 12], PODIUM + [POD_R + 12, POD_Y + 6, POD_R + 12], 18.0, 'podium').mesh()]


def club_table_lines():
    """The club's table as the booth's (stage_lines): its rims, its edge as an engraver would cut it, the concrete's
    pits and hairlines, the collar under the slab; and the side tables' rims."""
    out = []
    rim = circle3([0, TOP_Y - 1.5, 0], TABLE_R - 2, n=720)
    nrm = rim - [0, TOP_Y, 0]
    nrm = nrm / np.linalg.norm(nrm, axis=1, keepdims=True) * 0.55 + [0, 0.83, 0]
    out.append(Line(rim, 1, nrm, 'table-rim'))
    out.append(Line(circle3([0, TOP_Y - TABLE_T + 2, 0], TABLE_R - 2, n=720), 2, None, 'table-foot'))
    for c in SIDE_TABLES:
        out.append(Line(circle3(c + [0, TOP_Y - 1.5, 0], SIDE_R - 2, n=480), 2, None, 'side-rim'))
    for f in (0.42, 0.74):
        out.append(Line(circle3([0, TOP_Y - TABLE_T * f, 0], TABLE_R + 0.6, n=720), 3, None, 'edge'))
    rng = np.random.default_rng(31)
    for _ in range(80):
        a, r = rng.uniform(0, 2 * math.pi), TABLE_R * math.sqrt(rng.uniform(0.02, 0.97))
        c = np.array([r * math.cos(a), TOP_Y + 0.3, r * math.sin(a)])
        out.append(Line(circle3(c, rng.uniform(1.4, 3.4), n=7), 3, None, 'pit'))
    for _ in range(4):
        a, r = rng.uniform(0, 2 * math.pi), TABLE_R * math.sqrt(rng.uniform(0.2, 0.9))
        c = np.array([r * math.cos(a), TOP_Y + 0.3, r * math.sin(a)])
        pts = [c]
        h = rng.uniform(0, 2 * math.pi)
        for k in range(8):
            h += rng.normal(0, .35)
            pts.append(pts[-1] + [math.cos(h) * 11, 0, math.sin(h) * 11])
        out.append(Line(np.array(pts), 3, None, 'hairline'))
    out.append(Line(circle3([0, TOP_Y - TABLE_T - 26, 0], 86, n=240), 2, None, 'collar'))
    return out


def club_lines():
    out = []
    eye = lens.eye
    # the round stage: the rim of its top, the lip's underside, where it stands on the floor
    a = np.linspace(0, 2 * math.pi, 720)
    ring = lambda r, y: PODIUM + np.stack([r * np.cos(a), np.full_like(a, y), r * np.sin(a)], -1)
    nrm = np.stack([np.cos(a) * .6, np.full_like(a, .8), np.sin(a) * .6], -1)
    out.append(Line(ring(POD_R + .8, POD_Y + .6), 1, nrm, 'podium-rim'))
    out.append(Line(ring(POD_R + .8, POD_Y - POD_LIP - .6), 2, None, 'podium-lip'))
    out.append(Line(ring(POD_R - 34 + .8, 1.0), 2, None, 'podium-foot'))
    # its sides as the eye sees them: the lip's ends, and the drum under it down to the floor
    body = Revolved(PODIUM, [(0, POD_R - 34 + .8), (POD_Y - POD_LIP - 1, POD_R - 34 + .8)], n=120)
    lip = Revolved(PODIUM, [(POD_Y - POD_LIP, POD_R + .8), (POD_Y, POD_R + .8)], n=30)
    out += [Line(sd, 1, None, 'podium-side') for sd in body.outline(eye) + lip.outline(eye)]
    rf = POD_R - 34 + 1.5
    for a_ in np.arange(0, 2 * math.pi, 78.0 / rf):
        d = np.array([math.cos(a_), 0, math.sin(a_)])
        if d @ (eye - PODIUM) < 0:
            continue
        ys = np.linspace(12, POD_Y - POD_LIP - 8, 12)
        out.append(Line(PODIUM + np.outer(ys, [0, 1.0, 0]) + d * rf, 3, np.repeat([d], len(ys), 0), 'flute'))
    # the pole: its sides, its flange on the stage
    c = PODIUM + [0, POD_Y, 0]
    g = Revolved(c, [(0, POLE_R), (POLE_TOP - POD_Y, POLE_R)], n=200)
    out += [Line(sd, 1, None, 'pole') for sd in g.outline(eye)]
    fl = Revolved(c, [(0, 120), (6, 120), (9, 104), (16, 46), (28, 30), (34, POLE_R + 1)], n=200)
    out += [Line(sd, 2, None, 'flange') for sd in fl.outline(eye)]
    out.append(Line(fl.ring(1.0), 2, None, 'flange'))
    out.append(Line(fl.ring(6.0), 3, None, 'flange'))
    # the curtain: its folds in hairline, its inner edges in the detail's weight, the tie-backs and their tassels
    for pts, side, u, k in curtain_folds():
        out.append(Line(pts, 2 if k == 0 else 3, None, 'fold'))
    for side in (-1, 1):
        x0 = GAP_C + side * 760
        cord = np.array([[x0 - side * 30, TIE_Y + 40, CUR_Z + 60], [x0 + side * 250, TIE_Y - 30, CUR_Z + 90],
                         [x0 + side * 700, TIE_Y - 10, CUR_Z + 70], [x0 + side * 1100, TIE_Y + 30, CUR_Z + 40]])
        cord = chaikin(cord, 3)
        out.append(Line(cord, 2, None, 'tie'))
        t0 = cord[len(cord) // 3]
        out.append(Line(np.array([t0, t0 + [0, -180, 0]]), 2, None, 'tassel'))
        tas = Revolved(t0 + [0, -380, 0], [(0, 0), (20, 34), (120, 40), (170, 22), (200, 8)], n=120)
        out += [Line(sd, 2, None, 'tassel') for sd in tas.outline(eye)]
    return out


def club_scene(objs=(), solids=()):
    F = [('table', Field(table, [-TABLE_R - 20, -4, -TABLE_R - 20], [TABLE_R + 20, TOP_Y + 6, TABLE_R + 20], 7.0, 'table'))]
    for i, c in enumerate(SIDE_TABLES):
        F.append((f'side{i}', Field(lambda p, c=c: table(p, c, SIDE_R, False), c + [-SIDE_R - 20, 300, -SIDE_R - 20],
                                    c + [SIDE_R + 20, TOP_Y + 6, SIDE_R + 20], 9.0, f'side{i}')))
    for i, c in enumerate(ROOM_TABLES):
        F.append((f'room{i}', Field(lambda p, c=c: cocktail(p, c), c + [-ROOM_R - 20, -4, -ROOM_R - 20],
                                    c + [ROOM_R + 20, TOP_Y + 6, ROOM_R + 20], 9.0, f'room{i}')))
    F += list(objs)
    sc = LensScene(lens)
    for _, f in F:
        sc.solid(f.mesh())
    for m in list(solids) + club_solids():
        sc.solid(m)
    sc.build()
    P = dict(F)
    lines = []
    for n, f in F:
        # (the room's own tables in the half dark: in the detail's weight)
        lines += field_lines(f, lens, 2 if n.startswith('room') else 1, min_len=4, tag=n)
    lines += club_table_lines()
    lines += club_lines()
    for c in ROOM_TABLES:
        lines.append(Line(circle3(c + [0, TOP_Y - 1.5, 0], ROOM_R - 2, n=360), 3, None, 'side-rim'))
    for c in CLUB_CANDLES:
        lines += candle_lines(c)
    lines += lily_lines()
    return sc, P, lines


def club_light_sources():
    srcs = {'spot': (SPOT, 4200.0, 0.3), 'pole': (PODIUM + [0, 4600, 0], 4600.0, 0.25)}
    for i, c in enumerate(CLUB_CANDLES):
        srcs[f'candle{i}'] = (c + [0, 56, 0], 520.0, 0.12)
    return srcs


def silhouette(c, R, col):
    """A table as the eye sees it, filled: its slab and its column (for masking off the light behind it)."""
    top = np.vstack([lens.proj(circle3(c + [0, TOP_Y, 0], R + 2, n=160)), lens.proj(circle3(c + [0, TOP_Y - TABLE_T - 2, 0], R + 2, n=160))])
    d = f'<path d="{path(convex_hull(top), closed=True)}" fill="#000"/>'
    q = lens.proj(np.array([c + [-col, TOP_Y - TABLE_T, 0], c + [col, TOP_Y - TABLE_T, 0], c + [col, 0, 0], c + [-col, 0, 0]]))
    return d + f'<path d="{path(q, closed=True)}" fill="#000"/>'


def club_light(lit):
    """The room's light: behind the table, the stage (its spot down the pole and its pool round it, the pole's chrome,
    the club's red under the lip and up the curtain's folds); and the table's own spot, as in the booth."""
    P2 = lens.proj
    defs = ('<linearGradient id="{id}-led" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--la-red)" stop-opacity=".3"/>'
            '<stop offset=".35" style="stop-color:var(--la-red)" stop-opacity=".08"/><stop offset="1" style="stop-color:var(--la-red)" stop-opacity="0"/></linearGradient>'
            '<linearGradient id="{id}-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1d8" stop-opacity=".04"/>'
            '<stop offset=".45" stop-color="#fff1d8" stop-opacity=".12"/><stop offset="1" stop-color="#ffe6c0" stop-opacity=".07"/></linearGradient>'
            '<radialGradient id="{id}-floorred" cx=".5" cy=".5" r=".5"><stop offset="0" style="stop-color:var(--la-red)" stop-opacity=".08"/>'
            '<stop offset=".6" style="stop-color:var(--la-red)" stop-opacity=".025"/><stop offset="1" style="stop-color:var(--la-red)" stop-opacity="0"/></radialGradient>')
    defs += (f'<mask id="{{id}}-mtab" maskUnits="userSpaceOnUse" x="0" y="0" width="{BOX[0]}" height="{BOX[1]}">'
             f'<rect width="{BOX[0]}" height="{BOX[1]}" fill="#fff"/>{silhouette(np.zeros(3), TABLE_R, 80)}'
             + ''.join(silhouette(c, SIDE_R, 60) for c in SIDE_TABLES) + ''.join(silhouette(c, ROOM_R, 60) for c in ROOM_TABLES) + '</mask>')
    back = ''
    # the curtain's red: up each fold, strongest low down and in towards the opening, where the stage's light reaches
    items = []
    for pts, side, u, k in curtain_folds():
        q = P2(pts)
        hgt = pts[:, 1]
        near = math.exp(-u * 3.2)
        for lo_, hi_, o in ((0, 700, .62), (700, 1500, .4), (1500, 2600, .22)):
            sel = (hgt >= lo_) & (hgt <= hi_)
            if sel.sum() < 3:
                continue
            oo = round(o * (.35 + .65 * near) * 12) / 12
            if oo < .05:
                continue
            items.append((path(q[sel], .15), f'stroke-width="{.9 if k == 0 else .7}" stroke-opacity="{oo:.2f}" style="stroke:var(--la-red)"'))
    back += grouped(items)
    # the floor's red before the stage, from the line under its lip
    fc = P2((PODIUM + [0, 1, POD_R * .55])[None])[0]
    rr = abs(P2((PODIUM + [POD_R * 1.5, 1, POD_R * .55])[None])[0][0] - fc[0])
    back += f'<ellipse cx="{fmt(fc[0])}" cy="{fmt(fc[1])}" rx="{fmt(rr)}" ry="{fmt(rr * .2)}" fill="url(#{{id}}-floorred)"/>'
    # the line of red under the lip, the front of it that faces us, and its light down the stage's side
    a = np.linspace(0, 2 * math.pi, 400)
    P3 = PODIUM + np.stack([(POD_R - 30) * np.cos(a), np.full_like(a, POD_Y - POD_LIP - 4), (POD_R - 30) * np.sin(a)], -1)
    faces = np.sum(np.stack([np.cos(a), 0 * a, np.sin(a)], -1) * (lens.eye - P3), 1) > 0
    for run in runs_of(faces):
        if len(run) < 4:
            continue
        q = P2(P3[run])
        back += f'<path class="la-g" d="{path(q)}" stroke-width="1.5" stroke-opacity=".9" style="stroke:var(--la-red)"/>'
        lo_ = P2((P3[run] * [1, 0, 1]) + [0, POD_Y - POD_LIP - 230, 0])
        band = np.vstack([q, lo_[::-1]])
        back += f'<path d="{path(band, closed=True)}" fill="url(#{{id}}-led)"/>'
    # the stage's spot: its light down round the pole, its pool on the stage, dust in it
    top_y = 1390 + 6600 * math.tan(math.radians(4.5))
    cl, cr = P2(np.array([PODIUM + [-470, top_y, 0], PODIUM + [470, top_y, 0]]))
    pool = P2(circle3(PODIUM + [0, POD_Y + 1, 0], 700.0, n=160))
    pc = pool.mean(0)
    rx, ry = (pool[:, 0].max() - pool[:, 0].min()) / 2, (pool[:, 1].max() - pool[:, 1].min()) / 2
    back += (f'<path d="M{fmt(cl[0])} {fmt(cl[1])}L{fmt(cr[0])} {fmt(cr[1])}L{fmt(pc[0] + rx * .95)} {fmt(pc[1])}L{fmt(pc[0] - rx * .95)} {fmt(pc[1])}Z" '
             f'fill="url(#{{id}}-shaft)" filter="url(#{{id}}-blur)"/>'
             f'<ellipse cx="{fmt(pc[0])}" cy="{fmt(pc[1])}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="url(#{{id}}-pool)"/>')
    drng = np.random.default_rng(5)
    motes = []
    for _ in range(34):
        y = POD_Y + 80 + drng.uniform() * 2400
        r_ = 640 * math.sqrt(drng.uniform())
        a_ = drng.uniform(0, 2 * math.pi)
        q = P2((PODIUM + [r_ * math.cos(a_), y, r_ * math.sin(a_)])[None])[0]
        motes.append((f'M{fmt(q[0])} {fmt(q[1])}h0', f'stroke="#ffe8c8" stroke-width=".9" stroke-opacity="{.4 if drng.uniform() > .5 else .22}"'))
    back += grouped(motes)
    # the pole's chrome: the spot down it in a bright line, the red up its other side
    c = PODIUM + [0, POD_Y, 0]
    sdir = np.cross(lens.dirs(c[None])[0], [0, 1.0, 0]); sdir /= np.linalg.norm(sdir)
    ys = np.linspace(40, 2600, 40)
    for off, col, w, o in ((-.42, '#ffffff', 1.1, .8), (.62, 'var(--la-red)', .9, .6)):
        q = P2(c + np.outer(ys, [0, 1.0, 0]) + sdir * POLE_R * off + lens.dirs(c[None])[0] * POLE_R * .8)
        back += f'<path class="la-g" d="{path(q)}" stroke-width="{w}" stroke-opacity="{o}" style="stroke:{col}"/>'
    back += strokes(lit.get('pole', []), '#fff1dc', .6, 1.0, .25, .65)
    light = f'<g mask="url(#{{id}}-mtab)">{back}</g>'
    # the table's own spot, as in the booth: its cone down out of the dark, its pool on the table, dust in it
    pool = lens.proj(circle3([0, TOP_Y, -20], TABLE_R * 0.86, n=200))
    pc = pool.mean(0)
    rx, ry = (pool[:, 0].max() - pool[:, 0].min()) / 2, (pool[:, 1].max() - pool[:, 1].min()) / 2
    top_l, top_r = lens.proj(np.array([[-150, 3000, -60], [150, 3000, -60]]))
    cone = (f'<path d="M{fmt(top_l[0])} {fmt(top_l[1])}L{fmt(top_r[0])} {fmt(top_r[1])}L{fmt(pc[0] + rx * .92)} {fmt(pc[1])}'
            f'L{fmt(pc[0] - rx * .92)} {fmt(pc[1])}Z" fill="url(#{{id}}-cone)" filter="url(#{{id}}-blur)" opacity=".6"/>')
    pool_s = f'<ellipse cx="{fmt(pc[0])}" cy="{fmt(pc[1])}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="url(#{{id}}-pool)"/>'
    drng = np.random.default_rng(7)
    motes = []
    for _ in range(46):
        h = drng.uniform(0.05, 0.95)
        y = TOP_Y + 120 + h * 2200
        rad = 150 + (TABLE_R * 0.8 - 150) * (1 - h)
        a_, r_ = drng.uniform(0, 2 * math.pi), rad * math.sqrt(drng.uniform())
        q = lens.proj(np.array([[r_ * math.cos(a_), y, -60 + r_ * math.sin(a_)]]))[0]
        o = drng.uniform(.15, .5)
        motes.append((f'M{fmt(q[0])} {fmt(q[1])}h0', f'stroke="#ffe8c8" stroke-width="{1.2 if drng.uniform() > .5 else .8}" stroke-opacity="{.4 if o > .32 else .22}"'))
    candles = ''.join(candle_light(c) for c in CLUB_CANDLES)
    cstr = ''.join(strokes(lit.get(f'candle{i}', []), '#ffc884', .6, 1.0, .3, .8) for i in range(len(CLUB_CANDLES)))
    light += '<!--under-->' + cone + pool_s + grouped(motes) + candles + cstr
    return light, '', defs


ROOMS['stage'] = {'scene': club_scene, 'lights': club_light_sources, 'light': club_light}


# ---------- the drawing ----------

def compose(name, W, lit, extra):
    defs = ('<radialGradient id="{id}-pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe2b8" stop-opacity=".34"/>'
            '<stop offset=".45" stop-color="#ffd29a" stop-opacity=".16"/><stop offset=".8" stop-color="#e3a35a" stop-opacity=".05"/>'
            '<stop offset="1" stop-color="#e3a35a" stop-opacity="0"/></radialGradient>'
            '<linearGradient id="{id}-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2b8" stop-opacity=".0"/>'
            '<stop offset=".2" stop-color="#ffe2b8" stop-opacity=".11"/><stop offset=".85" stop-color="#ffe2b8" stop-opacity=".05"/><stop offset="1" stop-color="#ffe2b8" stop-opacity=".02"/></linearGradient>'
            '<radialGradient id="{id}-sh"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="{id}-glow"><stop offset="0" stop-color="#fff6e6" stop-opacity=".95"/><stop offset=".12" stop-color="#ffd9a0" stop-opacity=".55"/>'
            '<stop offset=".4" stop-color="#ffb45c" stop-opacity=".16"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>'
            '<filter id="{id}-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>'
            '<radialGradient id="{id}-candle"><stop offset="0" stop-color="#fff0d0" stop-opacity=".8"/><stop offset=".18" stop-color="#ffc06a" stop-opacity=".32"/>'
            '<stop offset=".55" stop-color="#ff9d3e" stop-opacity=".08"/><stop offset="1" stop-color="#ff9d3e" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="{id}-wash" cx=".5" cy=".42" r=".55"><stop offset="0" style="stop-color:var(--la-red)" stop-opacity=".2"/>'
            '<stop offset=".55" style="stop-color:var(--la-red)" stop-opacity=".09"/><stop offset="1" style="stop-color:var(--la-red)" stop-opacity="0"/></radialGradient>'
            '<linearGradient id="{id}-whisky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e89a48" stop-opacity=".34"/>'
            '<stop offset="1" stop-color="#b8642a" stop-opacity=".2"/></linearGradient>'
            '<radialGradient id="{id}-caustic"><stop offset="0" stop-color="#ffbf6a" stop-opacity=".42"/><stop offset=".5" stop-color="#e88f3a" stop-opacity=".16"/>'
            '<stop offset="1" stop-color="#e88f3a" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="{id}-glint"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".3" stop-color="#fff4e0" stop-opacity=".35"/><stop offset="1" stop-color="#fff4e0" stop-opacity="0"/></radialGradient>'
            '<linearGradient id="{id}-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8dade" stop-opacity=".1"/><stop offset=".3" stop-color="#ffffff" stop-opacity=".22"/>'
            '<stop offset=".5" stop-color="#9da1a8" stop-opacity=".06"/><stop offset="1" stop-color="#d8dade" stop-opacity=".12"/></linearGradient>'
            '<radialGradient id="{id}-ember"><stop offset="0" stop-color="#ffd0a0" stop-opacity=".9"/><stop offset=".12" stop-color="#ff7a3a" stop-opacity=".5"/>'
            '<stop offset=".45" stop-color="#ff4a2a" stop-opacity=".12"/><stop offset="1" stop-color="#ff4a2a" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="{id}-back" cx=".5" cy=".5" r=".5"><stop offset="0" style="stop-color:var(--la-red)" stop-opacity=".2"/>'
            '<stop offset=".5" style="stop-color:var(--la-red)" stop-opacity=".07"/><stop offset="1" style="stop-color:var(--la-red)" stop-opacity="0"/></radialGradient>')
    if ROOM == 'booth':
        # the spot: its cone down out of the dark, its pool on the table
        pool = lens.proj(circle3([0, TOP_Y, -20], TABLE_R * 0.86, n=200))
        pc = pool.mean(0)
        rx, ry = (pool[:, 0].max() - pool[:, 0].min()) / 2, (pool[:, 1].max() - pool[:, 1].min()) / 2
        top_l, top_r = lens.proj(np.array([[-150, 3000, -60], [150, 3000, -60]]))
        cone = (f'<path d="M{fmt(top_l[0])} {fmt(top_l[1])}L{fmt(top_r[0])} {fmt(top_r[1])}L{fmt(pc[0] + rx * .92)} {fmt(pc[1])}'
                f'L{fmt(pc[0] - rx * .92)} {fmt(pc[1])}Z" fill="url(#{{id}}-cone)" filter="url(#{{id}}-blur)"/>')
        pool_s = f'<ellipse cx="{fmt(pc[0])}" cy="{fmt(pc[1])}" rx="{fmt(rx)}" ry="{fmt(ry)}" fill="url(#{{id}}-pool)"/>'
        drng = np.random.default_rng(7)
        motes = []
        for _ in range(46):
            h = drng.uniform(0.05, 0.95)
            y = TOP_Y + 120 + h * 2200
            rad = 150 + (TABLE_R * 0.8 - 150) * (1 - h)
            a, r = drng.uniform(0, 2 * math.pi), rad * math.sqrt(drng.uniform())
            q = lens.proj(np.array([[r * math.cos(a), y, -60 + r * math.sin(a)]]))[0]
            sz, o = drng.uniform(.35, .9), drng.uniform(.15, .5)
            motes.append((f'M{fmt(q[0])} {fmt(q[1])}h0', f'stroke="#ffe8c8" stroke-width="{1.2 if sz > .6 else .8}" stroke-opacity="{.4 if o > .32 else .22}"'))
        dust = grouped(motes)
        shade = ''
        # the booth's red: a light along the top of its back, falling on the curtain behind and washing down the velvet
        # (masked off where the table stands in front of it)
        th = np.linspace(-BOOTH_A, BOOTH_A, 160)
        top = lens.proj(np.stack([BOOTH_C[0] + BOOTH_R * np.sin(th), back_top_y(th * BACK_RM, 60), BOOTH_C[2] - BOOTH_R * np.cos(th)], -1))
        seat = lens.proj(np.stack([BOOTH_C[0] + (BOOTH_R - SEAT_D) * np.sin(th[::-1]), np.full_like(th, SEAT_Y), BOOTH_C[2] - (BOOTH_R - SEAT_D) * np.cos(th[::-1])], -1))
        face = 'M' + 'L'.join(f'{fmt(x)} {fmt(y)}' for x, y in np.vstack([top, seat])) + 'Z'
        tb = lens.proj(circle3([0, TOP_Y, 0], TABLE_R, n=180))
        table_d = 'M' + 'L'.join(f'{fmt(x)} {fmt(y)}' for x, y in tb) + 'Z'
        bx0, by0, bx1, by1 = top[:, 0].min() - 40, top[:, 1].min() - 160, top[:, 0].max() + 40, seat[:, 1].max() + 30
        defs += (f'<mask id="{{id}}-mt" maskUnits="userSpaceOnUse" x="0" y="0" width="{BOX[0]}" height="{BOX[1]}">'
                 f'<rect width="{BOX[0]}" height="{BOX[1]}" fill="#fff"/><path d="{table_d}" fill="#000"/></mask>')
        wash = (f'<g mask="url(#{{id}}-mt)"><ellipse cx="{fmt((bx0 + bx1) / 2)}" cy="{fmt(top[:, 1].min() + 2)}" rx="{fmt((bx1 - bx0) * .46)}" ry="{fmt(120)}" fill="url(#{{id}}-back)"/>'
                f'<path d="{face}" fill="url(#{{id}}-wash)"/></g>')
        items = []
        for seg, k, tag in lit.get('velvet', []):
            w = {'seam': .8, 'crest': 1.0, 'shoulder': .6, 'welt': 1.0, 'seat-joint': .8, 'piping': 1.0, 'piping-low': .7, 'roll-edge': .9}[tag]
            o = (.16 + .62 * k) * {'shoulder': .75, 'piping-low': .5}.get(tag, 1)
            o = round(o * 12) / 12
            items.append((path(seg, .15), f'stroke-width="{w:.1f}" stroke-opacity="{o:.2f}" style="stroke:var(--la-red)"'))
        velvet = grouped(items)
        candles = ''.join(candle_light(c) for c in CANDLES)
        cstr = ''.join(strokes(lit.get(f'candle{i}', []), '#ffc884', .6, 1.0, .3, .8) for i in range(len(CANDLES)))
        light = wash + velvet + '<!--under-->' + cone + pool_s + dust + candles + cstr
    else:
        light, shade, more = ROOMS[ROOM]['light'](lit)
        defs += more
    amber = strokes(lit.get('spot', []), '#ffd9a6', .7, 1.15, .3, .8)
    light += amber
    res = LIGHTS[name](lit, extra)
    light += res[0]
    shade += res[1]
    if len(res) > 2:
        defs += res[2]
    if len(res) > 3:
        light = light.replace('<!--under-->', res[3], 1)
    C, D, H = group(W[1], .1), group(W[2], .14), group(W[3], .28)
    return C, D, H, defs, shade, light


SCENES = {'birthday': birthday, 'bachelor': bachelor, 'corporate': corporate, 'hire': hire}
LIGHTS = {'birthday': birthday_light, 'bachelor': bachelor_light, 'corporate': corporate_light, 'hire': hire_light}


ALTS = {
    'birthday': ('День рождения: чёрный торт с бенгальским огнём и два бокала шампанского на бетонном столе с лилией, за ним бархатный диван в красном свете',
                 'Birthday: a black cake with a sparkler and two coupes of champagne on the concrete table with the lily, the velvet booth behind it in red light'),
    'bachelor': ('Мальчишник: два хрустальных бокала виски со льдом, сигара дымится в каменной пепельнице, рядом стальная зажигалка, на мраморной стойке бара; за ней полки с бутылками в янтарном свете',
                 'Bachelor party: two cut-crystal tumblers of whisky on ice, a cigar smoking in its stone ashtray and a steel lighter on the marble bar, the shelves of bottles glowing amber behind it'),
    'corporate': ('Корпоратив: магнум шампанского во льду в стальном ведре и девять бокалов на краю длинного банкетного стола; вдоль него кресла с высокими спинками и свечи на красной дорожке, над ним люстра, во главе стола кресло хозяина',
                  'Corporate night: a magnum of champagne on ice in a steel bucket and nine coupes at the end of a long banquet table, high-backed chairs down both sides, candles along its red runner, a chandelier above and the host’s chair at its head'),
    'hire': ('Клуб целиком: ключ от клуба висит на стальной лилии, рядом бокал на бетонном столе; за ним круглая сцена с пилоном в луче света, раздвинутый красный бархатный занавес, столики со свечами в полумраке',
             'The whole club: the club’s key hanging on a steel lily, a coupe beside it on the concrete table; beyond, the round stage with its pole in a single spotlight, the red velvet curtain drawn open, small tables with candles in the half dark'),
}
NOTES = {
    'birthday': 'the black glazed cake with the sparkler burning in it, two coupes; the gold leaf, the drips',
    'bachelor': 'two cut-crystal tumblers of whisky, a big clear cube of ice in each; the cigar in its rest on the stone ashtray, its smoke rising into the spot; the steel lighter',
    'corporate': 'the steel bucket, drops standing on it, the magnum in its foil leaning in the ice; nine coupes round it',
    'hire': 'the club\'s lily in steel on a round base, the club\'s key hung on it by its ring; one coupe',
}


ROOM_NOTES = {
    'booth': "the round concrete table under the spot, the club's lily set in brass in it, the curved velvet booth behind in its red light, the side tables with their candles in the half dark",
    'bar': "the black marble bar, the back bar's bottles lit amber, three pendants over it, the club's red under its fluted front",
    'banquet': "the end of a long banquet table, velvet chairs down it, candles on its red runner, a chandelier, the host's chair at its head",
    'stage': "the club's table before the round stage, the pole in its spot, the red curtain drawn open, small tables in the half dark",
}


def tidy(x):
    """Numbers without their leading zero (.4, -.4): the drawing is sent whole in the page, twice."""
    import re
    return re.sub(r'(?<![\d.\w#])0\.(\d)', r'.\1', x)


def used_defs(defs, light, shade):
    """Only the gradients, filters and masks the drawing uses."""
    import re
    out = []
    for m in re.finditer(r'<(radialGradient|linearGradient|filter|mask)\b[^>]*?id="\{id\}-([\w-]+)".*?</\1>', defs):
        if f'#{{id}}-{m.group(2)})' in light + shade:
            out.append(m.group(0))
    return ''.join(out)


FILES = {'birthday': 'party-line-1-birthday.svg', 'bachelor': 'party-line-2-bachelor.svg',
         'corporate': 'party-line-3-corporate.svg', 'hire': 'party-line-4-club.svg'}


def standalone(which, C, D, H, defs, shade, light):
    """The drawing as a file of its own (public/media), in the shape of LineArt.astro's drawings: its shade, a band of
    black under the contour and the details, its light, then the line in its three weights. The section fetches it
    as it comes near and builds it into the page, where it draws itself in as the site's other drawings do
    (Parties.astro); without scripts it is shown as a picture, styled by its own <style> (inline, the four would have
    been some 250 kB in each page, twice over). Its ids all begin with hlpf, which the page swaps for an id of its own
    for each copy. The line's paths are kept once, in its defs, with their lengths for the pen (data-len); as a
    picture it draws them with <use>, and the page makes paths of its own from them."""
    pid = 'hlpf'
    own = lambda x: x.replace('{id}', pid)
    css = ('svg{--la-line:#e3e7e9;--la-red:#ff2d2d;--la-core:#ffe4de}'
           '.k,.s{fill:none;stroke-linecap:round;stroke-linejoin:round}'
           '.k{stroke:#000}.k1{stroke-width:5px;stroke-opacity:.72}.k2{stroke-width:3.5px;stroke-opacity:.5}'
           '.s{stroke:var(--la-line)}.s1{stroke-width:1.5px}.s2{stroke-width:1px;stroke-opacity:.6}.s3{stroke-width:.75px;stroke-opacity:.35}'
           '.la-g{fill:none;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}')
    paths = ''.join(f'<path id="{pid}-{k}" d="{x[0]}" data-len="{fmt(x[1])}" vector-effect="non-scaling-stroke"/>'
                    for k, x in (('c', C), ('d', D), ('h', H)) if x)
    use = lambda k, cls: f'<use class="la-file {cls}" href="#{pid}-{k}" xlink:href="#{pid}-{k}"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {BOX[0]} {BOX[1]}" width="{BOX[0]}" height="{BOX[1]}">'
            f'<style>{css}</style><defs>{own(defs)}{paths}</defs>'
            f'<g class="la-shade">{own(shade)}</g>'
            + (use('c', 'k k1') if C else '') + (use('d', 'k k2') if D else '')
            + f'<g class="la-light">{own(light)}</g>'
            + ''.join(use(k, f's s{w}') for k, w, x in (('c', 1, C), ('d', 2, D), ('h', 3, H)) if x)
            + '</svg>')


if __name__ == '__main__':
    which = sys.argv[1] if len(sys.argv) > 1 else 'birthday'
    W, lit, extra = SCENES[which]()
    C, D, H, defs, shade, light = compose(which, W, lit, extra)
    defs = used_defs(defs, light, shade)
    C, D, H = ([tidy(x[0]), x[1]] if x else None for x in (C, D, H))
    defs, shade, light = tidy(defs), tidy(shade), tidy(light)
    assert "'" not in defs + shade + light
    ru, en = ALTS[which]
    with open(f'/tmp/party-{which}.ts', 'w') as out:
        out.write(f"""  // The occasions' stage (Parties.astro), {which}: {ROOM_NOTES[ROOM]};
  // on the table {NOTES[which]}. Drawn through a lens. (tools/lineart/party.py {which})
  'party-{which}': {{
    box: [{BOX[0]}, {BOX[1]}],
    alt: {{ ru: '{ru}', en: '{en}' }},
    lines: {{
      contour: [{ts(C) if C else ''}],
      detail: [{ts(D) if D else ''}],
      hint: [{ts(H) if H else ''}],
    }},
    defs: '{defs}',
    shade: '{shade}',
    light: '{light}',
  }},
""")
    here = __file__.rsplit('/', 1)[0]
    with open(f'{here}/../../public/media/{FILES[which]}', 'w') as f:
        # (cut at the sheet's frame: a line that runs past the camera comes out thousands of units long, clip.py)
        f.write(clip_svg(standalone(which, C, D, H, defs, shade, light)))
    open(f'/tmp/party-{which}.svg', 'w').write(preview_svg(BOX, [(1, [C]), (2, [D]), (3, [H])],
                                                           extra_back=f'<g>{shade}</g><g>{light}</g>'.replace('{id}', 'pv'),
                                                           defs=defs.replace('{id}', 'pv'), width=1600))
    sys.stderr.write(f'{which}: entry {len(open(f"/tmp/party-{which}.ts").read()) / 1000:.1f} kB (lines {sum(len(x[0]) for x in (C, D, H) if x) / 1000:.1f}, light {len(light) / 1000:.1f}, defs {len(defs) / 1000:.1f})\n')
