# The key film of 2026-12-20: Levonika's black and white

The 18+ first screen (AgeGate.astro, `KEY`): her lips, the key's ring held between them, then the key dropping onto a
coarse chain held in her lips (`public/img/key/key-film-*.mp4`, its stills `key-first-*.webp` and `key-last-*.webp`).
Remade on 2026-12-20 for Levonika's new loader concept (the girl with the key, then the split into fragments, then the
wall and door building in the dark): her face, the key and the chain as they were, the colour and dress of her
reference: a clean, glossy black-and-white studio picture, a black high-neck sleeveless dress with the shoulders bare,
and a black ground with nothing behind her (no gate, no red line), the black the next scene breaks into.

## 1. The stills (Higgsfield, Seedream 5.5, 2k; 1.5 credits each)

Each an edit of the film of 2026-12-17's own frame, keeping her face, the key, the chain and the framing:

| still | from | job |
|---|---|---|
| wide, last (the look for the rest) | `key-last-w.webp` of 2026-12-17 | 0e82a572-5e26-4859-a8b4-54a83f972cdb |
| upright, last | `key-last-p.webp` of 2026-12-17, the wide last as the look | d292d838-4232-421f-87c2-d06f014c5a1b |
| wide, first | `key-first-w.webp` of 2026-12-17, the wide last as the look | 5c978d6a-4e63-4093-b5dc-f13861386cc1 |
| upright, first | `key-first-p.webp` of 2026-12-17, the wide last as the look | 6b5ebdc3-28ed-4767-b6aa-0404187fe227 |

## 2. The films

- **Upright** (`key-film-p.mp4`): Kling 3.0 Omni Frames from the upright first and last stills (job
  b871fa6a-d04f-4889-81a6-aba3deb142e9, 720 x 1276, 5 s), upscaled with Topaz Video to 1080 x 1920 (job
  2d7955ce-6752-4a19-b8bf-15d14cdd73bd). Luka: "mobile version is perfect".
- **Wide** (`key-film-w.mp4`): two frame-to-frame takes opened her mouth too far ("she is overreacting", "she opens her
  mouth too much"), so the film of 2026-12-17 itself was restyled with Kling 3.0 Omni Edit (job
  ef74fde1-606a-4e61-b2fd-60d3a6eeb076, 1920 x 1080, 4.04 s), the wide stills as its look: the motion he had approved
  then, her lips parting only a little.
- **Faster** (Luka: "david asked it to be faster if possible"): each starts 0.8 s before the key moves; the wide from
  its frame 34 (the edit held its first 2.2 s still), the upright from its frame 27. Wide 2.67 s, upright 3.96 s; the
  key calls 0.35 s before each ends (AgeGate.astro, `near`).
- Encoded monochrome (`hue=s=0`), no sound, x264 CRF 19, 24 fps; the stills are the films' own first and last frames,
  WebP 92.

## 3. The key's button and the picture under it

`key_mask.py` on each film's first and last frames (the key now drops onto the black dress, so the difference between
the two is the key), its box into gate.css (`--kx0` to `--ky1`, `.gk-halo` inset); `under.py` for the picture carried on
under the frame's foot.

## 4. The flight after the press: one shot (shots 2 and 3, «Расщепление» and «Бетонная стена с дверью»)

