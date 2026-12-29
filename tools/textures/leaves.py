"""Arranges photographed leaves (ambientCG, CC0) into whole branches: the textures on the foliage cards of tools/blender/trees.py.

Usage: uv run --with pillow --with numpy --with scipy python leaves.py <out dir>      (reads assets-src/foliage)
Each card has its stem at the bottom centre. Leaves near the stem are darker, which reads as depth.
"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets-src/foliage"); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
N = 1024


def leaves(name, tint=(1, 1, 1), sat=1.0, pick=None):
    """Cuts a photographed sheet into single leaves, recoloured."""
    c = np.asarray(Image.open(f"{SRC}/{name}.jpg").convert("RGB")).astype(float) / 255; a = np.asarray(Image.open(f"{SRC}/{name}_a.jpg").convert("L")).astype(float) / 255
    lum = c @ [.3, .59, .11]; c = np.clip((lum[..., None] + (c - lum[..., None]) * sat) * tint, 0, 1)
    lab, n = ndimage.label(a > .5); out = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        if (lab[s] == i + 1).sum() < 900: continue
        rgba = np.dstack([c[s], a[s] * (ndimage.binary_dilation(lab[s] == i + 1, iterations=2))]); out.append(Image.fromarray((rgba * 255).astype("uint8"), "RGBA"))
    return [out[i] for i in pick] if pick else out


def put(img, leaf, x, y, ang, size, shade=1.0, squash=1.0):
    """Pastes a leaf with its stem at (x, y); `ang` 0 points up, positive leans right."""
    k = size / leaf.height; w, h = max(2, int(leaf.width * k * squash)), max(2, int(leaf.height * k)); l = leaf.resize((w, h), Image.LANCZOS)
    pad = Image.new("RGBA", (2 * h, 2 * h)); pad.paste(l, (h - w // 2, 0)); pad = pad.rotate(-math.degrees(ang), Image.BICUBIC, center=(h, h))
    if shade != 1: r = np.asarray(pad).astype(float); r[..., :3] = np.clip(r[..., :3] * shade, 0, 255); pad = Image.fromarray(r.astype("uint8"), "RGBA")
    img.alpha_composite(pad.crop((max(0, h - int(x)), max(0, h - int(y)), min(2 * h, h - int(x) + N), min(2 * h, h - int(y) + img.height))), (max(0, int(x) - h), max(0, int(y) - h)))


def twig(d, p, ang, length, width, color, bend, steps=24):
    """Draws a stem and returns (x, y, angle) along it."""
    x, y = p; out = [(x, y, ang)]
    for i in range(steps):
        ang += bend / steps; nx, ny = x + math.sin(ang) * length / steps, y - math.cos(ang) * length / steps
        d.line((x, y, nx, ny), fill=color, width=max(2, int(width * (1 - .7 * i / steps)))); x, y = nx, ny; out.append((x, y, ang))
    return out


def branch(kinds, seed, side, size, gap, spread, bark, sides=9, opposite=True, squash=(.6, 1)):
    """A main stem with side twigs, every one of them set with leaves."""
    rnd = random.Random(seed); img = Image.new("RGBA", (N, N)); d = ImageDraw.Draw(img); stems = [twig(d, (N / 2, N - 4), rnd.uniform(-.06, .06), N * .74, 13, bark, rnd.uniform(-.25, .25))]
    for i in range(sides):
        s = -1 if i % 2 else 1; x, y, a = stems[0][3 + int(i * 17 / sides)]; stems.append(twig(d, (x, y), a + s * rnd.uniform(*side), N * (.44 - .024 * i) * rnd.uniform(.8, 1), 7, bark, -s * rnd.uniform(.1, .5)))
    todo = []
    for k, st in enumerate(stems):
        total = N * .74 if k == 0 else math.hypot(st[-1][0] - st[0][0], st[-1][1] - st[0][1]); n = max(3, int(total / gap))
        for i in range(n):
            t = (i + .6) / n; x, y, a = st[min(24, int(t * 24))]
            if k == 0 and t < .3: continue
            for s in ((-1, 1) if opposite else ((-1) ** i,)): todo.append((rnd.random(), x, y, a + s * rnd.uniform(*spread), size * rnd.uniform(.72, 1.1) * (1 - .25 * t)))
        x, y, a = st[-1]; todo.append((1, x, y, a, size * .85))
    todo.sort()
    for o, x, y, a, z in todo: put(img, rnd.choice(kinds), x, y, a, z, .55 + .5 * o + rnd.uniform(-.05, .05), rnd.uniform(*squash))
    return img


def needles(seed):
    """Pine: tufts of long needles along forked twigs."""
    rnd = random.Random(seed); img = Image.new("RGBA", (N, N)); d = ImageDraw.Draw(img); stems = [twig(d, (N / 2, N - 4), 0, N * .7, 15, (92, 66, 46, 255), rnd.uniform(-.2, .2))]
    for i in range(9): s = -1 if i % 2 else 1; x, y, a = stems[0][4 + i * 2]; stems.append(twig(d, (x, y), a + s * rnd.uniform(.6, 1.0), N * (.36 - .02 * i), 9, (100, 74, 50, 255), -s * .5))
    jobs = []
    for st in stems:
        for x, y, a in st[3 if st is stems[0] else 1:]:
            for _ in range(15): jobs.append((rnd.random(), x, y, a + rnd.gauss(0, .62), rnd.uniform(95, 165)))
    jobs.sort()
    for o, x, y, a, l in jobs:
        g = .45 + .6 * o; c = (int(74 * g + rnd.uniform(0, 16)), int(104 * g + rnd.uniform(0, 14)), int(52 * g), 255); m = a + rnd.uniform(-.15, .15)
        mx, my = x + math.sin(a) * l * .5, y - math.cos(a) * l * .5; d.line((x, y, mx, my), fill=c, width=5); d.line((mx, my, mx + math.sin(m) * l * .5, my - math.cos(m) * l * .5), fill=c, width=3)
    return img


def frond(straps, seed):
    """One palm frond, 1:4: leaflets off a central rib, longest in the middle."""
    rnd = random.Random(seed); H = 2 * N; img = Image.new("RGBA", (N, H)); d = ImageDraw.Draw(img); n = 58
    for i in range(n):
        t = i / (n - 1); y = H - 60 - t * (H - 330)
        for s in (-1, 1): put(img, rnd.choice(straps), N / 2, y, s * (1.25 - .85 * t) + rnd.uniform(-.07, .07), 500 * (math.sin(math.pi * min(1, .16 + t * .86)) ** .6) * rnd.uniform(.9, 1.04) + 40, rnd.uniform(.72, 1.05), 1.35)
    d.line((N / 2, H, N / 2, 260), fill=(150, 146, 84, 255), width=13); return img


def save(img, name, w, h):
    """Shrinks, and bleeds leaf colour into the empty parts so edges do not turn dark in the distance."""
    a = np.asarray(img).astype(float) / 255; al = a[..., 3:]; pre = a[..., :3] * al; fill = pre.copy(); weight = al.copy()
    for s in (4, 16, 64): b = ndimage.gaussian_filter(pre, (s, s, 0)); bw = ndimage.gaussian_filter(al, (s, s, 0)); m = weight < .02; fill = np.where(m, b, fill); weight = np.where(m, bw, weight)
    rgb = np.clip(fill / np.maximum(weight, 1e-4), 0, 1); o = Image.fromarray((np.dstack([rgb, al]) * 255).astype("uint8"), "RGBA"); c = o.convert("RGB").resize((w, h), Image.LANCZOS); c.putalpha(o.getchannel("A").resize((w, h), Image.BOX)); c.save(f"{OUT}/{name}.png")


olive = leaves("LeafSet013", (.74, .84, .72), .5); silver = leaves("LeafSet013", (1.0, 1.06, 1.05), .3)
save(branch(olive * 2 + silver, 3, (.45, .8), 128, 34, (.45, .85), (112, 100, 84, 255), 10), "olive", 512, 512)
save(branch(leaves("LeafSet024", (.78, .8, .62), .82), 5, (.6, 1.0), 172, 62, (.7, 1.15), (96, 78, 58, 255), 9, squash=(.75, 1.05)), "broadleaf", 512, 512)
save(branch(leaves("LeafSet022", (.62, .72, .6), .7, None), 8, (.5, .9), 150, 46, (.5, 1.0), (92, 74, 54, 255), 9), "bush", 512, 512)
save(needles(4), "pine", 512, 512)
sprays = [s.rotate(-90, expand=True) for s in leaves("LeafSet019", (.72, .8, .62), .75)]; c = Image.new("RGBA", (N, N)); rnd = random.Random(2)
for i in range(15): put(c, sprays[i % len(sprays)], N / 2 + rnd.uniform(-60, 60), N - 20 - i * 34, (-1) ** i * rnd.uniform(.12, .55), rnd.uniform(420, 540) * (1 - i * .018), .6 + .03 * i, 1.0)
save(c, "cypress", 512, 512)
save(frond(leaves("Foliage001", (.86, .92, .7), .85)[:8], 6), "palm", 256, 512)
for b in ("bark_willow", "bark_platanus", "pine_bark", "palm_tree_bark"): i = Image.open(f"{SRC}/{b}.jpg").convert("RGB"); i.crop((0, 0, i.width, i.width)).resize((256, 256), Image.LANCZOS).save(f"{OUT}/{b}.png")
