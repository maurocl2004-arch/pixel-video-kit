# Measures music, to pick a version that fits the pictures and the other sounds:
#   ~/audio-studio-mcp/.venv/bin/python beat.py some.wav more.wav
# "steady" is how well it keeps to 120 beats a minute from start to end (1 is perfect), "bar" when its first bar starts,
# and "fits" how many of its notes are in the key that is asked for with KEY=C (A minor is the same notes) or KEY=D. "key" is the major key that fits best.
import os
import sys

import numpy as np
import soundfile

names = "C C# D D# E F F# G G# A A# B".split()
scale = [(names.index(os.environ.get("KEY", "C")) + n) % 12 for n in (0, 2, 4, 5, 7, 9, 11)]
hop, size = 441, 4096


def measure(x, rate):
    x = x.mean(1) if x.ndim > 1 else x
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(x, size // 2), size)[::hop]
    power = np.abs(np.fft.rfft(frames * np.hanning(size)))
    hz, per = np.fft.rfftfreq(size, 1 / rate), rate / hop
    rises = np.maximum(0, np.diff(np.log1p(20 * power), axis=0, prepend=0))
    hits, low = rises.sum(1), rises[:, hz < 150].sum(1)
    t = np.arange(len(hits)) / per
    turn = lambda a, bpm, h=hits: ((h[a] - h[a].mean()) * np.exp(-2j * np.pi * t[a] * bpm / 60)).sum()
    speeds = np.arange(70, 180, 0.1)
    bpm = speeds[np.argmax([abs(turn(slice(None), s)) for s in speeds])]
    # Every part of 5 seconds points to its own first beat. Steady music points the same way all the time.
    parts = [turn(slice(i, i + int(5 * per)), 120) for i in range(0, len(hits) - int(5 * per), int(2.5 * per))]
    steady = abs(sum(parts)) / sum(map(abs, parts))
    beat = (-np.angle(sum(parts)) / (2 * np.pi) % 1) / 2
    note = np.round(12 * np.log2(np.maximum(hz, 1) / 440) + 69).astype(int) % 12
    use = (hz > 110) & (hz < 2000)
    chroma = np.array([power[:, use & (note == n)].sum(1) for n in range(12)])
    # For the key only the notes count: what lasts (the middle of 0.3 s, so no drums) and sticks out.
    long = np.median(np.lib.stride_tricks.sliding_window_view(power[:, hz < 2000], 31, axis=0)[::10], axis=2)
    tops = np.zeros_like(long)
    tops[:, 1:-1] = long[:, 1:-1] * ((long[:, 1:-1] > long[:, :-2]) & (long[:, 1:-1] > long[:, 2:]))
    total = np.array([tops[:, (use & (note == n))[hz < 2000]].sum() for n in range(12)]) / tops[:, use[hz < 2000]].sum()
    best = max(range(12), key=lambda k: total[[(k + n) % 12 for n in (0, 2, 4, 5, 7, 9, 11)]].sum())
    # A bar starts where the bass hits and the chord changes.
    at = lambda s: int(round(s * per))
    score = []
    for b in range(4):
        starts = [at(beat + b / 2 + 2 * k) for k in range(1, int(t[-1] / 2) - 1)]
        change = [np.abs(chroma[:, i:i + at(0.5)].mean(1) - chroma[:, i - at(0.5):i].mean(1)).sum() / chroma[:, i - at(0.5):i + at(0.5)].mean(1).sum().clip(1e-9) for i in starts]
        score.append(np.mean(change) + 0.3 * np.mean([low[max(0, i - 3):i + 4].max() for i in starts]) / low.max())
    level = [20 * np.log10(np.sqrt(np.mean(x[int(i * rate):int((i + 4) * rate)] ** 2)) + 1e-9) for i in range(0, int(len(x) / rate) - 3, 4)]
    return dict(bpm=bpm, steady=steady, bar=beat + np.argmax(score) / 2, fits=total[scale].sum(), key=names[best], level=level)


def test():  # clicks at 120, half a beat late, with C major in bars
    rate = 44100
    t = np.arange(20 * rate) / rate
    x = sum(np.sin(2 * np.pi * f * t) for f in (261.63, 329.63, 392)) * 0.05 * (1 + (((t - 0.25) // 2) % 2))
    late = (t - 0.25) % 0.5
    x += (t >= 0.25) * np.exp(-late * 60) * np.sin(2 * np.pi * 80 * late) * np.where(((t - 0.25) // 0.5) % 4 == 0, 1, 0.4)
    m = measure(x, rate)
    assert abs(m["bpm"] - 120) < 0.3 and m["steady"] > 0.95 and abs(m["bar"] - 0.25) < 0.03 and m["fits"] > 0.8, m
    print("All good.")


if sys.argv[1:] == ["--test"]:
    test()
else:
    for file in sys.argv[1:]:
        if soundfile.info(file).duration < 8:
            print("too short to measure:", os.path.basename(file))
            continue
        m = measure(*soundfile.read(file))
        print(f"bpm {m['bpm']:5.1f}  steady {m['steady']:.2f}  bar {m['bar']:.2f}  fits {m['fits']:.2f}  key {m['key']:2}  level {' '.join(f'{v:.0f}' for v in m['level'])}  {os.path.basename(file)}")
