"""Original score and sound effects, composed and synthesised in code (numpy). No samples.

Usage: python music.py [track-or-sfx-name ...]   (default: everything)
"""
import os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/audio")
rng = np.random.default_rng(7)
def hz(n): return 440 * 2 ** ((n - 69) / 12)
def filt(x, f, kind="low", o=2): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x, axis=0)
def saw(f, t, d=0): return 2 * ((f * (1 + d) * t + rng.random()) % 1) - 1
def env(n, a, d, s, r):
    a, d, r = (max(1, int(v * SR)) for v in (a, d, r)); e = np.full(n, float(s))
    k = min(a, n); e[:k] = np.linspace(0, 1, a)[:k]
    if n > a: m = min(d, n - a); e[a:a + m] = np.linspace(1, s, d)[:m]
    r = min(r, n); e[-r:] *= np.linspace(1, 0, r); return e
_t = lambda dur: np.arange(int(dur * SR)) / SR

# ---- instruments ----
def kick(p=1): t = _t(.32); return np.sin(2 * np.pi * (46 * t + 26 * (1 - np.exp(-t * 32)) / 6)) * np.exp(-t * 11) * p
def snare(): t = _t(.24); return filt(rng.standard_normal(len(t)), 1400, "high") * np.exp(-t * 20) * .42 + np.sin(2 * np.pi * 188 * t) * np.exp(-t * 26) * .4
def clap(): t = _t(.2); return filt(rng.standard_normal(len(t)), [900, 4200], "band") * (np.exp(-t * 26) + .6 * np.exp(-((t - .018) * 160) ** 2)) * .5
def hat(o=0): t = _t(.3 if o else .06); return filt(rng.standard_normal(len(t)), 7500, "high") * np.exp(-t * (13 if o else 62)) * .24
def tom(n): t = _t(.5); return np.sin(2 * np.pi * (hz(n) * t + 6 * (1 - np.exp(-t * 18)))) * np.exp(-t * 7) * .8
def bass(n, d, br=700): t = _t(d); f = hz(n); return filt(saw(f, t) * .6 + np.sign(np.sin(2 * np.pi * f * t)) * .25 + np.sin(np.pi * f * t) * .6, br) * env(len(t), .004, .14, .65, .04) * .55
def pad(ns, d, br=1300):
    t = _t(d); x = np.zeros((len(t), 2))
    for n in ns:
        for i, dt in enumerate((-.0042, -.0013, .0017, .004)): x[:, i % 2] += saw(hz(n), t, dt)
    return filt(x, br) * env(len(t), .5, .4, .8, .6)[:, None] * .055
def pluck(n, d=.4, br=3200): t = _t(d); f = hz(n); return filt(saw(f, t) + saw(f, t, .005), br) * np.exp(-t * 8) * .2
def keys(n, d=.9): t = _t(d); f = hz(n); return np.sin(2 * np.pi * f * t + 1.5 * np.exp(-t * 7) * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 3.2) * env(len(t), .003, .1, 1, .05) * .26
def lead(n, d): t = _t(d); f = hz(n) * (1 + .004 * np.sin(2 * np.pi * 5.4 * t) * np.clip(t * 4 - .6, 0, 1)); p = 2 * np.pi * np.cumsum(f) / SR; return filt(np.sign(np.sin(p)) * .4 + np.sin(p) * .7, 2900) * env(len(t), .012, .1, .75, .09) * .24
def guitar(n, d=.5):
    L = int(SR / hz(n)); b = rng.uniform(-1, 1, L); N = int(d * SR); o = np.empty(N)
    for i in range(0, N, L): k = min(L, N - i); o[i:i + k] = b[:k]; b = .497 * (b + np.roll(b, 1))
    return o * env(N, .002, .1, 1, .05) * .42

# ---- orchestra ----
def drift(n, d, depth=.0045, rate=5.2, late=.35): t = _t(d); r = rate * rng.uniform(.92, 1.08); return 2 * np.pi * np.cumsum(hz(n) * (1 + depth * np.sin(2 * np.pi * r * t + rng.random() * 6) * np.clip((t - late) * 2.5, 0, 1))) / SR
def harmonics(p, amps): return sum(a * np.sin(p * (k + 1)) for k, a in enumerate(amps) if a)
def strings(n, d, br=2600, attack=.28, g=1.):  # nine players, spread over the stage
    x = np.zeros((int(d * SR), 2)); N = len(x)
    for i in range(9):
        p = drift(n + rng.normal(0, .045), d, .005, 5.4); w = 2 * ((p / (2 * np.pi) + rng.random()) % 1) - 1; pan = (i - 4) / 6; x[:, 0] += w * (1 - pan) / 2; x[:, 1] += w * (1 + pan) / 2
    x = filt(filt(x, br), max(60, hz(n) * .7), "high", 1); return x * (env(N, attack, .3, .85, min(.7, d * .35)) * (1 + .08 * np.sin(2 * np.pi * .3 * _t(d))))[:, None] * .085 * g
def cello(n, d, g=1.):  # one player, close
    p = drift(n, d, .0055, 5.1, .25); f = hz(n); x = harmonics(p, [1 / (k + 1) * (1.5 if 380 < f * (k + 1) < 900 else .5 if f * (k + 1) > 2600 else 1) for k in range(16)]); return (x + filt(noise(d), [1800, 4200], "band") * .02) * env(len(p), .11, .2, .86, min(.4, d * .3)) * .3 * g
def piano(n, d=3., v=1.):
    t = _t(d); f = hz(n); x = np.zeros(len(t))
    for k in range(1, 13):
        fk = f * k * np.sqrt(1 + .00035 * k * k)
        if fk > 9000: break
        x += np.sin(2 * np.pi * fk * t + rng.random() * 6) * np.exp(-t * (.75 + .42 * k * (f / 260) ** .5)) * v ** (k * .35) / k ** 1.25
    return (x + filt(noise(d), 900) * np.exp(-t * 60) * .25) * env(len(t), .003, .05, 1, .15) * .3 * v
