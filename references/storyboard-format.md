# storyboard.json

One file describes the whole video. Each shot lasts until the next shot's `at` (the last one until
`duration`). Text fields take `*stars*` for the accent word(s) and `\n` for a line break.

```json
{
  "title": "Acme launch X",          // also the output file name (acme-launch-x.mp4)
  "size": [1920, 1080],              // X: 1920x1080 · Reels/TikTok/Shorts: 1080x1920 · square: 1080x1080
  "fps": 30,
  "duration": 24,
  "bpm": 120,                        // beat = 60/bpm s; put cuts on multiples of it
  "drift": 0.012,                    // slow camera breathing on everything (0 = off)
  "brand": {
    "bg": "#fbefdc", "dark": "#141210", "ink": "#141210", "onDark": "#ffffff",
    "accent": "#f26a2e", "bubble": "#e9e9eb",
    "font": "Schibsted Grotesk", "accentFont": "Instrument Serif",
    "fontsCss": "https://fonts.googleapis.com/css2?family=...&display=block"
  },
  "shots": [ ... ],
  "cues": [[2.4, "scratch", 0.8]],   // extra sound effects: [time, sound, gain]
  "music": { "sections": [{ "at": 0, "mode": "ticks" }, { "at": 5, "mode": "full" }], "file": null },
  "voice": [{ "at": 0, "say": "Spoken line.", "caption": "Shown *line.*" }]
}
```

## Fields every shot can have
| field | meaning |
|---|---|
| `at` | start time (s) |
| `kind` | `card`, `chat`, `media`, `grid`, `montage`, `logo`, `html` |
| `theme` | `"dark"` for the dark background (alternate light/dark sections) |
| `in` | transition in: `cut` (default), `fade`, `push` (zoom-in settle), `slide`, `scale-up` (a small rounded card grows to full frame), `circle` (circle mask opens; `circleAt: "30% 60%"`) |
| `hit` | `true`: a short camera shake on the first frames (pair with a `hit`/`boom` cue) |
| `background` | an image behind the shot |
| `pixelated` | `true`: keep pixel art sharp when scaled |

Transitions other than `cut` and `fade` add a `whoosh` cue automatically.

## Kinds
**card** — `text`, or `steps: ["This is", "This is *Acme*"]` with `stepEvery` (s). `wordEvery`
(s) reveals word by word. Size class via `"kind": "card"` + add `"big"`/`"huge"`/`"small"` to `theme`
(e.g. `"theme": "dark huge"`). `zoom: [1, 1.05]` slow push. Adds a `pop` cue (`"silent": true` to skip).

**chat** — `name` (header), `messages: [{from: "them"|"me", text, at (s from shot start), typing (s of
dots before it)}]`, `push: {at, dur, scale, lift}` moves the camera in on the last message.
`*stars*` in a message make it bold with an underline that draws in.

**media** — `src` (png/jpg/webp/svg/mp4/mov/webm), `window: true` (rounded, shadowed, on the
background) with `aspect: "16 / 10"`, or full frame; `fit: "contain"`; `zoom: [1, 1.08]` (Ken Burns);
`focus: "70% 30%"` (zoom origin); `label` (pill under it); for video `start` (s into the clip) and `rate`.

**grid** — `items` (paths, or `{src|text, label, start}`), `cols`, `rows`, `gap` (px), `radius` (px).
Videos play from frame 0 — the "already moving" grid.

**montage** — `items` shown one after another, `each` s apiece (default one beat); `full: true` for full
frame. Each cut adds a `tick` cue (or the item's `sound`).

**logo** — `src` (logo image), `text` (wordmark), `sub` (small line, fades in at `subAt` s). Adds a `boom`.

**html** — `html`: any markup; style it in the project and animate with the CSS variable `--p`
(0 → 1 across the shot).

## Music sections
`mode`: `silence`, `ticks` (clock ticks only — tension), `sparse` (soft pluck + pad), `build` (sparse
plus a riser that peaks at the next section), `full` (kick, clap, hats, bass, pad, pluck), `pad` (pad
only — a calm "away" moment), `drums`. A `silence` of 0.2–0.4 s right before the last title is the
single most effective move. `"file": "assets/track.wav"` uses your own licensed track instead.

## Sounds a cue can name
`whoosh`, `swoosh-down`, `pop`, `click`, `key`, `tick`, `ding`, `alert`, `boom`, `hit`, `scratch`,
`riser` (2 s, peaks at its end — place it 2 s before the drop), `sparkle`.

## Output (in `<project>/out/`)
`still-<t>.png` (with `--stills`), `frames.mp4`, `cues.json`, `music.wav`, `sfx.wav`, `mix.wav`,
`voice.wav` + `vo.json` (voiced cuts), `<title>.mp4` (the final video).