Since 2026-12-21 the press starts one continuous camera move that never stops until it is through the door (the art
director's concept; Luka: "one continuos mmovement of camera", "i dont want this gallaxy", "make cracks feel like it got
broken", "reveal from middle red line"). Drawn live wherever the door is a scene; started by `splitFlight` in
AgeGate.astro, run by the door scene (`src/scenes/door/scene.js`, `build`; the camera's way is `flight`, its moments `B`).

- **She breaks, as porcelain, and only she** (`src/scenes/door/shatter.js`, drawn over the door's scene by the same
  renderer; 2026-12-21, Luka: "not everything cracks but that girl to crack and her face and her arms, not background
  behind her ... i want that crack like plate cracks not center on button and partly consistent everywhere no one point
  of force but instead spread crack and than i want camera to move forward into that cracks > to darkness"). The dark
  behind her stays whole. Cracks start at a few places over her at once (two on her lit face and shoulders first, none
  at the key's ring) and run across her face, her dress and her shoulders, each new one branching off one already
  there and stopping where it meets another, as a plate's do (straight, a pixel or two uneven), until she is crazed all
  over: lines of red light from inside her (a fine red web on her black dress; Luka: "try adding red in that cracks
  cause next we starting building new universe"), a white-hot spark at each running end. Made more dynamic the same
  day ("bring this but make it more dynamic"): the first cracks jolt the camera and knock it in a step; each piece pops
  a little out of her plane as its last crack closes round it and tilts, so the pieces move apart as the camera comes
  in; chips pop out at us or back into the dark, throwing dust and red embers; the shell loosens onto a deep red glow
  inside her, the broken edges lit red. The key and its chain let go and fall, spinning, and the camera, quickening
  and turning a little, drifts onto a crack on her chin and goes into it: the pieces round it burst apart, nearest
  first, past us and falling back, tumbling, their glaze catching a lamp high above, and the red inside her dies away
  as the line of light comes up beyond her, the last pieces going clear over it (about 1.3 s: played 1.6 times slower
  than first built, `STRETCH`, to fill what was black; Luka, the same day: "make that crack animation slower / longer
  so we will fill that darkness and that red line and new universe will feel more like one coninuos shot"). Her outline, the key with its chain and her face under them were cut from the films' last frames by
  `tools/key/crack.py` (`key-crack-<cut>.png`, `key-crack-under-<cut>.webp`); the page gives its scrollbar's strip back
  only as she bursts round the camera (gate.css), so the picture does not move as she starts to crack. Before, the
  whole picture broke as a pane of thick dark glass struck at the key's ring ("aint that dynamic and feeels little off
  and cheap", then "i want slightly different feeling"), and before that as a web of cracks glowing red.
- **No beat of black now**: the line of light comes up while the last of her flies past (Luka: "there is for a second
  fully black screen and it feels off like im getting lost its too much"). Before, about 0.3 s of black (Luka: "after
  that crash i think first frame must be darkness").
- **The world is built from the ground up** (Luka: "ground must gets drawn and it must go to gates ... from bottom to top
  like its creating and syncing"): a line of light, a white-hot core in a red haze (`SCAN`), comes up from the screen's
  foot and sweeps the ground to the wall's foot, evenly on the screen (by the angle the ground is seen at), the
  ground's red grid printed under it; then it climbs the wall and the door to the top of what the camera will see
  there. Every stroke of the comic's ink drawing is drawn as the line reaches it (`FRONT`, `front()` in the ink's
  shader), hot just behind it and cooling: the layout lines shooting out sideways, the joint's red line rising, the
  outlines gone over twice, every panel of the cast where the textures have their joints (1.233 x 2.6 m), each
  panel's tie holes, pits and hairline cracks, the strokes of light by the joint, the name in depth, the door's edges
  in the wet ground growing downwards as the wall rises, and the panels slotting in from in front of the wall as the
  line passes them; the finer marks a moment behind the outlines. Each stroke flickers as it comes in.
- **Reality closes in from the screen's edges onto the red line**, from both sides (`BUILD.front`: how far from the
  joint the door is still a drawing, a discard in the materials; `BUILD.floor` the same for the ground, measured from
  the joint's foot), its edges lit red, so that the door opening from that line next answers it rather than repeating
  it (Luka, 2026-12-21: "now it start from gates to edges ... feels like duplicate move"). The joint's own light strikes
  as the two sides meet, the red line going as it does.
- **The door opens** from that line as the camera carries on in at the same pace (`open`, its drift taken over from the
  flight's moment).

About 4.6 s from the press to the door opening (its moments, as written in `B`, played 1.8 times slower: `SLOW` in scene.js; Luka, 2026-12-21: "make everything slower"): she cracks and the camera goes into her by about 1.3 s, the line of light coming up from about 1.1 s as the last of her flies past, the ground to 1.75 s, the wall to 2.95 s, then the door made real and its light struck; then 1.2 s of opening. The page's own start is done at the press,
before the first frame moves (AgeGate.astro `prime`: the answer's classes set, the page's animations held by hand), so
the door's moment only lets go (it held the camera for an eighth of a second before). The old flight film still plays
where there is no scene.

On a phone held upright (Luka, 2026-12-21: "loader on phone sucks") the camera comes in from nearer and slower
(`FLIGHT_UP` against `FLIGHT`) and looks up at the door's middle while it comes (`LOOK_UP`), settling on its own aim by
the door's opening, so the drawing stands in the middle of the screen, not small at the top over a black floor. The pen
is thinner on a small screen (`INK.w`), the light hatched more sparsely, the drawing kept out of the wet ground's mirror
(the ink on layer 1, which the mirror's camera does not see), and the breaking picture drawn at twice the pixels, not
three times. A computer's film is unchanged.
