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


# ---------- vehicles ----------
@model
def van():
    """Pelican Express delivery van."""
    W, O, N = "f4efe4", "ff7a2f", "173a5e"
    p = [box((2.05, 3.5, 1.75), (0, .85, 1.42), W, bevel=.12, seg=3),            # cargo box
         box((2.0, 1.25, .85), (0, -1.45, 1.75), W, bevel=.1, taper=(.9, .62), seg=3),  # cab
         box((2.0, 1.75, .85), (0, -1.75, .92), W, bevel=.14, seg=3),            # nose
         box((2.08, 5.3, .28), (0, 0, .5), "2a2d33", bevel=.05),                 # skirt
         box((2.075, 3.3, .3), (0, .9, 1.05), O), box((2.075, 3.3, .1), (0, .9, 1.32), N),
         box((1.62, .06, .52), (0, -1.985, 1.79), "182634", rot=(-.27, 0, 0)),   # windscreen
         box((1.93, .72, .46), (0, -1.42, 1.8), "182634", bevel=.03, taper=(.95, .75)),
         box((1.2, .06, .2), (0, -2.63, .93), "2a2d33"),
         box((2.1, .2, .22), (0, -2.62, .52), "3a3e46", bevel=.05), box((2.1, .16, .22), (0, 2.62, .52), "3a3e46", bevel=.05),
         box((.9, .04, 1.35), (-.47, 2.6, 1.4), "e6dfd0", bevel=.02), box((.9, .04, 1.35), (.47, 2.6, 1.4), "e6dfd0", bevel=.02),
         box((.1, .1, .3), (.08, 2.64, 1.35), "50545c")]
    for s in (-1, 1):
        p += [box((.36, .06, .2), (s * .76, -2.62, .97), "fff2c4", glow=True), box((.14, .05, .34), (s * .93, 2.62, .95), "ff2a1a", glow=True),
              box((.16, .1, .26), (s * 1.12, -1.75, 1.62), "2a2d33", bevel=.03)]
        for y in (-1.75, 1.65):
            p.append(cyl(.5, .1, (s * 1.0, y, .5), "202228", rot=(0, math.pi / 2, 0), n=20))
        # pelican emblem: body, head, beak
        x = s * 1.035
        p += [ball(.34, (x, .95, 1.78), N, scale=(.06, 1.2, .8)), ball(.17, (x, .5, 2.02), N, scale=(.1, 1, 1)),
              mesh([(x + s * .01, .42, 2.1), (x + s * .01, .42, 1.9), (x + s * .01, -.18, 1.86)], [(0, 1, 2), (2, 1, 0)], O),
              mesh([(x + s * .01, .9, 1.95), (x + s * .01, 1.6, 2.12), (x + s * .01, 1.3, 1.72)], [(0, 1, 2), (2, 1, 0)], N)]
    p += [box((1.5, .5, .2), (0, 0, 2.36), O, bevel=.06)]
    join(p, "Body")
    for n, x, y in (("Wheel_FL", 1, -1.75), ("Wheel_FR", -1, -1.75), ("Wheel_BL", 1, 1.65), ("Wheel_BR", -1, 1.65)):
        wheel(n, .42, .26, (x * .93, y, .42))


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


@model
def saucer():
    p = [lathe([(0, 2.1), (1.4, 1.95), (2.2, 1.3), (4.6, .85), (5.4, .45), (4.8, .1), (2.4, -.35), (0, -.45)], HULL, n=28, smooth=False),
         lathe([(0, 2.7), (.9, 2.5), (1.5, 1.95), (1.6, 1.6)], CYAN, n=20, glow=True),
         lathe([(5.2, .62), (5.55, .45), (5.2, .28)], VIO, n=28, glow=True), lathe([(0, -.65), (1.2, -.55), (1.5, -.3)], CYAN, n=20, glow=True)]
    for i in range(3):
        a = i * math.tau / 3 + math.pi / 6
        p.append(box((.7, 3.6, .5), (math.cos(a) * 4, math.sin(a) * 4, .8), HULL2, rot=(.12, 0, a - math.pi / 2), taper=(.5, .8), bevel=.08))
    join(p, "Saucer")


