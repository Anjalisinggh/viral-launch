"""Music, sound effects and the final mix for a video project, all synthesized (no samples,
nothing to license).

    python3 sound.py <project>

Reads storyboard.json ("bpm", "duration", "music") and out/cues.json (written by render.ts).
Optional: out/voice.wav (voiceover.py) -- the music ducks under it.
Writes out/music.wav, out/sfx.wav, out/mix.wav.

storyboard "music": {"sections": [{"at": 0, "mode": "sparse"}, {"at": 5, "mode": "full"}, ...],
                     "file": "assets/track.wav"}   # optional: your own licensed track instead
modes: silence, ticks (clock ticks only), sparse (soft pluck + pad), build (sparse + rising
riser into the next section), full (kick, clap, hats, bass, pad, pluck), pad (pad only), drums.
Sounds a cue can name: whoosh, pop, click, tick, ding, alert, boom, scratch, riser, sparkle, hit,
key, swoosh-down.
"""

import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
rng = np.random.default_rng(7)


def t_(seconds):
    return np.arange(int(seconds * SR)) / SR


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def lp(x, f, order=2):
    return sosfilt(butter(order, min(f, SR / 2 - 100), "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def put(track, at, x, gain=1.0):
    i = int(at * SR)
    if i >= len(track) or i + len(x) <= 0:
        return
    j = min(len(track), i + len(x))
    track[max(0, i):j] += x[max(0, -i):j - i] * gain


def adsr(n, a=0.005, d=0.1, s=0.6, r=0.1):
    env = np.ones(n) * s
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    env[:a] = np.linspace(0, 1, a) if a else env[:a]
    env[a:a + d] = np.linspace(1, s, len(env[a:a + d]))
    if r:
        env[-r:] *= np.linspace(1, 0, len(env[-r:]))
    return env


def saw(f, t, harmonics=12):
    return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, harmonics + 1)) * 0.6


def square(f, t, harmonics=9):
    return sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, harmonics + 1, 2)) * 0.8


def reverb(x, seconds=1.4, mix=0.25):
    ir = rng.standard_normal(int(seconds * SR)) * np.exp(-np.linspace(0, 7, int(seconds * SR)))
    wet = np.convolve(x, lp(ir, 5000))[: len(x)]
    wet /= np.max(np.abs(wet)) or 1
    return x * (1 - mix) + wet * mix * np.max(np.abs(x))


# ------------------------------------------------------------------ instruments
def kick(gain=1.0):
    t = t_(0.45)
    f = 45 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * gain


def clap():
    t = t_(0.25)
    n = bp(rng.standard_normal(len(t)), 900, 5000)
    env = sum(np.exp(-np.clip(t - d, 0, None) * 60) * (t >= d) for d in (0, 0.012, 0.024)) / 3
    return n * (env + 0.4 * np.exp(-t * 14)) * 0.5


def hat(open_=False):
    t = t_(0.25 if open_ else 0.05)
    return hp(rng.standard_normal(len(t)), 7000) * np.exp(-t * (14 if open_ else 90)) * 0.25


def pluck(midi, length=0.3, bright=4000):
    t = t_(length)
    wave = lp(square(hz(midi), t) * np.exp(-t * 9), bright)
    return wave * adsr(len(t), 0.003, 0.05, 1.0, 0.03)


def pad(midis, length, cutoff=1800):
    t = t_(length)
    wave = sum(saw(hz(m) * (1 + d), t, 10) for m in midis for d in (-0.004, 0.004)) / (len(midis) * 2)
    return lp(wave, cutoff) * adsr(len(t), 0.25, 0.3, 0.8, 0.4)


def bass(midi, length):
    t = t_(length)
    f = hz(midi)
    wave = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.15 * saw(f, t, 6)
    return lp(wave, 900) * adsr(len(t), 0.004, 0.08, 0.7, 0.05) * 0.8


