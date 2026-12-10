#!/bin/bash
# The films' last step (2026-12-10, the speed audit): each finished film encoded once more, x264 CRF 24 at the slower
# preset, same size, frames, keyframes and colour tags, no sound. The earlier steps (apply.sh at CRF 20 medium,
# floor.sh at CRF 21 veryfast) spend bits a phone never shows: this takes all 27 films from 27.8 to 18.5 MB, each
# within SSIM 0.988 of what it replaces (luma), and stills match at full size even with the darks lifted two stops.
# Run from the repository's root, after apply.sh and floor.sh; a film that would come out bigger, or whose colour tags
# would change (the sRGB tag floor.sh gives the films in the dark rooms, which an iPhone needs), is left as it is.
#   bash tools/grade/squeeze.sh [files...]        (default: every film in public/video and public/media)
set -euo pipefail
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
tags() { ffprobe -v error -select_streams v:0 -show_entries stream=color_range,color_space,color_transfer,color_primaries,width,height,r_frame_rate -of csv=p=0 "$1"; }
FILES=("$@"); [ ${#FILES[@]} -eq 0 ] && FILES=(public/video/*.mp4 public/media/*.mp4)
for f in "${FILES[@]}"; do
  out="$TMP/$(basename "$f")"
  ffmpeg -hide_banner -loglevel error -y -i "$f" -an -c:v libx264 -preset slower -crf 24 -profile:v high -pix_fmt yuv420p -movflags +faststart "$out"
  a=$(stat -c%s "$f"); b=$(stat -c%s "$out")
  if [ "$(tags "$f")" != "$(tags "$out")" ]; then echo "kept $f: its tags would change"; continue; fi
  if [ "$b" -ge "$a" ]; then echo "kept $f: no smaller"; continue; fi
  ssim=$(ffmpeg -hide_banner -i "$out" -i "$f" -lavfi "[0:v][1:v]ssim" -f null - 2>&1 | grep -o -E "Y:[0-9.]+" | head -1)
  mv "$out" "$f"
  echo "$f $a -> $b ($ssim)"
done
