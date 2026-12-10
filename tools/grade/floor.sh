#!/bin/bash
# The rooms' floor (2026-12-01): lift the black of the pictures and films that hang in the dark rooms (the Афиша's
# posters, the show's artists, the parties' scenes, the night's four acts) to the rooms' own black, #0e0d0d (global.css --room-black), and
# no further: a pixel darker than the room becomes the room's black, every other pixel stays exactly as graded (the
# house grade, apply.sh, comes first). Their black was a shade deeper than the room's (the photographs' 7, the films'
# 0 to 4), which drew the edge of every picture in the dark: now there is none, and nothing has to be blended live.
# Run from the repository's root, after apply.sh; running it again leaves what is already floored alone.
# The films are tagged with the sRGB curve, not BT.709's (2026-12-01): an iPhone shows a BT.709 film's black lifted
# (the hookah lounge's floor of 13 came out at 20 there, a grey box in the dark room: Luka, "visible on mobile
# only"), while the sRGB tag is shown as the pictures are. Only the tag differs; a film already made is retagged
# without encoding it again:
#   ffmpeg -i f.mp4 -map 0 -c copy -bsf:v h264_metadata=transfer_characteristics=13 -color_trc iec61966-2-1 \
#     -movflags +faststart+write_colr out.mp4
#   bash tools/grade/floor.sh
# Then squeeze.sh: the films' last step, which brings them to the size the site serves.
set -euo pipefail
R=14; G=13; B=13
# (and the photographs of the inner pages' rooms, 2026-12-01: global.css «A picture in a room», .pic-room)
ROOMS="brand-entrance brand-reception gallery-07-glove-champagne gallery-08-hostess-door gallery-09-singer gallery-10-aerial-silks gallery-11-champagne-tower gallery-20-laser-hall gallery-21-flame-bar gallery-22-teal-singer gallery-23-eclipse hookah-lounge party-2-bachelor party-2-whisky set-1-classic set-2-premier set-3-crimson"
IMAGES=$( (ls public/media/poster-[0-9]*-*.webp public/media/artist-[1-6]-*.webp public/media/party-scene-*.webp public/media/night-[1-4]-*.webp; for n in $ROOMS; do echo "public/media/$n.webp"; done) | grep -v -- '-thumb\.webp$' | grep -v -- '-loop' || true)
FILMS=$(ls public/media/poster-[0-9]*-loop.mp4 public/media/artist-[1-6]-*-loop.mp4 public/media/night-[1-4]-*.mp4 public/media/hookah-lounge-loop.mp4)
python3 -I - $IMAGES <<PY
import sys
import numpy as np
from PIL import Image
floor = np.array([$R, $G, $B], np.uint8)
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGB')
    a = np.asarray(im)
    # (already floored: a lossy WebP's own rounding leaves a few levels under it, never more than six, so count only what is clearly under)
    if np.percentile(a.reshape(-1, 3), 0.5, axis=0).min() >= floor.min() - 6:
        continue
    Image.fromarray(np.maximum(a, floor)).save(f, 'WEBP', quality=86, method=6)
    print('floor', f, flush=True)
PY
for f in $FILMS; do
  # (already floored: the darkest of a frame a second in is within a few levels of the floor)
  low=$(ffmpeg -v error -ss 1 -i "$f" -frames:v 1 -vf "scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24" -f rawvideo - | python3 -I -c "import sys, numpy as np; d = np.frombuffer(sys.stdin.buffer.read(), np.uint8); print(int(np.percentile(d, 1)))")
  if [ "$low" -ge $((G - 4)) ]; then continue; fi
  tmp="${f%.mp4}.floor.mp4"
  ffmpeg -v error -y -i "$f" -an \
    -vf "scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24,lutrgb=r='max(val,$R)':g='max(val,$G)':b='max(val,$B)',scale=out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p" \
    -c:v libx264 -profile:v high -preset veryfast -crf 21 -pix_fmt yuv420p \
    -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -color_range tv -movflags +faststart+write_colr "$tmp"
  mv "$tmp" "$f"
  echo "floor $f"
done
