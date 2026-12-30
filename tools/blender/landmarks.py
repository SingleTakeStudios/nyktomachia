"""Turns the downloaded towers, the football goal, the parachute and the alien door in assets-src/cc into models the game can use.

blender -b --factory-startup -P tools/blender/landmarks.py -- [names…]     (then `npm run assets:models downloads`)

Writes assets-src/tmp/downloads/<name>.glb. Nothing of the pictures that came with the towers and the parachute is kept: the picture on Big Ben was a photograph by nobody knows whom, so its stone and its clocks are painted here.
"""
import bmesh, bpy, math, os, sys
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__)); NAMES = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
D = {'__file__': os.path.join(HERE, 'streets.py')}; exec(compile(open(D['__file__']).read().split('\nDO = ')[0], 'streets.py', 'exec'), D)
load, settle, dress, image, save, pixels, repaint, paint, linear, verts = [D[n] for n in ('load', 'settle', 'dress', 'image', 'save', 'pixels', 'repaint', 'paint', 'linear', 'verts')]


def move(o, f):
    """Every point through f(array of points)."""
    p = f(verts(o)); o.data.vertices.foreach_set('co', p.astype(np.float32).ravel()); o.data.update()
def middles(o): return np.array([f.center[:] for f in o.data.polygons]), np.array([f.normal[:] for f in o.data.polygons])


def eiffel():
    """The floors of the file are too high, so its heights are stretched to the real ones: 57, 115 and 276 of 330 metres."""
    o = next(iter(load('eiffel_tower').values())); settle([o]); p = verts(o); mid = (p.min(0) + p.max(0)) / 2; foot = p[p[:, 2] < -0.55]; mid[:2] = (foot[:, :2].min(0) + foot[:, :2].max(0)) / 2; k = 125 / np.ptp(foot[:, 0])
    move(o, lambda p: np.column_stack(((p[:, 0] - mid[0]) * k, (p[:, 1] - mid[1]) * k, np.interp(p[:, 2], (p[:, 2].min(), 2.9, 6.16, 11.19, p[:, 2].max()), (0, 57, 115, 276, 330)))))
    c, n = middles(o); t = np.clip(c[:, 2] / 330, 0, 1)[:, None]; r = np.random.default_rng(2).uniform(0.92, 1.08, (len(c), 1)); paint(o, linear(np.array((0.47, 0.37, 0.28)) * (1 - t) + np.array((0.58, 0.48, 0.38)) * t) * r); o.name = 'Eiffel'; save('eiffel')


def elevation(o, W, H, half, top):
    """How far back every point of the front lies, in metres, seen straight from the front."""
    tree = BVHTree.FromPolygons([v.co[:] for v in o.data.vertices], [f.vertices[:] for f in o.data.polygons]); d = np.full((H, W), 99.0)
    for j in range(H):
        z = top * (1 - (j + 0.5) / H)
        for i in range(W):
            hit = tree.ray_cast(Vector(((i + 0.5) / W * 2 * half - half, -40, z)), Vector((0, 1, 0)))[0]
            if hit: d[j, i] = hit.y
    return d


