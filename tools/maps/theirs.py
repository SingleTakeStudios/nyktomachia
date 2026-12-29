"""Invents the three places on the aliens' world, in the format that build.py reads: streets, houses, parks and heights.

Nothing here comes from a map. Usage: python -I theirs.py harbour|factory|capital <empty folder>, then build.py with the same name and folder.
"""
import json, math, os, random, sys
import numpy as np
from PIL import Image

NAME, OUT = sys.argv[1:3]; M = 111000.; HALF = 2560; rnd = random.Random({"harbour": 5, "factory": 8, "capital": 13}[NAME])
ll = lambda x, z: dict(lat=-z / M, lon=x / M); nodes, ways, houses, areas = {}, [], [], []; TAU = math.tau
for d in ("osm", "dem", "far", "rim"): os.makedirs(f"{OUT}/{d}", exist_ok=True)

# ---------- the lie of the land ----------
def height(x, z):
    r = np.hypot(x, z); wave = 5 * np.sin(x / 410 + 1) * np.cos(z / 530) + 2.4 * np.sin(x / 170) * np.sin(z / 210 + 2)
    if NAME == "harbour": return np.maximum(4 + np.clip((620 - z) * .034, -40, 200) * np.clip((np.hypot(x, z - 900) - 500) / 900, 0, 1) + wave * .8, .5)
    if NAME == "factory": return 30 + wave * .7 + 160 * np.clip((r - 2300) / 2600, 0, 1) ** 1.5
    return 24 + 96 * np.exp(-(r / 520) ** 2 * 1.4) + wave * np.clip(r / 700 - .5, 0, 1) + 240 * np.clip((r - 2300) / 3000, 0, 1) ** 1.4
