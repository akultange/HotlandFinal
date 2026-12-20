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

## 4. The flight after the press (shot 2, «Расщепление»)

Drawn live since 2026-12-20 wherever the door is a scene (`src/door3d/shatter.js`, started by `splitFlight` in
AgeGate.astro): the last frame on the screen, its 18+ drawn into it, is cut into Voronoi pieces round the key's ring;
the cracks light up in the club's red from the ring outward (on her face, shoulders, chain and key only), the pieces
come loose and the camera flies through them into the black (1.45 s), where the 3D door comes up out of the dark and
opens. Nothing to download for it, and the flight's film is no longer fetched there. The old film (`fly-*.mp4`,
flight.md, which still starts on the film of 2026-12-17's last frame) only plays where there is no scene. Shot 3, the
wall and door built in the black, comes between the black and the door (below).

## 5. The door built in the black (shot 3)

Then, in the same scene (`src/door3d/scene.js`, `build`, its moments in `B`): out of the black a red grid runs over the
ground and the door is drawn line by line as a comic's ink drawing, white on the black (its edges gone over twice, its
hatching heavier away from the joint, the name's outline), the camera coming in; a line of light rises over it and
leaves the real door made behind it (`BUILD.front`, a discard in its materials; the ground is made outward from the
door); the light in the joint strikes last, and the door opens as before. About 2 s, then 1.2 s of opening.
