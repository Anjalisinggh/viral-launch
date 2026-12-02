# viral-launch

An agent skill that plans and renders product launch videos in code, and writes the post that
carries them.

Ask your agent for "a launch video for <product>" and it will take a short brief, pick the kind of
video, write a hook and a timed storyboard for you to approve, render it to MP4 with music and sound
effects, and draft the X / Instagram / TikTok post.

The style rules come from a frame-by-frame study of 10 high-performing launch-video posts on X
(`references/style-study.md`): motion in the first half-second, 1–5 words on screen at a time, cuts on
the beat, one accent word per card, a beat of silence before the last title.

## Kinds of video

| Kind | Format | For |
|---|---|---|
| Text-card launch | 16:9, 20–35 s, no voice | the main launch post on X |
| Voiceover reel | 9:16, 25–35 s, voice + captions | Reels, TikTok, Shorts |
| Grid loop | 2x2, 10–15 s, loops | a follow-up post |
| Breakdown thread | clips + thread script | "how we made it" post |

Add your own: drop a markdown file into `references/kinds/` describing the structure, timing, look and
post. The skill offers it next time.

## Install

This folder is the skill: `SKILL.md` at the root, with `references/`, `scripts/` and `examples/` beside it.

1. Clone it into the skills folder your agent reads (each skill is a folder with a `SKILL.md`):

   ```bash
   git clone https://github.com/Anjalisinggh/viral-launch.git <your-skills-folder>/viral-launch
   ```

2. Install what the renderer needs (macOS shown):

   ```bash
   brew install node ffmpeg python
   ```

   ```bash
   cd <your-skills-folder>/viral-launch && npm install && npx playwright install chromium
   ```

   ```bash
   pip3 install numpy scipy soundfile
   ```

   Needs Node 22.13 or newer (it runs TypeScript directly). For an AI voiceover, also
   `pip3 install kokoro-onnx` and download the Kokoro model files from its GitHub releases.

## Use it without an agent

A video is one `storyboard.json` plus an `assets/` folder:

```bash
node --experimental-strip-types scripts/render.ts examples/doki --stills 0,5,10
```

```bash
node --experimental-strip-types scripts/render.ts examples/doki --serve
```

```bash
bash scripts/build.sh examples/doki
```

The first command saves still frames to `examples/doki/out/`, the second plays a live preview in your
browser, and the third renders `examples/doki/out/doki-launch-x.mp4`.

## How it works

```
storyboard.json ──► scripts/template/timeline.ts ──► scripts/render.ts ──► frames.mp4 ─┐
  (shots, text,       (every frame is a pure          (headless Chromium,            ├─► build.sh ──► final.mp4
   brand, music)       function of time t)             one PNG per frame → ffmpeg)    │   (loudness −14 LUFS)
                                   └── cues.json ──► scripts/sound.py ──► mix.wav ─────┘
                                                     (synthesized music + effects,
                                                      optional voiceover.py)
```

- **Shot kinds:** `card`, `chat`, `media` (images and screen recordings), `grid`, `montage`, `logo`,
  `html` (custom markup).
- **Transitions:** cut, fade, push, slide, scale-up, circle mask, plus a camera shake on hits.
- **Sound:** the music follows sections you set (`ticks`, `build`, `full`, `pad`, `silence`…) at your
  BPM; each cut, card and transition drops its own effect (pop, whoosh, boom, riser…). Nothing is
  sampled, so there's nothing to license.

Full storyboard reference: `references/storyboard-format.md`. Types: `scripts/template/types.ts`.

## Layout

```
viral-launch/
├── SKILL.md                    the instructions the agent follows
├── references/
│   ├── style-study.md          what the top launch videos have in common
│   ├── hooks.md                openers for the first 2 seconds
│   ├── sound.md                energy map and mixing rules
│   ├── storyboard-format.md    every storyboard field
│   └── kinds/                  one file per kind of video
├── scripts/
│   ├── render.ts               frames → MP4, stills, live preview
│   ├── template/               timeline.ts, styles.ts, types.ts (runs in the browser)
│   ├── sound.py                music, effects, mix
│   ├── voiceover.py            optional Kokoro voiceover + caption timing
│   └── build.sh                the whole pipeline
└── examples/doki/              a complete 24 s launch video for a Mac desktop-pet app
```
