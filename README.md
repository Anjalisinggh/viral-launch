# viral-launch

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Agent Skill](https://img.shields.io/badge/Claude-Agent%20Skill-d97757.svg)](https://support.claude.com/en/articles/12512176-what-are-skills)
![Node 22.13+](https://img.shields.io/badge/node-%E2%89%A522.13-339933.svg)

An agent skill that plans and renders product launch videos in code, and writes the post that
carries them.

Ask Claude for "a launch video for &lt;your product&gt;". It takes a short brief, picks the kind of video,
writes a hook and a timed storyboard for you to approve, renders it to MP4 with synthesized music
and sound effects, and drafts the X / Instagram / TikTok post.

<p align="center">
  <img src="docs/demo.gif" alt="The included example: a 24-second launch video for Doki, a Mac desktop-pet app" width="720">
  <br>
  <sub>The included example (<code>skills/viral-launch/examples/doki</code>), rendered by this skill. Sound off in the GIF; the MP4 has music and effects.</sub>
</p>

## Contents

- [Why](#why)
- [Install](#install)
- [Usage](#usage)
- [Kinds of video](#kinds-of-video)
- [How it works](#how-it-works)
- [Use it without an agent](#use-it-without-an-agent)
- [Repository layout](#repository-layout)
- [Contributing](#contributing)
- [License](#license)

## Why

The style rules come from a frame-by-frame study of 10 high-performing launch-video posts on X
([`style-study.md`](skills/viral-launch/references/style-study.md)):

- Motion in the first half-second, because X autoplays muted and frame 0 is the thumbnail
- 1–5 words on screen at a time, one accent word per card
- Hard cuts on the beat, one idea per shot
- A beat of near-silence before the last title, then the logo

Everything is code, so a video is a text file you can diff, review and re-render. There is no
timeline editor, no stock music and nothing to license.

## Install

### Claude Code (recommended)

Add this repository as a plugin marketplace, then install the plugin:

```
/plugin marketplace add Anjalisinggh/viral-launch
/plugin install viral-launch@viral-launch
```

### Manual

Copy the skill folder into your skills directory:

```bash
git clone https://github.com/Anjalisinggh/viral-launch.git
cp -r viral-launch/skills/viral-launch ~/.claude/skills/
```

Any agent that reads `SKILL.md` folders works the same way: copy `skills/viral-launch` to where it
looks for skills.

### Requirements

The renderer needs Node 22.13 or newer, ffmpeg and Python 3.

| OS | Tools |
|---|---|
| macOS | `brew install node ffmpeg python` |
| Windows | `winget install OpenJS.NodeJS Gyan.FFmpeg Python.Python.3.12` (run `build.sh` from Git Bash with `PY=python`) |
| Linux | Node 22 via nodesource or nvm, then `sudo apt install ffmpeg python3-pip` |

Then, inside the installed `viral-launch` skill folder:

```bash
npm install && npx playwright install chromium
pip3 install numpy scipy soundfile
```

For an AI voiceover, also
`pip3 install kokoro-onnx` and download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the
[kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases).

## Usage

Describe the video and Claude loads the skill on its own. To call it by name, type
`/viral-launch:viral-launch` (plugin install) or `/viral-launch` (manual install).

```
Make a launch video for Doki, a Mac desktop-pet app for people who code alone.
It's for X. Colours #fbefdc, #141210 and #f26a2e, fonts Schibsted Grotesk and Instrument Serif.
Screenshots are in ./assets.
```

```
/viral-launch a 9:16 voiceover reel for Instagram about my habit tracker
```

What happens next:

1. **Brief.** It asks only for what's missing: product, platform, brand, real footage, voice.
2. **Kind.** It picks one of the [kinds of video](#kinds-of-video).
3. **Hook and storyboard.** You get a timed table (shot, text, transition, sound) and approve it
   before anything is built.
4. **Build.** It renders stills to check, then the full MP4 at −14 LUFS.
5. **Post.** It drafts the post text and the first reply.

## Kinds of video

| Kind | Format | For | Guide |
|---|---|---|---|
| Text-card launch | 16:9, 20–35 s, no voice | the main launch post on X | [`x-text-cards.md`](skills/viral-launch/references/kinds/x-text-cards.md) |
| Voiceover reel | 9:16, 25–35 s, voice + captions | Reels, TikTok, Shorts | [`reels-voiceover.md`](skills/viral-launch/references/kinds/reels-voiceover.md) |
| Grid loop | 2x2, 10–15 s, loops | a follow-up post | [`grid-loop.md`](skills/viral-launch/references/kinds/grid-loop.md) |
| Breakdown thread | clips + thread script | a "how we made it" post | [`breakdown-thread.md`](skills/viral-launch/references/kinds/breakdown-thread.md) |
| Showreel launch | 16:9, 30 s, 3D camera, kinetic type, motion blur | a cinematic, motion-designer-grade launch | [`showreel.md`](skills/viral-launch/references/kinds/showreel.md) |

To add your own, drop a markdown file into `references/kinds/` describing its structure, timing,
look and post. The skill offers it next time.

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
  `html` (custom markup), and `scene`: a 3D stage with a keyframed camera (dolly, orbit, pan, handheld
  shake) and keyframed layers. Its layers include kinetic type with 9 presets, device frames, 3D card
  fields with depth of field, and rolling counters.
- **Transitions:** cut, fade, push, slide, scale-up, circle mask, whip pan, zoom-through, slanted wipe,
  plus a camera shake on hits.
- **Finish:** real motion blur (sub-frames blended per frame), film grain and vignette.
- **Sound:** the music follows sections you set (`ticks`, `build`, `full`, `pad`, `silence`…) at your
  BPM; each cut, card and transition drops its own effect (pop, whoosh, boom, riser…). Nothing is
  sampled.

Full storyboard reference: [`storyboard-format.md`](skills/viral-launch/references/storyboard-format.md).
Types: [`types.ts`](skills/viral-launch/scripts/template/types.ts).

## Use it without an agent

A video is one `storyboard.json` plus an `assets/` folder. From `skills/viral-launch`:

```bash
# Still frames at 0 s, 5 s and 10 s → examples/doki/out/
node --experimental-strip-types scripts/render.ts examples/doki --stills 0,5,10

# Live preview in your browser
node --experimental-strip-types scripts/render.ts examples/doki --serve

# Full render → examples/doki/out/doki-launch-x.mp4 (WORKERS renders frames in parallel)
WORKERS=4 bash scripts/build.sh examples/doki
```

## Repository layout

```
viral-launch/
├── .claude-plugin/
│   └── marketplace.json            plugin marketplace manifest for Claude Code
├── docs/
│   └── demo.gif                    the README preview
├── skills/
│   └── viral-launch/               the skill (copy this folder to install by hand)
│       ├── SKILL.md                the instructions the agent follows
│       ├── references/
│       │   ├── style-study.md      what the top launch videos have in common
│       │   ├── hooks.md            openers for the first 2 seconds
│       │   ├── sound.md            energy map and mixing rules
│       │   ├── storyboard-format.md every storyboard field
│       │   └── kinds/              one guide per kind of video (incl. showreel.md)
│       ├── scripts/
│       │   ├── render.ts           frames → MP4, stills, live preview
│       │   ├── template/           timeline.ts, scene.ts, styles.ts, types.ts (runs in the browser)
│       │   ├── sound.py            music, effects, mix
│       │   ├── voiceover.py        optional Kokoro voiceover + caption timing
│       │   └── build.sh            the whole pipeline
│       ├── examples/doki/          a complete 24 s launch video for a Mac desktop-pet app
│       └── package.json
├── LICENSE
└── README.md
```

## Contributing

Issues and pull requests are welcome. The most useful additions:

- a new kind of video in `references/kinds/`
- a new shot kind in `scripts/template/timeline.ts`, with its type in `types.ts` and its look in
  `styles.ts`
- an example project in `examples/`

Before opening a pull request, run `npm run typecheck` in `skills/viral-launch` and render stills of
`examples/doki` to check nothing moved.

Please keep it original: use the patterns from the study, not other creators' footage, music,
characters or exact shots, and don't name the people whose videos were studied.

## License

[MIT](LICENSE)