@model
def alienjet():
    """Alien fighter: a hooked blade round a glowing eye. Faces -Y, 13 m across."""
    p = [loft([(-6.6, .5, .05, .05, 2), (-5, .5, .5, .3, 2), (-2.4, .55, .95, .62, 2.4), (.6, .55, 1.15, .72, 2.4), (3, .5, .85, .5, 2.2), (4.6, .45, .3, .2, 2)], HULL),
         loft([(-3.6, 1.0, .04, .04, 2), (-2.6, 1.12, .34, .22, 2), (-1.2, 1.2, .4, .26, 2), (.2, 1.18, .1, .06, 2)], CYAN, glow=True), ball(.42, (0, -4.6, .3), VIO, scale=(1, 1.3, .7), sub=2, glow=True)]
    for s in (-1, 1):
        p += [plate([(s * .7, -1.6, .55), (s * 6.4, -4.6, .1), (s * 6.0, -2.4, .1), (s * .7, 2.8, .55)], .34, HULL2), plate([(s * 1.4, -.2, .75), (s * 5.5, -2.9, .3), (s * 5.3, -2.5, .3), (s * 1.4, .5, .75)], .1, VIO, glow=True),
              plate([(s * .5, 1.8, .7), (s * 2.6, 4.9, 2.2), (s * 2.3, 5.5, 2.2), (s * .4, 3.8, .7)], .2, HULL), cyl(.42, 1.6, (s * 1.25, 3.2, .45), HULL2, rot=(math.pi / 2, 0, 0), n=8), cyl(.34, .1, (s * 1.25, 4.04, .45), CYAN, rot=(math.pi / 2, 0, 0), n=12, glow=True),
              cyl(.1, 2.2, (s * 6.1, -4.6, .1), HULL, rot=(math.pi / 2, 0, 0), r2=.03, n=6)]
    join(p, "AlienJet")


@model
def spire():
    """Terraforming spire: destroyable mission objective, 34 m tall."""
    p = [lathe([(6, 0), (5, .8), (3, 2), (2.2, 4)], HULL, n=9, smooth=False)]
    for k in range(3):
        for i in range(22):
            t = i / 21; a = k * math.tau / 3 + t * 4.2; r = 2.6 * (1 - t) ** .7 + .35
            p.append(box((1.25 * (1 - t * .7), 1.25 * (1 - t * .7), 2.1), (math.cos(a) * r, math.sin(a) * r, 1.5 + t * 30), HULL2 if (i + k) % 2 else HULL, rot=(.25, .1, a), taper=(.75, .75)))
    for i in range(6):
        t = i / 5
        p.append(ball(.95 * (1 - t * .55), (0, 0, 5 + t * 24), CYAN if i % 2 else VIO, scale=(1, 1, 1.7), sub=1, smooth=False, glow=True))
    for i in range(5):
        a = i * math.tau / 5
        p.append(cyl(.7, 7, (math.cos(a) * 5.6, math.sin(a) * 5.6, 1.2), HULL, rot=(0, 1.1, a), r2=.08, n=6))
        p.append(ball(.5, (math.cos(a) * 4.6, math.sin(a) * 4.6, 1.6), VIO, sub=1, smooth=False, glow=True))
    join(p, "Spire")


@model
def pod():
    """Drop pod the grunts arrive in."""
    p = [lathe([(0, 4.4), (.7, 3.9), (1.35, 2.6), (1.5, 1.4), (1.1, .2), (0, 0)], HULL, n=8, smooth=False), box((.8, .1, 1.7), (0, -1.36, 1.5), CYAN, glow=True)]
    for i in range(4):
        a = i * math.tau / 4 + math.pi / 4
        p.append(box((.2, 1.1, 1.8), (math.cos(a) * 1.5, math.sin(a) * 1.5, .9), HULL2, rot=(0, 0, a - math.pi / 2), taper=(1, .4)))
    join(p, "Pod")


