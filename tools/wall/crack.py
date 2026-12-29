"""The first step of a wall (tools/wall/README.md): a wall of cast concrete that has been hit, as one map of heights.

    python3 tools/wall/crack.py WORK [name …]

For each wall in walls.json, WORK/NAME.npz: its heights whole (`flat`) and broken (`h`), and where the break runs. Nothing is drawn
by hand: a break goes from point to point in long straight strokes with hard turns, is widest where the blow fell, throws
short cracks off its turns, loosens the plates beside it and tears chips off its edges. The same seed gives the same wall.

What a wall is made from (walls.json): w, h, its size in points; way, the points the break goes through, and blow, which of them was
hit; big, how large everything on it is; hole, how wide it is torn; reach, how far the plates come loose; beam: pieces.py."""

import json
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).parent
WORK = Path(sys.argv[1])
WALLS = json.loads((HERE / 'walls.json').read_text())
RELIEF = cv2.imread(str(HERE / 'relief.avif'), 0).astype(np.float32)  # the face of real concrete, as heights


def clouds(w, h, cell, octaves=5, gain=0.5, seed=0):
    """Unevenness at several sizes, from `cell` points down, as natural things have it."""
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    much, size = 1.0, cell
    for _ in range(octaves):
        columns, rows = max(2, int(w / size) + 3), max(2, int(h / size) + 3)
        grid = rng.standard_normal((rows, columns)).astype(np.float32)
        full = cv2.resize(grid, (int(columns * size) + 1, int(rows * size) + 1), interpolation=cv2.INTER_CUBIC)
        out += much * full[:h, :w]
        much *= gain
        size = max(1.6, size / 2)
    return out / np.std(out)


def jagged(a, b, rough, levels, rng):
    """A line from a to b that has been broken, not drawn: halved again and again, each middle knocked aside."""
    points = [np.array(a, float), np.array(b, float)]
    for level in range(levels):
        more = [points[0]]
        for p, q in zip(points, points[1:]):
            along = q - p
            length = np.hypot(*along)
            across = np.array([-along[1], along[0]]) / max(length, 1e-6)
            at = rng.uniform(0.3, 0.7)
            aside = rng.standard_t(4) * rough[min(level, len(rough) - 1)]
            more += [p + along * at + across * np.clip(aside, -0.42, 0.42) * length, q]
        points = more
    return np.array(points)


def fixed(points):
    """Points as OpenCV draws them, sixteenths of a point."""
    return np.round(np.asarray(points) * 16).astype(np.int32).reshape(-1, 1, 2)


