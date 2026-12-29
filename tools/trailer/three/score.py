"""The music of the third story trailer: the theme of the main menu, for choir, brass, strings and drums, written onto the cuts of edit.mjs.
Usage: node tools/trailer/three/marks.mjs > marks.json; python score.py marks.json out.wav      (NumPy, SciPy, soundfile, like tools/audio/music.py)"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../audio"))
from music import SR, Song, bass, brass, cello, choir, crash_cymbal, filt, kick, piano, riser, rng, snare, stick, strings, taiko, tom  # noqa
A = json.load(open(sys.argv[1])); W = 60 / 152; s = Song(60, A["total"] / 4 + 1)
THEME = [(0, 69, 1.5), (1.5, 72, .5), (2, 74, 2), (4.5, 77, 1), (5.5, 76, .5), (6, 72, 2), (8, 69, 1), (9, 72, 1), (10, 77, 1.5), (12, 76, 1), (13, 74, 1), (14, 72, 2)]
CHORDS = [(38, 62, 65, 69), (34, 58, 62, 65), (41, 60, 65, 69), (36, 60, 64, 67)]  # D minor, B flat, F, C
def low(t, n, d, g=1.): s.add(t, strings(n, d, 700, min(2.5, d * .3)), g, 0, .8); s.add(t, bass(n if n > 30 else n + 12, d, 130), .5 * g)
def theme(t, beat, play, up=0, g=1., pan=0, wet=.7, notes=THEME):
    for b, n, d in notes: s.add(t + b * beat, play(n + up, d * beat), g, pan, wet)
def beats(t, n, part, r=lambda i: 38):  # the drive: sixteenths in the low strings, drums, and more of everything as `part` rises
    for i in range(n):
        b, root = t + i * W, r(i)
        for k in range(4): s.add(b + k * W / 4, strings(root + (0, 12, 7, 12, 0, 12, 8 if part < 2 else 7, 15)[(i % 2) * 4 + k], .16, 2000 + part * 450, .012) * 2.1, .85, .1 * (-1) ** k, .2)
        for k, v in {0: ((0, 1.1),), 1: ((.5, .75),), 2: ((.5, .9),), 3: ((0, .6), (.5, .75), (.75, .6))}[i % 4]: s.add(b + k * W, taiko(v), .85, -.15 if k else .1, .4)
        if part: s.add(b, stick(), .45, .35, .3); s.add(b + W / 2, stick(), .35, -.35, .3)
        if part > 1: s.add(b, kick(), .75, 0, .05); (i % 4 == 2) and s.add(b, snare(), .8, 0, .5)

# 1. something is slowing down
low(0, 38, A["arrive"] + .5, .9)
for t, n in ((2.2, 81), (4.6, 84), (6.2, 86), (9.6, 89), (11.4, 88), (12.6, 84)): t < A["arrive"] - .6 and s.add(t, piano(n, 4, .4), .7, .3 * np.sin(n), 1.2)
for t in np.arange(1.2, A["arrive"], 60 / 42): s.add(t, kick(.5), .55, 0, .3); s.add(t + .3, kick(.35), .45, 0, .3)
# 2. the dark
d = A["studio"] - A["arrive"]; low(A["arrive"], 38, d, 1.3)
for n in (50, 51, 57): s.add(A["arrive"] + .3, choir(n, d + .4), 1.1, 0, 1)
for k in range(3): s.add(A["dark"] + k * 2.6, strings(74 + k, 3.4, 3400, 1.6), .8, 0, 1)
# what they stole: a slow march that stops dead in the town without a sound, and comes back with more in it for every city
B = 60 / 84
def march(a, z, part):
    n = round((z - a) / B)
    for k in range(n):
        t, c, up = a + k * B, CHORDS[k // 8 % 4], k / n; root = c[0] + (12 if c[0] < 36 else 0)
        s.add(t, taiko(1.1 if k % 2 == 0 else .7), .9, 0, .5); [s.add(t + h * B / 2, strings(root + (0, 12)[h], .34, 1700 + part * 900 * up, .015) * 1.9, .9, .1 - .2 * h, .3) for h in (0, 1)]
        if part: [s.add(t + h * B / 4, strings(root + 12 + (0, 7, 12, 7)[h], .17, 1500 + 2200 * up, .012) * 1.6, .3 + .5 * up, .2, .3) for h in range(4)]
        if k % 8 == 0:
            q = min(8, n - k) * B; low(t, root, q, .7); [s.add(t, choir(x, q + .5), .7 + part * (.4 + .7 * up), 0, 1) for x in c[1:]]; s.add(t, brass(root, 2.4 * B) + brass(root + 7, 2.4 * B) * .5, .5 + part * .5 * up, .1, .6)
march(A["cities"], A["hush"], 0); march(A["loud"], A["sgt"], 1); s.add(A["loud"], taiko(1.5), 1.3, 0, 1); s.add(A["loud"], crash_cymbal(), .9, 0, .6)
theme(A["loud"] + 24 * B, B, lambda n, d: cello(n - 12, d) + cello(n - 24, d) * .5, 0, 1.3, -.1, .8); theme(A["loud"] + 40 * B, B, lambda n, d: brass(n - 12, d * .96), 0, 1, .1, .7, [x for x in THEME if A["loud"] + (40 + x[0] + x[2]) * B < A["sgt"]]); s.add(A["sgt"] - 2.5, riser(2.5), .6, 0, .3)
d = A["war"] - A["sgt"]; low(A["sgt"], 38, d, .8); [s.add(A["sgt"] + k * 60 / 84, taiko(.5 + .05 * k), .6, 0, .5) for k in range(int(d / (60 / 84)))]
# 3. a war
n = round((A["joke"] - A["war"]) / W); beats(A["war"], n, 1, lambda i: (38, 38, 39, 38)[i // 8 % 4]); s.add(A["war"], crash_cymbal(), .9, 0, .5)
for i in range(0, n, 8): [s.add(A["war"] + i * W + k * W, brass(o, x * W), .95, .2, .5) for o in (38, 45, 50) for k, x in ((0, 1.3), (1.5, .4), (6, 1.8))]; s.add(A["war"] + i * W, choir(62 + (i // 8) % 4, 8 * W) + choir(57, 8 * W) * .7, 1.7, 0, .9)
for b, x, q in THEME: t = A["joke"] + .5 + b * .78; t < A["fall"] - 3.6 and s.add(t, piano(x, 2.6, .36), .75, .1, .6)  # somebody on a chair somewhere
s.add(A["fall"], taiko(1.4), 1.2, 0, 1); d = A["alone"] - A["fall"]; low(A["fall"], 37, d, 1.2)
for k in range(5): s.add(A["fall"] + k * d / 5, strings(73 - k * 2, d / 5 * 1.4, 2600, .5), .9, 0, 1)
# 4. everybody put your hands up
d = A["one"] - A["sal"]; s.add(A["sal"], strings(86, d + .8, 5200, 2.5), .32, .2, 1); s.add(A["sal"] + 3, strings(69, d - 2.6, 1800, 3), .55, -.2, 1)
for b, n, x in THEME[:7]: t = A["sal"] + .4 + b * 1.12; t < A["one"] - .5 and s.add(t, piano(n, 4, .5), .95, -.1, .9)
for t in np.arange(A["sal"] + d * .45, A["one"] - .2, 60 / 84): s.add(t, kick(.6), .6, 0, .4)
s.add(A["one"] - 3, riser(3), .5, 0, .3)
for t in (A["one"], A["two"]): s.add(t, taiko(1.2), 1.1, 0, .9); s.add(t, bass(26, .9, 200), .8)
# 5. three
T = A["three"]; n = round((A["over"] - T) / W); LIFT = 64; root = lambda i: CHORDS[i // 8 % 4][0] + (2 if i >= LIFT else 0) + (12 if CHORDS[i // 8 % 4][0] < 36 else 0)
beats(T, 96, 2, root)
for i in range(0, 96, 8):
    c, up, part, t = CHORDS[i // 8 % 4], 2 if i >= LIFT else 0, i // 32, T + i * W; s.add(t, crash_cymbal(), .8 if i % 32 == 0 else .4, 0, .5); s.add(t, bass(c[0] - (0 if c[0] < 38 else 12) + up, 8 * W, 260), 1)
    for x in c[1:]: s.add(t, choir(x + up, 8.4 * W), 1.35 + .25 * part, 0, .9); s.add(t, strings(x + 12 + up, 8.2 * W, 3000 + part * 900, .1), .75, 0, .6)
    for k, x in ((0, 2.6), (3, .7), (4, 2.6), (7, .8)): s.add(t + k * W, brass(c[0] + up, x * W) + brass(c[0] + 12 + up, x * W) * .8 + brass(c[0] + 19 + up, x * W) * .5, 1, .15, .5)
    if i % 32 == 24: [s.add(t + (4 + k / 2) * W, tom(52 - k), .9, k * .12 - .4, .4) for k in range(8)]; s.add(t, riser(8 * W), .6, 0, .2)
horns = lambda n, d: brass(n - 12, d * .96) + brass(n - 24, d * .96) * .7
theme(T, 2 * W, horns, 0, 1.25, -.15); theme(T, 2 * W, lambda n, d: strings(n, d, 4200, .06), 0, 1.1, .2)
theme(T + 32 * W, 2 * W, horns, 0, 1.2, -.15); theme(T + 32 * W, 2 * W, lambda n, d: choir(n, d * 1.05) + choir(n - 12, d * 1.05) * .6, 0, 2.5)
for f, g, p in ((horns, 1.35, -.2), (lambda n, d: brass(n, d * .96), .8, .2), (lambda n, d: choir(n, d * 1.05) + choir(n - 12, d * 1.05) * .7, 2.9, 0), (lambda n, d: strings(n + 12, d, 6000, .05), 1.5, .2)): theme(T + 64 * W, 2 * W, f, 2, g, p)
t = T + 96 * W; d = A["over"] - t  # and down it comes: E, with the third raised
s.add(t, crash_cymbal(), 1.2, 0, .8); s.add(t, taiko(1.5), 1.3, 0, 1)
for x in (40, 47, 52, 56, 59): s.add(t, brass(x, d * .9), .95, .1 * (x % 3 - 1), .8)
for x in (52, 59, 64, 68, 71, 76, 83): s.add(t, choir(x, d + 1.6), 1.7, 0, 1); s.add(t, strings(x, d + 1.6, 4600, .05), .9, 0, .9)
for k in range(int(d / (2 * W))): s.add(t + k * 2 * W, taiko(1.2 - .12 * k), 1, 0, .8)
# 6. so many of us, and one address
d = A["last"] - A["over"]; H = [(40, 59, 64, 68), (45, 57, 61, 64), (37, 56, 61, 64), (42, 57, 61, 66)]; step = d / 8
for i in range(8):
    c, t = H[i % 4], A["over"] + i * step; s.add(t, piano(c[0], 5, .55), .9, -.2, .7); [s.add(t + (k + 1) * step / 4, piano(x + 12, 3.4, .42), .75, .15 * k, .8) for k, x in enumerate(c[1:])]
    [s.add(t, strings(x, step * 1.3, 1700, 1), .7 + .08 * i, 0, .9) for x in c]; i > 3 and [s.add(t, choir(x, step * 1.3), .7 + .1 * i, 0, 1) for x in c[1:]]
for b, x, q in THEME: s.add(A["over"] + b * d / 16.5, cello(x - 10 if x > 70 else x + 2, q * d / 16.5 * 1.05), .9, -.1, .8)
s.add(A["last"] - 2.4, riser(2.4), .8, 0, .3)
# 7. the last steps
n = round((A["walk"] - A["last"]) / W); beats(A["last"], n, 2, lambda i: (38, 46, 43, 45)[i // 8 % 4]); s.add(A["last"], crash_cymbal(), 1, 0, .6)
for i in range(0, n, 8):
    c = [(38, 62, 65, 69), (34, 62, 65, 70), (43, 62, 67, 70), (45, 61, 64, 69)][i // 8 % 4]
    for x in c[1:]: s.add(A["last"] + i * W, choir(x, 8.3 * W) + choir(x + 12, 8.3 * W) * .5, 1.9, 0, .9)
    for k, x in ((0, 2.6), (3, .7), (4, 3.6)): s.add(A["last"] + (i + k) * W, brass(c[0], x * W) + brass(c[0] + 7, x * W) * .6 + brass(c[0] + 12, x * W) * .8, 1.1, .1, .5)
d = A["menu"] - A["walk"]; low(A["walk"], 45, d - .5, 1.2); [s.add(A["walk"] + .1, strings(x, d - .6, 2600, d * .6), .8, 0, .9) for x in (57, 61, 64, 69, 76)]; [s.add(A["walk"] + t, taiko(.5 + .7 * t / d), .9, 0, .6) for t in np.arange(0, d - .9, 2 * W)]; s.add(A["menu"] - 3.4, riser(2.9), .9, 0, .3)
# 8. the name
t = A["menu"]; s.add(t, crash_cymbal(), 1.3, 0, .8); [s.add(t, taiko(1.6), 1.2, p, 1) for p in (-.3, .3)]
for i, (c, q) in enumerate(((((38, 57, 62, 66, 69, 74), 3.2), ((43, 59, 62, 67, 71, 74), 2.4), ((38, 57, 62, 66, 69, 78), 5)))):
    for x in c: s.add(t, choir(x, q * 1.2), 1.8, 0, 1); s.add(t, strings(x, q * 1.2, 4200, .06), .9, 0, .9); x < 70 and s.add(t, brass(x, q * .9), .8, 0, .7)
    s.add(t, taiko(1.3), 1.1, 0, .9); t += q
t = A["menu"] + 8; [s.add(t + b * .52, piano(x, 4, .5), .95, .1, .9) for b, x, q in THEME]; low(t - 1, 38, A["end"] - t, .8)
if "tag" in A: [s.add(A["tag"] + .3 + b * .7, piano(x, 3, .4), .7, .1, .8) for b, x, q in THEME[:7]]

ir = rng.standard_normal((int(2.6 * SR), 2)) * np.exp(-np.arange(int(2.6 * SR)) / SR * 2.1)[:, None]; ir = filt(ir, 4200) / 26
x = s.dry + np.stack([fftconvolve(s.wet[:, c], ir[:, c])[:s.n] for c in (0, 1)], 1); x = filt(x, 32, "high")
for a, b in ((A["three"] - A["hold"], A["three"]),):  # nobody breathes
    i, j = int(a * SR), int(b * SR); e = np.ones(len(x)); e[i:j] = np.linspace(1, 0, j - i) ** 4 * .5; f = int(.03 * SR); e[j - f:j] = 0; x *= e[:, None]
for a, b, g in ((A["cities"], A["sgt"], .75), (A["war"], A["joke"], 1.8), (A["joke"] + .4, A["fall"] - .1, 1.6)): x[int(a * SR):int(b * SR)] *= g  # the march leaves room for the war
for a, b in ((A["hush"], A["loud"] - .02), (A["joke"], A["joke"] + .5)):  # not a sound; and the war is over in the middle of a bar
    i, j, f = int(a * SR), int(b * SR), int(.05 * SR); x[i:i + f] *= np.linspace(1, 0, f)[:, None]; x[i + f:j] = 0
loud = np.sqrt((x[int(A["three"] * SR):int(A["over"] * SR)] ** 2).mean()); x *= .24 / loud; over = np.abs(x) > .6; x[over] = (np.sign(x) * (.6 + .36 * np.tanh((np.abs(x) - .6) / .36)))[over]
sf.write(sys.argv[2], x[:int(A["total"] * SR)].astype(np.float32), SR); print("score", round(A["total"], 1), "s")
