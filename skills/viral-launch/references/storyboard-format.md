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
  "motionBlur": 3,                   // optional: sub-frames blended per frame (real motion blur; render time x3)
  "shutter": 0.5,                    // optional: fraction of a frame the shutter is open (0.5 = 180°)
  "look": { "grain": 0.07, "vignette": 0.28 },  // optional film grain + vignette over everything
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
| `kind` | `card`, `chat`, `media`, `grid`, `montage`, `logo`, `html`, `scene` |
| `theme` | `"dark"` for the dark background (alternate light/dark sections) |
| `in` | transition in: `cut` (default), `fade`, `push` (zoom-in settle), `slide`, `scale-up` (a small rounded card grows to full frame), `circle` (circle mask opens; `circleAt: "30% 60%"`), `whip` (fast blurred pan; the old shot is thrown left), `zoom` (the old shot rushes past the camera), `wipe` (a slanted edge sweeps across) |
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

**scene** — a 3D stage for showreel motion: a keyframed `camera` and keyframed `layers`. See below.

## scene

```json
{ "kind": "scene", "at": 4, "in": "zoom", "bg": "#faf3f1",
  "camera": { "z": [[0, -1700], [4.5, 1250, "inOutQuint"]], "ry": [[0, -9], [4.5, 7]], "persp": 1500 },
  "layers": [
    { "type": "field", "items": ["assets/c1.png", "assets/c2.png"], "cards": 46, "area": [4600, 2700, 5600],
      "w": 210, "h": 440, "dof": 4 },
    { "type": "text", "text": "Wallpapers for\nyour *mood.*", "fixed": true, "size": 150, "at": 0.8 },
    { "type": "media", "src": "assets/phone.png", "x": 400, "ry": [[0, 38], [1.2, -10, "outQuint"]], "w": 400, "h": 817 }
  ] }
```

**Tracks.** Any number below can be a fixed value or keyframes `[[t, value, ease?], ...]`, with `t` in
seconds from the shot's start. The ease shapes the move arriving at that key: `linear`, `in`, `out`,
`inOut` (default), `outQuint`, `inOutQuint`, `outExpo`, `inExpo`, `inOutExpo`, `outBack`, `spring`, `hold`.

**camera** — `persp` (perspective distance, px; default 1800; lower = wider lens), `x`/`y` (pan, px), `z`
(dolly: positive moves into the scene), `rx`/`ry`/`rz` (orbit, deg), `shake` (handheld wobble, px).

**Every layer** — `type`; `x`/`y` (px from the frame centre), `z` (towards the viewer), `rx`/`ry`/`rz`
(deg), `s` (`sx`/`sy`), `o` (opacity), `blur` (px), `clip` (0 → 1 reveal from `clipFrom`: `left`,
`right`, `top`, `bottom`, `center`), `w`/`h`/`radius` (px), `shadow`, `color`, `style` (extra CSS),
`on: [from, to]` (visible only then), `fixed: true` (ignores the camera, drawn above the world: titles).

| type | fields |
|---|---|
| `media` | `src` (image or video), `fit`, `focus`; `frame`: `phone`, `browser` (with `url`), `laptop`; video `start`, `rate` |
| `text` | `text` (`*accent*`, `\n`), `size` (px), `weight`, `font: "serif"`, `tracking` (em), `leading`, `color`; `anim`: `rise` (masked, default), `fall`, `flip`, `blur`, `scale`, `track` (letters converge), `slide`, `type`, `fade`; `split`: `word` (default), `char`, `line`; `at`, `dur`, `stagger`, `ease`; `outAt` + `outAnim` to animate out; `count: {from, to, dur, decimals, prefix, suffix}` rolls a number |
| `box` | a solid panel (`color`, `w`, `h`, `radius`); a big blurred box makes a glow |
| `html` | `html`: any markup (gets the CSS variable `--p` = local time) |
| `group` | `layers`: children that move together (their opacity and blur pass down) |
| `field` | cards scattered through a 3D volume: `items` (images), `cards` (count), `area: [w, h, depth]`, `w`/`h` (card size), `seed`, `tilt`, `float` (bob, px), `dof` (blur per 1000 px from the focal plane), `dofMax`, `focusZ` |

A scene adds no sound of its own: put `cues` on its moments.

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