def choir(n, d, g=1.):  # "ah", eight voices
    x = np.zeros((int(d * SR), 2))
    for i in range(8):
        p = drift(n + rng.normal(0, .07), d, .007, 5.6, .2); w = harmonics(p, [1 / (k + 1) ** 1.1 for k in range(18)]); x[:, i % 2] += w
    x = filt(x, [560, 900], "band", 1) * 1.3 + filt(x, [980, 1350], "band", 1) * .8 + filt(x, [2500, 3100], "band", 1) * .35 + filt(x, 350) * .3; return x * env(len(x), .3, .3, .9, min(.8, d * .35))[:, None] * .1 * g
def brass(n, d, g=1.):  # opens as it is blown
    p = drift(n, d, .003, 4.8, .3); t = _t(d); b = np.minimum(1, t / .07) * (.55 + .45 * np.exp(-t * 2.2)); x = sum(np.sin(p * (k + 1) + rng.random()) / (k + 1) ** .8 * b ** (1 + k * .32) for k in range(14)); return np.tanh(x * .5) * env(len(p), .03, .15, .85, .12) * .36 * g
def taiko(v=1.): t = _t(1.1); return np.tanh((sweep(118, 47, 1.1, 20) * np.exp(-t * 5.2) * 1.5 + filt(noise(1.1), 520) * np.exp(-t * 17) * 2.2 + filt(noise(1.1), [1500, 3500], "band") * np.exp(-t * 85) * .5) * v)
def stick(): t = _t(.09); return (np.sin(2 * np.pi * 1180 * t) + .6 * np.sin(2 * np.pi * 1730 * t)) * np.exp(-t * 75) * .4 + filt(noise(.09), 3500, "high") * np.exp(-t * 95) * .4
def crash_cymbal(): t = _t(2.6); return filt(noise(2.6), 3800, "high") * np.exp(-t * 1.9) * np.minimum(1, t * 90) * .34
def riser(d): t = _t(d) / d; return (filt(noise(d), [500, 5200], "band") * t ** 2.6 * .5 + sweep(90, 620, d, -.9) * t ** 3 * .16)
def darbuka(deep):
    t = _t(.4); return (np.sin(2 * np.pi * (92 * t + 3.2 * (1 - np.exp(-t * 26)))) * np.exp(-t * 11) * .95 if deep else filt(noise(.4), [1700, 6200], "band") * np.exp(-t * 34) * .75 + np.sin(2 * np.pi * 395 * t) * np.exp(-t * 38) * .28)
def bouzouki(n, d=.6, v=1.): a = guitar(n, d); b = guitar(n + .07, d); o = guitar(n + 12, d) * .35 if n < 62 else 0; x = a + np.roll(b, 190) * .8 + o; return (filt(x, 850, "high", 1) * .75 + x * .35) * v
def tremolo(n, d, v=1.): return mix([(k * .083 + rng.normal(0, .004) * (k > 0), bouzouki(n, .3, v * rng.uniform(.6, .85))) for k in range(max(1, int(d / .083)))], d + .25)

class Song:
    def __init__(s, bpm, bars): s.b = 60 / bpm; s.n = int(bars * 4 * s.b * SR); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2)); s.duck = np.ones(s.n)
    def add(s, beat, x, g=1, pan=0, wet=.15):
        if x.ndim == 1: x = np.stack([x * (1 - max(0, pan)), x * (1 + min(0, pan))], 1)
        i = np.arange(int(beat * s.b * SR), int(beat * s.b * SR) + len(x)) % s.n  # wraps: seamless loop
        s.dry[i] += x * g; s.wet[i] += x * g * wet
    def pump(s, beat, amt=.55): k = int(.26 * SR); i = (int(beat * s.b * SR) + np.arange(k)) % s.n; s.duck[i] = np.minimum(s.duck[i], np.linspace(1 - amt, 1, k))
    def render(s, name, gain=.9, room=1.8, level=None):  # `level`: loudness as RMS; the peaks are then rounded off, not the whole mix
        ir = rng.standard_normal((int(room * SR), 2)) * np.exp(-np.arange(int(room * SR)) / SR * 3.4 / room * 1.6)[:, None]; ir = filt(ir, 4200) / 26
        w = np.stack([fftconvolve(np.concatenate([s.wet[:, c]] * 2), ir[:, c])[s.n:2 * s.n] for c in (0, 1)], 1)
        if level:
            x = s.dry + w; x = filt(np.concatenate([x[-SR:], x]), 34, "high")[SR:]; x *= level / np.sqrt((x ** 2).mean()); over = np.abs(x) > .6; x[over] = (np.sign(x) * (.6 + .36 * np.tanh((np.abs(x) - .6) / .36)))[over]; save("music", name, x, "128k"); return
        x = np.tanh((s.dry + w) * 1.15); save("music", name, x / np.abs(x).max() * gain, "112k")

def save(kind, name, x, br="96k"):
    os.makedirs(f"{ROOT}/{kind}", exist_ok=True); w = f"{ROOT}/{kind}/{name}.wav"; sf.write(w, x, SR)
    # AAC/MP3 add padding; the game loops with explicit loop points derived from `n`.
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-b:a", br, w[:-3] + "mp3"], check=True); os.remove(w); print(kind, name, round(len(x) / SR, 2), "s", flush=True)

# ---- songs ----
def menu():  # wistful synthwave, D minor
    s = Song(92, 16); ch = [(50, 57, 62, 65), (46, 58, 62, 65), (53, 57, 60, 65), (48, 55, 60, 64)] * 2
    mel = [(0, 69, 1.5), (1.5, 72, .5), (2, 74, 2), (4.5, 77, 1), (5.5, 76, .5), (6, 72, 2), (8, 69, 1), (9, 72, 1), (10, 77, 1.5), (12, 76, 1), (13, 74, 1), (14, 72, 2)]
    for i, c in enumerate(ch):
        b = i * 8; duck = pad(c, s.b * 8.4, 900 + 160 * i); s.add(b, duck, 1.25, wet=.5)
        for k in range(16): s.add(b + k * .5, pluck(c[(k * 3) % 4] + 12 + (12 if k % 8 == 5 else 0), .5, 1500 + 200 * i), .75, .6 * np.sin(k), .5)
        for k in range(8): s.add(b + k, bass(c[0] - 12, s.b * .48), .75)
        for k in range(8):
            if i >= 2: s.add(b + k, kick(), .85, wet=.02)
            if i >= 2 and k % 2: s.add(b + k, snare(), .6, wet=.5)
            if i >= 1: s.add(b + k + .5, hat(), .7)
    for rep in (16, 32, 48):
        for b, n, d in mel: s.add(rep + b, lead(n, d * s.b), .85, wet=.7)
    s.render("menu")
