"""Procedurally models every original asset in the game and exports GLBs.

Usage: blender -b --factory-startup -P build_models.py -- <out_dir> [name ...]

Conventions: metres, origin on the ground, model faces -Y in Blender (= +Z in three.js).
Colour is baked to vertex colours so each prop is one or two draw calls:
material "Vtx" (lit) and material "Glow" (emissive, tinted by vertex colour).
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, noise

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(ARGS[0]); ONLY = set(ARGS[1:])
os.makedirs(OUT, exist_ok=True)
MODELS = {}


def model(fn):
    MODELS[fn.__name__] = fn
    return fn


# ---------- helpers ----------
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def finish(ob, color, glow=False, smooth=False, bevel=0.0, seg=2):
    if bevel:
        m = ob.modifiers.new("b", "BEVEL"); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier="b")
    me = ob.data
    attr = me.color_attributes.new("Col", 'FLOAT_COLOR', 'CORNER')
    rgb = srgb(color)
    for d in attr.data:
        d.color = (*rgb, 1)
    me.color_attributes.active_color = attr
    me.materials.clear(); me.materials.append(bpy.data.materials["Glow" if glow else "Vtx"])
    for p in me.polygons:
        p.use_smooth = smooth
    return ob


def place(ob, loc=(0, 0, 0), rot=(0, 0, 0)):
    ob.location = loc; ob.rotation_euler = rot
    return ob


def box(size, loc, color, rot=(0, 0, 0), bevel=0.0, taper=None, **k):
    """taper=(sx,sy): scale of the top face relative to the bottom."""
    bpy.ops.mesh.primitive_cube_add(size=1); ob = bpy.context.object
    for v in ob.data.vertices:
        if taper and v.co.z > 0:
            v.co.x *= taper[0]; v.co.y *= taper[1]
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    return place(finish(ob, color, bevel=bevel, **k), loc, rot)


def cyl(r, h, loc, color, rot=(0, 0, 0), r2=None, n=16, bevel=0.0, smooth=True, **k):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    ob = finish(bpy.context.object, color, bevel=bevel, **k)
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = len(p.vertices) == 4
    return place(ob, loc, rot)


def ball(r, loc, color, scale=(1, 1, 1), sub=2, jitter=0, smooth=True, seed=0, **k):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r); ob = bpy.context.object
    for v in ob.data.vertices:
        if jitter:
            v.co *= 1 + jitter * noise.noise(v.co * (1.6 / r) + Vector((seed * 7.3, 0, 0)))
        v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    return place(finish(ob, color, smooth=smooth, **k), loc)


def lathe(profile, color, n=32, loc=(0, 0, 0), smooth=True, **k):
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (i * math.tau / n for i in range(n))])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    me = bpy.data.meshes.new("lathe"); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new("lathe", me); bpy.context.collection.objects.link(ob)
    return place(finish(ob, color, smooth=smooth, **k), loc)


def mesh(verts, faces, color, loc=(0, 0, 0), rot=(0, 0, 0), **k):
    me = bpy.data.meshes.new("m"); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new("m", me); bpy.context.collection.objects.link(ob)
    return place(finish(ob, color, **k), loc, rot)


def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    ob = bpy.context.object; ob.name = name
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return ob


def wheel(name, r, w, loc):
    parts = [cyl(r, w, (0, 0, 0), "17181c", rot=(0, math.pi / 2, 0), n=20, bevel=.03),
             cyl(r * .62, w + .02, (0, 0, 0), "c9ccd1", rot=(0, math.pi / 2, 0), n=12),
             cyl(r * .2, w + .05, (0, 0, 0), "50545c", rot=(0, math.pi / 2, 0), n=8)]
    for i in range(5):
        a = i * math.tau / 5
        parts.append(box((w + .04, r * .16, r * .5), (0, math.cos(a) * r * .34, math.sin(a) * r * .34), "8d929b", rot=(a + math.pi / 2, 0, 0)))
    ob = join(parts, name); ob.location = loc
    return ob


# ---------- aliens ----------
HULL, HULL2, VIO, CYAN = "2b2438", "44375c", "b04dff", "3df5e6"


def blocks(items, color, **k):
    """Many tapered boxes in one mesh. Each is (x, y, z, wide, deep, high, turn, taper); a negative height hangs down."""
    verts, faces = [], []
    for x, y, z, w, d, h, a, tp in items:
        n, c, s = len(verts), math.cos(a), math.sin(a)
        for top in (0, 1):
            q = tp if top else 1
            for sx, sy in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)):
                u, v = sx * w * q, sy * d * q
                verts.append((x + u * c - v * s, y + u * s + v * c, z + h * top))
        quads = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        faces += [tuple(n + i for i in (q if h > 0 else q[::-1])) for q in quads]
    return mesh(verts, faces, color, **k)


# (radius, height) of the hull. src/world/mothership.ts holds the same numbers for collision.
SHIP_TOP = [(0, 6), (6, 5.9), (6.4, 5.2), (13, 4.7), (13.4, 4.1), (22, 3.3), (22.4, 2.8), (31, 2.0), (31.4, 1.6), (40, .9), (45, .3)]
SHIP_BELOW = [(45, .3), (44.6, -.6), (38, -1.3), (37.6, -1.0), (35.6, -1.15), (35.2, -1.7), (25, -2.7), (24.6, -2.3), (22.6, -2.45), (22.2, -3.0), (12, -3.8), (11.6, -3.3), (9.6, -3.4), (9.2, -4.1), (0, -4.2)]


def height_at(profile, r):
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        if min(r0, r1) <= r <= max(r0, r1) and r0 != r1:
            return z0 + (z1 - z0) * (r - r0) / (r1 - r0)
    return profile[-1][1]


@model
def mothership():
    """5.8 km wide in the game: 45 units of radius, stretched there to SHIP.wide by SHIP.tall."""
    p = [lathe(SHIP_TOP, HULL, n=120, smooth=False), lathe(SHIP_BELOW, HULL, n=120, smooth=False)]
    for r, w, col in ((6.2, .1, CYAN), (13.2, .12, VIO), (22.2, .12, VIO), (31.2, .14, VIO)):   # light along the terraces
        z = height_at(SHIP_TOP, r) + .06; p.append(lathe([(r - w, z), (r + w, z)], col, n=120, glow=True))
    for r, w, col in ((36.6, .32, VIO), (23.6, .32, VIO), (10.6, .4, CYAN)):                        # and in the trenches underneath
        z = height_at(SHIP_BELOW, r) - .03; p.append(lathe([(r + w, z), (r - w, z)], col, n=120, glow=True))
    p.append(lathe([(45.05, .42), (45.25, .3), (45.05, .16)], CYAN, n=120, glow=True))
    p.append(lathe([(7.4, -3.95), (7, -4.7), (5.5, -5.4), (0, -5.6)], CYAN, n=48, glow=True))
    rnd = random.Random(4); top, low, light, dark = [], [], [], []
    for i in range(1500):   # a city on top
        r = 45 * math.sqrt(rnd.uniform(.02, .94)); a = rnd.random() * math.tau; s = rnd.random() ** 2.4
        if min(abs(r - k) for k in (6.2, 13.2, 22.2, 31.2)) < .7: continue
        (top if i % 3 else dark).append((math.cos(a) * r, math.sin(a) * r, height_at(SHIP_TOP, r) - .1, .25 + s * 1.7, .25 + rnd.random() * 1.3, .15 + s * 1.0, a, rnd.uniform(.6, 1)))
    for i in range(1300):   # and machinery below
        r = 45 * math.sqrt(rnd.uniform(.07, .93)); a = rnd.random() * math.tau; s = rnd.random() ** 2.6
        if min(abs(r - k) for k in (36.6, 23.6, 10.6)) < 1.5: continue
        (low if i % 3 else dark).append((math.cos(a) * r, math.sin(a) * r, height_at(SHIP_BELOW, r) + .1, .25 + s * 1.5, .25 + rnd.random() * 1.6, -(.15 + s * .75), a, rnd.uniform(.55, 1)))
    for i in range(24):     # ribs that run from the core to the rim
        a = i * math.tau / 24
        for r0, r1 in ((12.4, 22), (25.4, 35)) if i % 2 else ((12.4, 22), (25.4, 35), (38.4, 44)):
            r = (r0 + r1) / 2; z = height_at(SHIP_BELOW, r); tilt = math.atan2(height_at(SHIP_BELOW, r1 - .1) - height_at(SHIP_BELOW, r0 + .1), r1 - r0)
            p.append(box((.75 if i % 2 else 1.3, r1 - r0, .5), (math.cos(a) * r, math.sin(a) * r, z), HULL2, rot=(tilt, 0, a - math.pi / 2)))
            if i % 2 == 0: p.append(box((.22, r1 - r0 - .8, .12), (math.cos(a) * r, math.sin(a) * r, z - .27), VIO, rot=(tilt, 0, a - math.pi / 2), glow=True))
    for i in range(8):      # towers, and claws round the core
        a = i * math.tau / 8 + .2
        p += [cyl(.8, 5.5, (math.cos(a) * 17, math.sin(a) * 17, 6), HULL2, r2=.12, n=6), cyl(1.1, 3.4, (math.cos(a) * 9.6, math.sin(a) * 9.6, -5.2), HULL2, r2=.2, n=6, rot=(math.pi, 0, 0))]
    p += [blocks(top, HULL2), blocks(low, HULL2), blocks(dark, "191526")]
    join(p, "Mothership")


# ---------- the air war ----------
def loft(sections, color, n=18, **k):
    """A body skinned over cross-sections (y, z, half width, half height, squareness); 2 is an ellipse, more is boxier."""
    vs, fs = [], []
    for y, z, w, h, q in sections:
        for i in range(n):
            a = i * math.tau / n; c, s = math.cos(a), math.sin(a); vs.append((math.copysign(abs(c) ** (2 / q), c) * w, y, z + math.copysign(abs(s) ** (2 / q), s) * h))
    for r in range(len(sections) - 1):
        for i in range(n): a, b = r * n + i, r * n + (i + 1) % n; fs.append((a, b, b + n, a + n))
    fs += [tuple(range(n)), tuple(range((len(sections) - 1) * n, len(sections) * n))[::-1]]; return mesh(vs, fs, color, smooth=True, **k)


def plate(pts, t, color, axis=2, **k):
    """A flat panel from an outline, thinner towards its last two corners."""
    n = len(pts); vs = []
    for s in (-1, 1):
        for i, p in enumerate(pts): v = list(p); v[axis] += s * t * (.35 if i in (1, 2) else 1) / 2; vs.append(tuple(v))
    return mesh(vs, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], color, **k)


# ---------- pickups and props ----------


# ---------- buildings / landmarks ----------
def roof(w, d, h, z, color, over=.5):
    x, y = w / 2 + over, d / 2 + over
    return mesh([(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z), (0, -y, z + h), (0, y, z + h)], [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5), (0, 3, 2, 1)], color)


def shutters(x, y, z, side, blue, w=1.0, h=1.35):
    """A window with a pair of open shutters. side: 0 faces -y, 1 faces +x, 2 faces +y, 3 faces -x."""
    dx, dy = ((1, 0), (0, 1), (1, 0), (0, 1))[side]; nx, ny = ((0, -1), (1, 0), (0, 1), (-1, 0))[side]
    def slab(off, width, height, depth, col): return box((width if dx else depth, width if dy else depth, height), (x + dx * off + nx * depth / 2, y + dy * off + ny * depth / 2, z), col)
    return [slab(0, w, h, .08, "31465a"), slab(0, .07, h, .12, blue), slab(0, w, .07, .12, blue), slab(-w * .78, w * .52, h + .1, .1, blue), slab(w * .78, w * .52, h + .1, .1, blue), slab(0, w + .3, .12, .22, "fdfaf2")]


def cycladic(blue, wall="fbf9f2"):
    """Whitewashed cube house: flat roof, outside stair, blue woodwork and a vine pergola."""
    p = [box((10, 9, 3.5), (0, 0, 1.75), wall, bevel=.14), box((5.6, 5.4, 2.9), (1.8, 1.6, 4.8), wall, bevel=.14), box((5, 4.6, 3), (-5.2, -3, 1.5), wall, bevel=.12), box((10.3, 9.3, .35), (0, 0, .17), "cfc8ba")]
    for w, d, x, y, z in ((10, 9, 0, 0, 3.5), (5.6, 5.4, 1.8, 1.6, 6.25), (5, 4.6, -5.2, -3, 3)):  # low parapets
        p += [box((w, .28, .4), (x, y + s * (d / 2 - .14), z + .2), wall, bevel=.06) for s in (-1, 1)] + [box((.28, d, .4), (x + s * (w / 2 - .14), y, z + .2), wall, bevel=.06) for s in (-1, 1)]
    for i in range(9): p.append(box((1.1, .42, .39 * (i + 1)), (5.5, -3.6 + i * .42, .195 * (i + 1)), wall))
    p += [box((1.25, .14, 2.25), (1, -4.52, 1.3), blue), box((1.55, .1, 2.5), (1, -4.5, 1.35), "e4ddcd"), box((3.2, .14, 2.3), (-5.2, -5.32, 1.2), blue)]
    p += shutters(3.4, -4.5, 2, 0, blue) + shutters(-1.4, -4.5, 2, 0, blue) + shutters(5, 2.4, 2, 1, blue) + shutters(-5, 2.4, 2, 3, blue) + shutters(-2.4, 4.5, 2, 2, blue) + shutters(2.4, 4.5, 2, 2, blue) + shutters(1.8, -1.1, 4.9, 0, blue) + shutters(4.6, 1.8, 4.9, 1, blue)
    for x in (-.6, 3.9): p.append(cyl(.09, 2.7, (x, -6.7, 1.5), "8a6a48", n=8))
    p += [box((5.2, .12, .12), (1.65, y, 2.86), "8a6a48") for y in (-6.7, -4.7)] + [box((.09, 2.6, .09), (-.6 + i * .75, -5.7, 2.96), "8a6a48") for i in range(7)]
    p += [ball(.62, (-.3 + i * .95, -5.6 + (i % 2) * .5, 3.12), ("5f7d3a", "d6337c")[i in (1, 2, 4)], scale=(1, 1.1, .42), jitter=.3, seed=i) for i in range(5)]
    p += [cyl(.3, .5, (x, -4.95, .55), "c4704a", r2=.38, n=12) for x in (-.1, 2.1)] + [ball(.4, (x, -4.95, 1.05), "4f7a3c", jitter=.3, seed=7) for x in (-.1, 2.1)]
    return join(p, "House")


def village(wall, roofc, blue):
    """Two-room house under a clay-tile roof."""
    p = [box((10, 9, 3.4), (0, 0, 1.7), wall), box((10.3, 9.3, .4), (0, 0, .2), "b3a892"), roof(10, 9, 2, 3.4, roofc), box((5, 4.6, 3), (-5.2, -3, 1.5), wall), box((5.4, 5, .22), (-5.2, -3, 3.1), roofc), box((3.2, .12, 2.3), (-5.2, -5.32, 1.2), blue),
         box((1.2, .12, 2.2), (1, -4.52, 1.3), blue), box((1.6, .1, 2.5), (1, -4.5, 1.35), "e4ddcd"), box((4.4, 2, .2), (2, -5.4, .3), "cfc8ba"), box((4.6, 2.2, .18), (2, -5.5, 3), roofc), box((.8, .8, 1.6), (3, 2, 5), "fbf9f2"), box((1, 1, .14), (3, 2, 5.85), roofc)]
    for k in range(9): p += [box((.14, 9.9, .1), (s * (.35 + k * .6), 0, 5.4 - (.35 + k * .6) * 2 / 5.5 + .03), "a34d33", rot=(0, s * .35, 0)) for s in (-1, 1)]
    for x in (0, 4): p.append(cyl(.12, 2.7, (x, -6.4, 1.6), "fbf9f2", n=10))
    return join(p + shutters(3.4, -4.5, 1.95, 0, blue) + shutters(-1.4, -4.5, 1.95, 0, blue) + shutters(5, -1.6, 1.95, 1, blue) + shutters(5, 2, 1.95, 1, blue) + shutters(-5, 2.4, 1.95, 3, blue) + shutters(-2.4, 4.5, 1.95, 2, blue) + shutters(2.4, 4.5, 1.95, 2, blue), "House")


@model
def house_a(): cycladic("1f63b5")


@model
def house_b(): village("fbf9f2", "bd5f3d", "2f7f9e")


@model
def house_c(): village("f1d29a", "b8583c", "3d6b4a")


@model
def church():
    """Whitewashed chapel with a blue dome and a bell gable. The door faces -y."""
    W, B, T = "fdfcf7", "1c5fb8", "e8e2d4"
    dome = [(3.15 * math.cos(t), 8.1 + 3.15 * math.sin(t)) for t in (i * math.pi / 2 / 10 for i in range(11))]
    p = [box((9, 14, 5.2), (0, 0, 2.6), W, bevel=.2), box((9.4, 14.4, .4), (0, 0, .2), T), box((9.3, 14.3, .3), (0, 0, 5.25), T, bevel=.08), cyl(3.1, 3, (0, 1.5, 6.6), W, n=28), cyl(3.35, .3, (0, 1.5, 8), T, n=28), lathe(dome, B, n=32, loc=(0, 1.5, 0)),
         cyl(2.4, 4.2, (0, 7, 2.1), W, n=20), lathe([(2.4 * math.cos(t), 4.2 + 1.8 * math.sin(t)) for t in (i * math.pi / 2 / 8 for i in range(9))], B, n=20, loc=(0, 7, 0)), box((2.1, .16, 3), (0, -7.03, 1.7), B), box((2.6, .12, 3.4), (0, -7, 1.8), T)]
    for x in (-1.9, 0, 1.9): p.append(box((.7, .9, 2.6 + (x == 0) * 0), (x, -6.4, 6.6), W, bevel=.06))
    p += [box((4.5, .9, .5), (0, -6.4, 8.1), W, bevel=.06), box((1.7, .9, 1.5), (0, -6.4, 9), W, bevel=.08), cyl(.34, .55, (-.95, -6.4, 7.35), "b08a3c", r2=.16, n=12), cyl(.34, .55, (.95, -6.4, 7.35), "b08a3c", r2=.16, n=12)]
    for x, y, z in ((0, -6.4, 10.4), (0, 1.5, 11.9)): p += [box((.12, .12, 1.3), (x, y, z), W), box((.75, .12, .12), (x, y, z + .2), W)]
    for i in range(8):
        a = i * math.tau / 8; p.append(box((.5, .1, 1.3), (math.sin(a) * 3.1, 1.5 - math.cos(a) * 3.1, 6.8), "2a3d55", rot=(0, 0, a)))
    for y in (-3, 1, 5): p += [box((.1, .8, 1.6), (s * 4.52, y, 3), "2a3d55") for s in (-1, 1)]
    join(p, "Church")


@model
def windmill():
    """Aegean windmill: white tower, thatched cap, ring of sails."""
    p = [lathe([(3.5, 0), (2.9, 9), (2.9, 9.3)], "fbf9f2", n=26), lathe([(3.5, 9.2), (2.2, 11), (0, 12.8)], "8f7650", n=26), box((1.2, .3, 2.2), (0, -3.42, 1.2), "1f63b5"), cyl(.2, 3.4, (0, -3.8, 9.9), "6b4a30", rot=(math.pi / 2, 0, 0), n=8)]
    for x, z in ((1.5, 5), (-1.3, 6.6)): p.append(box((.7, .3, .9), (x, -2.95, z), "1f63b5"))
    for i in range(12):
        a = i * math.tau / 12; c, s = math.cos(a), math.sin(a); p.append(box((.12, .12, 5.4), (s * 2.7, -5.2, 9.9 + c * 2.7), "6b4a30", rot=(0, a, 0)))
        b = a + .3; pt = lambda r, t: (math.sin(t) * r, -5.2, 9.9 + math.cos(t) * r)
        if i % 2 == 0: p.append(mesh([pt(1.6, a), pt(5.2, a), pt(3.9, b)], [(0, 1, 2), (2, 1, 0)], "f6f0e0"))
        m = a + math.pi / 12; p.append(box((2.75, .05, .05), (math.sin(m) * 5.1, -5.2, 9.9 + math.cos(m) * 5.1), "6b4a30", rot=(0, m, 0)))
    join(p, "Windmill")


@model
def barn():
    """Stone farmhouse and its cistern."""
    p = [box((12, 18, 6), (0, 0, 3), "dccfae"), roof(12, 18, 3, 6, "b8583c", .6), box((4.4, .15, 4.4), (0, -9.05, 2.2), "f4efe4"), box((3.9, .2, 4), (0, -9.08, 2.05), "2f6fa5"), box((.12, .24, 4), (0, -9.12, 2.05), "f4efe4"), box((1.5, .2, 1.5), (0, -9.05, 7), "f4efe4"), box((1.2, .24, 1.2), (0, -9.05, 7), "2f6fa5")]
    rng = random.Random(4)
    for i in range(70):
        s = rng.choice((-1, 1)); p.append(box((.12, rng.uniform(.6, 1.5), rng.uniform(.3, .55)), (s * 6, rng.uniform(-8.2, 8.2), rng.uniform(.4, 5.5)), rng.choice(("c9b98f", "b9aa86", "e6dcc2"))))
    for y in (-5, 0, 5): p += shutters(6, y, 3.2, 1, "2f6fa5") + shutters(-6, y, 3.2, 3, "2f6fa5")
    p += [cyl(2.6, 6, (10, 4, 3), "fbf9f2", n=24), lathe([(2.7, 6), (2.3, 6.8), (1.2, 7.4), (0, 7.6)], "1f63b5", n=24, loc=(10, 4, 0))]
    join(p, "Barn")


def paints():
    for name in ("Vtx", "Glow"):
        m = bpy.data.materials.new(name)
        if hasattr(m, "use_nodes"):
            m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs["Roughness"].default_value = .75
        vc = m.node_tree.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Col"
        m.node_tree.links.new(vc.outputs[0], b.inputs["Base Color"])


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); paints()


for name, fn in MODELS.items():
    if ONLY and name not in ONLY:
        continue
    reset(); fn()
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{name}.glb", export_format='GLB', export_yup=True, export_apply=True, export_vertex_color='ACTIVE', export_texcoords=False)
    print(f"[model] {name:12s} {tris:6d} tris {os.path.getsize(f'{OUT}/{name}.glb') // 1024:5d} KB", flush=True)
