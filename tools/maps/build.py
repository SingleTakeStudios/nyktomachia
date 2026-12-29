"""Turns the raw download of a city centre into public/maps/<city>.map and src/world/<city>/places.json.

Streets become a graph, buildings become simple prisms, parks and squares a ground picture, and the heights a smooth grid.
Setup: uv pip install numpy scipy pillow     Usage: python -I build.py athens|thessaloniki <dir from fetch.sh> <project folder>
"""
import glob, gzip, json, math, os, random, struct, sys
from collections import Counter, defaultdict
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

NAME, SRC, ROOT = sys.argv[1:4]; SIZE = 5120; HALF = SIZE / 2
LAT, LON, MLAT, MLON = dict(athens=(37.9760, 23.7330, 110996., 87860.), thessaloniki=(40.6335, 22.9480, 111048., 84600.))[NAME]
xy = lambda la, lo: ((lo - LON) * MLON, (LAT - la) * MLAT)  # x east, z south
load = lambda n: json.load(open(f"{SRC}/osm/{n}.json"))["elements"]
R, A, B = load("roads"), load("areas"), load("buildings"); rnd = random.Random(21)
geo = lambda e: [xy(p["lat"], p["lon"]) for p in e["geometry"]]
inside = lambda p, m=6: abs(p[0]) < HALF - m and abs(p[1]) < HALF - m

CITY = dict(
    athens=lambda: dict(
        stately=("theatre", "university"), skip={910010406, 910010334, 27917370, 175107932, 442128059, 12352551, 12352555, 694700578, 82126896, 13249184},  # modelled by hand in landmarks.ts
        old=[(xy(37.9728, 23.7292), 330), (xy(37.9756, 23.7268), 190), (xy(37.9716, 23.7300), 200)], core=(xy(37.9800, 23.7310), 700),
        rock=4423249, clear=[(-715, 480, 40), (*xy(37.97083, 23.72444), 46), (915, -640, 50)],  # the Acropolis, the theatre and the chapel on Lycabettus are built by hand
        open=[(-590, 480, 190), (-15, 740, 85), (-985, 930, 24), (-106, -1448, 26), (747, 909, 120), (1059, -770, 16), (936, -628, 20), (123, 58, 24)],  # monuments and places to fight
        ramp=(-850, 484, 134, -10), marble=((-856, 484), (-700, 472)),  # the way up to the Acropolis
        views=((-925, 868, -560, 485, 260, 9), (936, -628, -560, 485, 170, 12)),  # from Philopappou and Lycabettus to the Acropolis
        hoods=[("syntagma", "Syntagma", 37.9757, 23.7340), ("plaka", "Plaka", 37.9735, 23.7300), ("monastiraki", "Monastiraki", 37.9768, 23.7255), ("thiseio", "Thiseio", 37.9757, 23.7185), ("kerameikos", "Kerameikos", 37.9795, 23.7165), ("omonia", "Omonia", 37.9842, 23.7280), ("exarcheia", "Exarcheia", 37.9862, 23.7345), ("kolonaki", "Kolonaki", 37.9785, 23.7425), ("koukaki", "Koukaki", 37.9640, 23.7240), ("pagrati", "Pagrati", 37.9685, 23.7475), ("neoskosmos", "Neos Kosmos", 37.9600, 23.7300), ("petralona", "Petralona", 37.9685, 23.7110), ("metaxourgeio", "Metaxourgeio", 37.9850, 23.7205), ("kypseli", "Kypseli", 37.9960, 23.7360), ("ilisia", "Ilisia", 37.9765, 23.7545), ("gyzi", "Gyzi", 37.9890, 23.7475)], nobox=("plaka", "metaxourgeio", "gyzi"),
        shapes=dict(rock=(4423249, "A", 1.5), stadium=(19023844, "A", 1.5), parthenon=(910010406, "B", .8), erechtheion=(910010334, "B", .8), propylaia=(12352555, "B", 2), hephaestus=(27917370, "B", .8), odeon=(13249184, "B", 1.5), zeus=(63765671, "A", .8), arch=(175107932, "B", .5), philopappos=(442128059, "B", .5), parliament=(2150086, "B", 2), zappeion=(9919585, "B", 2), museum=(2828, "B", 2)),
        points=(("chapel", 37.98187, 23.74310), ("syntagma", 37.97555, 23.73475), ("omonia", 37.98413, 23.72801), ("areopagus", 37.97225, 23.72362), ("garden", 37.97310, 23.73700), ("philopappou", 37.96735, 23.72130))),
    thessaloniki=lambda: dict(
        strict=True, stately=(), skip={730026417, 59559434, 135678907, 59717047, 27715355, 27406327, 19804199, 50445383},
        old=[(xy(40.6418, 22.9530), 420), (xy(40.6410, 22.9480), 260), (xy(40.6402, 22.9575), 230), (xy(40.6354, 22.9366), 120)], core=(xy(40.6340, 22.9440), 950),
        sea=(40.6240, 22.9280), clear=[],
        open=[(*xy(40.62638, 22.94838), 34), (*xy(40.62189, 22.95144), 26), (*xy(40.63331, 22.95291), 34), (*xy(40.6322, 22.9518), 14), (*xy(40.6247, 22.9502), 22)],
        views=((*xy(40.62560, 22.94945), *xy(40.62638, 22.94838), 140, 12),),  # along the promenade to the White Tower
        hoods=[("aristotelous", "Aristotelous", 40.6330, 22.9412), ("lefkospyrgos", "White Tower", 40.6272, 22.9495), ("ladadika", "Ladadika", 40.6357, 22.9372), ("vardaris", "Vardaris", 40.6410, 22.9350), ("rotonda", "Rotonda", 40.6335, 22.9530), ("navarinou", "Navarinou", 40.6308, 22.9490), ("anopoli", "Ano Poli", 40.6412, 22.9520), ("kastra", "Kastra", 40.6432, 22.9580), ("agiosdimitrios", "Agios Dimitrios", 40.6388, 22.9465), ("sykies", "Sykies", 40.6490, 22.9535), ("neapoli", "Neapoli", 40.6535, 22.9420), ("ampelokipoi", "Ampelokipoi", 40.6540, 22.9240), ("xirokrini", "Xirokrini", 40.6470, 22.9310), ("evangelistria", "Evangelistria", 40.6365, 22.9590), ("sarantaekklisies", "Saranta Ekklisies", 40.6318, 22.9650), ("triandria", "Triandria", 40.6225, 22.9695), ("toumba", "Toumba", 40.6165, 22.9735), ("faliro", "Faliro", 40.6195, 22.9560)], nobox=("ladadika", "xirokrini", "evangelistria"),
        shapes=dict(tower=(730026417, "B", .8), rotunda=(59559434, "B", .8), arch=(135678907, "B", .5), ote=(59717047, "B", .5), sofia=(27715355, "B", .8), demetrios=(27406327, "B", .8), trigonion=(19804199, "B", .5), chalkeon=(50445383, "B", .5)),
        points=(("umbrellas", 40.62189, 22.95144), ("alexander", 40.6247, 22.9502), ("aristotelous", 40.63255, 22.94095), ("lookout", 40.62560, 22.94945)))
)[NAME]()

