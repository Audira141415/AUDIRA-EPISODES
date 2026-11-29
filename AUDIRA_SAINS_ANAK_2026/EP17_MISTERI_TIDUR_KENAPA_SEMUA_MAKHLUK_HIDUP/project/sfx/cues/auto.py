"""EP17 Misteri Tidur cue sheet (PLUSHFORGE, soft felt night bedroom), under the locked VO.

Structure (hook, cuts, payoff, outro) comes from out/sfx-timeline.json (`npm run sfx`).
Text-pop accents sit on the CUE times of src/episodes/tidur/timeline.ts (the HUD cards).
Rules: accent, don't narrate; one riser + one impact (payoff); one key (D major, soft lullaby);
pan alternates on cuts; stem mastered quiet, render:final ducks it under the VO.
"""

from sfx.synth import blip, chime, envelope, impact, pad, pop, riser, scratch, whoosh

TARGET_LUFS = -26.0

D4, FS4, A4, D5, FS5, A5 = 293.66, 369.99, 440.0, 587.33, 739.99, 880.0
CHORDS = [(146.83, 220.0, 293.66), (196.0, 246.94, 293.66), (220.0, 277.18, 329.63), (146.83, 220.0, 293.66)]

# timeline.ts CUE (seconds) — card pops; counts (years, %) get a soft chime instead of a pop
POPS = [1.87, 4.81, 8.42, 11.15, 11.84, 13.45, 25.09, 28.17, 29.11, 42.05, 44.11, 47.75, 49.36,
        51.21, 63.6, 64.81, 67.44, 70.41, 72.84, 76.55, 80.56, 91.24, 93.27]
COUNTS = [17.4, 33.73, 39.33, 54.8, 59.21, 78.76]
NOTES = [D5, FS5, A5]


def near(t, marks, window):
    return any(m is not None and abs(t - m) < window for m in marks)


def score(mix, tl):
    dur = tl["duration"]
    beats = tl["beats"]
    hook = beats.get("hook") or 0.0
    payoff = beats.get("payoff")
    outro = beats.get("outro") or tl["shots"][-1]["start"]

    # hook: soft felt swish + lullaby blip
    mix.put(hook, whoosh(0.6, 220, 1800, peak=0.7), 0.18)
    mix.put(hook + 0.45, blip(D5), 0.06)

    # cuts: fabric scratch (plush family), alternating pan
    for i, t in enumerate(tl["cuts"]):
        if near(t, [payoff, outro], 0.5):
            continue
        mix.put(t - 0.12, scratch(0.35), 0.15, -0.35 if i % 2 == 0 else 0.35)

    # card pops, pitch rising slowly across the film
    for i, t in enumerate(POPS):
        if near(t, [payoff, outro], 0.4):
            continue
        f0 = 620 + 40 * min(i, 12)
        mix.put(t, pop(f0, f0 * 0.45), 0.06, -0.2 + 0.4 * (i % 2))

    # counters (years, %, durations): small chime
    for i, t in enumerate(COUNTS):
        mix.put(t, chime([NOTES[i % 3], NOTES[(i + 1) % 3]], dur=0.9), 0.045, 0.15 if i % 2 else -0.15)

    # the one hero moment: "belum ada jawaban lengkap"
    if payoff is not None:
        hit = 86.16 if abs(payoff - 86.16) < 1.0 else payoff
        mix.put(hit - 2.0, riser(2.0), 0.13)
        mix.put(hit, impact(1.2), 0.22)
        mix.put(hit + 0.05, chime([D5, FS5, A5], dur=1.6), 0.05)

    # outro card: resolved chord
    mix.put(outro + 0.2, chime([D4, FS4, A4, D5], dur=2.2), 0.12)

    # quiet lullaby bed
    if tl.get("pad", True) and dur > 6:
        quarter = dur / 4
        chords = [(q * quarter, CHORDS[q]) for q in range(4)]
        pts = [(0, 0.0), (1.5, 1.0), (dur - 1.5, 1.0), (dur, 0.0)]
        if payoff is not None:
            pts += [(payoff - 0.4, 1.0), (payoff, 0.3), (payoff + 1.2, 0.3), (payoff + 2.0, 1.0)]
        left, right = pad(dur, chords, volume=envelope(sorted(pts)))
        mix.put_stereo(0, left, right, 0.012)
