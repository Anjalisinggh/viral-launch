---
name: viral-launch
description: Plan and make a launch or product video for an app or product, in code — hook, storyboard, on-screen text, music and sound effects, optional voiceover, rendered to MP4 — plus the X / Instagram / TikTok post that carries it. Use when the user asks for a launch video, product video, promo or demo reel, announcement video, a cinematic or showreel-style motion graphics video for a product or website, a "video like the ones that go viral", or the post text for one.
license: MIT
---

# Viral launch video

Makes a short launch video the way the best-performing product videos on X are made: motion in the
first half-second, 1–5 words on screen at a time, hard cuts on the beat, one idea per shot, a logo at
the end. Everything is code: a `storyboard.json` drives a TypeScript timeline that runs in headless
Chromium, `scripts/render.ts` records it frame by frame, `scripts/sound.py` synthesizes the music and
effects, `scripts/build.sh` mixes and exports.

`<skill>` below means the folder this file is in.

## Workflow

### 1. Brief (ask only what's missing)
- Product: what it is in one line, who it's for, the one moment it saves them.
- Where it will be posted (X → 16:9, Reels/TikTok/Shorts → 9:16, both → make two cuts).
- Brand: background, dark and accent colours; fonts (Google Fonts names); logo file.
- Real material: screenshots, screen recordings, app renders, product photos. Put them in
  `<project>/assets/`. Ask for a 2–5 s screen recording of the real product if there is none: one real
  shot answers "is this real?".
- Voice or no voice (default: none for X, voice for Reels).

### 2. Pick the kind
Read the matching file in `references/kinds/`:

| Kind | Use for | File |
|---|---|---|
| Text-card launch, 16:9, no voice | the main launch post on X | `x-text-cards.md` |
| Voiceover reel, 9:16 | Instagram Reels, TikTok, Shorts | `reels-voiceover.md` |
| 2x2 grid loop, 10–15 s | a follow-up post a week later; reach | `grid-loop.md` |
| Showreel launch, 16:9, 30 s | a cinematic, motion-designer-grade launch: 3D camera, kinetic type, devices in space | `showreel.md` |
| Breakdown / case study thread | "how we made it (steal it)" post | `breakdown-thread.md` |

Any other file in `references/kinds/` is a kind the user added; offer it too.

### 3. Hook first
Read `references/hooks.md`. Frame 0 must already be moving and say what the video is about with the
sound off (X autoplays muted). Frame 0 is also the thumbnail.

### 4. Storyboard, then approval
Write the storyboard as a table (time, shot, on screen, text, transition, sound, made in code or needs
recording), ~20–35 s. Rules that hold across the studied videos (`references/style-study.md`):
- 1–5 words per card, centred, lots of empty space; one accent word per card (`*word*`).
- Shots 1–3 s; montages 0.3–1 s per item; cut on the beat (120 bpm → every 0.5 s).
- Hook → "This is <name>" → 3 feature beats (a title card + one product shot each) → tagline → logo.
- Alternate light and dark sections; special transitions only at section changes.
- Quiet start, energy step-up at the reveal, a beat of near-silence before the last title.
- No fake claims, ever (fake "one-shotted by AI" posts get called out in replies).

Show the table to the user and wait for an OK before building.

### 5. Build
1. Make the project folder (anywhere, e.g. `~/videos/<product>-x/`) with `assets/` and a
   `storyboard.json` — format in `references/storyboard-format.md`, typed in
   `scripts/template/types.ts`; `examples/doki/storyboard.json` is a complete working one.
2. Check moments quickly and look at the PNGs in `<project>/out/`; fix text size, overlaps, timing:
   `node --experimental-strip-types <skill>/scripts/render.ts <project> --stills 0,2.5,5,10`
   Live preview: the same with `--serve`, then open the printed `?play` URL.
3. Voiced cut: `python3 <skill>/scripts/voiceover.py <project> <kokoro-model-dir>` (or record a real
   voice to `out/voice.wav` and write `out/vo.json`).
4. Full build: `WORKERS=6 bash <skill>/scripts/build.sh <project>` → `out/<title>.mp4` (−14 LUFS,
   H.264 + AAC). `WORKERS` renders frames in parallel browsers (about half the CPU cores); scenes with
   3D and blur render several times slower than flat cards, so use it for them.
5. Look at 4–6 frames from the final MP4 and check the loudness (ffmpeg `ebur128`) before
   calling it done.

For camera moves, depth, parallax and kinetic type, use `"kind": "scene"` (keyframed 3D camera and
layers; `references/storyboard-format.md`). For a final render, `"motionBlur": 3` gives real motion blur
(3x render time). Something even a scene can't do (an app's own animated UI, a character walking across
a desktop): add a `"kind": "html"` shot with custom markup, or add a new shot kind to
`scripts/template/timeline.ts` (+ its type in `types.ts` and its look in `styles.ts`).

### 6. The post
Give the post text, the first reply (with the link), and for Reels the caption, pinned comment and
cover frame.

## Setup (once per computer)
- Tools: Node 22.13 or newer, ffmpeg, Python 3.
  - macOS: `brew install node ffmpeg python`
  - Windows: `winget install OpenJS.NodeJS Gyan.FFmpeg Python.Python.3.12`; run `build.sh` from Git
    Bash with `PY=python` (Windows has no `python3` command).
  - Linux: Node 22 from nodesource or nvm, then `sudo apt install ffmpeg python3-pip`.
- In `<skill>`: `npm install && npx playwright install chromium`.
- Python packages: `pip3 install numpy scipy soundfile` (`pip` on Windows).
- Voiceover only: `pip3 install kokoro-onnx`, and download `kokoro-v1.0.onnx` + `voices-v1.0.bin`
  from the kokoro-onnx GitHub releases.

## Rules
- Original work only: don't copy another creator's footage, music, characters or exact shots;
  use the patterns, not the pieces. Music is synthesized by `sound.py` or a track the user licensed.
- Don't name or tag the people whose videos were studied, in the video or the post.
- Say what was checked: which stills you looked at, the measured loudness, the final length.
