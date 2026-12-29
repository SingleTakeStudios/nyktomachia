"""Rebuilds the sound of the trailer from the game's own audio files and the logs written by capture.mjs.
Usage: python mix.py plan.json <clips dir> <new narration dir> out.wav      (NumPy, SciPy)"""
import functools, json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, lfilter, sosfilt
plan = json.load(open(sys.argv[1])); CLIPS, VO, OUT = sys.argv[2:5]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/audio"); SR = 48000; N = int(plan["total"] * SR); at = {c["id"]: c["at"] for c in plan["cuts"]}; rng = np.random.default_rng(3)
@functools.lru_cache(None)
def load(path): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
def put(bus, a, t, g=1.0):
    i = int(t * SR); j = max(0, -i); i = max(0, i); a = a[j:j + N - i]; bus[i:i + len(a)] += a * g
def fade(a, i=0.005, o=0.02):
    a = a.copy(); n, m = min(len(a), int(i * SR)), min(len(a), int(o * SR))
    if n: a[:n] *= np.linspace(0, 1, n)[:, None]
    if m: a[-m:] *= np.linspace(1, 0, m)[:, None]
    return a
def rated(a, r): x = np.arange(0, len(a) - 1, r); return np.stack([np.interp(x, np.arange(len(a)), a[:, c]) for c in (0, 1)], 1)
music, sfx, voice = (np.zeros((N, 2)) for _ in range(3))

LOOPS = {"menu": 41.74, "radio_sunny": 35.56, "radio_lofi": 36.92, "combat": 27.83, "dread": 64, "finale": 32}
def song(name, a, b, g, i=0.01, o=0.05, start=0.0):
    s = load(f"{ROOT}/music/{name}.mp3"); pad = max(0, min(.06, len(s) / SR - LOOPS[name])) / 2; loop = s[int(pad * SR):int((pad + LOOPS[name]) * SR)]; n = int((b - a) * SR); k = int(start * SR)
    put(music, fade(np.tile(loop, (int((n + k) / len(loop)) + 2, 1))[k:k + n], i, o), a, g)
song("menu", 0.4, at["isle"] + .05, .55, 1.5, .5); song("radio_sunny", at["isle"], at["crate_front"], .6, .01, .04)
song("dread", at["crate_front"] + .3, at["chora"], .75, 1.5, .25); song("combat", at["chora"], at["wheel"], .62, .005, .15); song("menu", at["wheel"] + .3, at["breach0"], .4, 1.2, .3, 8)
song("finale", at["breach0"], at["card#3"] + .2, .66, .005, 2.5)

def engine(rows, bike):
    """The game's engine: a saw and a square through a low-pass, driven by revs and load."""
    n = SR // 60; r = np.array([[x[0], x[1], x[3]] if x else [0, -.6, 0] for x in rows], float)
    for c in range(3): r[:, c] = lfilter([.25], [1, -.75], r[:, c], zi=[.75 * r[0, c]])[0]
    up = lambda v: np.repeat(v, n); f = up((62 if bike else 38) + r[:, 0] * (190 if bike else 105)); p = np.cumsum(f) / SR; x = (2 * (p % 1) - 1) + np.sign(np.sin(2 * np.pi * p * .502)); y = np.zeros_like(x); z = np.zeros(2)
    for k in range(len(r)):
        b, a = butter(2, min(.9, (240 + r[k, 0] * 900 + r[k, 1] * 700) / (SR / 2))); y[k * n:k * n + n], z = lfilter(b, a, x[k * n:k * n + n], zi=z)
    y *= up(np.maximum(0, .075 + r[:, 1] * .07)); sk = load(f"{ROOT}/sfx/skid.mp3")[:, 0]; y += np.resize(sk, len(y)) * up(np.clip(r[:, 2], 0, 1) * .3); return np.stack([y, y], 1)
def turbine(rows):
    n = SR // 60; k = lfilter([.12], [1, -.88], np.array([x if x is not None else 0 for x in rows], float), zi=[.88 * (rows[0] or 0)])[0]; x = rng.uniform(-1, 1, (len(k) * n, 2)); y = np.zeros_like(x); z = np.zeros((2, 2))
    for i, v in enumerate(k): b, a = butter(2, (260 + v * v * 1900) / (SR / 2)); y[i * n:i * n + n], z = lfilter(b, a, x[i * n:i * n + n], axis=0, zi=z)
    return y * np.repeat(.16 + k * .3, n)[:, None]
