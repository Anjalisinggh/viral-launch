#!/usr/bin/env bash
# Builds a video project end to end: (voiceover) → frames + cues → music/sfx/mix → loudness → MP4.
#   bash build.sh <project> [kokoro-model-dir]
# The model dir is only needed when storyboard.json has "voice" lines and out/voice.wav doesn't exist yet.
# Needs: Node 22.13+ with Playwright, ffmpeg, python3 with numpy scipy soundfile (see SKILL.md "Setup").
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
P="$(cd "${1:?usage: build.sh <project> [kokoro-model-dir]}" && pwd)"
PY=${PY:-python3}
mkdir -p "$P/out"

has_voice=$("$PY" -c "import json,sys; print(1 if json.load(open(sys.argv[1])).get('voice') else 0)" "$P/storyboard.json")
if [ "$has_voice" = 1 ] && [ ! -f "$P/out/voice.wav" ]; then
  "$PY" "$HERE/voiceover.py" "$P" "${2:?storyboard has voice lines: pass the Kokoro model dir}"
fi
node --experimental-strip-types --no-warnings "$HERE/render.ts" "$P" ${WORKERS:+--workers "$WORKERS"}   # out/frames.mp4 + out/cues.json (WORKERS=6 renders in parallel)
"$PY" "$HERE/sound.py" "$P"             # out/music.wav, sfx.wav, mix.wav
name=$("$PY" -c "import json,sys,re; print(re.sub(r'[^a-z0-9]+','-',json.load(open(sys.argv[1])).get('title','launch').lower()).strip('-'))" "$P/storyboard.json")
# -14 LUFS (where X, Reels, TikTok and Shorts play back), true peak under -1 dB
ffmpeg -loglevel error -y -i "$P/out/frames.mp4" -i "$P/out/mix.wav" \
  -filter_complex "[1:a]loudnorm=I=-14:TP=-1.2:LRA=11[a]" -map 0:v -map "[a]" \
  -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest "$P/out/$name.mp4"
echo "$P/out/$name.mp4"