def bigben():
    """All four sides share one front, painted here to fit the shape: ashlar, gilding, lead, and a clock."""
    o = next(iter(load('big_ben').values())); settle([o]); K = 11.6; move(o, lambda p: np.column_stack((p[:, 0] * K, p[:, 1] * K, (p[:, 2] + 0.12) * K))); HALF, TOP = 8.8, 97.6; W, H = 512, 2048; d = elevation(o, W // 2, H // 2, HALF, TOP).repeat(2, 0).repeat(2, 1)
    yy, xx = np.mgrid[:H, :W]; x = (xx + 0.5) / W * 2 * HALF - HALF; z = TOP * (1 - (yy + 0.5) / H); r = np.random.default_rng(7); at = lambda u: (u + 0.12) * K
    course = np.floor(z / 0.62).astype(int); brick = np.floor(x / 1.15 + (course % 2) * 0.5).astype(int); tone = r.uniform(0.9, 1.08, (400, 64))[course % 400, brick % 64]; low = r.uniform(-1, 1, (26, 8)); soft = lambda a: np.asarray([np.interp(np.linspace(0, a.shape[1] - 1, W), np.arange(a.shape[1]), row) for row in np.asarray([np.interp(np.linspace(0, a.shape[0] - 1, H), np.arange(a.shape[0]), c) for c in a.T]).T])
    stone = np.array((0.74, 0.65, 0.50)); a = stone * (tone * (1 + 0.09 * soft(low)))[..., None]; a[(z / 0.62) % 1 < 0.1] *= 0.88
    lead = np.array((0.36, 0.38, 0.41)); gold = np.array((0.80, 0.60, 0.22)); roof = ((z > at(5.80)) & (z < at(6.35))) | (z > at(6.97)); ribs = 1 - 0.16 * (np.abs((x / 0.9) % 1 - 0.5) > 0.42); a[roof] = (lead * (ribs * (1 + 0.1 * soft(low)))[..., None])[roof]
    for lo, hi in ((6.91, 6.98), (6.35, 6.42), (5.78, 5.83), (5.44, 5.49), (4.53, 4.57)): a[(z > at(lo)) & (z < at(hi))] = gold
    a[(z > at(6.42)) & (z < at(6.91))] = stone * 0.55 + gold * 0.45; a[z > at(7.93)] = gold
    back = d - np.asarray([np.convolve(np.pad(row, 14, mode='edge'), np.ones(29) / 29, 'valid') for row in np.where(d > 20, -6, d)]); deep = np.clip(back / 0.35, 0, 1); a *= (1 - 0.42 * deep)[..., None]; a *= (1 + 0.1 * np.clip(-back / 0.3, 0, 1))[..., None] # recesses are dark, ribs catch the light
    panel = (z < at(4.2)) & (z > at(1.35)) & (np.abs(x) < 4.6) & (deep > 0.4); a[panel & ((z / 1.9) % 1 < 0.72)] *= 0.72 # windows between the ribs
    plain = (z < at(1.25)) & (np.abs(x) < 5.2); a[plain & (np.abs((x / 1.3) % 1 - 0.5) < 0.07)] *= 0.72; a[plain & ((z / 4.2) % 1 < 0.05)] *= 0.75
    cz = at(4.948); R = 0.322 * K; rad = np.hypot(x, z - cz); ang = np.arctan2(x, z - cz); box = (np.abs(x) < R * 1.13) & (np.abs(z - cz) < R * 1.13); a[box] = gold * 0.85; corner = box & (rad > R * 1.04); a[corner & (((x + z) / 0.5) % 1 < 0.4)] = (0.16, 0.2, 0.3)
    face = rad < R; a[face] = (0.95, 0.93, 0.85); a[(rad > R * 0.97) & (rad < R * 1.04)] = gold; ink = np.array((0.1, 0.11, 0.15)); a[(np.abs(rad - R * 0.93) < R * 0.012) | (np.abs(rad - R * 0.66) < R * 0.014)] = ink
    hour = np.abs((ang / (math.pi / 6) + 0.5) % 1 - 0.5) * math.pi / 6 * rad; minute = np.abs((ang / (math.pi / 30) + 0.5) % 1 - 0.5) * math.pi / 30 * rad; a[(hour < R * 0.045) & (rad > R * 0.7) & (rad < R * 0.89)] = ink; a[(minute < R * 0.008) & (rad > R * 0.9) & (rad < R * 0.97)] = ink; a[(hour < R * 0.01) & (rad > R * 0.14) & (rad < R * 0.65)] = (0.6, 0.58, 0.52)
    for turn, long, wide in ((math.pi / 6 * (10 + 9 / 60), 0.56, 0.06), (math.pi / 30 * 9, 0.86, 0.036)): # nine past ten, as in every shop window
        along = x * math.sin(turn) + (z - cz) * math.cos(turn); across = np.abs(x * math.cos(turn) - (z - cz) * math.sin(turn)); a[(across < R * wide * (1.15 - along / R)) & (along > -R * 0.16) & (along < R * long)] = ink
    a[rad < R * 0.05] = ink; img = bpy.data.images.new('front', W, H); out = np.ones((H, W, 4), np.float32); out[..., :3] = np.clip(a, 0, 1); repaint(img, out); img.pack()
    for l in list(o.data.uv_layers): o.data.uv_layers.remove(l)
    uv = o.data.uv_layers.new(name='UVMap'); p = verts(o)
    for f in o.data.polygons:
        n = f.normal; side = (0, -1 if n.y <= 0 else 1) if abs(n.y) >= abs(n.x) else (1 if n.x > 0 else -1, 0)
        for l in f.loop_indices: q = p[o.data.loops[l].vertex_index]; uv.data[l].uv = ((-side[1] * q[0] + side[0] * q[1] + HALF) / (2 * HALF), q[2] / TOP)
    dress(o, 'BigBen', img, 0.8, 2048, two=True); o.name = 'BigBen'; save('bigben')


def goal():
    """As wide and as high as those on a beach, with its mouth towards +X of the game."""
    o = next(iter(load('football_gates').values())); settle([o]); p = verts(o); lo, hi = p.min(0), p.max(0); s = np.array((5.4, 1.5, 2.2)) / (hi - lo); move(o, lambda p: np.column_stack(((p[:, 0] - (lo[0] + hi[0]) / 2) * s[0], (p[:, 1] - hi[1]) * s[1], (p[:, 2] - lo[2]) * s[2]))); o.data.transform(Matrix.Rotation(-math.pi / 2, 4, 'Z')); o.data.update()
    paint(o, [linear((0.93, 0.93, 0.9))] * len(o.data.polygons)); o.name = 'Goal'; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.mesh.customdata_custom_splitnormals_clear() if o.data.has_custom_normals else None; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50)); save('goal')