@model
def beacon():
    """The crate that started it all, and later the bomb."""
    p = [box((.9, .9, .8), (0, 0, .4), "3a3148", bevel=.06)]
    for x in (-1, 1):
        for y in (-1, 1):
            p.append(box((.16, .16, .9), (x * .4, y * .4, .45), "8f7bb8", bevel=.03))
    p += [box((.92, .4, .12), (0, 0, .42), CYAN, glow=True), box((.4, .92, .12), (0, 0, .42), CYAN, glow=True), ball(.2, (0, 0, .85), VIO, sub=2, glow=True)]
    join(p, "Beacon")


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


@model
def jet():
    """Two-seat fighter in Aegean grey. No real type; the landing gear is separate, so the game can retract it."""
    G, D, L = "7c8894", "5a6570", "98a3ad"
    p = [loft([(-8.2, .95, .03, .03, 2), (-7.4, .97, .24, .22, 2), (-6.2, 1.02, .46, .42, 2), (-4.6, 1.1, .66, .6, 2.2), (-2.4, 1.15, .82, .7, 2.5), (.5, 1.15, 1.0, .72, 3), (3.6, 1.12, 1.0, .68, 3), (5.8, 1.1, .74, .62, 2.4), (6.9, 1.1, .6, .58, 2)], G),
         loft([(-5.3, 1.5, .05, .05, 2), (-4.6, 1.62, .36, .34, 2), (-3.4, 1.74, .46, .52, 2), (-2.1, 1.76, .46, .5, 2), (-.9, 1.7, .36, .3, 2), (.6, 1.68, .16, .1, 2)], "16222e"),
         box((.5, .1, .62), (0, -3.05, 1.86), D), cyl(.62, 1.5, (0, 7.3, 1.1), "33393f", rot=(-math.pi / 2, 0, 0), r2=.48, n=20), cyl(.44, .1, (0, 7.72, 1.1), "ff8a3c", rot=(math.pi / 2, 0, 0), n=20, glow=True), cyl(.05, 1.3, (0, -8.6, .95), "d8dde2", rot=(math.pi / 2, 0, 0), n=6)]
    for s in (-1, 1):
        p += [loft([(-2.3, 1.02, .3, .46, 4), (-.4, 1.02, .38, .5, 4), (2.8, 1.05, .3, .44, 3)], D, loc=(s * 1.02, 0, 0)), box((.5, .06, .8), (s * 1.02, -2.31, 1.02), "14181c"),
              plate([(s * .95, -.9, 1.08), (s * 5.1, 3.5, 1.0), (s * 5.1, 4.6, 1.0), (s * .95, 4.9, 1.08)], .2, G), plate([(s * 1.05, 3.9, 1.1), (s * 5.0, 3.95, 1.01), (s * 5.0, 4.75, 1.01), (s * 1.05, 5.05, 1.1)], .12, L),
              plate([(s * .7, 5.3, 1.05), (s * 2.9, 6.9, 1.0), (s * 2.9, 7.6, 1.0), (s * .7, 7.3, 1.05)], .14, D), plate([(s * .75, -2.9, 1.42), (s * 1.95, -1.6, 1.5), (s * 1.95, -1.1, 1.5), (s * .75, -1.0, 1.42)], .1, L),
              cyl(.09, 3.1, (s * 5.16, 3.7, 1.0), "e8ecef", rot=(math.pi / 2, 0, 0), n=8), cyl(.09, .4, (s * 5.16, 1.96, 1.0), "c84b3a", rot=(math.pi / 2, 0, 0), r2=.01, n=8), box((.12, 1.0, .3), (s * 3.2, 3.2, .85), D), cyl(.12, 3.3, (s * 3.2, 3.0, .64), "e8ecef", rot=(math.pi / 2, 0, 0), n=8), cyl(.12, .45, (s * 3.2, 1.13, .64), "c84b3a", rot=(math.pi / 2, 0, 0), r2=.01, n=8)]
        for r, c, h in ((.5, "1357ae", .012), (.33, "f7f9fb", .02), (.17, "1357ae", .028)): p.append(cyl(r, .02, (s * 3.3, 3.3 + .3, 1.11 + h), c, n=20))
    p.append(plate([(0, 3.6, 1.7), (0, 6.6, 4.1), (0, 7.5, 4.1), (0, 7.1, 1.6)], .16, G, axis=0))
    for i in range(3): p.append(box((.19, .26, .5), (0, 6.35 + i * .26, 3.35), "f7f9fb" if i == 1 else "1357ae"))
    join(p, "Jet"); g = []
    for x, y in ((0, -4.2), (-1.15, 2.0), (1.15, 2.0)): g += [cyl(.07, .8, (x, y, .62), "c9ccd1", n=8), cyl(.33, .22, (x, y, .33), "1c1e21", rot=(0, math.pi / 2, 0), n=16), cyl(.16, .24, (x, y, .33), "c9ccd1", rot=(0, math.pi / 2, 0), n=10)]
    join(g, "Gear")