def smooth(a, k):
    return np.convolve(np.pad(a, (k // 2, k // 2), mode='edge'), np.ones(k) / k, 'valid')[: len(a)]


def wall(w, h, seed, way, blow, big=1.0, hole=1.0, reach=1.0, beam=None):
    rng = np.random.default_rng(seed)
    unit = h / 1200 * big  # the size of things on it, in points
    size = np.array([w, h])

    # ---------- The break itself ----------
    stops = [np.array(p) * size for p in way]
    strokes = [jagged(p, q, [0.13, 0.15, 0.13, 0.10, 0.09, 0.08, 0.07], 6, rng) for p, q in zip(stops, stops[1:])]
    line = np.vstack([strokes[0], *(s[1:] for s in strokes[1:])])
    run = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    hit = (run / run[-1])[np.argmin(np.hypot(*(line - stops[blow]).T))]
    # as evenly spaced points; s: how far along each one is, 0 to 1
    n = 1400
    s = np.linspace(0, 1, n)
    line = np.stack([np.interp(s, run / run[-1], line[:, k]) for k in (0, 1)], 1)
    along = np.gradient(line, axis=0)
    along /= np.hypot(*along.T)[:, None] + 1e-9
    along = np.stack([smooth(along[:, 0], 9), smooth(along[:, 1], 9)], 1)
    along /= np.hypot(*along.T)[:, None]
    across = np.stack([-along[:, 1], along[:, 0]], 1)
    near_blow = np.exp(-(((s - hit) * run[-1] / (0.17 * 1200 * unit * 1.05)) ** 2))  # 1 where it fell, 0 far off

    # its two edges
    uneven = np.abs(np.interp(s, np.linspace(0, 1, 24), rng.standard_normal(24)))
    width = (1.8 + (34 * near_blow**1.35 + 15 * near_blow * uneven) * hole + 3.2 * uneven) * unit
    wave = lambda k, much: much * np.interp(s, np.linspace(0, 1, k), rng.standard_normal(k))
    ragged = lambda: (0.35 + near_blow) * (wave(150, 2.6 * unit) + wave(420, 1.5 * unit)) + near_blow * wave(60, 9 * unit)
    left = np.clip(width * 0.5 + ragged(), 0.7 * unit, None)
    right = np.clip(width * 0.5 + ragged(), 0.7 * unit, None)
    gap = np.zeros((h, w), np.uint8)
    edges = np.vstack([line + across * left[:, None], (line - across * right[:, None])[::-1]])
    cv2.fillPoly(gap, [fixed(edges)], 255, cv2.LINE_AA, 4)

    # for every point of the wall: how far the break is, and which part of it is nearest
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    drawn = np.zeros((h, w), np.float32)
    for i in range(n - 1):
        cv2.line(drawn, tuple(np.round(line[i]).astype(int)), tuple(np.round(line[i + 1]).astype(int)), float(s[i] * 1000 + 1), 3)
    far, index = cv2.distanceTransformWithLabels((drawn == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    table = np.zeros(index.max() + 1, np.float32)
    table[index[drawn > 0]] = (drawn[drawn > 0] - 1) / 1000
    nearest = table[index]

    # ---------- Cracks off it: short, straight, from its hard turns, most of them round the blow ----------
    cracks = np.zeros((h, w), np.float32)
    turn = smooth(np.abs(np.gradient(np.unwrap(np.arctan2(along[:, 1], along[:, 0])))), 15)
    chance = (turn / turn.max() + 0.15) * (near_blow * 1.6 + 0.18)
    chance[:40] = chance[-40:] = 0
    chance /= chance.sum()
    for _ in range(15):
        i = rng.choice(n, p=chance)
        side = rng.choice([-1, 1])
        angle = np.arctan2(along[i, 1], along[i, 0]) + side * rng.uniform(0.55, 1.55)
        length = (rng.gamma(2.2, 95) + 70) * unit * (1 + 1.2 * near_blow[i])
        crack = jagged(line[i], line[i] + length * np.array([np.cos(angle), np.sin(angle)]), [0.10, 0.12, 0.10, 0.08, 0.07], 5, rng)
        thick = rng.uniform(3.2, 8) * unit * (0.6 + 0.9 * near_blow[i])
        for q in range(len(crack) - 1):
            now = max(1, thick * (1 - q / (len(crack) - 1)) ** 1.2)
            cv2.line(cracks, tuple(fixed(crack)[q, 0]), tuple(fixed(crack)[q + 1, 0]), 1.0, max(1, int(round(now))), cv2.LINE_AA, 4)
        if rng.random() < 0.55 and length > 150 * unit:  # it forks
            q = rng.integers(len(crack) // 3, 2 * len(crack) // 3)
            aside = angle + rng.choice([-1, 1]) * rng.uniform(0.5, 1.1)
            fork = jagged(crack[q], crack[q] + length * 0.45 * np.array([np.cos(aside), np.sin(aside)]), [0.1, 0.1, 0.08], 4, rng)
            for z in range(len(fork) - 1):
                cv2.line(cracks, tuple(fixed(fork)[z, 0]), tuple(fixed(fork)[z + 1, 0]), 1.0, 1, cv2.LINE_AA, 4)

    # ---------- Loose plates beside it, each a little tilted, hair cracks between them ----------
    bend_x = clouds(w, h, 46 * unit, 4, 0.55, seed + 5) * 7 * unit
    bend_y = clouds(w, h, 46 * unit, 4, 0.55, seed + 6) * 7 * unit
    plates = []
    for _ in range(150):
        i = rng.choice(n, p=(near_blow + 0.10) / (near_blow + 0.10).sum())
        off = rng.normal(0, (26 + 92 * near_blow[i]) * unit)
        plates.append(line[i] + across[i] * off + along[i] * rng.normal(0, 30 * unit))
    plates += [np.array([rng.uniform(-0.1, 1.1) * w, rng.uniform(-0.1, 1.1) * h]) for _ in range(46)]
    plates = np.array(plates, np.float32)
    first, second = np.full((h, w), 1e9, np.float32), np.full((h, w), 1e9, np.float32)
    plate = np.zeros((h, w), np.int32)
    for k, (x, y) in enumerate(plates):
        away = np.hypot(xx + bend_x - x, yy + bend_y - y)
        closer = away < first
        second = np.where(closer, first, np.minimum(second, away))
        first = np.where(closer, away, first)
        plate[closer] = k
    reaches = np.interp(nearest, s, (13 + 128 * near_blow * reach) * unit) + clouds(w, h, 90 * unit, 3, 0.5, seed + 7) * 16 * unit
    loose = np.clip((reaches - far) / (26 * unit), 0, 1) * (plate < 150)
    tilt = rng.normal(0, 1, (len(plates), 2))
    raised = rng.normal(-0.35, 1, len(plates))
    lean = tilt[plate, 0] * (xx - plates[plate, 0]) + tilt[plate, 1] * (yy - plates[plate, 1])
    moved = lean / (70 * unit) * 0.0085 + raised[plate] * 0.0085
    hairs = np.exp(-(((second - first) / (1.5 * unit)) ** 2)) * (loose > 0.05)

    # ---------- Chips torn off its edges ----------
    chips = np.zeros((h, w), np.float32)
    chance = (near_blow * 1.3 + 0.075) / (near_blow * 1.3 + 0.075).sum()
    for _ in range(74):
        i = rng.choice(n, p=chance)
        side = rng.choice([-1, 1])
        radius = (rng.gamma(2.0, 8.5) + 5) * unit * (0.55 + 2.05 * near_blow[i])
        middle = line[i] + side * across[i] * (left[i] if side > 0 else right[i])
        corners = rng.integers(8, 13)
        angles = np.sort((np.arange(corners) + rng.uniform(-0.38, 0.38, corners)) * 2 * np.pi / corners)
        radii = radius * rng.uniform(0.72, 1.18, corners)
        longer = rng.uniform(1.0, 1.9)
        shape = middle + (np.cos(angles) * radii * longer)[:, None] * along[i] + (np.sin(angles) * radii)[:, None] * across[i]
        mask = np.zeros((h, w), np.uint8)
        cv2.fillPoly(mask, [fixed(shape)], 255, cv2.LINE_AA, 4)
        x, y, bw, bh = cv2.boundingRect(mask)
        if bw < 3 or bh < 3:
            continue
        part = np.s_[max(0, y - 3) : y + bh + 3, max(0, x - 3) : x + bw + 3]
        inside = cv2.distanceTransform((mask[part] > 127).astype(np.uint8), cv2.DIST_L2, 5)
        depth = rng.uniform(0.012, 0.034) * (1 + 0.9 * near_blow[i])
        chips[part] = np.maximum(chips[part], np.clip(inside / (radius * 0.55), 0, 1) ** 0.62 * depth)
    # torn, not cut: their edges pulled about at three sizes
    pull = lambda a, b, c: (
        clouds(w, h, 44 * unit, 2, 0.5, seed + a) * 8.5
        + clouds(w, h, 13 * unit, 2, 0.6, seed + b) * 4.2
        + clouds(w, h, 4.5 * unit, 2, 0.6, seed + c) * 1.7
    ) * unit
    chips = cv2.remap(chips, (xx + pull(31, 32, 33)).astype(np.float32), (yy + pull(34, 35, 36)).astype(np.float32), cv2.INTER_LINEAR)

    # ---------- The wall's face: cast concrete, nearly flat, a few pores ----------
    relief = (RELIEF - RELIEF.mean()) / RELIEF.std()
    fit = max(w / relief.shape[1], h / relief.shape[0]) * 0.8
    relief = cv2.resize(relief, None, fx=fit, fy=fit, interpolation=cv2.INTER_CUBIC)
    relief = np.block([[relief, relief[:, ::-1]], [relief[::-1], relief[::-1, ::-1]]])[:h, :w]
    relief = relief - cv2.GaussianBlur(relief, (0, 0), 60 * unit)
    face = (
        relief * 0.00011
        + clouds(w, h, 6 * unit, 4, 0.6, seed + 8) * 0.000048
        + clouds(w, h, 34 * unit, 3, 0.5, seed + 14) * 0.00015
        + clouds(w, h, 420 * unit, 3, 0.5, seed + 9) * 0.0026
    )
    pores = np.zeros((h, w), np.float32)
    for _ in range(int(230 * w * h / 2.88e6)):
        x, y, r = rng.uniform(0, w), rng.uniform(0, h), rng.gamma(1.6, 1.3) * unit + 1.0
        axes = (int(r * 16), int(r * rng.uniform(0.55, 1) * 16))
        cv2.ellipse(pores, (int(x * 16), int(y * 16)), axes, rng.uniform(0, 180), 0, 360, float(min(0.006, 0.0011 * r)), -1, cv2.LINE_AA, 4)
    face -= cv2.GaussianBlur(pores, (0, 0), 0.7)

    # ---------- And its inside, where it is broken: planes at odd angles, as stone parts ----------
    def planes(cell, much, k):
        rng = np.random.default_rng(k)
        columns, rows = int(w / cell) + 3, int(h / cell) + 3
        px = (np.arange(columns)[None, :] + rng.uniform(-0.1, 1.1, (rows, columns)) - 1) * cell
        py = (np.arange(rows)[:, None] + rng.uniform(-0.1, 1.1, (rows, columns)) - 1) * cell
        tx, ty, tz = (rng.normal(0, 1, (rows, columns)) for _ in range(3))
        x, y = xx + bend_x * 0.6, yy + bend_y * 0.6
        gx = np.clip((x / cell).astype(int) + 1, 1, columns - 2)
        gy = np.clip((y / cell).astype(int) + 1, 1, rows - 2)
        best, out = np.full((h, w), 1e9, np.float32), np.zeros((h, w), np.float32)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                a, b = gy + dy, gx + dx
                qx, qy = x - px[a, b], y - py[a, b]
                away = qx * qx + qy * qy * 1.25
                closer = away < best
                best = np.where(closer, away, best)
                out = np.where(closer, (tx[a, b] * qx + ty[a, b] * qy) / cell + tz[a, b] * 0.55, out)
        return out * much

    rubble = clouds(w, h, 15 * unit, 6, 0.62, seed + 11) * 0.0045 + np.abs(clouds(w, h, 42 * unit, 4, 0.6, seed + 12)) * 0.005
    rubble = rubble * 0.42 + planes(30 * unit, 0.0105, seed + 21) + planes(13 * unit, 0.0050, seed + 22) + planes(5.5 * unit, 0.0016, seed + 23)

    # ---------- All of it together ----------
    open_ = cv2.GaussianBlur(gap.astype(np.float32) / 255, (0, 0), 0.6)
    outside = cv2.distanceTransform((gap < 128).astype(np.uint8), cv2.DIST_L2, 5)
    inside = cv2.distanceTransform((gap >= 128).astype(np.uint8), cv2.DIST_L2, 5)
    # the face crumbles down to the break
    lip_width = np.interp(nearest, s, (2.0 + 8 * near_blow) * unit) * (1 + 0.7 * np.tanh(clouds(w, h, 20 * unit, 4, 0.6, seed + 13)))
    lip = np.clip(1 - outside / np.clip(lip_width, 1.2 * unit, None), 0, 1) ** 1.25 * 0.05
    broken = np.clip(np.maximum(chips / 0.010, lip / 0.012), 0, 1)
    height = face + moved * loose * (1 - 0.6 * broken) - hairs * 0.010 * loose * (1 - broken)
    height = height - cv2.GaussianBlur(cracks, (0, 0), 0.7) * 0.020 - np.maximum(chips, lip) + rubble * broken
    deep = np.clip(inside / np.interp(nearest, s, (5 + 9 * near_blow) * unit), 0, 1) ** 0.8
    height = height * (1 - open_) + open_ * (-0.050 - 0.190 * deep + rubble * 1.7)
    return {
        'h': height.astype(np.float32),
        'flat': face.astype(np.float32),
        'gap': gap,
        'broken': broken.astype(np.float32),
        'deep': (deep * open_).astype(np.float32),
        'path': np.c_[line / size, s, width / h],
        'hit': hit,
    }


if __name__ == '__main__':
    WORK.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or WALLS:
        np.savez_compressed(WORK / f'{name}.npz', **wall(**WALLS[name]))
        print(name)