def sunny():  # island funk, A major-ish
    s = Song(108, 16); ch = [(57, 61, 64, 68), (54, 57, 61, 64), (50, 57, 61, 66), (52, 56, 62, 64)] * 4
    for i, c in enumerate(ch):
        b = i * 4
        for k in (0, .75, 1.5, 2.5, 3.25): s.add(b + k, bass(c[0] - 24 + (12 if k in (.75, 3.25) else 0), .22, 900), 1)
        for k in (.5, 1.5, 2.5, 3.5, 3.75): [s.add(b + k + j * .012, guitar(n + 12, .22), .55, .35, .25) for j, n in enumerate(c)]
        for k in (0, 1.75, 2.5): s.add(b + k, kick(), .85, wet=.02)
        for k in (1, 3): s.add(b + k, clap(), .8, wet=.3)
        for k in range(8): s.add(b + k * .5 + (.06 if k % 2 else 0), hat(k == 7), .6, -.3)
        [s.add(b, keys(n, 1.4), .5, -.4, .4) for n in c]
    mel = [(0, 76, .5), (.5, 78, .5), (1, 81, 1), (2.5, 80, .5), (3, 78, 1), (4.5, 76, .5), (5, 73, 1.5), (8, 74, .5), (8.5, 76, .5), (9, 78, 1), (10.5, 81, .5), (11, 83, 1), (12, 80, 1.5), (14, 76, 1.5)]
    for rep in (16, 48): [s.add(rep + b, tom(n - 12) * .4 + 0, .5, .2, .5) or s.add(rep + b, keys(n, .7), 1.1, .2, .5) for b, n, d in mel]
    s.render("radio_sunny")
def lofi():  # late drive, slow
    s = Song(78, 12); ch = [(53, 60, 64, 69), (52, 59, 62, 67), (50, 57, 60, 65), (48, 55, 59, 64)] * 3
    for i, c in enumerate(ch):
        b = i * 4; [s.add(b + j * .03, keys(n + 12, 2.6), .7, .5 * np.sin(n), .5) for j, n in enumerate(c)]; [s.add(b + 2.5, keys(n + 12, 1.2), .4, .3, .5) for n in c[1:]]
        for k, o in ((0, 0), (1.5, 0), (2.75, 7)): s.add(b + k, bass(c[0] - 24 + (12 if c[0] < 50 else 0) + o, .5, 420), .95)
        for k in (0, 2.25): s.add(b + k, kick(), .8)
        for k in (1, 3): s.add(b + k, filt(snare(), 3600), .8, wet=.3)
        for k in range(8): s.add(b + k * .5 + (.09 if k % 2 else 0), hat(), .5)
        for k, n in ((.5, 3), (1.75, 2), (3.5, 1)):
            if i % 3: s.add(b + k, pluck(c[n] + 24, .6, 2200), .5, -.4, .8)
    s.render("radio_lofi")
def combat():  # driving, E minor
    s = Song(138, 16); roots = [40, 40, 43, 38] * 4
    for i, r in enumerate(roots):
        b = i * 4
        for k in range(16): s.add(b + k * .25, bass(r - (0 if k % 4 else 12) + (12 if k in (6, 14) else 0), .1, 500 + 900 * (i % 4 + 1) / 4), .9, wet=.04)
        for k in range(4): s.add(b + k, kick(), 1, wet=.02); s.add(b + k + .5, hat(k == 3), .8, .2)
        for k in (1, 3): s.add(b + k, snare(), .9, wet=.3)
        if i % 4 == 3: [s.add(b + 2 + k * .25, tom(50 - k * 2), .8, .1 * k - .4, .3) for k in range(8)]
        s.add(b, pad((r + 12, r + 19, r + 24, r + 27), s.b * 4.1, 1600 + 90 * i), 1.1, wet=.4)
    for rep in (16, 48):
        for b, n, d in ((0, 76, .75), (.75, 79, .75), (1.5, 83, .5), (2, 81, 2), (4, 79, .75), (4.75, 78, .75), (5.5, 74, .5), (6, 76, 2), (8, 76, .75), (8.75, 79, .75), (9.5, 86, .5), (10, 83, 2), (12, 81, 1), (13, 79, 1), (14, 78, 2)): s.add(rep + b, lead(n, d * s.b), 1, wet=.5)
    s.render("combat", .95, 1.2)
def dread():  # occupied island ambience
    s = Song(60, 16)
    for i, c in enumerate([(38, 45, 50, 53), (37, 44, 49, 52), (34, 46, 50, 53), (36, 43, 51, 55)]):
        b = i * 16; s.add(b, pad(c, 17, 620), 2.1, wet=.9); s.add(b, bass(c[0] - 12, 15, 160), .9)
        for k in range(4): s.add(b + k * 4 + rng.random(), keys(c[k] + 24, 3), .5, rng.uniform(-.7, .7), 1.2); s.add(b + k * 4, kick(.7), .8, wet=.5); s.add(b + k * 4 + .35, kick(.5), .6, wet=.5)
    s.render("dread", .8, 2.8)