@model
def hangar():
    """Open-fronted shelter with a control tower beside it."""
    p = [box((26, 22, .3), (0, 0, .05), "8f8d86")]; n = 12
    for i in range(n): a = math.pi * (i + .5) / n; p.append(box((math.pi * 11 / n + .25, 20, .35), (math.cos(a) * 11, 0, math.sin(a) * 8 + .2), "6d7364" if i % 2 else "656b5c", rot=(0, math.atan2(-math.cos(a) * 8, math.sin(a) * 11) * -1 if False else -math.atan2(math.cos(a) * 8, math.sin(a) * 11) * -1, 0)))
    p += [box((21, .4, 7.6), (0, 9.8, 3.8), "5a6052"), box((5, 5, 11), (18, 4, 5.5), "e9e2d2", bevel=.1), box((6.6, 6.6, .4), (18, 4, 11.2), "fbf9f2"), box((5.6, 5.6, 2.2), (18, 4, 12.5), "1b2a36"), box((6.8, 6.8, .4), (18, 4, 13.8), "1357ae"), cyl(.06, 4, (18, 4, 16), "c9ccd1", n=6), ball(.2, (18, 4, 18), "ff5030", sub=1, glow=True)]
    for x in (-8, -3, 3, 8): p.append(box((1.6, .3, .2), (x, -9.6, 6.6 - abs(x) * .3), "fff2c8", glow=True))
    join(p, "Hangar")


@model
def generator():
    """Shield generator on the mothership's rim. Authored at the ship's 1/10 scale."""
    p = [ball(1.55, (0, 0, 1.6), CYAN, sub=3, glow=True), lathe([(2.3, 0), (2.1, .5), (1.2, .7), (0, .7)], HULL, n=16, smooth=False), lathe([(1.9, 1.45), (2.1, 1.6), (1.9, 1.75), (1.75, 1.6), (1.9, 1.45)], VIO, n=32, glow=True)]
    for i in range(5): a = i * math.tau / 5; p.append(box((.35, .5, 3.4), (math.cos(a) * 1.95, math.sin(a) * 1.95, 1.7), HULL2, rot=(0, -.28, a), taper=(.4, .5), bevel=.05))
    join(p, "Generator")


@model
def rock():
    join([ball(1, (0, 0, .35), "8b8680", scale=(1.2, .9, .8), sub=2, jitter=.7, seed=5, smooth=False)], "Rock")


# ---------- pickups and props ----------
@model
def medkit():
    p = [box((.62, .3, .44), (0, 0, .3), "f5f5f0", bevel=.05), box((.24, .06, .08), (0, 0, .56), "3a3e46", bevel=.02)]
    for y in (-.155, .155):
        p += [box((.28, .02, .09), (0, y, .3), "e8303a", glow=True), box((.09, .02, .28), (0, y, .3), "e8303a", glow=True)]
    join(p, "Medkit")


