"""EP54 Final Piala Dunia 2022 (BROADCASTFORGE). Copied from auto.py: whooshes on cuts, crowd
swells on every goal (band-passed noise), a referee whistle at kick-off and full time, one impact
on the decisive 4-2 penalty. Goal times come from the VO cues (vo-words.json), cut times from tl."""
import numpy as np

from sfx.synth import bandnoise, blip, chime, envelope, impact, pad, pop, riser, whoosh

TARGET_LUFS = -28.5  # VO must sit >=12 LU above the SFX stem (G18b)

SR = 48000
D4, FS4, A4, D5, FS5, A5 = 293.66, 369.99, 440.0, 587.33, 739.99, 880.0
CHORDS = [[D4, FS4, A4], [293.66 * 0.89, 349.23, 440.0], [246.94, 293.66, 369.99], [D4, FS4, A4]]

GOALS = [33.3, 35.9, 46.3, 52.55, 58.45, 68.25]  # Messi pen, Di Maria, Mbappe x2, Messi ET, Mbappe pen
PENALTY = 83.39  # Montiel, 4-2
WHISTLES = [11.6, 75.6]


def crowd(dur, peak=0.25):
    n = int(dur * SR)
    a = bandnoise(n, lambda k: 700 + 500 * k / max(n, 1), q=0.5)
    k = np.arange(n) / SR
    env = np.minimum(1.0, k / (dur * peak)) * np.exp(-np.maximum(0, k - dur * peak) * 2.2 / dur)
    return a * env


def whistle(dur=0.45):
    k = np.arange(int(dur * SR)) / SR
    trill = 1 + 0.03 * np.sin(2 * np.pi * 38 * k)
    tone = np.sin(2 * np.pi * 2900 * trill * k) + 0.3 * np.sin(2 * np.pi * 5800 * trill * k)
    env = np.minimum(1.0, k / 0.02) * np.minimum(1.0, (dur - k) / 0.05)
    return tone * env


def score(mix, tl):
    dur = tl["duration"]
    outro = tl["beats"].get("outro") or 106.0

    mix.put(0.0, whoosh(0.6, 260, 2600, peak=0.7), 0.22)
    mix.put(0.45, blip(D5), 0.08)

    for i, t in enumerate(tl["cuts"]):
        if abs(t - outro) < 0.5 or t < 0.5:
            continue
        pan = -0.35 if i % 2 == 0 else 0.35
        mix.put(t - 0.3, whoosh(0.4, 400, 2200, peak=0.75), 0.2, pan)

    for t in WHISTLES:
        mix.put(t, whistle(), 0.05)

    for i, t in enumerate(GOALS):
        mix.put(t - 0.1, crowd(2.6), 0.16, -0.15 + 0.3 * (i % 2))
        mix.put(t + 0.2, pop(760 + 70 * i, 340), 0.06)

    mix.put(PENALTY - 2.0, riser(2.0), 0.14)
    mix.put(PENALTY, impact(1.2), 0.3)
    mix.put(PENALTY + 0.05, crowd(3.4, peak=0.15), 0.2)
    mix.put(PENALTY + 0.05, chime([D5, FS5, A5], dur=1.6), 0.06)

    mix.put(outro + 0.2, chime([D4, FS4, A4, D5], dur=2.2), 0.14)

    quarter = dur / 4
    pts = [(0, 0.0), (1.5, 1.0), (PENALTY - 0.4, 1.0), (PENALTY, 0.3), (PENALTY + 2.0, 1.0), (dur - 1.5, 1.0), (dur, 0.0)]
    left, right = pad(dur, [(q * quarter, CHORDS[q]) for q in range(4)], volume=envelope(pts))
    mix.put_stereo(0, left, right, 0.012)
