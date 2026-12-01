#!/bin/bash
# The rooms' floor (2026-12-01): lift the black of the pictures and films that hang in the dark rooms (the Афиша's
# posters, the show's artists, the parties' scenes) to the rooms' own black, #0e0d0d (global.css --room-black), and
# no further: a pixel darker than the room becomes the room's black, every other pixel stays exactly as graded (the
# house grade, apply.sh, comes first). Their black was a shade deeper than the room's (the photographs' 7, the films'
# 0 to 4), which drew the edge of every picture in the dark: now there is none, and nothing has to be blended live.
# Run from the repository's root, after apply.sh; running it twice changes nothing.
#   bash tools/grade/floor.sh
set -euo pipefail
R=14; G=13; B=13
IMAGES=$(ls public/media/poster-[0-9]*-*.webp public/media/artist-[1-6]-*.webp public/media/party-scene-*.webp | grep -v -- '-thumb\.webp$' | grep -v -- '-loop' || true)
FILMS=$(ls public/media/poster-[0-9]*-loop.mp4 public/media/artist-[1-6]-*-loop.mp4)
python3 -I - $IMAGES <<PY
import sys
import numpy as np
from PIL import Image
floor = np.array([$R, $G, $B], np.uint8)
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGB')
    a = np.asarray(im)
    if (a >= floor).all():
        continue
    Image.fromarray(np.maximum(a, floor)).save(f, 'WEBP', quality=86, method=6)
    print('floor', f, flush=True)
PY
for f in $FILMS; do
  tmp="${f%.mp4}.floor.mp4"
  ffmpeg -v error -y -i "$f" -an \
    -vf "scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24,lutrgb=r='max(val,$R)':g='max(val,$G)':b='max(val,$B)',scale=out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p" \
    -c:v libx264 -profile:v high -preset veryfast -crf 21 -pix_fmt yuv420p \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart "$tmp"
  mv "$tmp" "$f"
  echo "floor $f"
done