def rings(e):
    """Outer rings of a way or multipolygon, joined end to end."""
    if e["type"] == "way": return [geo(e)]
    parts = [geo(m) for m in e.get("members", []) if m["type"] == "way" and m.get("role") != "inner" and m.get("geometry")]; out = []
    while parts:
        r = parts.pop()
        while r[0] != r[-1]:
            for i, q in enumerate(parts):
                if q[0] == r[-1]: r += q[1:]; break
                if q[-1] == r[-1]: r += q[::-1][1:]; break
            else: break
            parts.pop(i)
        if len(r) > 3: out.append(r)
    return out
def area(p): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2
def simplify(p, tol):
    if len(p) < 3: return p
    (ax, az), (bx, bz) = p[0], p[-1]; L = math.hypot(bx - ax, bz - az); best, at = 0, 0
    for i in range(1, len(p) - 1):
        d = abs((p[i][0] - ax) * (bz - az) - (p[i][1] - az) * (bx - ax)) / L if L > .01 else math.hypot(p[i][0] - ax, p[i][1] - az)
        if d > best: best, at = d, i
    return simplify(p[:at + 1], tol)[:-1] + simplify(p[at:], tol) if best > tol else [p[0], p[-1]]
def ring(p, tol=.4):
    p = p[:-1] if p[0] == p[-1] else p; k = max(range(len(p)), key=lambda i: math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1])); q = simplify(p[:k + 1], tol)[:-1] + simplify(p[k:] + p[:1], tol)[:-1]
    out = [a for a, b in zip(q, q[-1:] + q[:-1]) if math.hypot(a[0] - b[0], a[1] - b[1]) > .35]
    for i in range(len(out) - 1, -1, -1):  # corners that are not corners
        a, b, c = out[i - 1], out[i], out[(i + 1) % len(out)]; u, v = (b[0] - a[0], b[1] - a[1]), (c[0] - b[0], c[1] - b[1])
        if len(out) > 3 and abs(u[0] * v[1] - u[1] * v[0]) < .05 * math.hypot(*u) * math.hypot(*v) and u[0] * v[0] + u[1] * v[1] > 0: out.pop(i)
    return out if area(out) > 0 else out[::-1]

