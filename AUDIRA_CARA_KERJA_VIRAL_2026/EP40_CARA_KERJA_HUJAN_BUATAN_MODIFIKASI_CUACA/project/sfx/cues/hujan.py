"""EP40 Hujan Buatan cue sheet: propeller, salt hiss, rain, rumble, map-pin dings, brand sting.

Times come from the VO anchors in src/scenes/hujan/cues.ts (word timing of the locked VO). Accent,
don't narrate: every sound sits under the voice; the stem is mastered quiet (TARGET_LUFS).
"""

import math
import random

from sfx.synth import SR, bandnoise, blip, chime, envelope, impact, pad, pop, whoosh

TARGET_LUFS = -28.5

D4, FS4, A4, D5, FS5, A5 = 293.66, 369.99, 440.0, 587.33, 739.99, 880.0
CHORDS = [(146.83, 220.0, 293.66), (196.0, 246.94, 293.66), (220.0, 277.18, 329.63), (146.83, 220.0, 293.66)]


def propeller(dur, rate=38.0):
    """Small-plane drone: low buzz chopped by the blade rate, fading in and out."""
    n = int(dur * SR)
    out, ph = [], 0.0
    for k in range(n):
        tt = k / SR
        ph += 2 * math.pi * 92 / SR
        chop = 0.55 + 0.45 * math.sin(2 * math.pi * rate * tt)
        s = (math.sin(ph) + 0.4 * math.sin(2 * ph) + 0.15 * random.uniform(-1, 1)) * chop
        out.append(s * math.sin(math.pi * k / n) * 0.7)
    return out


def hiss(dur):
    """Salt powder streaming out: bright band noise."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: 6200, q=0.5)
    return [noise[k] * math.sin(math.pi * k / n) for k in range(n)]


def rain(dur, fade=0.8):
    """Rain bed: broad noise with tiny random patters."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: 2600, q=0.25)
    f = int(fade * SR)
    out = []
    for k in range(n):
        env = min(1.0, k / f, (n - k) / f)
        tick = random.uniform(-1, 1) * 0.6 if random.random() < 0.002 else 0.0
        out.append((noise[k] * 0.8 + tick) * env)
    return out


def rumble(dur=2.4):
    """Far thunder: slow low noise swell."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: 90, q=0.6)
    return [noise[k] * math.sin(math.pi * k / n) ** 0.6 * 2.2 for k in range(n)]


def score(mix, tl):
    dur = tl["duration"]
    # hook: plane passes and seeds; the cloud answers with rain
    mix.put(0.0, propeller(4.6), 0.16, -0.3)
    mix.put(0.9, hiss(2.6), 0.06, -0.15)
    mix.put(2.4, rumble(2.4), 0.22)
    mix.put(3.2, rain(5.0), 0.07, 0.1)
    mix.put(4.74, pop(900, 420), 0.06)
    # scene cuts: a soft whoosh, alternating sides
    for i, t in enumerate(tl["cuts"]):
        if t < 1 or t > 89:
            continue
        mix.put(t - 0.3, whoosh(0.4, 400, 2200, peak=0.75), 0.18, -0.35 if i % 2 == 0 else 0.35)
    # lab: nucleus grabs the drops, the big drop falls (plip)
    mix.put(15.22, blip(A4, dur=0.3), 0.06)
    mix.put(17.6, pop(1400, 300, dur=0.2), 0.09)
    # split table: snow tinkle, salt crystals, warm rain
    mix.put(23.5, chime([FS5, A5], dur=1.2), 0.05, -0.3)
    mix.put(29.38, hiss(0.8), 0.05, 0.3)
    mix.put(31.6, rain(2.0, fade=0.5), 0.06, 0.3)
    # second seeding pass, drops clump, rain
    mix.put(32.6, propeller(4.0), 0.14, 0.25)
    mix.put(34.34, hiss(2.2), 0.06, 0.2)
    mix.put(37.24, pop(800, 400), 0.06)
    mix.put(39.0, rain(5.2), 0.07)
    mix.put(41.59, blip(D5, dur=0.4), 0.06)  # 1946 card
    # map pins: one ding per city, pitch rising
    for t, f in ((49.07, D5), (51.63, FS5), (54.69, A5)):
        mix.put(t, chime([f], dur=0.9), 0.08)
    mix.put(49.6, rain(3.4), 0.05, -0.3)
    mix.put(57.62, blip(A4, dur=0.4), 0.06)  # BPPT 1985 card
    # clear sky: plane seeding into nothing, then a cloud rolls in with rain (payoff)
    mix.put(62.2, propeller(4.2), 0.13, -0.25)
    mix.put(63.4, hiss(2.0), 0.05, -0.2)
    mix.put(68.19, rumble(2.4), 0.22)
    mix.put(68.19, impact(1.2), 0.18)
    mix.put(69.0, rain(3.4), 0.07)
    # debate board: NRC card
    mix.put(75.84, blip(D5, dur=0.4), 0.06)
    # finale: last pass, heavy rain, crane up
    mix.put(83.0, propeller(3.8), 0.12, 0.2)
    mix.put(84.4, rumble(2.4), 0.2)
    mix.put(85.0, rain(5.2), 0.08)
    # brand sting on the outro card
    outro = dur - 3.0
    mix.put(outro, whoosh(0.5, 300, 2600, peak=0.6), 0.16)
    mix.put(outro + 0.2, chime([D4, FS4, A4, D5], dur=2.2), 0.14)
    # quiet bed
    quarter = dur / 4
    left, right = pad(dur, [(q * quarter, CHORDS[q]) for q in range(4)],
                      volume=envelope([(0, 0.0), (1.5, 1.0), (dur - 1.5, 1.0), (dur, 0.0)]))
    mix.put_stereo(0, left, right, 0.012)
