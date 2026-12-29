"""The coastlines of the world map: fine around the cities of the story, coarse where nobody goes.
Data: Natural Earth (public domain), ne_10m_land.geojson and ne_10m_minor_islands.geojson from https://github.com/nvkelso/natural-earth-vector
Usage: python -I world.py <folder with the two files> <project folder>      Writes src/ui/world.json: rings of longitude, latitude in thousandths of a degree, each point relative to the one before."""
import json, math, sys
SRC, ROOT = sys.argv[1:3]
# west, south, east, north, how far a line may be off (degrees), the smallest island that is kept (square degrees)
ZONES = [(18, 34, 34, 42.5, .012, .0012), (8, 8, 62, 48, .05, .02), (62, -12, 146, 46, .1, .08), (-130, 22, -66, 50, .12, .1), (-180, -90, 180, 90, .25, .5)]
zone = lambda x, y: next(z for z in ZONES if z[0] <= x <= z[2] and z[1] <= y <= z[3])
def thin(p):
    keep = [False] * len(p); keep[0] = keep[-1] = True; todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop(); (ax, ay), (bx, by) = p[a], p[b]; dx, dy = bx - ax, by - ay; l = math.hypot(dx, dy); worst, at = 0, -1
        for i in range(a + 1, b):
            x, y = p[i]; d = (abs((x - ax) * dy - (y - ay) * dx) / l if l else math.hypot(x - ax, y - ay)) / zone(x, y)[4]
            if d > worst: worst, at = d, i
        if worst > 1: keep[at] = True; todo += [(a, at), (at, b)]
    return [q for q, k in zip(p, keep) if k]
area = lambda p: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:]))) / 2
out = []
for f in ("ne_10m_land", "ne_10m_minor_islands"):
    for e in json.load(open(f"{SRC}/{f}.geojson"))["features"]:
        g = e["geometry"]
        for poly in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]):
            for ring in poly:
                p = [(q[0], q[1]) for q in ring]; x, y = p[0]
                if area(p) < zone(x, y)[5]: continue
                p = thin(p)
                if len(p) < 4: continue
                r, lx, ly = [], 0, 0
                for x, y in p[:-1]: x, y = round(x * 1000), round(y * 1000); r += [x - lx, y - ly]; lx, ly = x, y
                out.append(r)
data = json.dumps(out, separators=(",", ":")); open(f"{ROOT}/src/ui/world.json", "w").write(data); print(len(out), "rings", sum(map(len, out)) // 2, "points", len(data) // 1024, "KB")