# ---------- heights ----------
def mosaic(folder, z):
    t = {tuple(map(int, os.path.basename(f)[:-4].split("_"))): f for f in glob.glob(f"{SRC}/{folder}/*.png")}; x0, y0 = min(k[0] for k in t), min(k[1] for k in t); img = np.zeros(((max(k[1] for k in t) - y0 + 1) * 256, (max(k[0] for k in t) - x0 + 1) * 256))
    for (x, y), f in t.items(): c = np.asarray(Image.open(f).convert("RGB")).astype(float); img[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = c[..., 0] * 256 + c[..., 1] + c[..., 2] / 256 - 32768
    n = 2 ** z
    def at(x, zz):
        lo, la = LON + x / MLON, LAT - zz / MLAT; return ((1 - np.log(np.tan(np.radians(la)) + 1 / np.cos(np.radians(la))) / np.pi) / 2 * n - y0) * 256 - .5, ((lo + 180) / 360 * n - x0) * 256 - .5
    return img, at
dem, at = mosaic("dem", 14); dem = ndi.gaussian_filter(ndi.percentile_filter(dem, 15, 11) if "sea" in CITY else ndi.median_filter(dem, 5), 3.2)  # roofs and noise out, hills in
HN = 769; g = np.linspace(-HALF, HALF, HN); X, Z = np.meshgrid(g, g); H = ndi.map_coordinates(dem, at(X, Z), order=3, mode="nearest"); print("height", H.min().round(), H.max().round())
far, fat = mosaic("far", 10); FN, FS = 192, 57600; f = np.linspace(-FS / 2, FS / 2, FN); FX, FZ = np.meshgrid(f, f); F = ndi.map_coordinates(ndi.gaussian_filter(far, .8), fat(FX, FZ), order=1, mode="nearest")

# ---------- buildings ----------
blds = []; CORE, CORE_R = CITY["core"]; fort = lambda t: t.get("tower:type") == "defensive"
for e in B + [e for e in A if fort(e.get("tags", {})) and "building" not in e["tags"] and e["type"] != "node"]:
    t = e["tags"]
    if e["id"] in CITY["skip"] or t.get("building") in ("roof", "ruins", "construction") or t.get("location") == "underground" or t.get("layer", "0").startswith("-"): continue
    for r in rings(e):
        p = ring(r)
        if len(p) < 3 or len(p) > 120 or not all(inside(q) for q in p): continue
        a = abs(area(p)); c = (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
        if a < 14: continue
        old = any(math.hypot(c[0] - q[0], c[1] - q[1]) < rr for q, rr in CITY["old"]); core = math.hypot(c[0] - CORE[0], c[1] - CORE[1]) < CORE_R; kind, u = 0, rnd.random()
        try: lv = float(t.get("building:levels", 0))
        except ValueError: lv = 0
        try: h = float(t.get("height", "0").split()[0])
        except ValueError: h = 0
        if fort(t): kind, h = 5, 11 + rnd.random() * 3
        elif t.get("building") in ("church", "chapel", "cathedral") or t.get("amenity") == "place_of_worship": kind, h = 2, h if h > 3 else 5 + min(7, a ** .5 * .28)
        elif t.get("historic") or t.get("building") in ("palace", "museum", "train_station") or t.get("amenity") in CITY["stately"]: kind, h = 2, h if h > 3 else 4 + 4 * (lv or min(3, 1 + a / 700))
        elif not lv and h <= 3:
            lv = 1 if a < 40 else rnd.choice((1, 2, 2)) if a < 75 else (rnd.choice((2, 2, 3)) if old else rnd.choice((2, 3, 4)) if a < 130 else rnd.choice((6, 6, 7, 7, 8)) if core else rnd.choice((4, 5, 5, 6, 6)))
        if h <= 3: h = 4 + 3.1 * (max(1, min(lv, 22)) - 1) + (0 if lv > 1 else rnd.random() * .8)
        if kind == 0: kind = 1 if old and lv <= 3 and a < 420 else 4 if lv <= 1 else 3 if (a > 700 and u < .28) or (core and u < .12) or t.get("building") in ("office", "hotel", "commercial") else 0
        blds.append((p, round(min(h, 62) * 2) / 2, kind, a))
print("buildings", len(blds), Counter(b[2] for b in blds), "corners", sum(len(b[0]) for b in blds))
def within(p, x, z): return sum((a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(p, p[1:] + p[:1])) % 2 == 1
if "rock" in CITY: ROCK = ring(max(rings(next(e for e in A if e["id"] == CITY["rock"])), key=lambda r: abs(area(r[:-1]))), 1.5); blds = [b for b in blds if not any(within(ROCK, x, z) for x, z in b[0])]
blds = [b for b in blds if not any(math.hypot(x - a, z - c) < r for x, z in b[0] for a, c, r in CITY["clear"])]
def canvas(n, mode="L"): im = Image.new(mode, (n, n), 0); return im, ImageDraw.Draw(im), n / SIZE
bh, d, k = canvas(5120)
for p, h, _, _ in sorted(blds, key=lambda b: b[1]): d.polygon([((x + HALF) * k, (z + HALF) * k) for x, z in p], fill=int(h * 2))
bh = np.asarray(bh); gap = ndi.distance_transform_edt(bh == 0).astype(np.float32); px = lambda x, z: (min(5119, max(0, int(z + HALF))), min(5119, max(0, int(x + HALF))))

# ---------- the sea ----------
if "sea" in CITY:  # how far every point of the terrain grid is from the coast, positive on land, in eighths of a metre
    PAD = 300; n = SIZE + 2 * PAD; im = Image.new("L", (n, n), 0); d = ImageDraw.Draw(im); at_px = lambda p: (p[0] + HALF + PAD, p[1] + HALF + PAD); coasts = [geo(e) for e in A if e.get("tags", {}).get("natural") == "coastline"]
    for c in coasts: d.line([at_px(p) for p in c], fill=1, width=2)
    parts, _ = ndi.label(np.asarray(im) == 0); sx, sz = at_px(xy(*CITY["sea"])); water = parts == parts[int(sz), int(sx)]
    dist = ndi.gaussian_filter((np.minimum(ndi.distance_transform_edt(~water), 40) - np.minimum(ndi.distance_transform_edt(water), 40)).astype(np.float32), 1.2)
    k = np.linspace(0, SIZE, 2049) + PAD - .5; kz, kx = np.meshgrid(k, k, indexing="ij"); SHORE = np.clip(np.round(128 + 8 * ndi.map_coordinates(dist, (kz, kx), order=1)), 0, 255).astype(np.uint8); print("sea", round(float((SHORE < 128).mean()), 3))
    away = ndi.distance_transform_edt(~water); k = np.linspace(0, SIZE, HN) + PAD - .5; kz, kx = np.meshgrid(k, k, indexing="ij"); off = ndi.map_coordinates(away, (kz, kx), order=1); H = np.minimum(H, 2.6 + .022 * np.maximum(0, off - 12) + .16 * np.maximum(0, off - 550)); H = ndi.gaussian_filter(H, 1.5)  # satellites see the roofs along the water, not the street
    ashore = lambda x, z: float(dist[min(n - 1, max(0, int(z + HALF + PAD))), min(n - 1, max(0, int(x + HALF + PAD)))])
else: ashore = lambda x, z: 99.

# ---------- streets ----------
HALFW = dict(trunk=6, primary=5.6, secondary=5, tertiary=4.2, residential=3.2, unclassified=3.2, living_street=2.8, trunk_link=3.6, primary_link=3.6, secondary_link=3.4, tertiary_link=3.2, pedestrian=3)
ways = [e for e in R if e["tags"]["highway"] in HALFW and e["tags"].get("area") != "yes" and e["tags"].get("tunnel") != "yes" and not e["tags"].get("layer", "0").startswith("-") and len(e["nodes"]) == len(e["geometry"])]
use = Counter(n for w in ways for n in set(w["nodes"])); ends = {w["nodes"][i] for w in ways for i in (0, -1)}; where = {}; segs = []
for w in ways:
    t = w["tags"]; one = t.get("oneway") in ("yes", "1", "-1") or t.get("junction") == "roundabout"; half = HALFW[t["highway"]]
    if half >= 5 and not one: half += 1.4
    walk = t["highway"] == "pedestrian"; pts, ids = geo(w), w["nodes"]
    if t.get("oneway") == "-1": pts, ids = pts[::-1], ids[::-1]
    cur = []
    for n, p in zip(ids, pts):
        if not inside(p, 12):
            if len(cur) > 1: segs.append((cur, half, one, walk))
            cur = []; continue
        where[n] = p; cur.append(n)
        if len(cur) > 1 and (use[n] > 1 or n in ends): segs.append((cur, half, one, walk)); cur = [n]
    if len(cur) > 1: segs.append((cur, half, one, walk))
while True:  # join pieces that simply continue each other
    at_node = defaultdict(list)
    for i, s in enumerate(segs):
        at_node[s[0][0]].append(i); at_node[s[0][-1]].append(i)
    gone, new = set(), []
    for n, l in at_node.items():
        if len(l) != 2 or l[0] == l[1] or gone & set(l): continue
        a, b = segs[l[0]], segs[l[1]]
        if a[2:] != b[2:] or abs(a[1] - b[1]) > .9: continue
        if a[0][-1] != n: a, b = b, a
        if a[0][-1] != n or b[0][0] != n:
            if a[2]: continue
            p = a[0] if a[0][-1] == n else a[0][::-1]; q = b[0] if b[0][0] == n else b[0][::-1]
        else: p, q = a[0], b[0]
        if p[0] == q[-1]: continue
        gone |= set(l); new.append((p + q[1:], min(a[1], b[1]), a[2], a[3]))
    if not new: break
    segs = [s for i, s in enumerate(segs) if i not in gone] + new
adj = defaultdict(set)
for s in segs: adj[s[0][0]].add(s[0][-1]); adj[s[0][-1]].add(s[0][0])
seen, best = set(), set()
for n in adj:
    if n in seen: continue
    comp, todo = {n}, [n]
    while todo:
        for m in adj[todo.pop()]:
            if m not in comp: comp.add(m); todo.append(m)
    seen |= comp; best = max(best, comp, key=len)
segs = [s for s in segs if s[0][0] in best]; index = {}; nodes, edges = [], []
def resample(p, step=11):
    out = [p[0]]
    for a, b in zip(p, p[1:]):
        n = max(1, math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / step)); out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out
length = lambda p: sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(p, p[1:]))
for ids, half, one, walk in segs:
    p = resample(simplify([where[n] for n in ids], .25)); L = length(p)
    if L < 1: continue
    for n in (ids[0], ids[-1]):
        if n not in index: index[n] = len(nodes); nodes.append(where[n])
    room = float(np.percentile([gap[px((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)] for a, b in zip(p, p[1:])], 15)); half = max(1.7, min(half, room - 1.3)); kerb = max(half + .3, min(half + 1.7, room - .55))
    if half < 2.4 and min(gap[px(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)] for a, b in zip(p, p[1:]) for f in (0, .2, .4, .6, .8, 1)) < 1.25: walk = True  # too tight for a car
    edges.append((index[ids[0]], index[ids[-1]], half, kerb, one, walk, p, L))
print("street nodes", len(nodes), "edges", len(edges), "km", round(sum(e[7] for e in edges) / 1000), "walk", sum(e[5] for e in edges), "oneway", sum(e[4] for e in edges))
wide = defaultdict(list)
for e in edges:
    if e[2] >= 2.4 and not e[5]:
        for a, b in zip(e[6], e[6][1:]):
            for c in {(int((a[0] + (b[0] - a[0]) * f) // 16), int((a[1] + (b[1] - a[1]) * f) // 16)) for f in (0, .5, 1)}: wide[c].append((*a, b[0] - a[0], b[1] - a[1], e[2] * .5 + 1.5))
def aside(x, z):
    """Moves the corner of a house out of the lane it stands in."""
    ci, cj = int(x // 16), int(z // 16)
    for i in (ci - 1, ci, ci + 1):
        for j in (cj - 1, cj, cj + 1):
            for ax, az, dx, dz, need in wide.get((i, j), ()):
                t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); qx, qz = ax + dx * t, az + dz * t; l = math.hypot(x - qx, z - qz)
                if .05 < l < need: x, z = qx + (x - qx) / l * need, qz + (z - qz) / l * need
    return x, z
kept, moved = [], 0
for b in blds:
    p = [aside(*q) for q in b[0]]; moved += p != list(map(tuple, b[0])); old, now = area(b[0]), area(p)
    if now * old > 0 and abs(now) > .35 * abs(old): kept.append((p, *b[1:]))
print("houses out of the road", moved, "dropped", len(blds) - len(kept)); blds = kept
rd, d, k = canvas(5120)
for e in edges: d.line([((x + HALF) * k, (z + HALF) * k) for x, z in e[6]], fill=255, width=max(2, round(e[2] * 2)))
rd = np.asarray(rd); street = ndi.distance_transform_edt(rd == 0).astype(np.float32)

# ---------- ground: 0 paved, 1 green, 2 bare earth, 3 marble, 4 sports, 5 building ----------
GN = 2048; im, d, k = canvas(GN); woods, parks, digs = [], [], []
def paint(e, v, keep=None):
    for r in rings(e):
        if len(r) < 4: continue
        d.polygon([((x + HALF) * k, (z + HALF) * k) for x, z in r], fill=v)
        if keep is not None: keep.append(r)
kinds = lambda e: (e.get("tags", {}), e["type"] != "node")
for test, v, keep in ((lambda t: t.get("landuse") in ("grass", "forest", "recreation_ground", "meadow") or t.get("leisure") in ("park", "garden", "playground"), 1, parks), (lambda t: t.get("historic") in ("archaeological_site", "ruins") and "building" not in t, 2, digs), (lambda t: t.get("natural") in ("wood", "scrub"), 1, woods), (lambda t: t.get("natural") == "bare_rock", 2, None),
                      (lambda t: t.get("place") == "square" and t.get("leisure") != "park" or t.get("highway") == "pedestrian" and t.get("area") == "yes", 3, None), (lambda t: t.get("leisure") in ("pitch", "stadium"), 4, None)):
    for e in A:
        t, shape = kinds(e)
        if shape and test(t) and (e["type"] == "relation" or e["geometry"][0] == e["geometry"][-1]): paint(e, v, keep)
for p, *_ in blds: d.polygon([((x + HALF) * k, (z + HALF) * k) for x, z in p], fill=5)
if "marble" in CITY: d.line([((x + HALF) * k, (z + HALF) * k) for x, z in CITY["marble"]], fill=3, width=4)
ground = np.asarray(im).copy()
if "sea" in CITY: ground[SHORE[:2048, :2048] < 128 - 8 * 5] = 2  # the sea bed
print("ground", {i: round(float((ground == i).mean()), 3) for i in range(6)})

# ---------- trees and lamps ----------
TREE = ["pine", "broadleaf", "cypress", "olive", "palm", "bush", "streetlight"]; trees = []; taken = set()
OPEN = CITY["open"]
def ramp(x, z):
    """Steps and paths that stay free."""
    if "ramp" not in CITY: return False
    ax, az, dx, dz = CITY["ramp"]; t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return math.hypot(x - ax - dx * t, z - az - dz * t) < 10
def view(x, z):
    """Nothing may grow tall between a look-out and what is seen from it."""
    for ax, az, bx, bz, far, wide in CITY["views"]:
        dx, dz = bx - ax, bz - az; L = math.hypot(dx, dz); a = ((x - ax) * dx + (z - az) * dz) / L
        if -14 < a < far and abs((x - ax) * dz - (z - az) * dx) / L < wide + a * .3: return True
    return False
lanes = defaultdict(list)
for e in edges:
    for a, b in zip(e[6], e[6][1:]):
        for c in {(int((a[0] + (b[0] - a[0]) * f) // 16), int((a[1] + (b[1] - a[1]) * f) // 16)) for f in (0, .5, 1)}: lanes[c].append((*a, b[0] - a[0], b[1] - a[1], e[2]))
def in_road(x, z, margin):
    ci, cj = int(x // 16), int(z // 16)
    for i in (ci - 1, ci, ci + 1):
        for j in (cj - 1, cj, cj + 1):
            for ax, az, dx, dz, half in lanes.get((i, j), ()):
                t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
                if math.hypot(ax + dx * t - x, az + dz * t - z) < half + margin: return True
    return False
def plant(x, z, kind, yaw=None, gapx=3.):
    if kind not in (6, 9) and (any(math.hypot(x - a, z - b) < r for a, b, r in OPEN) or view(x, z) or ramp(x, z)): return
    if not inside((x, z)) or ashore(x, z) < 1.6 or gap[px(x, z)] < (1.2 if kind == 6 else 2) or in_road(x, z, .45 if kind in (6, 9) else 1.5): return
    c = (int(x // gapx), int(z // gapx))
    if c in taken: return
    taken.add(c); trees.append((x, z, kind, int((yaw if yaw is not None else rnd.random() * 6.283) / 6.2832 * 255) % 256))
for e in edges:  # lamps on alternate sides, and the bitter orange trees of the pavements
    p, L = e[6], e[7]
    if L < 26 or e[3] - e[2] < .7: continue
    run, nxt, side = 0, 10, 1
    for a, b in zip(p, p[1:]):
        l = math.hypot(b[0] - a[0], b[1] - a[1]); dx, dz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
        while nxt < run + l:
            if nxt > L - 8: break
            s, o = nxt - run, e[2] + .55; lamp = side % 3 == 0; sg = 1 if side % 2 else -1; plant(a[0] + dx * s - dz * o * sg, a[1] + dz * s + dx * o * sg, 6 if lamp else 1 + 8 if rnd.random() < .62 else 9, math.atan2(dz * sg, dx * sg) % 6.2832 if lamp else None); nxt += 9 + rnd.random() * 3; side += 1
        run += l
for e in A:
    if e["type"] == "node" and e.get("tags", {}).get("natural") == "tree": plant(*xy(e["lat"], e["lon"]), 1 if rnd.random() < .7 else 2)
def scatter(polys, per, mix, cap):
    for r in polys:
        xs, zs = [q[0] for q in r], [q[1] for q in r]; m = Image.new("L", (max(1, int(max(xs) - min(xs)) + 1), max(1, int(max(zs) - min(zs)) + 1))); ImageDraw.Draw(m).polygon([(x - min(xs), z - min(zs)) for x, z in r], fill=1); m = np.asarray(m)
        for _ in range(min(cap, int(m.sum() / per))):
            x, z = rnd.random() * m.shape[1], rnd.random() * m.shape[0]
            if m[int(z), int(x)]: plant(x + min(xs), z + min(zs), rnd.choice(mix), None, 4.5)
scatter(woods, 42, [0, 0, 0, 0, 2, 5], 16000); scatter(parks, 75, [0, 1, 1, 1, 2, 3, 4, 5], 9000); scatter(digs, 130, [0, 0, 3, 3, 2, 5], 4200)
print("trees", len(trees), Counter(t[2] for t in trees))

# ---------- places ----------
near = lambda x, z: min(edges, key=lambda e: min((q[0] - x) ** 2 + (q[1] - z) ** 2 for q in e[6]))
cells = defaultdict(list)
for b in blds:
    xs, zs = [q[0] for q in b[0]], [q[1] for q in b[0]]
    for i in range(int(min(xs) // 64), int(max(xs) // 64) + 1):
        for j in range(int(min(zs) // 64), int(max(zs) // 64) + 1): cells[i, j].append(b[0])
indoors = lambda x, z: any(within(p, x, z) for p in cells[x // 64, z // 64])
def kerbs(x, z, r, n):
    """Free spots on the pavement around a point, spread out."""
    out = []
    for e in sorted(edges, key=lambda e: rnd.random()):
        if e[7] < 22 or e[3] - e[2] < .45: continue
        i = len(e[6]) // 2; a, b = e[6][i - 1], e[6][i]; l = math.hypot(b[0] - a[0], b[1] - a[1])
        if math.hypot(a[0] - x, a[1] - z) > r or l < 1: continue
        for sg in (1, -1):
            o = min(e[3] + .1, e[2] + 1.6); q = ((a[0] + b[0]) / 2 - (b[1] - a[1]) / l * o * sg, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * o * sg)
            if ashore(*q) < 2 or gap[px(*q)] < .7 or "strict" in CITY and indoors(*q) or street[px(*q)] < .3 or any(math.hypot(q[0] - w[0], q[1] - w[1]) < r * .25 for w in out): continue
            out.append((round(q[0], 1), round(q[1], 1))); break
        if len(out) == n: break
    return out
towns, boxes = [], []
for i, name, la, lo in CITY["hoods"]:
    x, z = xy(la, lo); k9 = kerbs(x, z, 230, 10); towns.append(dict(id=i, name=name, x=round(x), z=round(z), doors=k9[:9])); print(name, len(k9))
    if i not in CITY["nobox"]:
        b = min(kerbs(x, z, 260, 24), key=lambda q: math.hypot(q[0] - x, q[1] - z) if q not in k9[:9] else 1e9); e = near(*b); q = min(e[6], key=lambda q: math.hypot(q[0] - b[0], q[1] - b[1])); boxes.append(dict(id=i, name=name, x=b[0], z=b[1], yaw=round(math.atan2(q[0] - b[0], q[1] - b[1]), 2)))
find = lambda i, src=A: next(e for e in src if e["id"] == i)
shape = lambda i, src=A, tol=1.5: [[round(a, 1), round(b, 1)] for a, b in ring(max(rings(find(i, src)), key=lambda r: abs(area(r[:-1]))), tol)]
ramparts = []  # the city walls in pieces, without those that a street or a house has replaced
for e in A:
    if e.get("tags", {}).get("barrier") != "city_wall" or e["type"] != "way" or e["id"] in CITY["skip"] or fort(e["tags"]) or any(math.hypot(q[0] - a, q[1] - c) < r for q in geo(e)[:1] for a, c, r in OPEN): continue
    cur = []; line = resample(simplify(geo(e), .6), 7)
    for a, b in zip(line, line[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if inside(a, 20) and inside(b, 20) and gap[px(*m)] > .5 and not any(in_road(*q, 1.6) for q in (a, m, b)): cur = cur or [a]; cur.append(b)
        else: ramparts.append(cur); cur = []
    ramparts.append(cur)
quays = []  # the coast inside the map, land on the left
for c in coasts if "sea" in CITY else []:
    cur = []
    for q in resample(simplify(c, .4), 60) + [(1e9, 1e9)]:
        if inside(q, 2): cur.append(q)
        else:
            if len(cur) > 1: quays.append(simplify(cur, .4))
            cur = []
ramparts = [[[round(v, 1) for v in q] for q in simplify(r, .5)] for r in ramparts if len(r) > 1]
json.dump(dict(towns=towns, boxes=boxes, **{n: shape(i, dict(A=A, B=B)[src], tol) for n, (i, src, tol) in CITY["shapes"].items()}, points={n: [round(v, 1) for v in xy(la, lo)] for n, la, lo in CITY["points"]}, **(dict(ramparts=ramparts) if ramparts else {}), **(dict(coast=[[[round(v, 1) for v in q] for q in r] for r in quays]) if "sea" in CITY else {})), open(f"{ROOT}/src/world/{NAME}/places.json", "w"), separators=(",", ":"))

# ---------- write ----------
i16 = lambda v: np.round(np.array(v, dtype=float).reshape(-1) * 10).astype("<i2"); sec = {}
q = np.round(H / .02).astype(np.int32); sec["height"] = np.diff(q, axis=1, prepend=0).astype("<i2"); sec["far"] = np.round(F).astype("<i2"); sec["ground"] = ground.astype(np.uint8)
if "sea" in CITY: sec["shore"] = SHORE
if os.path.isdir(f"{SRC}/rim") and os.listdir(f"{SRC}/rim"):  # mountains too far to model, as the height of the skyline in each direction, in two layers
    rim, rat = mosaic("rim", 8); rim = ndi.gaussian_filter(rim, .6); az = np.radians(np.arange(720) / 2); layers = []
    for d0, d1 in ((28e3, 55e3), (55e3, 118e3)): d = np.arange(d0, d1, 250.)[:, None]; hh = ndi.map_coordinates(rim, rat(np.sin(az) * d, -np.cos(az) * d), order=1, mode="nearest") - d * d / (2 * 7.3e6); layers.append(np.maximum((hh / d).max(0), 0) * 1e4)
    sec["rim"] = np.round(np.array(layers)).astype("<i2"); print("skyline", [round(float(l.max()) / 100, 1) for l in layers], "% steepest, towards", [int(l.argmax() / 2) for l in layers])
sec["nodes"] = i16(nodes); sec["edges"] = np.array([[a, b] for a, b, *_ in edges], dtype="<u2"); sec["shape"] = np.array([[round(e[2] * 20), round(e[3] * 20), e[4] * 1 + e[5] * 2, len(e[6])] for e in edges], dtype=np.uint8 if max(len(e[6]) for e in edges) < 256 else "<u2"); print("points per edge", max(len(e[6]) for e in edges), sec["shape"].dtype); sec["shape"] = sec["shape"].astype("<u2"); sec["line"] = i16([c for e in edges for q in e[6] for c in q])
walls = []; roof = Image.new("F", (5120, 5120), -999.); d = ImageDraw.Draw(roof); level = lambda p: float(ndi.map_coordinates(H, [[(q[1] / SIZE + .5) * (HN - 1) for q in p], [(q[0] / SIZE + .5) * (HN - 1) for q in p]], order=1, mode="nearest").min()); base = [level(b[0]) for b in blds]
for top, p in sorted(((b[1] + g0, b[0]) for b, g0 in zip(blds, base)), key=lambda t: t[0]): d.polygon([(x + HALF, z + HALF) for x, z in p], fill=top)
roof = np.asarray(roof)  # how high the houses reach above the sea: on a slope, neighbours do not start at the same level
for (p, h, kind, a), low in zip(blds, base):
    for (x0, z0), (x1, z1) in zip(p, p[1:] + p[:1]):
        l = math.hypot(x1 - x0, z1 - z0); nx, nz = (z1 - z0) / l, -(x1 - x0) / l; mid = ((x0 + x1) / 2, (z0 + z1) / 2); out = [px(x0 + (x1 - x0) * f + nx * 1.3, z0 + (z1 - z0) * f + nz * 1.3) for f in (.1, .25, .5, .75, .9)]; side = max(0, min(min(127, 2 * (roof[q] - low)) if bh[q] else 0 for q in out)); walls.append(int(side) << 1 | int(min(bh[q] for q in out[1:4]) == 0 and l > 3 and street[px(mid[0] + nx * 2, mid[1] + nz * 2)] < 9))
sec["bld"] = np.array([[len(p), round(h * 2), kind] for p, h, kind, _ in blds], dtype=np.uint8); sec["corner"] = i16([c for b in blds for q in b[0] for c in q]); sec["wall"] = np.array(walls, dtype=np.uint8); print("walls hidden", round(sum(1 for w in walls if w > 1) / len(walls), 2), "to a street", round(sum(w & 1 for w in walls) / len(walls), 2))
sec["tree"] = i16([c for t in trees for c in t[:2]]); sec["treek"] = np.array([[t[2], t[3]] for t in trees], dtype=np.uint8)
body, head = b"", {}
for n, v in sec.items(): v = np.ascontiguousarray(v); body += b"\0" * (-len(body) % 4); head[n] = [len(body), v.size, {1: "u1", 2: "i2"}[v.itemsize] if v.dtype.kind != "u" or v.itemsize == 1 else "u2"]; body += v.tobytes()
j = json.dumps(dict(size=SIZE, heights=HN, far=[FN, FS], ground=GN, sections=head)).encode(); j += b" " * (-len(j) % 4); raw = struct.pack("<I", len(j)) + j + body; z = gzip.compress(raw, 9, mtime=0); open(f"{ROOT}/public/maps/{NAME}.map", "wb").write(z); print("map", len(raw) // 1024, "KB,", len(z) // 1024, "KB packed")