def bell(midi, length=1.4):
    t = t_(length)
    f = hz(midi)
    wave = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
    return wave * np.exp(-t * 3.2) * 0.5


# ------------------------------------------------------------------ music
# i - VI - III - VII in A minor, one chord per bar: bright, modern, works under any product
CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
ROOTS = [45, 41, 48, 43]


def music(sb, n):
    beat = 60 / sb.get("bpm", 120)
    bar = beat * 4
    dur = n / SR
    sections = sb.get("music", {}).get("sections") or [{"at": 0, "mode": "full"}]
    sections = sorted(sections, key=lambda s: s["at"])

    def mode_at(t):
        m = sections[0]["mode"]
        for s in sections:
            if s["at"] <= t + 1e-6:
                m = s["mode"]
        return m

    out = np.zeros(n)
    steps = int(dur / (beat / 2)) + 1
    for k in range(steps):  # eighth notes
        at = k * beat / 2
        if at >= dur:
            break
        mode = mode_at(at)
        b = int(at // bar) % 4
        in_bar = (at % bar) / beat  # 0..4
        eighth = k % 2
        if mode == "silence":
            continue
        if mode == "ticks":
            put(out, at, hat(), 0.5 if eighth == 0 else 0.25)
            continue
        if in_bar < 1e-6 and mode in ("sparse", "build", "full", "pad"):
            # pad for the whole bar (cut where the section changes)
            length = min(bar, next((s["at"] for s in sections if s["at"] > at), dur) - at + 0.3)
            put(out, at, pad(CHORDS[b], max(length, 0.3)), 0.32 if mode != "pad" else 0.42)
        if mode in ("sparse", "build", "full") and eighth == 0 and int(in_bar) in (0, 2, 3):
            put(out, at, pluck(CHORDS[b][int(in_bar) % 3] + 12, 0.25), 0.22 if mode == "full" else 0.16)
        if mode in ("full", "drums"):
            if eighth == 0:
                put(out, at, kick(), 0.9)
            if eighth == 0 and int(in_bar) in (1, 3):
                put(out, at, clap(), 0.55)
            put(out, at, hat(open_=eighth == 1 and int(in_bar) == 3), 0.5)
        if mode == "full":
            put(out, at, bass(ROOTS[b] - 12 + (12 if eighth else 0), beat / 2 * 0.9), 0.5)
    # a riser into whatever follows each "build"
    for i, s in enumerate(sections):
        if s["mode"] == "build":
            end = sections[i + 1]["at"] if i + 1 < len(sections) else dur
            length = max(0.5, end - s["at"])
            put(out, end - length, riser(length), 0.8)
    return out


# ------------------------------------------------------------------ effects
def riser(length=2.0):
    t = t_(length)
    x = t / t[-1]
    noise = hp(rng.standard_normal(len(t)), 800) * x**2
    tone = np.sin(2 * np.pi * np.cumsum(180 * 2 ** (x * 2.5)) / SR) * x**1.5
    return (noise * 0.35 + tone * 0.25) * np.clip((length - 0.08 - t) * 20, 0, 1)


def sfx(name):
    if name == "whoosh":
        t = t_(0.38)
        noise = rng.standard_normal(len(t))
        x = np.sin(np.pi * t / t[-1]) ** 2
        return (bp(noise, 300, 1400) * (1 - x) + bp(noise, 1400, 6000) * x) * np.sin(np.pi * t / t[-1]) * 0.5
    if name == "swoosh-down":
        return sfx("whoosh")[::-1] * 0.8
    if name == "pop":
        t = t_(0.09)
        f = 500 + 900 * (t / t[-1])
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40) * 0.6
    if name in ("click", "key"):
        t = t_(0.03)
        return (hp(rng.standard_normal(len(t)), 3000) * 0.4 + np.sin(2 * np.pi * (2400 if name == "click" else 1200) * t)) * np.exp(-t * 220) * 0.5
    if name == "tick":
        t = t_(0.02)
        return hp(rng.standard_normal(len(t)), 5000) * np.exp(-t * 300) * 0.5
    if name == "ding":
        t = t_(0.9)
        return (np.sin(2 * np.pi * 1568 * t) + 0.6 * np.sin(2 * np.pi * 2093 * t) * (t > 0.09)) * np.exp(-t * 5) * 0.35
    if name == "alert":
        t = t_(0.32)
        f = np.where(t < 0.12, 880, 1175)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((t % 0.16) * 12)) * 0.3
    if name in ("boom", "hit"):
        t = t_(1.4 if name == "boom" else 0.5)
        f = 38 + 60 * np.exp(-t * 8)
        sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (2.6 if name == "boom" else 8))
        crack = lp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 18) * 0.6
        return reverb(sub + crack, 1.8, 0.3) * 0.9
    if name == "scratch":
        t = t_(0.32)
        wob = np.sin(2 * np.pi * 9 * t)
        tone = bp(rng.standard_normal(len(t)), 700, 3500) * (0.5 + 0.5 * np.abs(wob))
        return (tone + 0.25 * np.sin(2 * np.pi * np.cumsum(1200 + 900 * wob) / SR)) * np.exp(-t * 4) * 0.4
    if name == "riser":
        return riser(2.0)
    if name == "sparkle":
        out = np.zeros(int(0.9 * SR))
        for i, m in enumerate([84, 88, 91, 96, 100, 103]):
            put(out, i * 0.06, bell(m, 0.6), 0.25)
        return out
    raise ValueError(f"unknown sound {name!r}")


