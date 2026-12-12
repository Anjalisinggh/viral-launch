# Voiceover reel (9:16) for Reels, TikTok, Shorts

`size: [1080, 1920]`, 25–35 s, voice from frame 0, captions that follow the voice word by word,
a beat drop on the reveal (~8 s).

## Structure (30 s)
| Time | Voice (example) | Picture |
|---|---|---|
| 0–1.8 | "Your build finished forty minutes ago." | the pain, readable as the cover |
| 1.8–2.9 | "And you had no idea." | — |
| 3–8 | the problem in 3 short lines | the messy status quo |
| 8.2 | **"Meet <Name>!"** — drop | product reveal |
| 9–21 | one line per feature, each "Question? Answer." | one product shot per line |
| 21–25 | "And it's still a <thing>." | charm montage |
| 25–27.5 | "Ten friends, each with its own voice." | range |
| 27.6 | "<Name>. Free for Mac. <url>." | logo |

## Storyboard fields
- `voice`: `[{ "at": 0, "say": "Your build finished forty minutes ago.", "caption": "Your build finished *40 min ago.*" }]`
  - `say` is spoken (write numbers and URLs as words: "meet doki dot app"); `caption` is shown
    (`*stars*` = accent colour); `"caption": ""` hides it.
  - Each line must end before the next `at`: `voiceover.py` warns if not; shorten the line or move it.
- Captions sit in the lower third; keep product shots' important parts above 60% height.
- Music `full` from the drop; it ducks under the voice automatically.

## Voice
- Default: Kokoro `af_heart`, speed 1.1 (`voiceover.py`). Founder's own voice is better when they'll
  record it: 30 s, phone close to mouth, quiet room; save as `out/voice.wav` and write `out/vo.json`
  (`[{start, dur, show}]`).

## Post
Give the caption, pinned comment and cover frame.