def parachute():
    """Gores of orange and white by turns. The cords meet at the shoulders of whoever hangs from it, and the feet are at 0."""
    o = next(iter(load('army_parachute').values())); settle([o])
    c, _ = middles(o); cord = c[:, 2] < 0.31; gore = np.floor((np.arctan2(c[:, 1], c[:, 0]) / (2 * math.pi) + 0.5) * 16).astype(int) % 2; col = np.where(gore[:, None] == 0, linear((0.95, 0.42, 0.12)), linear((0.92, 0.9, 0.85))); col[cord] = linear((0.16, 0.15, 0.14)); paint(o, col)
    move(o, lambda p: np.column_stack((p[:, 0] * 5.4, p[:, 1] * 5.4, 1.45 + (p[:, 2] + 1) / 2 * 7.2)))
    for f in o.data.polygons: f.use_smooth = True
    o.name = 'Chute'; save('chute')


def door():
    """Only the eight-sided door and its frame, without the wall round it, the floor and the tunnel. Its back is flat against a wall at y = 0."""
    got = load('alien_temple_door_by_jungle_jim'); frame = next(o for n, o in got.items() if n.startswith('Alien')); leaf = next(o for n, o in got.items() if n.startswith('Door')); pics = {o: (image(o), image(o, 'Normal')) for o in (frame, leaf)}; settle([frame, leaf]); mid, w, z0, z1 = 0.12, 3.8, 0.68, 7.57; b = bmesh.new(); b.from_mesh(frame.data)
    for q, n in (((mid - w, 0, 0), (-1, 0, 0)), ((mid + w, 0, 0), (1, 0, 0)), ((0, 0, z0), (0, 0, -1)), ((0, 0, z1), (0, 0, 1)), ((mid + w, 0, 5.85), (1.72, 0, 2)), ((mid - w, 0, 5.85), (-1.72, 0, 2)), ((mid + w, 0, 2), (1.32, 0, -2)), ((mid - w, 0, 2), (-1.32, 0, -2)), ((0, -0.95, 0), (0, -1, 0)), ((0, 1.1, 0), (0, 1, 0))): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=q, plane_no=n, clear_outer=True)
    bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal.z > 0.6 and f.calc_center_median().z < 1.35 and f.calc_center_median().y > 0.1], context='FACES') # the floor in front of it
    b.to_mesh(frame.data); b.free(); k = 0.84
    for o in (frame, leaf): o.data.transform(Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation((-mid, 0.62, -z0)))
    for o, n, tint, lift in ((frame, 'DoorFrame', (0.72, 0.62, 1.0), 1.1), (leaf, 'DoorLeaf', (0.8, 0.66, 1.05), 1.0)):
        img, normal = pics[o]; a = pixels(img).copy(); g = a[..., :3].mean(2, keepdims=True); trim = np.clip((a[..., :1] - a[..., 2:3] * 1.25) * 5, 0, 1); a[..., :3] = np.clip((g * np.array(tint) * (1 - trim) + g * np.array((0.45, 1.15, 1.3)) * trim) * lift, 0, 1); repaint(img, a); dress(o, n, img, 0.55, 1024, normal=normal, two=True); o.name = n
        for l in list(o.data.uv_layers)[1:]: o.data.uv_layers.remove(l)
    save('door')


DO = {'eiffel': eiffel, 'bigben': bigben, 'goal': goal, 'chute': parachute, 'door': door}
for n in NAMES or DO: DO[n]()
