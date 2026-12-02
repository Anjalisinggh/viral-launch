# 2x2 grid loop (10–15 s)

A follow-up post, usually a week after launch. Two of the three biggest studied posts were grids,
but a third grid did 50x less: it only works with a strong post line.

## Recipe
- `size`: `[1920, 1080]` (or `[1080, 1080]`), `duration` 10–15, one `grid` shot for the whole video,
  `cols: 2, rows: 2`, `gap: 0` (or 12 with `radius: 16`).
- Four short clips of the product's best moments — screen recordings or segments of the launch video
  (render the launch video, cut 10–15 s pieces with ffmpeg, drop them in `assets/`).
- Every panel moving on frame 0; each panel's own clip cuts every 0.35–1 s.
- No title card, no logo, no end card — it should loop seamlessly (end on a frame close to frame 0).
- Music `full` from 0; no silence at the end (it loops).

## Post
"<Tool> needed a <thing> / So I gave it one" — or a contrarian line. Quote a trending post on the topic
if there is one that day.
