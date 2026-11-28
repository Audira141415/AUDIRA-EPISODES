"""EP57 Djokovic GOAT cue sheet: studio foley under the VO (DATAPHYSICAL).

Hook impact + crowd at the 24 punch, Beograd rumble + flash thuds, duopoly riser, Wimbledon crowd "ROGER",
lamp-off ticks, scoreboard tick, stamp impacts, jet pass, 428 counter ticks, crown chimes, medal swell, outro sting.
Times are the locked VO word anchors (public/audio/vo-words.json). Mastered quiet (TARGET_LUFS).
"""

import math

from sfx.synth import SR, bandnoise, blip, chime, click, envelope, impact, pad, pop, riser, whoosh

TARGET_LUFS = -28.5

C4, E4, G4, A4, C5, E5, G5 = 261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 783.99
CHORDS = [(130.81, 196.0, 261.63), (110.0, 164.81, 220.0), (87.31, 130.81, 174.61), (130.81, 196.0, 261.63)]


def crowd(dur, fc=1400):
    """Crowd roar: band noise under a sine swell."""
    n = int(dur * SR)
    c = bandnoise(n, lambda k: fc, q=0.3)
    return [c[k] * math.sin(math.pi * k / n) for k in range(n)]


def rumble(dur):
    """Low distant rumble with slow swell."""
    n = int(dur * SR)
    c = bandnoise(n, lambda k: 70, q=0.6)
    return [c[k] * math.sin(math.pi * k / n) ** 0.5 for k in range(n)]


def score(mix, tl):
    dur = tl["duration"]
    # scene cuts: soft whoosh, alternating sides
    for i, t in enumerate(tl["cuts"]):
        if t < 1 or t > dur - 3.5:
            continue
        mix.put(t - 0.3, whoosh(0.4, 380, 2000, peak=0.7), 0.14, -0.35 if i % 2 == 0 else 0.35)
    # hook: 24 column punches through the acrylic plate, crowd boos the wrong man
    mix.put(0.3, impact(1.2), 0.20)
    mix.put(0.32, pop(2400, 900, dur=0.16), 0.08, 0.2)
    mix.put(0.6, crowd(2.6), 0.06)
    mix.put(7.96, whoosh(0.8, 300, 2200, peak=0.6), 0.12, 0.3)
    mix.put(8.4, blip(A4, dur=0.4), 0.05)  # name plate
    # Beograd: low rumble, flash thuds
    mix.put(14.3, rumble(3.2), 0.10)
    for t in (16.8, 18.0, 19.3, 21.0):
        mix.put(t, impact(0.9), 0.07, -0.25 if int(t) % 2 else 0.25)
    mix.put(17.6, blip(C5, dur=0.4), 0.05)  # 1999 card
    # duopoly: three columns rise, riser to the third
    mix.put(23.0, riser(5.6, 260, 4200), 0.05)
    for t, f in ((24.55, C5), (25.3, E5), (26.4, G5)):
        mix.put(t, blip(f, dur=0.35), 0.05)
    # Wimbledon 2019: crowd "ROGER", lamps out, scoreboard flips
    mix.put(34.15, crowd(2.2, 1100), 0.08, -0.2)
    mix.put(37.0, click(1200, 0.06), 0.10, 0.3)
    mix.put(38.2, click(1100, 0.06), 0.10, -0.3)
    mix.put(40.9, click(1800, 0.05), 0.10)
    mix.put(40.95, chime([G4, C5], dur=1.2), 0.05)
    # cases: stamp, jet, stamp
    mix.put(49.81, impact(1.2), 0.20)
    mix.put(49.81, pop(500, 160, dur=0.14), 0.08)
    mix.put(53.8, whoosh(3.0, 180, 1600, peak=0.5), 0.07, -0.4)
    mix.put(56.17, impact(1.2), 0.20)
    mix.put(56.17, pop(500, 160, dur=0.14), 0.08)
    # data: 428 counter ticks, impact, crown chimes
    t = 58.6
    while t < 61.4:
        mix.put(t, click(2200, 0.03), 0.05)
        t += 0.12
    mix.put(62.55, impact(1.0), 0.14)
    for i, f in enumerate((C5, E5, G5, C5 * 2)):
        mix.put(62.7 + i * 0.22, chime([f], dur=0.9), 0.04)
    mix.put(66.15, blip(E5, dur=0.35), 0.05)
    mix.put(66.8, blip(G5, dur=0.35), 0.05)
    # payoff: swell into the gold medal drop
    mix.put(74.2, riser(2.1, 300, 5200), 0.05)
    mix.put(77.05, impact(0.8), 0.10)
    mix.put(77.1, chime([C5, E5, G5], dur=1.8), 0.08)
    # brand sting on the outro card
    outro = dur - 3.0
    mix.put(outro, impact(0.8), 0.08)
    mix.put(outro, whoosh(0.5, 300, 2600, peak=0.6), 0.14)
    mix.put(outro + 0.2, chime([C4, E4, G4, C5], dur=2.2), 0.12)
    # quiet bed
    quarter = dur / 4
    left, right = pad(dur, [(q * quarter, CHORDS[q]) for q in range(4)],
                      volume=envelope([(0, 0.0), (1.5, 1.0), (dur - 1.5, 1.0), (dur, 0.0)]))
    mix.put_stereo(0, left, right, 0.012)
