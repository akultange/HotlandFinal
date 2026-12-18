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

## 2. The red line behind her, taken out (`key_redline.py`, w only)

The key film (and so the flight's first frames) had a vertical line of red light on the wall behind her, at the left
(x 256 of 1920). The camera turns round her to the door, so a red line behind her read as a second door in the wrong
place (2026-12-13, Luka: "that red line behind first frame ... can we remove it"). Taken out frame by frame: the wall
just beside it laid over it with Poisson blending (so it takes the light at its own edges and keeps the film's grain),
down to where it meets her shoulder, whose edge is kept out of the fill. Run on the key film's 126 frames
(`ffmpeg -i key-film-w.mp4 -vsync 0 kf/%03d.png`; then `key-film-w.mp4`, `key-first-w.webp`, `key-last-w.webp` from the
cleaned frames) and on the flight's first 14 source frames, where the line goes out of the picture as the camera
turns. The upright cuts never showed it (it is outside their middle).

## 3. Retiming (`flight_retime.py`, 30 frames a second)

- **A** and **B**, from the press, the turn round her and the hall coming out of the haze: the film's own frames one for
  one (1.25 times its pace at 30 a second). No frame is made up where the picture moves fast or the key is in it:
  made-up frames doubled the letters and the lilies (ffmpeg's `minterpolate`), and the key's ring as she turned (an
  earlier start, a little quicker than the film, with frames made up from optical flow: Luka, "tf is this").
- **C**, the way to the door: the pace rising to about 2 times as the film slows, so it arrives still moving; its
  made-up frames (only the door in them) come from DIS optical flow between their two neighbours.
- The first frame is the key film's own last frame; the generator's own first frame was 0.8 % larger, which
  `flight_align.py` takes out at the first frame and lets go of over the next 14, so the press shows no change at all.

```
w: python3 flight_align.py src_w key-last-w.png 14        (src_w: the cleaned frames, step 2)
   python3 flight_retime.py '{"src":"src_w","out":"out_w","cut":122,"dups":[24,49,74,99],"nA":36,"pA":36,"pB":90,"vC1":2.0,"size":[1920,1080],"first":"key-last-w.png"}'
p: python3 flight_retime.py '{"src":"src_p","out":"out_p","cut":122,"dups":[24,74,99],"nA":28,"pA":28,"pB":84,"vC1":1.5,"size":[1080,1920],"first":"key-last-p.png"}'
```
(`src_*`: the generated film's frames, `ffmpeg -i film.mp4 -vsync 0 src_w/%03d.png`.)

## 4. Arriving on the door exactly (`flight_settle.py`, w only)

The 16:9 film's last frame stood 6 px and a quarter of a per cent off the poster (the generator's camera went on a
little past the frame the film is cut at); that is taken up gradually over its last 12 frames:
`python3 flight_settle.py out_w 108 public/img/door/door-w-lit.webp 12`. The upright film arrives within half a pixel.

## 5. The way in, one movement (`flight_extend.py`, and the page)

As it arrives the film is still moving (w: the picture growing 9% a second and moving left 0.088 of its width a second,
down 0.024 of its height; p: growing 11.5% a second), but its camera has slowed on the way to the door, and handing
that over as it was read as a stop before the door ("here we still freeze for half a second and than rush in"). So
the page pushes in on the film over its last second (`FLY.push`: about the screen's middle, quickening to 26% a second
as it arrives, by then 9% nearer), and the scene takes the whole push over (scene.js, `open`: as near as the film has
come, as a narrower lens, the same picture; then the camera's own way in, from the film's speed and only quickening,
as far as the doorway in 1.1 s, straight through the opening door; the sideways drift dying away over 0.45 s). For the
moment the film gives way to the scene (170 ms), the film carries its last frame on for 0.4 s, the push going on and
the drift dying away as the scene's do, so the two move together:

```
python3 flight_extend.py out_w 0.09 -0.088 0.024 12 0.627     # 0.627: the push comes from below the middle (the camera looks up a little)
python3 flight_extend.py out_p 0.115 0 0 12 0.5
```

The hand-over is at the last filmed frame: w 3.6 s (frame 108), p 3.733 s (frame 112) (`FLY.hand`).

## 6. Encoding

```
ffmpeg -framerate 30 -i out_w/%04d.png -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -an public/img/key/fly-w.mp4
```
(w 2.0 MB, p 1.9 MB; at CRF 22 they were half as big again for no visible difference.)

## In the page

AgeGate.astro, `flight`: the film's box starts as the key picture's box (on a wide screen it stands on the screen's foot;
on an upright one it leaves room for the key's line) and ends as the door's (filling the screen as the scene frames
it), moving between the two as it plays; its dark edges lift as the box reaches the screen's edges. Half a second
before it arrives the scene draws one frame, framed as the film's last (`run({ cut: true, lean: false, hold: true })`:
one of the two cuts' frames for any screen, and not leaning with the pointer), and holds it under the film. Where
there is no scene (no WebGL 2, `?door=still`, `?door=2d`), the door's picture for the cut parts in two instead.

## 5. Sharper, from the generated film itself (2026-12-14)

Luka of the first screen: "cant we make that loader first screen little better quality, now it feels and is visible
that we have low quality". The key film had been cleaned (step 2) from its own compressed copy and compressed again
(1.2 Mbit/s, its stills at 72 KB): half its detail gone. Remade from the generated film (`magi1.mp4`, MAGI-2, 1920 x
1080, 25 a second, 130 frames): its four repeated frames (25, 50, 75, 100) left out, so 126 frames at 30 a second as
before (4.2 s, the key's place unchanged to a tenth of a pixel), the red line taken out (`key_redline.py`), then
x264 at CRF 19 (`-preset slow -tune film -x264-params aq-mode=3`; the upright cut is its middle, 608 x 1080 from x
656) and the stills from the clean frames at WebP 92. The flights' first frame is the key film's last, so it is made
the new still exactly, and over the next ten frames the difference is carried along with the camera and let go of
(`key_carry.py out_w fly_w key-last-w.png 10`; the upright one from the still's middle scaled to 1080 x 1920), then
both at CRF 22: the press still changes nothing.

## 6. Through Topaz (2026-12-14, Luka: "y go")

The three films (the key film as remade in step 5, both flights) upscaled to 2160p on Higgsfield with Topaz Video
(6 credits each; imported from the repository through jsDelivr, as raw GitHub serves no video type), then brought
back down to their sizes (`key_from4k.py`): the key film 1920 x 1080 (CRF 19) and, its middle, 1080 x 1920 (CRF 21:
a phone's screen is 2.5 to 3 times its CSS pixels, so the upright cut is now as sharp as the wide one; it was 608 x
1080), its stills from its own frames (WebP 92 and 90); the flights at their sizes, their first ten frames carried
over from the new key film's last (`key_carry.py`, CRF 22). Detail (variance of the Laplacian) of the last frame:
48 as it was, 67 after step 5, 85 now.

## 7. Topaz's colours taken back out (2026-12-14)

Luka: "after we did upscale ... that red color shifted more into orange pallete". Topaz had moved the colours of all
three films: the reds towards orange (on the line, the sign, her lips: green up 5 to 8 levels, blue down 3 to 4) and
everything a level or two darker. Not a colour-matrix mix-up (601/709 tried both ways; neither fits), so fitted:
a second-order polynomial in R, G, B (`key_colorfit.py`, the reds weighted six times), from the upscaled frames
against what went into Topaz, the three films together; red back to within half a level (`key_colorfix.json`).
Put on every frame (`key_colorfix.py`) before the flights' first frames were carried over and everything encoded
again as in step 6.

## 7. The black-and-white key and the flight with its chain (w, 2026-12-17)

Levonika's reference (a black-and-white film of a plain key between a woman's lips, dropping onto a chain) and the
review call of 15 December: a plain key, no lily; the picture in black and white with grain, the only colour our
gate's red line, the gate far behind her left shoulder, so that the key can fly to it. All on Higgsfield:

| what | model | job |
|---|---|---|
| first frame (from the old first frame, then our gate's poster as a reference, then the gate pushed far back) | Nano Banana 3 | d202bc11-d521-4792-98b5-141adf64e0fa |
| last frame (the key dropped onto a short coarse chain held in her lips) | Nano Banana 3 | 9c7796f7-1e05-48d1-8ebd-12e214e88a27 |
| the key film, 4 s, 1920 x 1080, 24 a second (Seedance 2.0 Mini's draft put a chain round her neck: not used) | Kling 3.0 Omni (Frames), pro | c6ddee49-5aba-4b6c-9b88-14c7a71ef8c0 |
| the flight, from the key film's last frame to `door-w-lit.webp`: the key turns, pulls its chain out from her lips and flies with it over her shoulder, low over the wet yard and into the red line (draft 0563f1d9, finished at 1080p) | Kling 4.5 Preview | 560bb40f-0cbd-440c-9aff-0caa86778c58 |

- The key film: its own 97 frames at 24 a second, x264 CRF 19 (`-preset slow -tune film -x264-params aq-mode=3`),
  2.3 MB; the stills its first and last frames at WebP 86 (the grain doubles a still's weight at 92 for no visible gain).
- The key's button: `key_mask.py first.png last.png w 840 1100 560 1040` (the shape from what changed between the
  first and last frames), giving gate.css's box and halo inset; `key-under-w.webp` from the new last frame (`under.py`).
- The flight: Kling makes it 1888 x 1072; stretched back to 1920 x 1080 (cubic) its first frame lands on the key
  film's last within 0.002 % and 0.03 px, so `key_carry.py fly1080 fly_c key-last.png 10` only carries the grain's
  difference. Its camera arrives on the poster at frame 86 (within 0.04 % and 0.1 px: no settling needed) and stands
  still after it, slowing as it comes (1.7 % a frame at 68, nothing by 86). Cut at frame 96: the hand-over at frame 86
  (3.5417 s), the ten still frames after it the 0.4 s carried on under the scene (they hold the yard's own sparks;
  the arriving drift is nearly nothing, zoom 0.02 a second). The page's push (`FLY.push`) gives the way in its
  movement. x264 CRF 22 at 24 a second, 2.6 MB.
- Its name doubled for a moment: over frames 63 to 68 the generator cross-faded two sets of HOTLAND a little apart
  (its own and the poster's). Rebuilt there from the clean frames either side, letter by letter
  (`flight_letters.py fly_c fly_fix 62 69`), before encoding.
- The upright cut (p), the same day: the first frame reframed 9:16 from the wide one (Nano Banana 3, 1293c735: her
  face filling the width, the far gate beside her neck on the left, everything under her collarbones in black), the
  last frame with a longer chain, the key low, its foot in the dark (9a772d08; Luka: "put this key lower, almost where
  black starts maybe even more"). Key film: Kling 3.0 Omni (Frames) pro, 03b9afaa, 1080 x 1920, CRF 20, 1.8 MB, stills
  WebP 84; its button `key_mask.py first.png last.png p 400 720 1160 1760`; `key-under-p.webp` from its last frame.
- The upright flight: Kling 4.5 Preview, draft 1b99f15f finished as 883b7a90, ending on `door-p-916.webp`, rebuilt
  first around today's poster (its middle the poster exactly, its carried-on wall brought to the same light). 1072 x
  1888 stretched to 1080 x 1920; its first frame lands on the key film's last (`key_carry.py`, 10); it arrives on the
  poster at frame 90 (3.7083 s, within 0.05 %), its letters single throughout. Its last frame held for two more
  frames, so 0.4 s follow the hand-over; CRF 22, 2.6 MB. The lily key's mask and glow (key-mask.png, key-glow.png),
  no longer used, are gone.

## 8. The key alone (2026-12-18)

The club saw the film of 2026-12-17 and didn't like her (Luka, the evening of the 18th, Luka then away); David asked for
the way to the door to be faster. A version without her, behind a switch (`data/variants.ts` 'entry': A the key alone,
B her lips as above), made from what was already there, with no new film:

- The stills: Nano Banana 3 (2k, thinking high, PNG) edits of the key film's last frames, `key-last-w/p`, with her
  taken out and everything else kept where it was: the yard and its wet floor, the far gate, its red line and
  reflection, the sparks, the grade and grain, and the plain steel key and its chain, the chain now going straight up
  out of the picture. Wide e786820f (2720 x 1530), upright 103093e0 (1530 x 2720), 0.75 credits each. The key stayed
  where it was in both, so its button, glow and mask (`key-mask-w/p.png`, `key-glow-w/p.png`) and gate.css's key box
  are unchanged.
- `node tools/key/alone.mjs <wide.png> <upright.png>` (the two PNGs as Higgsfield gave them: `higgsfield generate get
  <id>`): `key-alone-w/p.webp` (1920 / 1080 wide) and `-2k` (the drawing's own size, for a dense screen);
  `key-alone-dark-w/p` (and `-2k`): the same with its lights down, only what burns red kept (its red over its brightest
  other channel, 14 to 60) on the door's black #070606, so that it can move with nothing showing at its edges;
  `key-alone-under-w/p`: the foot carried on, as `under.py` does (the last rows' average in place of the inpainting).
- The flight: Luka's own (`fly-w/p.mp4`, as in 7), from the first frame without her: 1.5 s wide; 1.625 s upright,
  where her shoulder clears the picture last. Both films repeat every third frame (16 pictures a second in 24).
- The gate's red line, measured (`x`, top, length, in the cut's own pixels): in the stills 307.4, 272, 268 (w) and
  97.8, 508, 181 (p); in the films from those frames on, frame by frame, AgeGate.astro's `ALONE.turn`. Wide, the
  film's line stands 217 px to the right of the still's, the same size; upright 392 px (from the far left edge, where
  the cover crop of a phone cuts it, to the middle) and 8 % larger.
- In the page: the lights-down copy first (only the line burning, as the door's own dark poster), the picture coming
  up over it in 1.6 s once it has arrived (not before 0.45 s), the camera settling from 1.03; the key calls 1.1 s
  after. Pressed: the copy over it in 0.2 s (the lights go down), the camera turns to the film's line in the dark (0.32 s
  wide, 0.4 upright, arriving at the line's own speed in the film), and the film comes up round the line in 0.2 s, the
  copy following the line frame by frame. The film runs on unseen from the turn's length before its first frame
  without her, and drives the turn. Measured on a production build in headless Chrome: the line at 0.3 s, the
  picture up by 1.5 s, the key calling at 2 s (her film: 3.9 s); pressed, the flight all there at 0.6 s, the door
  opening at 3.0 s (her version: 4.3 s).