@model
def ammo():
    p = [box((.7, .4, .36), (0, 0, .22), "4d5a36", bevel=.04), box((.74, .44, .08), (0, 0, .42), "3c4729", bevel=.02), box((.4, .02, .14), (0, -.21, .22), "ffc83d", glow=True), box((.4, .02, .14), (0, .21, .22), "ffc83d", glow=True)]
    for i in range(4):
        p.append(cyl(.035, .24, (-.18 + i * .12, 0, .54), "d9a441", n=6))
    join(p, "Ammo")


@model
def armor():
    p = [box((.56, .3, .62), (0, 0, .42), "24466e", bevel=.07, taper=(.82, .9)), box((.36, .04, .3), (0, -.17, .45), "4fc3ff", glow=True)]
    for s in (-1, 1):
        p.append(box((.12, .26, .2), (s * .2, 0, .8), "1a3350", bevel=.03))
    join(p, "Armor")


@model
def grenade():
    join([ball(.1, (0, 0, .11), "46553a", scale=(1, 1, 1.2), sub=2), cyl(.045, .07, (0, 0, .24), "8d929b", n=8), box((.03, .07, .15), (.06, 0, .2), "8d929b"), lathe([(.103, .1), (.108, .11), (.103, .12)], "ff7a2f", n=12, glow=True)], "Grenade")


@model
def parcel():
    p = [box((.62, .5, .42), (0, 0, .21), "c08a54", bevel=.015), box((.1, .51, .43), (0, 0, .21), "e2c08a"), box((.2, .02, .14), (.18, -.25, .28), "f4efe4"), box((.24, .16, .01), (-.18, .05, .425), "ff7a2f")]
    join(p, "Parcel")


@model
def arcgun():
    """Salvaged alien weapon. Muzzle faces -Y."""
    p = [box((.09, .5, .13), (0, -.1, .06), HULL2, bevel=.03), box((.07, .12, .2), (0, .1, -.08), HULL, rot=(.3, 0, 0), bevel=.02), box((.08, .26, .1), (0, .28, .03), HULL, bevel=.03)]
    for i in range(3):
        a = i * math.tau / 3 + math.pi / 2
        p.append(cyl(.016, .42, (math.cos(a) * .06, -.52, .07 + math.sin(a) * .06), "8f7bb8", rot=(math.pi / 2, 0, 0), r2=.022, n=6))
    p += [ball(.055, (0, -.42, .07), CYAN, scale=(1, 2.6, 1), sub=2, glow=True), box((.1, .16, .03), (0, -.05, .14), CYAN, glow=True)]
    join(p, "Arcgun")


@model
def shotgun():
    """Farm pump-action. Muzzle faces -Y, grip near the origin."""
    S, D, W = "3a3d42", "1f2124", "6b3f22"; r = (math.pi / 2, 0, 0)
    p = [box((.044, .24, .07), (0, -.06, .055), S, bevel=.01), cyl(.013, .56, (0, -.45, .072), S, rot=r, n=14), cyl(.0125, .46, (0, -.4, .04), D, rot=r, n=12), cyl(.017, .03, (0, -.63, .04), D, rot=r, n=12),
         cyl(.026, .17, (0, -.33, .04), W, rot=r, n=12, bevel=.004), box((.006, .008, .014), (0, -.72, .09), D), box((.03, .07, .012), (0, -.06, .019), D), box((.008, .1, .006), (0, -.06, -.022), D), box((.007, .01, .035), (0, -.058, .0), D, rot=(.25, 0, 0)),
         box((.036, .13, .055), (0, .1, .03), W, rot=(-.42, 0, 0), bevel=.014), box((.04, .27, .1), (0, .27, -.022), W, rot=(-.13, 0, 0), bevel=.014, taper=(.8, 1)), box((.042, .022, .125), (0, .41, -.04), D, rot=(-.13, 0, 0), bevel=.006)]
    for i in range(6): p.append(cyl(.0272, .006, (0, -.27 - i * .024, .04), "4d2c17", rot=r, n=12))
    join(p, "Shotgun")


