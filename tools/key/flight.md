# The key's flight: how the two films were made

The entrance (the club's notes 1.5, K01 to K09): her lips and the key (`public/img/key/key-film-*.mp4`), the key pressed,
then **the flight**: one continuous camera move from her lips, past her and out through the haze of the hall, to the
door, which opens (AgeGate.astro, `flight`; door3d/scene.js, `open`). The flight is a film, `public/img/key/fly-w.mp4`
(screens wider than tall) and `fly-p.mp4` (upright screens), made on 2026-12-13 after three rejected ways of getting
from the girl to the door in the page itself (a cross-fade, a dive through the key's ring, the picture split in two).

## 1. Generating (Higgsfield, MAGI-2, 1080p, 5 s, no sound; 12.5 credits each)

Both from a first frame and a last frame:

| cut | first frame | last frame | job |
|---|---|---|---|
| w, 16:9 | `public/img/key/key-last-w.webp` (the key film's last frame) | `public/img/door/door-w-lit.webp` (the door's poster: the scene's own first frame) | e3d5d23c-1d39-4978-ba46-b0c94fe06838 |
| p, 9:16 | `public/img/key/key-last-p.webp` | `tools/key/door-p-916.webp`: the upright poster (720 x 1560) with its wall carried on past both edges to 878 x 1560, bare wall only | c383ce71-3c8a-4965-b1aa-af34d3e5d10e |

The prompt (both): one single continuous camera move, no cuts, no morphing, no dissolve; it starts on the extreme
close-up of her lips with the small steel lily key hanging still; the camera pulls back and glides round her, past her
shoulder and her hair, and reveals behind her a vast dark concrete hall in haze, the door at its far end (the red line,
HOTLAND in steel, the two lilies, the wet floor); it travels on through the haze and slows to a stop facing the door.
Dark, cinematic, steel and deep red, smooth and steady.

The generator took two different ways: on 16:9 round her face (her profile), on 9:16 down her neck and behind her
hair. Its frames come at 25 a second but it makes 24: every 25th frame repeats the one before (w: 24, 49, 74, 99;
p: 24, 74, 99), and after the last moving frame (w 122, p 122) it stands still.

## 2. Retiming (`flight_retime.py`, 30 frames a second)

- **A**, from the press: about 1.35 times the film's pace, easing to 1.25 (`nA` frames, landing on frame `pA`).
- **B**, the turn round her and the hall coming out of the haze: the film's own frames one for one (1.25 times its
  pace at 30 a second). No frame is made up where the picture moves fast: made-up frames (ffmpeg's `minterpolate`
  was tried first) doubled the letters and the lilies.
- **C**, the way to the door: the pace rising to about 2 times as the film slows, so it arrives still moving.
- Frames made up in A and C (the picture moving little) come from DIS optical flow between their two neighbours.
- The first three frames lead in from the key film's own last frame, so the press shows no change at all.

```
w: python3 flight_retime.py '{"src":"src_w","out":"out_w","cut":122,"dups":[24,49,74,99],"nA":30,"pA":36,"pB":90,"vC1":2.0,"size":[1920,1080],"first":"key-last-w.png"}'
p: python3 flight_retime.py '{"src":"src_p","out":"out_p","cut":122,"dups":[24,74,99],"nA":24,"pA":28,"pB":84,"vC1":1.5,"size":[1080,1920],"first":"key-last-p.png"}'
```
(`src_*`: the generated film's frames, `ffmpeg -i film.mp4 -vsync 0 src_w/%03d.png`.)

## 3. Arriving on the door exactly (`flight_settle.py`, w only)

The 16:9 film's last frame stood 6 px and a quarter of a per cent off the poster (the generator's camera went on a
little past the frame the film is cut at); that is taken up gradually over its last 12 frames:
`python3 flight_settle.py out_w 102 public/img/door/door-w-lit.webp 12`. The upright film arrives within half a pixel.

## 4. The hand-over (`flight_extend.py`)

As it arrives the film is still moving (w: the picture growing 9% a second and moving left 0.088 of its width a second,
down 0.024 of its height; p: growing 11.5% a second). The scene takes that movement over (AgeGate.astro, `FLY.drift`;
scene.js, `open`: carried on as the camera's own and dying away over 0.45 s while the door's opening takes it in). For
the moment the film gives way to the scene (170 ms), the film carries its last frame on for 0.4 s with that same
movement, so the two move together:

```
python3 flight_extend.py out_w 0.09 -0.088 0.024 12 0.627     # 0.627: the push comes from below the middle (the camera looks up a little)
python3 flight_extend.py out_p 0.115 0 0 12 0.5
```

The hand-over is at the last filmed frame: w 3.4 s (frame 102), p 3.6 s (frame 108) (`FLY.hand`).

## 5. Encoding

```
ffmpeg -framerate 30 -i out_w/%04d.png -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -an public/img/key/fly-w.mp4
```
(w 1.9 MB, p 1.8 MB; at CRF 22 they were half as big again for no visible difference.)

## In the page

AgeGate.astro, `flight`: the film's box starts as the key picture's box (on a wide screen it stands on the screen's foot;
on an upright one it leaves room for the key's line) and ends as the door's (filling the screen as the scene frames
it), moving between the two as it plays; its dark edges lift as the box reaches the screen's edges. Half a second
before it arrives the scene draws one frame, framed as the film's last (`run({ cut: true, lean: false, hold: true })`:
one of the two cuts' frames for any screen, and not leaning with the pointer), and holds it under the film. Where
there is no scene (no WebGL 2, `?door=still`, `?door=2d`), the door's picture for the cut parts in two instead.