def tiles(folder, z, reach):
    n = 2 ** z; k = lambda m: (m / M + 180) / 360 * n; a, b = int(k(-reach)), int(k(reach))
    for tx in range(a, b + 1):
        for ty in range(a, b + 1):
            px = lambda t: ((t + (np.arange(256) + .5) / 256) / n * 360 - 180) * M; X, Z = np.meshgrid(px(tx), px(ty)); h = height(X, Z)
            if folder != "dem": q = np.hypot(X, Z); h = np.where(q > 6000, 300 + 900 * np.abs(np.sin(np.arctan2(Z, X) * 7) * np.sin(np.arctan2(Z, X) * 3 + 1)) * np.clip(q / 30000, 0, 1.6), h)
            v = np.clip(h + 32768, 0, 65535.99); Image.fromarray(np.dstack([v // 256, v % 256, (v % 1) * 256]).astype(np.uint8)).save(f"{OUT}/{folder}/{tx}_{ty}.png")
tiles("dem", 14, 3400); tiles("far", 10, 31000); tiles("rim", 8, 120000)

# ---------- streets ----------
def node(x, z):
    key = (round(x / 4), round(z / 4)); nodes.setdefault(key, (len(nodes) + 1, x, z)); return nodes[key]
def way(pts, kind, name=""):
    p = [node(*q) for q in pts]; p = [a for a, b in zip(p, [None, *p]) if a != b]
    if len(p) > 1: ways.append(dict(type="way", id=len(ways) + 1, nodes=[q[0] for q in p], geometry=[ll(q[1], q[2]) for q in p], tags={"highway": kind, **({"name": name, "name:en": name} if name else {})}))
def rings(cx, cz, radii, spokes, a0, a1, keep, names, main):
    closed = a1 - a0 > 6.2; ang = [a0 + (a1 - a0) * i / spokes for i in range(spokes + 1)]
    at = lambda r, a: (cx + math.sin(a) * r, cz + math.cos(a) * r)
    for i, r in enumerate(radii):
        run = []
        for a, b in zip(ang, ang[1:]):
            for f in (0, .25, .5, .75): run.append(at(r, a + (b - a) * f))
        run.append(at(r, ang[0]) if closed else at(r, ang[-1])); cut = []
        for q in [*run, None]:
            if q and keep(*q): cut.append(q); continue
            way(cut, "secondary" if i % 3 == 0 else "residential", names[i % len(names)] if i < len(names) else ""); cut = []
    for k, a in enumerate(ang[:-1] if closed else ang):
        first = 0 if k % 2 == 0 else min(2, len(radii) - 1); cut = []
        for q in [*(at(r, a) for r in radii[first:]), None]:
            if q and cut and not all(keep(cut[-1][0] + (q[0] - cut[-1][0]) * f, cut[-1][1] + (q[1] - cut[-1][1]) * f) for f in np.arange(0, 1, .08)): way(cut, "residential"); cut = []
            if q and keep(*q): cut.append(q); continue
            way(cut, "primary" if k % main == 0 else "residential", f"Way of the {['Tide', 'Lantern', 'Salt', 'Two Suns', 'Long Night', 'Shell', 'Song', 'Net'][k // main % 8]}" if k % main == 0 else ""); cut = []
# ---------- houses ----------
taken = []
def shape(x, z, r, n, yaw, tall, stretch=1., **tags):
    p = [(math.cos(yaw + TAU * i / n) * r * stretch, math.sin(yaw + TAU * i / n) * r) for i in range(n)]; c, s = math.cos(yaw), math.sin(yaw); p = [(x + a * c - b * s, z + a * s + b * c) for a, b in p]
    if any(max(abs(a), abs(b)) > HALF - 8 for a, b in p): return
    houses.append(dict(type="way", id=len(houses) + 1, geometry=[ll(*q) for q in [*p, p[0]]], tags=dict(building="yes", height=f"{tall:.1f}", **tags)))
def fill(step, size, tall, keep, clear, sides):
    """Scatters houses, clear of the streets and of each other."""
    from scipy.spatial import cKDTree
    pts = []
    for w in ways:
        q = [(g["lon"] * M, -g["lat"] * M) for g in w["geometry"]]; half = 8.4 if w["tags"]["highway"] == "primary" else 7.4 if w["tags"]["highway"] == "secondary" else 5.6
        for a, b in zip(q, q[1:]): pts += [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, half) for f in np.arange(0, 1, 5 / max(5, math.dist(a, b)))]
    pts = np.array(pts); tree = cKDTree(pts[:, :2]); spots = [(x + rnd.uniform(-.3, .3) * step, z + rnd.uniform(-.3, .3) * step) for x in np.arange(-HALF, HALF, step) for z in np.arange(-HALF, HALF, step)]; rnd.shuffle(spots); grid = {}
    for x, z in spots:
        if not keep(x, z) or any(math.hypot(x - a, z - b) < r for a, b, r in clear): continue
        d, i = tree.query((x, z)); room = d - pts[i][2] - 1.5; want = size(x, z); near = [g for a in (-1, 0, 1) for b in (-1, 0, 1) for g in grid.get((int(x // 80) + a, int(z // 80) + b), ())]
        r = min(want, room, *(math.hypot(x - a, z - b) - q - 1.6 for a, b, q in near)) if near else min(want, room)
        if r < 4.2 or d > 130: continue
        grid.setdefault((int(x // 80), int(z // 80)), []).append((x, z, r)); shape(x, z, r, rnd.choice(sides), rnd.random() * TAU, tall(x, z, r))

if NAME == "harbour":
    BAY = 640; wet = lambda x, z, m=0: math.hypot(x, z - 900) < BAY + m or (z > 900 and abs(x) < BAY + m + (z - 900) * .45); dry = lambda x, z: not wet(x, z, 24) and not (abs(x - 1500) < 225 and -1735 < z < -1622)
    rings(0, 900, [680, 790, 910, 1050, 1210, 1390, 1590, 1810, 2050, 2300, 2580, 2900, 3250], 60, 0, TAU, dry, ["Quay of the First Boat", "Netmakers' Ring", "Ring of Low Doors", "Lamplighters' Ring", "Ring of the Ferries", "Upper Ring"], 5)
    side = lambda s: [(s * (BAY + (z - 900) * .45), z) for z in range(2900, 899, -80)]; arc = [(math.cos(a) * -BAY, 900 - math.sin(a) * BAY) for a in np.linspace(0, math.pi, 50)]
    areas.append(dict(type="way", id=1, tags=dict(natural="coastline"), geometry=[ll(*q) for q in [*side(-1), *arc[1:-1], *side(1)[::-1]]]))
    clear = [(0, -60, 60), (-1200, 200, 48), (1250, 160, 48), (-380, -900, 48), (0, 208, 40), (-1500, -1500, 60), *((1500 + a, z, 42) for a in range(-220, 221, 20) for z in (-1700, -1658))]
    fill(25, lambda x, z: rnd.choice((7, 9, 11, 13)), lambda x, z, r: rnd.uniform(4.5, 9) if rnd.random() < .82 else rnd.uniform(14, 34), dry, clear, (6, 8, 14, 14, 16))
elif NAME == "factory":
    dry = lambda x, z: max(abs(x), abs(z)) < HALF + 30; s = 210; h = s * math.sqrt(3); c = lambda i, j: (i * s * 1.5, (j + (i % 2) * .5) * h)
    for i in range(-10, 11):
        for j in range(-9, 10):
            x, z = c(i, j); p = [(x + math.cos(TAU * k / 6) * s, z + math.sin(TAU * k / 6) * s) for k in range(7)]
            for k in (0, 1, 2):
                if any(abs(p[k][0] + (p[k + 1][0] - p[k][0]) * f - 1500) < 225 and -1735 < p[k][1] + (p[k + 1][1] - p[k][1]) * f < -1622 for f in np.arange(0, 1.01, .1)): continue
                way([p[k], ((p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2), p[k + 1]], "secondary" if k == 1 else "residential", ["Belt One", "Belt Two", "Belt Three", "Belt Four"][j % 4] if k == 1 else "")
    clear = [(0, 0, 420), (-945, 910, 70), (945, 910, 60), (-945, -910, 60), (0, -1640, 60), (0, 1455, 70), (0, 1624, 30), (-314, 1079, 30), *((1500 + a, z, 42) for a in range(-220, 221, 20) for z in (-1700, -1658))]
    fill(60, lambda x, z: rnd.choice((22, 34, 48)), lambda x, z, r: rnd.uniform(12, 30) if r > 16 else rnd.uniform(30, 70), dry, clear, (4, 6, 6, 14)); fill(46, lambda x, z: 12, lambda x, z, r: rnd.uniform(6, 12), lambda x, z: False, clear, (6,))
else:
    dry = lambda x, z: not (abs(x - 1500) < 225 and -1735 < z < -1622)
    rings(0, 0, [330, 430, 550, 690, 850, 1030, 1230, 1450, 1690, 1950, 2230, 2520, 2840, 3200], 48, 0, TAU, dry, ["Ring of Judges", "Ring of Scribes", "Ring of Answers", "Ring of Uniforms", "Ring of Waiting", "Outer Ring"], 4)
    way([(0, 330), (0, 250), (0, 190)], "primary", "Way of the Two Suns")
    clear = [(0, 0, 300), (0, 1040, 60), (-1090, 640, 50), (1100, -620, 50), (-200, -1690, 50), (0, 1960, 50), *((1500 + a, z, 42) for a in range(-220, 221, 20) for z in (-1700, -1658))]
    fill(31, lambda x, z: rnd.choice((9, 12, 15, 18)), lambda x, z, r: max(6, 95 * math.exp(-((math.hypot(x, z) - 620) / 420) ** 2) * rnd.uniform(.5, 1) + rnd.uniform(5, 16)), dry, clear, (4, 6, 8, 14, 16))
for n, e in (("roads", ways), ("areas", areas), ("buildings", houses), ("water", [])): json.dump(dict(elements=e), open(f"{OUT}/osm/{n}.json", "w"))
print(NAME, "streets", len(ways), "houses", len(houses))
