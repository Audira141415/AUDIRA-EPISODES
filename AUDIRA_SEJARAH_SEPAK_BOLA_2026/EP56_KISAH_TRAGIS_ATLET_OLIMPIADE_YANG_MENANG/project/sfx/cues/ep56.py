"""EP56 Menang tapi Tak Diakui cue sheet: bronze foley under the VO.

Flag rope, footsteps + tape snap at the finish, globe hum, scratch + stamp on the newspaper plate,
medal chimes, freight-lift clank, badge chime, torch whoosh, gavel knock, polish shimmer, brand sting.
Times are the locked VO word anchors (public/audio/vo-words.json). Mastered quiet (TARGET_LUFS).
"""

import math
import random

from sfx.synth import SR, bandnoise, blip, chime, click, envelope, impact, pad, pop, riser, scratch, whoosh

TARGET_LUFS = -28.5

C4, E4, G4, A4, C5, E5, G5 = 261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99
CHORDS = [(130.81, 196.0, 261.63), (110.0, 164.81, 220.0), (87.31, 130.81, 174.61), (130.81, 196.0, 261.63)]


def steps(dur, rate=2.8):
    """Running footsteps on a cinder track: short low thuds."""
    n = int(dur * SR)
    out = [0.0] * n
    step = int(SR / rate)
    for s in range(0, n - 2400, step):
        hit = bandnoise(2400, lambda k: 220, q=0.7)
        for k in range(2400):
            out[s + k] += hit[k] * math.exp(-k / 500) * 1.6
    return out


def clank(f=180.0, dur=1.0):
    """Metal clank: inharmonic partials with fast decay."""
    n = int(dur * SR)
    parts = [(f, 1.0), (f * 2.76, 0.5), (f * 5.4, 0.25)]
    return [sum(a * math.sin(2 * math.pi * p * k / SR) for p, a in parts) * math.exp(-k / (0.18 * SR)) * 0.6 for k in range(n)]


def score(mix, tl):
    dur = tl["duration"]
    # hook: flag rope squeaks up, low bell
    mix.put(1.2, scratch(3.4), 0.05, 0.35)
    mix.put(0.3, chime([C4, G4], dur=2.4), 0.06, -0.2)
    # scene cuts: soft whoosh, alternating sides
    for i, t in enumerate(tl["cuts"]):
        if t < 1 or t > dur - 3.5:
            continue
        mix.put(t - 0.3, whoosh(0.4, 380, 2000, peak=0.7), 0.16, -0.35 if i % 2 == 0 else 0.35)
    # Berlin: runner footsteps, tape snap at the finish
    mix.put(6.0, steps(6.6), 0.10)
    mix.put(12.54, pop(1800, 500, dur=0.18), 0.10)
    mix.put(12.56, impact(1.0), 0.10)
    mix.put(14.28, blip(C5, dur=0.4), 0.06)  # 2:29:19 card
    # colony: globe turns green, sapling grows
    mix.put(19.95, clank(140, 1.4), 0.06, -0.2)
    mix.put(22.54, blip(A4, dur=0.4), 0.06)  # SON KITEI card
    mix.put(25.6, whoosh(3.0, 300, 2400, peak=0.3), 0.05, 0.2)
    mix.put(28.36, chime([E5], dur=1.0), 0.06, 0.2)
    # newspaper: scratch out the flag, stamp shut
    mix.put(33.0, scratch(1.3), 0.08, 0.2)
    mix.put(34.59, impact(1.2), 0.20)
    mix.put(34.59, clank(90, 1.2), 0.10)
    # four golds: one chime per medal, pitch rising
    for t, f in ((38.0, C5), (41.16, E5), (41.5, G5), (41.85, C5 * 2)):
        mix.put(t + 0.3, chime([f], dur=1.0), 0.07)
    mix.put(44.08, clank(110, 1.6), 0.08, 0.35)  # freight lift
    mix.put(46.4, whoosh(2.4, 900, 300, peak=0.4), 0.05, 0.3)  # telegram falls
    mix.put(48.85, pop(600, 300, dur=0.12), 0.05, 0.3)
    # 1968: podium, badge lights, empty chair spotlight
    mix.put(49.94, blip(C5, dur=0.4), 0.06)
    mix.put(55.62, chime([G5, C5 * 2], dur=1.4), 0.07, -0.2)
    mix.put(59.4, click(900, 0.06), 0.10, 0.35)
    mix.put(59.45, impact(1.2), 0.08, 0.35)
    # late recognition: star, torch, crowd swell, gavel
    mix.put(68.34, chime([E5, G5], dur=1.2), 0.06, -0.3)
    mix.put(71.13, whoosh(0.9, 200, 1400, peak=0.6), 0.12)
    crowd = bandnoise(int(2.4 * SR), lambda k: 1400, q=0.3)
    mix.put(74.4, [crowd[k] * math.sin(math.pi * k / len(crowd)) for k in range(len(crowd))], 0.05)
    mix.put(75.95, clank(220, 0.8), 0.12, 0.3)
    mix.put(75.95, impact(0.8), 0.10, 0.3)
    mix.put(78.64, blip(G4, dur=0.4), 0.06)
    # finale: polish shimmer
    mix.put(82.4, riser(1.8, 800, 6000), 0.05)
    mix.put(84.0, chime([C5, E5, G5], dur=1.8), 0.08)
    # brand sting on the outro card
    outro = dur - 3.0
    mix.put(outro, whoosh(0.5, 300, 2600, peak=0.6), 0.16)
    mix.put(outro + 0.2, chime([C4, E4, G4, C5], dur=2.2), 0.14)
    # quiet bed
    quarter = dur / 4
    left, right = pad(dur, [(q * quarter, CHORDS[q]) for q in range(4)],
                      volume=envelope([(0, 0.0), (1.5, 1.0), (dur - 1.5, 1.0), (dur, 0.0)]))
    mix.put_stereo(0, left, right, 0.012)
