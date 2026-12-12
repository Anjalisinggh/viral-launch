# Sound

Most viewers on X start muted, so the picture must work alone, but the ones who unmute judge the
sound: replies under the studied videos single it out more than anything else.

## Energy map (measured shape of the studied videos)
| Moment | Music | Effects |
|---|---|---|
| Hook (0–2.5 s) | `ticks` or `silence` | pops per bubble, a click per keypress, a `scratch` or `hit` on the punchline |
| Problem → reveal | `build` (riser peaks exactly on the reveal) | — |
| Reveal / drop | `full` | `boom` or `hit` |
| Features | `full` | `pop` per card, `whoosh` per transition, `ding` on success moments |
| A calm moment ("away", night) | `pad` | — |
| Montage | `full`, cuts on every beat | `tick` per cut |
| Before the last title | `silence`, 0.2–0.4 s | — |
| Tagline → logo | `full` for one bar, then `silence` | `boom` on the logo, ring-out |

## Rules
- Cut on the beat: at 120 bpm put every `at` on a multiple of 0.5 s.
- One effect per visual event; don't stack three sounds on one cut.
- Voiced cuts: the music ducks under the voice automatically (−60%).
- Master to −14 LUFS, true peak under −1 dB (`build.sh` does it). Check with
  `ffmpeg -i out.mp4 -af ebur128 -f null - 2>&1 | grep "I:"`.
- Licensed tracks only: `music.file` for a track the user owns; otherwise the synthesized one.
