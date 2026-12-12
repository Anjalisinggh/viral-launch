"""Optional voiceover with Kokoro (open-source text-to-speech, runs offline).

    pip3 install kokoro-onnx soundfile
    # model files (kokoro-v1.0.onnx + voices-v1.0.bin): github.com/thewh1teagle/kokoro-onnx/releases
    python3 voiceover.py <project> <model-dir> [--voice af_heart]

Reads storyboard.json "voice": [{"at": 0, "say": "Spoken words.", "caption": "Shown *words.*"}].
Writes out/voice.wav and out/vo.json (when each line starts and how long it lasts), which the
template uses to time the captions. Each line must end before the next "at"; the script warns if not.
For a real person's voice instead: record it, save it as out/voice.wav, and write out/vo.json by hand.
"""

import json
import os
import sys

import numpy as np
import soundfile as sf


def main():
    args = sys.argv[1:]
    voice_name = "af_heart"
    if "--voice" in args:
        i = args.index("--voice")
        voice_name = args[i + 1]
        del args[i:i + 2]
    project, model_dir = args
    from kokoro_onnx import Kokoro

    sb = json.load(open(os.path.join(project, "storyboard.json")))
    lines = sb.get("voice", [])
    k = Kokoro(os.path.join(model_dir, "kokoro-v1.0.onnx"), os.path.join(model_dir, "voices-v1.0.bin"))
    sr = 24000
    out = np.zeros(int(sr * sb.get("duration", 30)), dtype=np.float32)
    info = []
    for i, line in enumerate(lines):
        audio, sr = k.create(line["say"], voice=voice_name, speed=line.get("speed", 1.1), lang="en-us")
        audio = np.asarray(audio, dtype=np.float32)
        # trim silence at both ends so the line starts on its cue
        loud = np.where(np.abs(audio) > 0.01)[0]
        if len(loud):
            audio = audio[max(0, loud[0] - 240): loud[-1] + 2400]
        start = int(line["at"] * sr)
        end = min(len(out), start + len(audio))
        out[start:end] += audio[: end - start]
        dur = len(audio) / sr
        nxt = lines[i + 1]["at"] if i + 1 < len(lines) else sb.get("duration", 30)
        if line["at"] + dur > nxt:
            print(f"warning: line {i} ({line['say']!r}) runs {line['at'] + dur - nxt:.2f}s into the next one")
        info.append({"start": line["at"], "dur": round(dur, 3), "show": line.get("caption", line["say"])})
    os.makedirs(os.path.join(project, "out"), exist_ok=True)
    sf.write(os.path.join(project, "out", "voice.wav"), out / max(1.0, np.max(np.abs(out))), sr)
    json.dump(info, open(os.path.join(project, "out", "vo.json"), "w"), indent=1)
    print("out/voice.wav, out/vo.json written")


if __name__ == "__main__":
    main()
