#!/usr/bin/env bash
# Mix per-scene narration clips into a raw screencast at their caption offsets and encode the final MP4.
# Usage: bash mix-narration.sh <raw.mp4> <timings.tsv> <width> <output.mp4>
#   timings.tsv: one "<offset_ms><TAB><clip path>" line per scene, offsets relative to the video start
#   width:       output width in pixels (the page's CSS width); height keeps the aspect ratio
set -euo pipefail

if [[ $# -ne 4 ]]; then
  echo "Usage: bash mix-narration.sh <raw.mp4> <timings.tsv> <width> <output.mp4>" >&2
  exit 1
fi

raw="$1"
timings="$2"
width="$3"
output="$4"

if [[ ! "$width" =~ ^[1-9][0-9]*$ ]]; then
  echo "Width must be a positive integer: $width" >&2
  exit 1
fi

inputs=(-i "$raw")
filters=""
labels=""
count=0

while IFS=$'\t' read -r offset clip; do
  [[ -z "$offset" ]] && continue
  if [[ ! -f "$clip" ]]; then
    echo "Narration clip not found: $clip" >&2
    exit 1
  fi
  count=$((count + 1))
  inputs+=(-i "$clip")
  filters+="[${count}:a]adelay=${offset}:all=1[a${count}];"
  labels+="[a${count}]"
done < "$timings"

if [[ $count -eq 0 ]]; then
  echo "No narration clips listed in $timings" >&2
  exit 1
fi

# apad + -shortest: audio is padded with silence and cut exactly at the video's end
filters+="${labels}amix=inputs=${count}:normalize=0,apad[aout];[0:v]scale=${width}:-2[vout]"

ffmpeg -v error -y "${inputs[@]}" \
  -filter_complex "$filters" \
  -map "[vout]" -map "[aout]" \
  -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p \
  -c:a aac -b:a 96k -shortest -movflags +faststart \
  "$output"