@model
def mailbox():
    """Pelican drop box: the save point."""
    p = [box((.8, .7, .12), (0, 0, .06), "8d929b", bevel=.03), box((.72, .62, 1.1), (0, 0, .66), "ff7a2f", bevel=.06), cyl(.36, .62, (0, 0, 1.2), "ff7a2f", rot=(math.pi / 2, 0, 0), n=20),
         box((.5, .05, .1), (0, -.31, 1.22), "2a2d33"), box((.52, .02, .34), (0, -.32, .72), "f4efe4", bevel=.01), ball(.11, (0, -.33, .74), "173a5e", scale=(1.3, .15, .8)), lathe([(.42, 1.66), (.47, 1.69), (.42, 1.72)], CYAN, n=24, glow=True)]
    join(p, "Mailbox")


@model
def streetlight():
    p = [cyl(.09, 6.4, (0, 0, 3.2), "4a5059", r2=.06, n=8), box((.1, 1.7, .09), (0, -.8, 6.35), "4a5059"), box((.26, .6, .1), (0, -1.5, 6.32), "4a5059", bevel=.02), box((.2, .5, .04), (0, -1.5, 6.25), "ffe2a8", glow=True), cyl(.17, .3, (0, 0, .15), "3a3e46", n=8)]
    join(p, "Streetlight")


@model
def barrier():
    p = [box((2.4, .5, .3), (0, 0, .15), "a9a69e", bevel=.04), box((2.4, .26, .7), (0, 0, .6), "b7b4ac", bevel=.04, taper=(1, .7))]
    for i in range(4):
        p.append(box((.3, .3, .12), (-.9 + i * .6, 0, .7), "ff7a2f" if i % 2 else "f4efe4"))
    join(p, "Barrier")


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


@model
def lighthouse():
    p = [cyl(4.6, 1.4, (0, 0, .7), "8b8680", n=20), lathe([(3.2, 1.4), (2.0, 21)], "f4efe4", n=24)]
    for i in range(3):
        z = 4 + i * 6.2; r = 3.23 - (z - 1.4) * .0612
        p.append(cyl(r, 2.8, (0, 0, z + 1.4), "1f63b5", r2=r - .17, n=24))
    p += [cyl(2.9, .3, (0, 0, 21.1), "2a2d33", n=24), cyl(1.4, 2.6, (0, 0, 22.5), "fff2c4", n=12, glow=True), cyl(1.9, 1.7, (0, 0, 24.6), "1f63b5", r2=.1, n=16), box((1.3, .3, 2.4), (0, -3.15, 2.6), "6b3f2a")]
    for i in range(12):
        a = i * math.tau / 12; p.append(cyl(.05, 1.1, (math.cos(a) * 2.75, math.sin(a) * 2.75, 21.8), "2a2d33", n=5))
    join(p, "Lighthouse")


@model
def observatory():
    p = [cyl(13, 7, (0, 0, 3.5), "e9e4d8", n=36), cyl(13.5, .6, (0, 0, 7), "8d929b", n=36), lathe([(12.6 * math.cos(t), 7.2 + 12 * math.sin(t)) for t in (i * math.pi / 2 / 9 for i in range(10))], "2a6fbe", n=36, smooth=True),
         box((3, 13.5, 1.2), (0, -5.4, 15.5), "2a2d33", rot=(.75, 0, 0)), cyl(1.1, 11, (0, -7, 17.5), "f4efe4", rot=(-.8 + math.pi, 0, 0), n=16), box((22, 12, 5), (15, 4, 2.5), "e9e4d8"), box((22.6, 12.6, .5), (15, 4, 5.1), "8d929b"),
         box((4, .3, 4), (0, -12.95, 2), "31465a"), box((7, 4, .3), (0, -14.4, 4.4), "8d929b")]
    for i in range(6):
        p.append(box((2.2, .2, 1.6), (6.8 + i * 3.2, -2.05, 2.8), "31465a"))
    join(p, "Observatory")


