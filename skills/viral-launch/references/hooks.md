# Hooks: the first 2 seconds

Every studied video is moving on frame 0, and the first change comes within 0.25–0.75 s. Frame 0 is
also the thumbnail on X and the cover on Reels, so it must read with the sound off.

## Openers that work
| Opener | How | Storyboard kind |
|---|---|---|
| **Story in chat bubbles** | The problem as a 3-message chat everyone has had ("is it done yet??" / "still working i think" / "it finished *40 min ago*"). Bubbles land every 0.4–0.6 s, then the camera pushes in on the punchline. | `chat` with `push` |
| **One word on an empty screen** | A single word at 0.5 s, then it becomes a sentence: "Meme trading" → "is now" → "*instant*". | `card` with `steps` |
| **Sub-second cold open** | 3–4 live-action shots in under 1 s (finger on a key, a clock, a face), then a hard switch to "This is X". Needs real footage. | `montage` with `each: 0.25` |
| **Already-moving grid** | Four clips playing from frame 0, cuts every 0.35–1 s, no title. | `grid` |
| **Stated pain** | The cost in one line, huge: "Your build finished *40 min ago.*" | `card` `huge` |
| **Letter scramble** | Random letters resolve into 2–3 words. | `html` |

## Rules
- Say what the video is about by ~1 s. A first cut that explained itself only at 1.05 s was rebuilt.
- Use the viewer's words, not the product's: the problem as they'd text it to a friend.
- One punchline, made physical: underline drawing in, a camera push, a shake (`hit`), a record
  scratch, then a beat of quiet.
- Hand straight to the reveal: the hook's last line should set up "This is <name>".
- Test it: render `--stills 0,0.5,1` and ask "would I know what this is with no sound?"
