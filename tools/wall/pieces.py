"""The third step of a wall (tools/wall/README.md): from its three renders to what the site lays over its words.

    python3 tools/wall/pieces.py WORK

For each wall in walls.json, in public/img/wall:
    NAME-whole.webp    the light on the wall before the blow: multiplied over dark stone and white paint
    NAME-broken.webp   the same, broken
    NAME-hole.webp     the torn places themselves, over the paint, with transparency
Where each break runs, and where the blow falls, goes to src/styles/walls.css.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
OUT = ROOT / 'public/img/wall'
WORK = Path(sys.argv[1])
WALLS = json.loads((HERE / 'walls.json').read_text())

PAINT, RUBBLE = 0.86, 0.16  # how much light white paint gives back, and broken concrete
COLD = np.array([0.88, 0.945, 1.0])  # the lamp's colour
RED = np.array([1.0, 0.020, 0.010])  # and that of what is behind the wall


def screen(x):
    """Light to the screen's own scale (sRGB)."""
    return np.where(x <= 0.0031308, np.clip(x, 0, None) * 12.92, 1.055 * np.clip(x, 1e-9, None) ** (1 / 2.4) - 0.055)


def film(x):
    """Light as a film takes it: the brightest never burns out."""
    return 1 - np.exp(-x * 1.25)


def bytes_of(x):
    return (np.clip(x, 0, 1)[..., ::-1] * 255 + 0.5).astype(np.uint8)


def write(name, picture, quality):
    cv2.imwrite(str(OUT / name), picture, [cv2.IMWRITE_WEBP_QUALITY, quality])


def pieces(name, spec):
    flat, cold, red = (np.load(WORK / f'{name}-{pass_}.npy') for pass_ in ('flat', 'cold', 'red'))
    height, width = flat.shape
    size = max(width, height)
    wall = np.load(WORK / f'{name}.npz')
    fit = lambda a: cv2.resize(a.astype(np.float32), (width, height), interpolation=cv2.INTER_AREA)
    blur = lambda a, by: cv2.GaussianBlur(a, (0, 0), by)
    broken, gap, deep = fit(wall['broken']), fit(wall['gap']) / 255, fit(wall['deep'])

    # the paint is old: worn thin on the high spots, and in patches
    grain = fit(wall['flat'])
    grain -= blur(grain, 14 * size / 1200)
    patches = blur(np.random.default_rng(spec['seed']).standard_normal((height, width)).astype(np.float32), size * 0.018)
    wear = 1 - 0.30 * np.clip((grain / grain.std() * 0.8 + patches / patches.std() * 0.85 - 1.3) * 1.6, 0, 1)

    # the light: a hard-edged beam, and a little of it everywhere
    beam = np.zeros((height, width), np.float32)
    corners = np.round(np.array(spec['beam']) * [width, height] * 16).astype(np.int32).reshape(-1, 1, 2)
    cv2.fillPoly(beam, [corners], 1.0, cv2.LINE_AA, 4)
    beam = blur(beam, size * 0.0009)
    away = np.mgrid[0:height, 0:width][1].astype(np.float32) / width
    if spec['beam'][0][0] <= 0.05:
        away = 1 - away
    light = (beam * (0.80 + 0.24 * away) + 0.13)[..., None] * COLD * 5.6

    # behind the wall it is dark: only what stands round the break is red
    hole = np.clip(blur((gap > 0.5).astype(np.float32), size * 0.0016) * 1.5, 0, 1) * np.clip(deep * 3.2, 0, 1) ** 0.7

    def glow(back):
        x = np.clip(red * back * 6.0, 0, None) * (1 - 0.95 * hole)
        return (2.6 * (1 - np.exp(-x / 2.6)))[..., None] * RED

    paint = PAINT * wear[..., None]
    whole = screen(film(light * flat[..., None] * paint))
    write(f'{name}-whole.webp', cv2.resize(bytes_of(whole), None, fx=0.6, fy=0.6, interpolation=cv2.INTER_AREA), 52)
    write(f'{name}-broken.webp', bytes_of(screen(film(light * cold[..., None] * paint + glow(PAINT * 0.8)))), 58)

    stone = np.where(gap > 0.5, 0.08, RUBBLE)
    torn = screen(film(light * cold[..., None] * stone[..., None] + glow(stone * 1.25)))
    edge = np.clip(np.maximum(blur(np.clip((broken - 0.05) * 4, 0, 1), 0.6), np.clip(gap * 2, 0, 1)), 0, 1)
    write(
        f'{name}-hole.webp',
        np.dstack([bytes_of(torn * np.clip(edge * 3, 0, 1)[..., None]), (edge * 255).astype(np.uint8)]),
        72,
    )
    # the break as a line, simple enough for a clip-path
    path = wall['path'][:, :2]
    line = cv2.approxPolyDP((path * [width, height]).astype(np.float32).reshape(-1, 1, 2), width * 0.0016, False)
    line = line.reshape(-1, 2) / [width, height] * 100
    blow = path[int(np.argmin(np.abs(wall['path'][:, 2] - float(wall['hit']))))] * 100
    return line, blow, round(width / height * 100, 2)


def polygon(line, side):
    """All that lies on one side of the break, well past the box's own edges."""
    points = ' '.join
    run = [f'{x:.2f}% {y:.2f}%' for x, y in line]
    corners = {'left': ['-20% 110%', '-20% -10%'], 'right': ['120% 110%', '120% -10%']}[side]
    return 'polygon(' + ', '.join([*run, *corners]) + ')'


def rules(name, line, blow, wide):
    place = name.removesuffix('-p')
    return f"""\
  .sign-{place} {{
    --wide: {wide:g};
    --bx: {blow[0]:.1f}%;
    --by: {blow[1]:.1f}%;
    --one: {polygon(line, 'left')};
    --two: {polygon(line, 'right')};
  }}
  :is(html:not(.js) .sign-{place}, .sign-{place}.is-near) {{
    --lit: url('/img/wall/{name}-whole.webp');
    --lit-broken: url('/img/wall/{name}-broken.webp');
    --hole: url('/img/wall/{name}-hole.webp');
  }}
"""


OUT.mkdir(parents=True, exist_ok=True)
made = {name: pieces(name, spec) for name, spec in WALLS.items()}
wide = ''.join(rules(name, *made[name]) for name in made if not name.endswith('-p'))
tall = ''.join(rules(name, *made[name]) for name in made if name.endswith('-p'))
(ROOT / 'src/styles/walls.css').write_text(f"""\
/* The signs' walls (components/Sign.astro): each one's pictures, asked for only when the page comes near it (scripts/signs.ts), where
   its break runs, as its two halves, and where the blow falls. Written by tools/wall/pieces.py: change it there. */
@media (min-width: 900px), (orientation: landscape) and (max-height: 500px) {{
{wide}}}
@media (max-width: 899px) and (orientation: portrait), (max-width: 899px) and (min-height: 501px) {{
{tall}}}
""")
print({name: (OUT / f'{name}-broken.webp').stat().st_size for name in made})