@model
def depot():
    """Pelican Express HQ."""
    p = [box((34, 20, 8), (0, 0, 4), "f4efe4", bevel=.15), box((34.4, 20.4, 1.3), (0, 0, 7.4), "ff7a2f"), box((34.6, 20.6, .3), (0, 0, 8.1), "173a5e"), box((10, .3, 3.2), (11, -10.1, 1.8), "31465a"), box((10.8, 3, .3), (11, -11.4, 3.8), "173a5e")]
    for i in range(3):
        p += [box((5, .2, 4.4), (-13 + i * 6.6, -10.08, 2.2), "8d929b")] + [box((5, .22, .08), (-13 + i * 6.6, -10.12, .8 + j * .9), "6f757e") for j in range(4)]
    # rooftop pelican sign
    p += [ball(2.1, (0, -8.6, 11.4), "173a5e", scale=(1.3, .25, .85)), ball(1.05, (-2.6, -8.6, 13.1), "173a5e", scale=(1, .3, 1)),
          mesh([(-3.2, -8.6, 13.6), (-3.2, -8.6, 12.4), (-7, -8.6, 12.1)], [(0, 1, 2), (2, 1, 0)], "ff7a2f", glow=True), mesh([(-.6, -8.75, 12.3), (4.2, -8.75, 13.6), (2, -8.75, 11)], [(0, 1, 2), (2, 1, 0)], "ff7a2f", glow=True),
          cyl(.14, 3, (-1, -8.6, 9.5), "50545c", n=8), cyl(.14, 3, (1, -8.6, 9.5), "50545c", n=8), box((3, 3, 1.4), (10, 3, 8.9), "8d929b", bevel=.1), box((2, 2, 1), (5, 5, 8.7), "8d929b", bevel=.1)]
    join(p, "Depot")


@model
def bunker():
    p = [box((16, 12, 4.4), (0, 0, 2.2), "6d7364", bevel=.3, taper=(.9, .88)), box((5, .4, 3), (0, -5.95, 1.5), "3c4729"), box((17, 13, .5), (0, 0, .25), "8b8680"), cyl(.12, 7, (5, 3, 7), "50545c", n=6), ball(1.5, (-4, 2, 5), "c9ccd1", scale=(1, 1, .7), sub=2), cyl(.1, 9, (-6.5, -5, 8.4), "e8e8e8", n=8)]
    for i in range(9): p.append(box((4.2 if i > 4 else 2.55, .05, .3), (-4.4 if i > 4 else -3.55, -5, 12.6 - i * .3), "1357ae" if i % 2 == 0 else "f7f9fb"))  # the flag
    p += [box((1.67, .05, 1.5), (-5.66, -5, 12), "1357ae"), box((1.67, .07, .3), (-5.66, -5, 12), "f7f9fb"), box((.3, .07, 1.5), (-5.66, -5, 12), "f7f9fb")]
    join(p, "Bunker")


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name in ("Vtx", "Glow"):
        m = bpy.data.materials.new(name)
        if hasattr(m, "use_nodes"):
            m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs["Roughness"].default_value = .75
        vc = m.node_tree.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Col"
        m.node_tree.links.new(vc.outputs[0], b.inputs["Base Color"])


for name, fn in MODELS.items():
    if ONLY and name not in ONLY:
        continue
    reset(); fn()
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/{name}.glb", export_format='GLB', export_yup=True, export_apply=True, export_vertex_color='ACTIVE', export_texcoords=False)
    print(f"[model] {name:12s} {tris:6d} tris {os.path.getsize(f'{OUT}/{name}.glb') // 1024:5d} KB", flush=True)