QUIET = {"card", "menu", "earth"}; LEVEL = {"drill": .5, "breach1": 1.2, "boom": 1.1, "wheel": .5, "wheel_beam": .5, "crate": .6, "crate_front": .6, "handover": 1.2}
for c in plan["cuts"]:
    if c["shot"] in QUIET: continue
    log = json.load(open(f"{CLIPS}/{c['shot']}.json")); a, b, t0 = c["from"], c["from"] + c["len"], c["at"]; g = .62 * LEVEL.get(c["shot"], 1)
    for t, name, vol, rate, pan in log["sfx"]:
        long = name in ("mothership", "beam"); start = t
        if not (a <= t < b) and not (long and t < a): continue
        s = rated(load(f"{ROOT}/sfx/{name}.mp3"), rate); s = s[int(max(0, a - t) * SR):]; start = max(t, a); tail = .9 if name in ("explosion", "mothership", "beam") else .35; s = s[:int((b - start + tail) * SR)]
        if not len(s): continue
        th = (pan + 1) * np.pi / 4; put(sfx, fade(s, .003, min(tail, len(s) / SR * .5)) * [np.cos(th) * 1.41, np.sin(th) * 1.41], t0 + start - a, vol * g)
    rows = log["engine"][int(a * 60):int(b * 60)]; e = [r[0] for r in rows]; j = [r[1] for r in rows]
    if any(e): put(sfx, fade(engine(e, any(x and x[2] for x in e)), .04, .06), t0, 1.1 * g)
    if any(x is not None for x in j): put(sfx, fade(turbine(j), .04, .06), t0, .8 * g)

# ---- a few touches of its own, still from the game's effects
E = lambda n, r=1.0: rated(load(f"{ROOT}/sfx/{n}.mp3"), r)
def riser(sec): n = int(sec * SR); x = rng.uniform(-1, 1, (n, 2)); k = np.linspace(0, 1, n)[:, None]; lo = sosfilt(butter(2, 500, fs=SR, output="sos"), x, 0); hi = sosfilt(butter(2, [900, 6000], "band", fs=SR, output="sos"), x, 0); return (lo * (1 - k) + hi * k) * k ** 2.5
sea = load(f"{ROOT}/sfx/ocean.mp3"); put(sfx, fade(np.tile(sea, (6, 1))[:int(3.6 * SR)], .8, 1.2), 0, .35); put(sfx, fade(np.tile(sea, (20, 1))[:22 * SR], 1.5, 2.5), at["menu"], .16)
put(sfx, fade(riser(1.4), 0, .01), at["isle"] - 1.4, .22); put(sfx, fade(riser(2.2), 0, .01), at["chora"] - 2.2, .3); put(sfx, fade(riser(2), 0, .01), at["menu"] - 2, .35)
for k in ("danae", "nikos"): put(sfx, E("door"), at[k], .45)
for k, g in (("card#2", .8), ("chora", .6), ("breach1", .9), ("menu", 1.15)): put(sfx, fade(E("explosion", .45), .002, 1.2), at[k], g)
put(sfx, fade(E("mothership"), .5, 1.5), at["arr1"], .8); put(sfx, fade(E("overdrive"), .002, .2), at["over"] + .2, .6)

ROOM = {"v_couriers": "v_couriers.0", "v_nosender": "v_nosender.3", "v_sun": "v_sun.3", "v_army": "v_army.1", "v_island": "v_island.0", "v_title2": "v_title2.3"}
def even(a): m = np.abs(a).max(1); r = np.sqrt((a[m > .05 * m.max()] ** 2).mean()); return a * (.11 / r)  # every speaker at the same level
for v in plan["voices"]:
    a = even(load(f"{VO}/{ROOM[v['file']]}.wav" if v["file"] in ROOM else f"{ROOT}/voice/{v['file']}.mp3")); put(voice, a, v["at"], 1.12 if v["file"].startswith(("v_", "in_")) else 1.0)
n = SR // 100; talk = np.abs(voice).max(1)[:N // n * n].reshape(-1, n).max(1) > .02; talk = np.convolve(talk, np.ones(31), "same") > 0; env = np.zeros(len(talk)); y = 0.
for i, t in enumerate(talk): y += (t - y) * (.18 if t else .045); env[i] = y
env = np.interp(np.arange(N), np.arange(len(env)) * n, env)[:, None]
mix = music * (1 - .66 * env) * .62 + sfx * (1 - .5 * env) + voice * 1.7; stems = [float(np.sqrt((x ** 2).mean())) for x in (music, sfx, voice)]
end = int(.3 * SR); mix[-end:] *= np.linspace(1, 0, end)[:, None]; mix = np.tanh(mix * .9); print("rms music/sfx/voice", [round(s, 3) for s in stems], "peak", round(float(np.abs(mix).max()), 2))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", OUT], input=mix.astype(np.float32).tobytes(), check=True)
