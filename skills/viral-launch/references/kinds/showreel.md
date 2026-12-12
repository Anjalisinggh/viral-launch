# Showreel launch (16:9, 30 s, motion-designer grade)

A launch video that doubles as a motion design piece: 3D camera moves, kinetic type, devices floating
in space, real product UI, motion blur and film grain. Use it when the user asks for something
"cinematic", "premium", "showreel", "motion designer", "not a generic promo", or when the product is
visual (wallpapers, design tools, photo apps, portfolios, sites with a strong look).

`size: [1920, 1080]`, `duration` 30, 120 bpm, no voice. Almost every shot is a `scene` (see
`storyboard-format.md`), so the camera is never static. Set `"motionBlur": 3`, `"shutter": 0.5` and
`"look": {"grain": 0.07, "vignette": 0.28}`.

## Material
Capture the real product sharply before writing anything:
- 2x screenshots (`deviceScaleFactor: 2`) of the key screens, light and dark if both exist.
- The device mockups the product itself shows (phone, laptop), cut out to transparent PNGs.
- A tall screenshot of the main list or gallery: one plane the camera can sweep along.
- 20–40 small images of the product's content (cards, posts, items) for a `field`.
Stills animated by the camera look far sharper than screen recordings; use a recording only for motion
the product itself makes.

## Structure (30 s; one section per row, cuts on the beat)
| Time | Section | How |
|---|---|---|
| 0–2.5 | Hook in the dark | the product's device wakes up (a black `box` over the screen fades out), a 3D dolly in, a 2-line title rises word by word beside it |
| 2.5–4 | Kinetic statement | 2–3 huge words, `split: "char"`; the last word in the accent serif with `anim: "blur"`; `in: "whip"` |
| 4 | **Drop** | `in: "zoom"`, `hit`, `boom`; music `full` |
| 4–8.5 | Signature shot | the camera flies through a `field` of the product's content (`dof` on), the product's own tagline as `fixed` text over a soft glow |
| 8.5–12 | Range on the beat | one category per beat: background colour, a card flipping in (`ry` 75 → 0, `outExpo`), the name in the accent serif, a tiny "03 / 07" counter |
| 12–15 | Feature 1 | the real UI in a device or `frame: "browser"`, an orbiting camera, the feature named in 2 words, the UI state changing mid-shot |
| 15–18 | Feature 2 | a second device or screen, with parallax: a foreground device closer to the camera (`z`) |
| 18–21 | Scale | the tall gallery as a tilted plane (`rx` ~48, `rz` ~-24) sweeping past, a `count` number rolling up over it |
| 21–23.5 | Feature 3 / contrast | two states of one screen, the second revealed with `clip` (light → dark, before → after) |
| 23.5–24.7 | Proof | a real number on the accent colour, `count` |
| 24.7–25 | Breath | a dark empty frame, music `silence` |
| 25–27.2 | Tagline | over a slow, blurred field, `in: "fade"` |
| 27.2–30 | Logo | the wordmark with `anim: "track"` (letters converge out of blur), the URL fading in under it |

## Motion rules
- Every move eases: `outExpo` / `outQuint` for things arriving, `inOutQuint` for camera travel,
  `inExpo` only for things leaving. Never `linear`, except a constant pan.
- Something always moves: a camera drift, a float, a slow dolly. No frozen frames.
- One hero move per shot. The camera, the type and the product shouldn't all compete at once.
- Text: 1–4 words per line, big; titles that sit over a moving scene are `fixed`.
- Parallax sells depth: put one element much closer to the camera (`z` 200–900) than the rest.
- Special transitions (`whip`, `zoom`, `wipe`) only at section changes.
- Contrast: alternate dark and light sections, and fast and slow ones.

## Check before calling it done
Render stills at the middle of every section (`--stills`) and look at all of them: nothing cut off by
the frame edge, no text over busy imagery without a glow behind it, no white halos around cutouts on dark
backgrounds (cut a device from a dark-theme screenshot for dark shots).

## Post
The video carries itself muted. Post line: "<Product>. <the product's own tagline>". Put the link in
the first reply.
