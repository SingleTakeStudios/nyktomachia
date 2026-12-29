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

class Song:
    def __init__(s, bpm, bars): s.b = 60 / bpm; s.n = int(bars * 4 * s.b * SR); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2)); s.duck = np.ones(s.n)
    def add(s, beat, x, g=1, pan=0, wet=.15):
        if x.ndim == 1: x = np.stack([x * (1 - max(0, pan)), x * (1 + min(0, pan))], 1)
        i = np.arange(int(beat * s.b * SR), int(beat * s.b * SR) + len(x)) % s.n  # wraps: seamless loop
        s.dry[i] += x * g; s.wet[i] += x * g * wet
    def pump(s, beat, amt=.55): k = int(.26 * SR); i = (int(beat * s.b * SR) + np.arange(k)) % s.n; s.duck[i] = np.minimum(s.duck[i], np.linspace(1 - amt, 1, k))
    def render(s, name, gain=.9, room=1.8):
        ir = rng.standard_normal((int(room * SR), 2)) * np.exp(-np.arange(int(room * SR)) / SR * 3.4 / room * 1.6)[:, None]; ir = filt(ir, 4200) / 26
        w = np.stack([fftconvolve(np.concatenate([s.wet[:, c]] * 2), ir[:, c])[s.n:2 * s.n] for c in (0, 1)], 1)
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
  "horn": lambda: (saw(392, _t(.55)) + saw(494, _t(.55))) * .3 * env(int(.55 * SR), .01, .05, .9, .08), "skid": lambda: filt(noise(1.2), [900, 2600], "band") * (1 + .5 * np.sin(2 * np.pi * 47 * _t(1.2))), "overdrive": lambda: (sweep(70, 900, 1.1, -1.4) * .5 + filt(noise(1.1), 1800) * .3) * env(int(1.1 * SR), .5, .1, 1, .45),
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
SONGS = dict(menu=menu, radio_sunny=sunny, radio_lofi=lofi, combat=combat, dread=dread, finale=finale)
want = sys.argv[1:] or [*SONGS, "sfx"]
for w in want:
    if w in SONGS: SONGS[w]()
    elif w == "sfx":
        for n, f in SFX.items(): x = f(); save("sfx", n, x / np.abs(x).max() * .9, "64k")
    else: x = SFX[w](); save("sfx", w, x / np.abs(x).max() * .9, "64k")