def load(path, n):
    x, sr = sf.read(path, dtype="float32")
    if x.ndim > 1:
        x = x.mean(axis=1)
    if sr != SR:
        x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x).astype(np.float32)
    out = np.zeros(n, dtype=np.float32)
    out[: min(n, len(x))] = x[:n]
    return out


def duck_envelope(voice):
    level = np.convolve(np.abs(voice), np.ones(int(0.03 * SR)) / int(0.03 * SR), mode="same")
    if not np.any(level > 0.01):
        return np.zeros_like(voice)
    env = np.zeros(len(voice))
    a, r, e = np.exp(-32 / (0.01 * SR)), np.exp(-32 / (0.25 * SR)), 0.0
    for i in range(0, len(voice), 32):
        k = a if level[i] > e else r
        e = k * e + (1 - k) * level[i]
        env[i:i + 32] = e
    return np.clip(env / np.percentile(level[level > 0.01], 90), 0, 1)


def main():
    project = sys.argv[1]
    out = os.path.join(project, "out")
    sb = json.load(open(os.path.join(project, "storyboard.json")))
    n = int(SR * sb.get("duration", 30))
    cues = json.load(open(os.path.join(out, "cues.json")))

    own = sb.get("music", {}).get("file")
    m = load(os.path.join(project, own), n) if own else music(sb, n)
    m /= np.max(np.abs(m)) or 1
    fx = np.zeros(n)
    for at, name, gain in cues:
        put(fx, at, sfx(name), gain)
    fx /= max(1.0, np.max(np.abs(fx)))

    vpath = os.path.join(out, "voice.wav")
    voice = load(vpath, n) if os.path.exists(vpath) else np.zeros(n)
    duck = 1 - 0.6 * duck_envelope(voice)

    mix = voice + m * 0.45 * duck + fx * 0.55
    mix /= np.max(np.abs(mix)) / 0.95
    sf.write(os.path.join(out, "music.wav"), (m * 0.9).astype(np.float32), SR)
    sf.write(os.path.join(out, "sfx.wav"), (fx * 0.9).astype(np.float32), SR)
    sf.write(os.path.join(out, "mix.wav"), mix.astype(np.float32), SR)
    print("music.wav, sfx.wav, mix.wav written to", out)


if __name__ == "__main__":
    main()