def finale():  # major-key return of the menu theme
    s = Song(120, 16); ch = [(50, 57, 62, 66), (47, 59, 62, 66), (55, 59, 62, 67), (45, 57, 61, 64)] * 4
    for i, c in enumerate(ch):
        b = i * 4; s.add(b, pad(c, s.b * 4.3, 2200), 1.4, wet=.5)
        for k in range(8): s.add(b + k * .5, bass(c[0] - 12, .2, 900), .85); s.add(b + k * .5, pluck(c[k % 4] + 24, .4, 4200), .6, .5 * np.sin(k * 2), .5)
        for k in range(4): s.add(b + k, kick(), 1); s.add(b + k + .5, hat(1), .5)
        for k in (1, 3): s.add(b + k, snare(), .8, wet=.5)
    for rep in (0, 16, 32, 48):
        for b, n, d in ((0, 69, 1.5), (1.5, 73, .5), (2, 74, 2), (4, 78, 1.5), (5.5, 76, .5), (6, 74, 2), (8, 71, 1), (9, 74, 1), (10, 79, 2), (12, 78, 1), (13, 76, 1), (14, 73, 2)): s.add(rep + b, lead(n + (12 if rep == 48 else 0), d * s.b), 1, wet=.7)
    s.render("finale")

# ---- the war, the losses, and Athens ----
HIJAZ = (0, 1, 4, 5, 7, 8, 10)  # the mode of half the songs of the Aegean
def scale(root, k): return root + HIJAZ[k % 7] + 12 * (k // 7)
def battle():  # full orchestra against the machines, D Hijaz
    s = Song(152, 32); roots = [38, 38, 39, 38, 38, 43, 39, 38]; cell = [0, 0, 4, 0, 5, 4, 1, 0, 0, 4, 0, 7, 5, 4, 1, 1]
    for i in range(32):
        b, r, part = i * 4, roots[i % 8], i // 8
        for k in range(16):  # low strings, sixteenths
            s.add(b + k * .25, strings(scale(r, cell[(k + (i % 2) * 3) % 16]) + (12 if part == 2 and k % 4 == 2 else 0), .16, 1900 + part * 350, .012) * 2.3, 1, 0, .2)
        for k, v in ((0, 1.1), (1.5, .75), (2.5, .9), (3, .6), (3.5, .7)): s.add(b + k, taiko(v), .8, -.15 if k % 1 else .1, .35)
        if part: [s.add(b + k * .5, stick(), .5, .4 * (-1) ** k, .3) for k in range(8)]
        if part in (1, 3): [s.add(b + k, kick(), .75, 0, .02) for k in range(4)]; [s.add(b + k, snare(), .7, 0, .35) for k in (1, 3)]
        if i % 8 == 0: s.add(b, crash_cymbal(), .8, 0, .4)
        if i % 8 == 7: [s.add(b + 2 + k * .25, tom(52 - k * 2), .75, k * .12 - .4, .3) for k in range(8)]; s.add(b, riser(4 * s.b), .7, 0, .2)
        if part != 2: [s.add(b + k, brass(r + o, .3), .75, .25, .4) for k in (0, 1.5) for o in (0, 7, 12)]
        s.add(b, strings(r + 24, 4.1 * s.b, 2200, .1), .9, 0, .5)
    tune = [(0, 62, 1.5), (1.5, 63, .5), (2, 66, 2), (4, 67, 1), (5, 66, .5), (5.5, 63, .5), (6, 62, 2), (8, 69, 1.5), (9.5, 70, .5), (10, 69, 1), (11, 67, 1), (12, 66, 1), (13, 63, 1), (14, 62, 2)]
    for rep in (32, 48, 96, 112): [s.add(rep + b, brass(n, d * s.b * .95) + brass(n - 12, d * s.b * .95) * .7, 1.05, -.2, .5) for b, n, d in tune]
    for rep in (64, 80): [s.add(rep + b, choir(n, d * s.b * 1.05) + choir(n - 5 if n > 66 else n - 12, d * s.b * 1.05) * .6, 2.1, 0, .8) for b, n, d in tune]  # the drums stay, the voices take over
    for rep in (96, 112): [s.add(rep + b, strings(n + 12, d * s.b, 5200, .05), 1.6, .2, .5) for b, n, d in tune]
    s.render("battle", room=1.7, level=.2)
def titan():  # something too big to fight, C minor, slow
    s = Song(84, 16)
    for i in range(16):
        b, r = i * 4, (36, 36, 32, 31)[i % 4]
        for k, v in ((0, 1.35), (.5, .7), (2, 1.2), (3.25, .6), (3.5, .8), (3.75, .95)): s.add(b + k, taiko(v), 1, 0, .5)
        s.add(b, brass(r - 12, 1.7 * s.b) + brass(r, 1.7 * s.b) + brass(r + 7, 1.7 * s.b) * .5, 1.35, 0, .6); s.add(b + 2, brass(r + 1 - 12, 1.2 * s.b) + brass(r + 1, 1.2 * s.b), 1.1, 0, .6)
        s.add(b, bass(r - 12 if r > 33 else r, 3.8 * s.b, 240), 1.1)
        for k in range(16): s.add(b + k * .25, strings(r + (24, 27, 31, 24, 25, 24, 31, 30)[k % 8], .2, 2600, .015) * 2, .7 + .3 * (i % 4) / 3, .3, .3)
        if i >= 4: [s.add(b, choir(r + o, 4.2 * s.b), 1.7, 0, .9) for o in (24, 27, 31)]
        if i >= 8: s.add(b, choir((72, 75, 68, 67)[i % 4], 2 * s.b) , 2.4, .2, 1); s.add(b + 2, choir((74, 72, 67, 66)[i % 4], 2.1 * s.b), 2.4, .2, 1)
        if i % 4 == 3: s.add(b, riser(4 * s.b), .8); s.add(b + 4, crash_cymbal(), .9, 0, .5)
    s.render("titan", room=2.6, level=.21)
def farewell():  # piano and one cello, for the losses
    s = Song(62, 16); ch = [(38, 57, 62, 65), (46, 58, 62, 65), (43, 58, 62, 67), (45, 57, 61, 64), (41, 57, 60, 65), (36, 55, 60, 64), (43, 55, 58, 62), (45, 57, 61, 67)] * 2
    for i, c in enumerate(ch):
        b = i * 4; s.add(b, piano(c[0], 5, .6), .9, -.2, .5); late = lambda: rng.uniform(0, .025)
        for k, j in enumerate((1, 2, 3, 2, 1, 2, 3, 2)): s.add(b + k * .5 + late(), piano(c[j], 3.2, rng.uniform(.36, .48)), .8, .15 * j - .3, .55)
        if i >= 4: [s.add(b, strings(n, 4.4 * s.b, 1500, .8), .75 if i < 8 else 1.05, 0, .8) for n in (c[0] + 12, c[1], c[3])]
    tune = [(0, 69, 2.5), (2.5, 67, .5), (3, 65, 1), (4, 62, 3), (7, 65, 1), (8, 67, 2), (10, 70, 1.5), (11.5, 69, .5), (12, 69, 3.5), (16, 72, 2.5), (18.5, 70, .5), (19, 69, 1), (20, 67, 2), (22, 64, 2), (24, 65, 1.5), (25.5, 67, .5), (26, 62, 2), (28, 64, 1), (29, 61, 2.6)]
    for b, n, d in tune: s.add(b + rng.uniform(0, .03), piano(n + 12, 3.4, .62), .85, .2, .6); s.add(32 + b, cello(n - 12 if n > 71 else n, d * s.b * 1.04), .95, -.1, .7)
    s.render("farewell", room=3.2, level=.11)
def stealth():  # do not wake them
    s = Song(96, 16); r = 40
    for i in range(16):
        b = i * 4; [s.add(b + k * .5, bass(r + (0, 0, 12, 0, 1, 0, 7, 6)[k], .11, 320 + 140 * np.sin(i * .8)), .7, 0, .15) for k in range(8)]
        s.add(b, kick(.6), .8, 0, .3); s.add(b + .4, kick(.4), .6, 0, .3); [s.add(b + k, stick(), .2 + .1 * (k == 3.5), .6 * np.sin(k * 5), .9) for k in (1, 2.75, 3.5)]
        if i % 2 == 0: s.add(b, strings((64, 65, 63, 64)[i // 2 % 4], 8.4 * s.b, 3400, 2.2) + strings((76, 77, 76, 75)[i // 2 % 4], 8.4 * s.b, 4200, 2.8) * .5, .75, 0, .9)
        if i % 4 == 2: s.add(b + 1, bouzouki(64, 1.6, .6), .6, -.4, 1.1); s.add(b + 1.5, bouzouki(65, 2, .6), .6, -.4, 1.1)
        if i % 8 == 7: s.add(b, choir(52, 4 * s.b) + choir(53, 4 * s.b), 1.3, 0, 1)
    s.render("stealth", room=2.6, level=.1)
NINE = ((0, 1), (1, 0), (1.5, 0), (2, 1), (3, 0), (4, 1), (5, 0), (5.5, 0), (6, 1), (7, 0), (8, 0))  # zeibekiko: nine heavy steps
ZTUNE = [(0, 7, 1.5), (1.5, 8, .5), (2, 7, 1), (3, 5, .5), (3.5, 4, .5), (4, 5, 2), (6, 4, .5), (6.5, 2, .5), (7, 1, .5), (7.5, 2, .5), (8, 0, 1), (9, 4, 1.5), (10.5, 5, .5), (11, 4, 1), (12, 2, .5), (12.5, 1, .5), (13, 2, 2), (15, 1, .5), (15.5, 2, .5), (16, 0, 2),
         (18, 9, 1), (19, 8, .5), (19.5, 7, .5), (20, 8, 1.5), (21.5, 7, .5), (22, 5, 2), (24, 7, .5), (24.5, 5, .5), (25, 4, .5), (25.5, 2, .5), (26, 4, 1), (27, 5, 1), (28, 4, .5), (28.5, 2, .5), (29, 1, 1), (30, 2, .5), (30.5, 1, .5), (31, 0, 5)]
def zeibekiko(s, bars, root, drums, low):
    for i in range(bars):
        b = i * 9; r = (0, 0, 3, 0, 0, 1, 1, 0)[i % 8]; rt = scale(root, r) - 12
        if drums: [s.add(b + k, darbuka(d), .8, .1 if d else -.25, .25) for k, d in NINE]
        for k in (0, 2, 4, 6): s.add(b + k, low(rt - 12), .9, 0, .15)
        for k in (1, 3, 5, 7, 8): [s.add(b + k + j * .014, guitar(rt + o, .5), .5, .35, .3) for j, o in enumerate((0, 4 if r in (0, 1) else 3, 7, 12))]
def athens():  # Episode 2: a zeibekiko under a black sky
    s = Song(66, 18); zeibekiko(s, 8, 62, True, lambda n: bass(n, .8, 380))
    for i in range(4): [s.add(i * 18, strings(n, 18.4 * s.b, 1500, 1.8), 1.0, 0, .8) for n in (38, 50, 57, (66, 67, 63, 66)[i])]; s.add(i * 18, taiko(.8), .8, 0, .7)
    for b, k, d in ZTUNE: s.add(b, tremolo(scale(62, k), d * s.b) if d >= 1.5 else bouzouki(scale(62, k), d * s.b + .5), 1.1, -.15, .6); s.add(36 + b, tremolo(scale(62, k), d * s.b) if d >= 1.5 else bouzouki(scale(62, k), d * s.b + .5), .8, -.2, .6); s.add(36 + b, choir(scale(62, k) - 12, d * s.b * 1.05), 1.6, .1, .9)
    s.render("athens", room=2.6, level=.15)
def rebetiko():  # a taverna on the van's radio
    s = Song(84, 18); zeibekiko(s, 8, 62, True, lambda n: guitar(n + 12, .8) * 1.4)
    for rep in (0, 36):
        for b, k, d in ZTUNE: s.add(rep + b, tremolo(scale(62, k), d * s.b) if d >= 2 else bouzouki(scale(62, k), d * s.b + .4), 1.2, -.2, .25); rep and s.add(rep + b, bouzouki(scale(62, k + 2), d * s.b + .3, .7), .8, .3, .25)
        for b in (8.5, 17.5, 26.5, 35.5): [s.add(rep + b - .5 + j * .125, bouzouki(scale(74, 4 - j), .3, .6), .7, .1, .3) for j in range(4)]
    s.render("radio_rebetiko", room=.9, level=.14)

def carnival():  # Xanthi: a brass band on the roof of a van, G with a Hijaz corner
    s = Song(120, 16); roots = [43, 43, 38, 43, 48, 43, 38, 43, 43, 43, 44, 43, 48, 44, 38, 43]; third = {43: 4, 38: 4, 48: 4, 44: 4}
    A = [(0, 67, .5), (.5, 71, .5), (1, 74, .5), (1.5, 71, .5), (2, 74, 1), (3, 76, .5), (3.5, 74, .5), (4, 71, .5), (4.5, 74, .5), (5, 71, .5), (5.5, 67, .5), (6, 71, 1.5), (8, 69, .5), (8.5, 72, .5), (9, 74, .5), (9.5, 72, .5), (10, 69, .5), (10.5, 66, .5), (11, 69, 1), (12, 67, .5), (12.5, 71, .5), (13, 74, .5), (13.5, 79, .5), (14, 74, 1.5)]
    B = [(0, 74, .75), (.75, 76, .25), (1, 74, .5), (1.5, 71, .5), (2, 68, 1), (3, 71, 1), (4, 72, .25), (4.25, 74, .25), (4.5, 72, .5), (5, 71, .5), (5.5, 68, .5), (6, 67, 1.5), (8, 76, .5), (8.5, 79, .5), (9, 76, .5), (9.5, 72, .5), (10, 75, .5), (10.5, 72, .5), (11, 68, 1), (12, 66, .5), (12.5, 69, .5), (13, 72, .5), (13.5, 74, .5), (14, 67, 1.5)]
    for i, r in enumerate(roots):
        b = i * 4
        for k in range(4): s.add(b + k, brass(r - 12 + (7 if k % 2 else 0), .3, 1.5), 1.25, -.1, .15); [s.add(b + k + .5, brass(r + 12 + n, .14), .42, .45, .25) for n in (0, third[r], 7)]
        for k, deep in ((0, 1), (.75, 0), (1, 0), (1.5, 1), (2, 1), (2.75, 0), (3, 0), (3.5, 0)): s.add(b + k, darbuka(deep), .7, .3 * (-1) ** int(k * 4), .2)
        for k in (0, 2): s.add(b + k, kick(), .85, 0, .05)
        for k in (1, 3): s.add(b + k, snare(), .5, .1, .25)
        if i % 4 == 3: [s.add(b + 3 + j * .125, snare(), .22 + j * .04, .1, .25) for j in range(8)]
        if i % 8 == 0: s.add(b, crash_cymbal(), .7, 0, .3)
    for at, tune in ((0, A), (16, A), (32, B), (48, A)):
        for b, n, d in tune:
            s.add(at + b, brass(n, d * s.b * .9), 1.15, -.25, .3)
            if at: s.add(at + b + .015, brass(n + (3 if n % 12 in (4, 6, 9, 11) else 4) if at == 48 else n - 12, d * s.b * .9), .75, .3, .3)
    s.render("carnival", room=1.0, level=.15)

# ---- effects ----
def noise(d): return rng.standard_normal(int(d * SR))
def mix(parts, dur):
    o = np.zeros(int(dur * SR))
    for at, x in parts: i = int(at * SR); x = x[:len(o) - i]; o[i:i + len(x)] += x
    return o
def sweep(f0, f1, d, k=6): t = _t(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * k)) / SR)
def shot(d, low, dec, body): t = _t(d); return np.tanh((filt(noise(d), low) * np.exp(-t * dec) * 2.4 + filt(noise(d), 2600, "high") * np.exp(-t * dec * 3) * 1.1 + sweep(body, 48, d, 34) * np.exp(-t * 15) * 1.3) * 1.5)
def click(d, f, g): return filt(noise(d), f, "high") * np.exp(-_t(d) * 90) * g + filt(noise(d), [f * .4, f], "band") * np.exp(-_t(d) * 60) * g
SFX = {
  "pistol": lambda: shot(.4, 3800, 20, 320), "rifle": lambda: shot(.32, 5200, 24, 260), "shotgun": lambda: shot(.6, 2800, 11, 240), "launcher": lambda: sweep(420, 90, .5, 12) * np.exp(-_t(.5) * 9) + filt(noise(.5), 900) * np.exp(-_t(.5) * 9),
  "arc": lambda: np.tanh((sweep(2400, 300, .4, 9) * np.sign(np.sin(2 * np.pi * 90 * _t(.4))) + filt(noise(.4), 3000, "high") * .4) * np.exp(-_t(.4) * 9) * 1.6),
  "plasma": lambda: (sweep(1500, 180, .45, 8) + .5 * sweep(2300, 240, .45, 10)) * np.exp(-_t(.45) * 7),
  "explosion": lambda: np.tanh((filt(noise(2.2), 420, "low", 3) * np.exp(-_t(2.2) * 2.4) * 5 + filt(noise(2.2), 2600) * np.exp(-_t(2.2) * 7) * 1.6 + sweep(130, 26, 2.2, 5) * np.exp(-_t(2.2) * 2.6) * 1.5) * 1.1),
  "reload": lambda: mix([(o, filt(noise(.05), 2400, "high") * np.exp(-_t(.05) * 90) * g) for o, g in ((0, .8), (.25, .5), (.52, 1))], .62),
  # reloads: a scrape and a click, a heavy click, metal back and forth, a shell pushed in, a pump, a charge
  "mag_out": lambda: mix([(0, click(.05, 2600, .6)), (.03, filt(noise(.12), [1200, 3800], "band") * np.sin(np.pi * _t(.12) / .12) * .5)], .2), "mag_in": lambda: mix([(0, filt(noise(.05), [900, 3000], "band") * .4), (.045, click(.09, 1500, 1.2)), (.045, sweep(240, 110, .08, 30) * np.exp(-_t(.08) * 40))], .2),
  "bolt": lambda: mix([(0, click(.05, 2900, .7)), (.09, click(.1, 1900, 1.2)), (.09, np.sin(2 * np.pi * 2350 * _t(.1)) * np.exp(-_t(.1) * 45) * .3)], .24), "shell": lambda: mix([(0, filt(noise(.05), [1500, 4200], "band") * .5), (.05, click(.07, 2100, 1))], .16),
  "pump": lambda: mix([(0, filt(noise(.08), [700, 2600], "band") * .8), (.07, click(.08, 1400, 1.1)), (.17, filt(noise(.07), [900, 3000], "band") * .8), (.23, click(.1, 1200, 1.4))], .36), "cell": lambda: mix([(0, click(.07, 1600, 1)), (.04, sweep(300, 1500, .4, -2.2) * env(int(.4 * SR), .03, .1, .7, .25) * .35)], .46),
  "hit": lambda: (filt(noise(.12), 1800) * 1.2 + sweep(900, 300, .12, 30)) * np.exp(-_t(.12) * 38), "hurt": lambda: (filt(noise(.3), 700) * 2 + sweep(190, 70, .3, 14)) * np.exp(-_t(.3) * 13),
  "alien_die": lambda: (sweep(820, 70, .8, 5) * np.sin(2 * np.pi * 27 * _t(.8)) + filt(noise(.8), 1300) * .5) * np.exp(-_t(.8) * 4.5), "alien_call": lambda: sweep(260, 520, .7, -1.2) * (.6 + .4 * np.sin(2 * np.pi * 31 * _t(.7))) * env(int(.7 * SR), .06, .1, .8, .25),
  "crash": lambda: np.tanh((filt(noise(.8), 1500) * np.exp(-_t(.8) * 10) * 3 + sum(np.sin(2 * np.pi * f * _t(.8)) * np.exp(-_t(.8) * d) for f, d in ((523, 9), (811, 12), (1370, 16))) * .35) * 1.2),
  "pickup": lambda: np.concatenate([keys(n, .09) for n in (76, 81)] + [keys(88, .4)]) * 3, "cash": lambda: np.concatenate([keys(95, .07), keys(100, .5)]) * 3, "deliver": lambda: np.concatenate([keys(n, .11) for n in (69, 73, 76)] + [keys(81, .8)]) * 3,
  "mission": lambda: mix([(i * .14, lead(n, 1.6 - i * .14)) for i, n in enumerate((62, 66, 69, 74, 78))], 1.6) * 1.6, "fail": lambda: mix([(i * .25, lead(n, 1.4 - i * .25)) for i, n in enumerate((62, 58, 50))], 1.4) * 1.8,
  "ui_move": lambda: pluck(84, .09) * 2, "ui_ok": lambda: np.concatenate([pluck(76, .07), pluck(88, .25)]) * 2, "door": lambda: (filt(noise(.25), 600) * 3 + sweep(150, 60, .25, 18)) * np.exp(-_t(.25) * 22),
  "horn": lambda: (saw(392, _t(.55)) + saw(494, _t(.55))) * .3 * env(int(.55 * SR), .01, .05, .9, .08), "skid": lambda: filt(noise(1.2), [900, 2600], "band") * (1 + .5 * np.sin(2 * np.pi * 47 * _t(1.2))), "mite": lambda: sweep(1500, 3100, .22, -5) * np.sign(np.sin(2 * np.pi * 63 * _t(.22))) * env(int(.22 * SR), .01, .05, .7, .1), "charge": lambda: (sweep(180, 1900, 1.5, -1.1) * .5 + sweep(272, 2850, 1.5, -1.1) * .25 + filt(noise(1.5), 2600, "high") * .12) * (_t(1.5) / 1.5) ** 1.4, "lance": lambda: np.tanh((sweep(3400, 120, .9, 7) + .7 * sweep(2100, 70, .9, 5) + filt(noise(.9), 3200) * np.exp(-_t(.9) * 9) * 1.4) * np.exp(-_t(.9) * 4.5) * 1.5), "cloak": lambda: (sweep(240, 900, .8, -1.5) * np.sin(2 * np.pi * 11 * _t(.8)) + filt(noise(.8), [1200, 4000], "band") * .4) * np.sin(np.pi * _t(.8) / .8) ** 2, "ward": lambda: (np.sin(2 * np.pi * 523 * _t(.35)) + .6 * np.sin(2 * np.pi * 787 * _t(.35))) * np.exp(-_t(.35) * 12), "overdrive": lambda: (sweep(70, 900, 1.1, -1.4) * .5 + filt(noise(1.1), 1800) * .3) * env(int(1.1 * SR), .5, .1, 1, .45),
  "mothership": lambda: np.tanh((sweep(74, 55, 5, .8) + sweep(110.5, 82, 5, .8) + .7 * sweep(37, 27, 5, .5)) * env(5 * SR, .7, .3, .9, 2.4) * 1.8 + filt(noise(5), 180) * env(5 * SR, .7, .3, .9, 2.4) * 2), "beam": lambda: (saw(110, _t(2)) * .3 + np.sin(2 * np.pi * 440 * _t(2)) * .3) * (.7 + .3 * np.sin(2 * np.pi * 8 * _t(2))),
  "cannon": lambda: shot(.16, 3000, 34, 180), "lock": lambda: np.sin(2 * np.pi * 1660 * _t(.09)) * env(int(.09 * SR), .004, .01, .9, .02), "missile": lambda: np.tanh((filt(noise(1.6), [300, 2600], "band") * 3 + sweep(300, 90, 1.6, 2) * .4) * env(int(1.6 * SR), .03, .3, .55, .9)),
  "throw": lambda: filt(noise(.22), [500, 2400], "band") * np.sin(np.pi * _t(.22) / .22) ** 2, "splash": lambda: filt(noise(.9), 1800) * np.exp(-_t(.9) * 5), "heartbeat": lambda: mix([(0, kick()), (.22, kick(.7))], .9), "ocean": lambda: filt(noise(8), 700) * (.45 + .35 * np.sin(2 * np.pi * _t(8) / 8)),
}
# ---- footsteps: heel, then sole, on each kind of ground; three takes of each so that no two in a row are the same ----
def thud(f, dec, d=.16): return sweep(f * 1.6, f, d, 40) * np.exp(-_t(d) * dec)
def grit(d, n, lo, hi, dec=0.):  # loose grains
    o = np.zeros(int(d * SR))
    for at in np.sort(rng.random(n)) * d * .8:
        g = filt(noise(.012), [rng.uniform(lo, (lo + hi) / 2), hi], "band") * np.exp(-_t(.012) * rng.uniform(250, 700)) * rng.uniform(.2, 1) * np.exp(-at * dec); i = int(at * SR); g = g[:len(o) - i]; o[i:i + len(g)] += g
    return o
def brush(d, band, peak, wob=0): t = _t(d); w = np.interp(t, np.linspace(0, d, 14), rng.uniform(1 - wob, 1, 14)); return filt(noise(d), band, "band") * np.minimum(1, t / peak) * np.exp(-np.maximum(0, t - peak) * 24) * w
def step_asphalt(v): return mix([(0, thud(92 * v, 42) * .8), (0, filt(noise(.06), [500, 2400 * v], "band") * np.exp(-_t(.06) * 75) * 1.5), (.055, brush(.12, [900, 3600], .02) * .35)], .24)
def step_stone(v): return mix([(0, thud(120 * v, 60) * .6), (0, filt(noise(.05), [1100, 4200 * v], "band") * np.exp(-_t(.05) * 120) * 1.7), (0, np.sin(2 * np.pi * 760 * v * _t(.08)) * np.exp(-_t(.08) * 70) * .35), (.06, filt(noise(.04), [900, 3200], "band") * np.exp(-_t(.04) * 110) * .7)], .22)
def step_grass(v): return mix([(0, thud(70 * v, 45) * .45), (0, brush(.2, [1800, 6500 * v], .035, .75)), (.07, brush(.16, [2600, 8000], .03, .8) * .7)], .3)
def step_dirt(v): return mix([(0, thud(74 * v, 36) * .95), (0, filt(noise(.09), [180, 1100 * v], "band") * np.exp(-_t(.09) * 48) * 1.6), (.03, grit(.15, 12, 1200, 4000) * .9)], .26)
def step_sand(v): return mix([(0, thud(58 * v, 40) * .4), (0, brush(.24, [700, 3400 * v], .06, .3) * 1.2), (.1, brush(.16, [1800, 5600], .03, .4) * .4)], .34)
def step_rock(v): return mix([(0, thud(84 * v, 44) * .6), (0, grit(.2, 34, 900, 5200 * v, 7) * 1.6), (0, filt(noise(.05), [700, 2600], "band") * np.exp(-_t(.05) * 80))], .28)
def step_water(v): return mix([(0, brush(.36, [420, 2600 * v], .04, .5) * 1.3), (.05, grit(.3, 22, 700, 3000) * .5)] + [(rng.uniform(.03, .22), sweep(380 * v, rng.uniform(700, 1300), .06, -9) * np.sin(np.pi * _t(.06) / .06) * .4) for _ in range(5)], .46)
def step_metal(v): return mix([(0, thud(88 * v, 34) * .7), (0, sum(np.sin(2 * np.pi * f * v * _t(.4)) * np.exp(-_t(.4) * d) * a for f, d, a in ((233, 13, .5), (587, 17, .32), (1013, 24, .22), (1719, 34, .14)))), (0, click(.03, 2400, .6)), (.07, click(.03, 1900, .3))], .42)
def step_slime(v): return mix([(0, thud(62 * v, 30) * .7), (.01, filt(noise(.2), [260, 1500 * v], "band") * np.sin(np.pi * _t(.2) / .2) * (.5 + .5 * np.sin(2 * np.pi * 34 * v * _t(.2)))), (.12, sweep(170 * v, 520, .11, -8) * np.sin(np.pi * _t(.11) / .11) * .6)], .32)
for _n in ("asphalt", "stone", "grass", "dirt", "sand", "rock", "water", "metal", "slime"):
    for _i, _v in enumerate((1, .9, 1.1)): SFX[f"step_{_n}{_i + 1}"] = lambda f=globals()[f"step_{_n}"], v=_v: f(v)
SFX["step_gear"] = lambda: mix([(0, grit(.14, 7, 2600, 7000)), (.02, np.sin(2 * np.pi * 3900 * _t(.06)) * np.exp(-_t(.06) * 90) * .12), (0, brush(.14, [600, 2200], .04, .5) * .35)], .2)
SFX["step_heavy"] = lambda: np.tanh(mix([(0, sweep(88, 34, .5, 14) * np.exp(-_t(.5) * 9) * 1.6), (0, filt(noise(.3), 340) * np.exp(-_t(.3) * 16) * 3)], .52))
SFX["land"] = lambda: mix([(0, thud(66, 22, .26) * 1.3), (0, filt(noise(.16), [200, 1400], "band") * np.exp(-_t(.16) * 34) * 1.4), (.03, thud(80, 30) * .7), (.05, brush(.18, [800, 3600], .03, .5) * .5)], .34)
SFX["roll"] = lambda: mix([(0, brush(.3, [400, 2600], .08, .6)), (.12, thud(70, 24, .24)), (.2, brush(.34, [500, 3200], .1, .6) * .8), (.38, thud(82, 34) * .7)], .6)
SONGS = dict(menu=menu, radio_sunny=sunny, radio_lofi=lofi, combat=combat, dread=dread, finale=finale, battle=battle, titan=titan, farewell=farewell, stealth=stealth, athens=athens, radio_rebetiko=rebetiko, carnival=carnival)
for w in (sys.argv[1:] or [*SONGS, "sfx"]) if __name__ == "__main__" else ():  # tools/trailer/three/score.py borrows the instruments
    if w in SONGS: SONGS[w]()
    elif w == "sfx":
        for n, f in SFX.items(): x = f(); save("sfx", n, x / np.abs(x).max() * .9, "64k")
    else: x = SFX[w](); save("sfx", w, x / np.abs(x).max() * .9, "64k")
