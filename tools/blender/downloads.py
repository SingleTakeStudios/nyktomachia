"""Turns single downloads in assets-src/cc into models the game can use: upright, facing forward, in metres, with small textures and few triangles.

blender -b --factory-startup -P tools/blender/downloads.py -- [names…]     (then `npm run assets:models downloads`)

Writes assets-src/tmp/downloads/<name>.glb. The trees get their flat pictures for the distance from trees.py. The animals and the Stalker keep their skeletons, so tools/assets/optimize.mjs makes those; only the zebra, which has none, gets one here.
"""
import bpy, math, os, random, sys
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__)); NAMES = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; OUT = os.path.abspath('assets-src/tmp/downloads'); TMP = os.path.abspath('assets-src/tmp/cards')
def borrow(file, end, args=()):
    """The functions of another script here, without running it."""
    old = sys.argv; sys.argv = ['x', '--', *args]; space = {'__file__': os.path.join(HERE, file)}; exec(compile(open(os.path.join(HERE, file)).read().split(end)[0], file, 'exec'), space); sys.argv = old; return space
V = borrow('vehicles.py', '\nids = sys.argv'); T = borrow('trees.py', '\nif __name__', (TMP, OUT))
verts, islands, bounds = V['verts'], V['islands'], V['bounds']


def load(name): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'assets-src/cc/{name}.glb')); bpy.context.view_layer.update(); return {o.name: o for o in bpy.data.objects if o.type == 'MESH'}


def settle(objs, matrix=Matrix()):
    """Puts the objects on their own, moves them by `matrix` and forgets everything else."""
    for o in objs: m = o.matrix_world.copy(); o.parent = None; o.matrix_world = matrix @ m
    for o in list(bpy.data.objects):
        if o not in objs: bpy.data.objects.remove(o)
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.data = o.data.copy(); o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def thin(o, faces):
    """Collapses a mesh to about this many triangles, with the seams of its texture joined first."""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4 * max(o.dimensions)); bpy.ops.object.mode_set(mode='OBJECT')
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > faces: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = faces / n; bpy.ops.object.modifier_apply(modifier='d')
    for p in o.data.polygons: p.use_smooth = True


def small(img, size):
    w, h = img.size; k = max(1, max(w, h) // size)
    if k > 1: img.scale(w // k, h // k)
    return img


def dress(o, name, img, rough=0.7, size=512, alpha=False, normal=None, two=False):
    if old := bpy.data.materials.get(name): old.name = 'old' # the game knows leaves by the exact name
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = 0; p.inputs['Specular IOR Level'].default_value = 0.15 if alpha else 0.5; m.use_backface_culling = not (alpha or two)
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = small(img, size); nt.links.new(t.outputs[0], p.inputs['Base Color'])
    if alpha: nt.links.new(t.outputs[1], p.inputs['Alpha'])
    if normal: t = nt.nodes.new('ShaderNodeTexImage'); t.image = small(normal, size); n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], n.inputs['Color']); nt.links.new(n.outputs[0], p.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(m); return m


def image(o, socket='Base Color'):
    todo = [l.from_node for n in o.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED' for l in n.inputs[socket].links]
    while todo:
        n = todo.pop()
        if n.type == 'TEX_IMAGE': return n.image
        todo += [l.from_node for i in n.inputs for l in i.links]


def save(name):
    os.makedirs(OUT, exist_ok=True); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_yup=True, export_animations=False, export_image_format='AUTO')
    lo, hi = bounds(np.concatenate([verts(o) for o in bpy.data.objects if o.type == 'MESH'])); print('MADE', name, 'triangles', sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons), 'from', lo.round(2).tolist(), 'to', hi.round(2).tolist())


def cut(o, wanted, name):
    """Separates the loose parts for which wanted(low, high) is true."""
    part, pts = islands(o); ids = [i for i in np.unique(part) if wanted(*bounds(pts[np.unique([v for p in np.flatnonzero(part == i) for v in o.data.polygons[p].vertices])]))]
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); o.data.polygons.foreach_set('select', np.isin(part, ids)); before = set(bpy.data.objects)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT'); new = next(n for n in bpy.data.objects if n not in before); new.name = new.data.name = name; return new


def jet():
    """The F-2A without the marks of the air force it flies for. "Gear" and "Pilot" are parts of their own, because the game hides them."""
    o = load('jasdf_f-2a_low_poly_model'); plane, pilot, glass = o['Object_6'], o['Object_4'], o['Object_8']; settle([plane, pilot, glass], Matrix.Translation((0, 0, 0.01)))
    img = image(plane); w, h = img.size; a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1].copy(); rgb = a[..., :3]; k = w / 500 # in the 500-wide grid of the texture, from the top left
    red = (rgb[..., 0] > 0.25) & (rgb[..., 1] < 0.12) & (rgb[..., 2] < 0.12); yy, xx = np.mgrid[:h, :w]
    for cx, cy, r in ((66, 308, 13), (322, 308, 13), (304, 151, 13), (26, 175, 9), (62, 175, 9)): # the red suns with their white rims
        d = np.hypot(xx - cx * k, yy - cy * k); rgb[d < r * k] = np.median(rgb[(d > r * k) & (d < (r + 3) * k)], 0)
    for x0, y0, x1, y1 in ((366, 236, 478, 299), (366, 398, 478, 488)): # flowers, writing and flags on the fin
        box = rgb[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)]; odd = (box[..., 0] > box[..., 2] * 0.62) | (box.max(2) < 0.05); box[odd] = np.median(box[~odd], 0)
    odd = int(((rgb[..., 0] > 0.25) & (rgb[..., 1] < 0.12) & (rgb[..., 2] < 0.12)).sum()); rgb[:] = np.minimum(1, rgb * 1.5 + 0.03) # the sea it was painted for is darker than ours
    img.pixels.foreach_set(a[::-1].ravel()); img.update(); print('RED LEFT', int(red.sum()), odd)
    dress(plane, 'Body', img, 0.42, 1024, normal=image(plane, 'Normal'), two=True); dress(pilot, 'Pilot', image(pilot), 0.7, 512, two=True)
    g = bpy.data.materials.new('Canopy'); g.use_nodes = True; p = next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (0.02, 0.03, 0.04, 1); p.inputs['Alpha'].default_value = 0.35; p.inputs['Roughness'].default_value = 0.08; glass.data.materials.clear(); glass.data.materials.append(g)
    cut(plane, lambda lo, hi: lo[2] < 0.8 and max(abs(lo[0]), abs(hi[0])) < 1.4 and lo[1] > -2.95 and hi[1] < 2.4, 'Gear'); plane.name, pilot.name, glass.name = 'Jet', 'Pilot', 'Canopy'
    p = verts(plane); end = p[(p[:, 1] > 6.9) & (np.abs(p[:, 0]) < 0.8) & (p[:, 2] < 2.6)]; print('NOZZLE', end.mean(0).round(2), 'to', end[:, 1].max().round(2)); save('jet')


def bike():
    """The moped, on two wheels that turn."""
    o = load('piaggio_si_scooter'); k = 1.95 / 3.22; k /= 100; turn = Matrix.Rotation(-math.pi / 2, 4, 'Z'); objs = list(o.values()); settle(objs, Matrix.Scale(k, 4) @ turn @ Matrix.Translation((5.2, 35.73, 101.25)))
    for x in objs: dress(x, 'Wheels' if x.data.materials[0].name.startswith('Wheels') else 'Body', image(x), 0.45, 1024, two=True)
    of = lambda t: [x for x in objs if x.name.startswith(t)]; a, b, c = of('Piaggio SI.001_'), of('Piaggio SI.002_'), of('Piaggio SI_'); front, rear, body = V['join'](a, 'Wheel_F'), V['join'](b, 'Wheel_R'), V['join'](c, 'Body'); thin(front, 1300); thin(rear, 1300); thin(body, 8000); print('AXLES', verts(front).mean(0).round(2), verts(rear).mean(0).round(2)); save('bike')


def crown(o, low):
    """Normals that point out of the middle of the crown, so that it shades like one round thing."""
    p = verts(o); lo, hi = bounds(p); mid = (lo + hi) / 2; mid[2] = lo[2] + (hi[2] - lo[2]) * low; n = (p - mid) / ((hi - lo) / 2); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6); n[:, 2] += 0.35; n /= np.linalg.norm(n, axis=1, keepdims=True); o.data.normals_split_custom_set_from_vertices(n.tolist())


def tree(name, objs, leaves=1, bark=1):
    """`leaves` and `bark` make those lighter or darker in the picture for the distance, which the game brightens as a whole."""
    for o in objs: o.name = o.data.name = f'{name}_{o.data.materials[0].name}'
    save(name); os.makedirs(TMP, exist_ok=True)
    for o in objs:
        k = leaves if o.data.materials[0].name == 'Leaf' else bark
        if k != 1: tone(image(o), (k, k, k))
    T['far'](name, objs); a = pixels(bpy.data.images.load(f'{TMP}/far_{name}.png')); on = a[..., 3] > 0.5; half = np.arange(a.shape[0])[:, None] < a.shape[0] * 0.6; print('FAR', name, 'crown', a[on & half][:, :3].mean(0).round(3))


def palm():
    o = load('arabic_palmtree'); leaf, bark = o['PALM_Palmtree-leaf_0'], o['PALM_Palmtree-Trunk_0']; imgs = [i for i in bpy.data.images if i.size[0] > 1000]; s = 7.2 / 434
    settle([leaf, bark], Matrix.Scale(s, 4) @ Matrix.Translation((-0.7, 1.2, 3))); p = old_pictures('arabic_palmtree'); img = p['Palmtree-leaf']; a = np.empty(img.size[0] * img.size[1] * 4, np.float32); img.pixels.foreach_get(a); a[0::4] *= 0.74; a[1::4] *= 0.92; img.pixels.foreach_set(a); img.update(); dress(leaf, 'Leaf', p['Palmtree-leaf'], 0.8, 1024, alpha=True); dress(bark, 'Bark', p['Palmtree-Trunk'], 0.9, 512); thin(leaf, 1400); crown(leaf, 0.35); tree('palm', [bark, leaf])


def palm_coco():
    o = load('coconut_palm'); part = [o[f'Tree_{i}_Tree_{i}Mat_0'] for i in range(5)]; settle(part, Matrix.Scale(1.25, 4)); trunk, top, leaf, straw, nuts = part
    for x, n in ((trunk, 300), (top, 60), (leaf, 1500), (straw, 260), (nuts, 260)): thin(x, n)
    dress(leaf, 'Leaf', image(leaf), 0.8, 1024, alpha=True); dress(trunk, 'Bark', image(trunk), 0.9, 512); dress(top, 'Top', image(top), 0.9, 256); dress(straw, 'Straw', image(straw), 0.9, 256, two=True); dress(nuts, 'Nuts', image(nuts), 0.6, 256); crown(leaf, 0.4); tree('palm_coco', [trunk, leaf, top, straw, nuts])


def olive():
    """The old trunk with the photographed branches of trees.py, one wherever the download has a bunch of leaves."""
    o = load('old_olive_tree'); leaf, trunk = o['Object_2'], o['Object_4']; settle([leaf, trunk], Matrix.Scale(1.05, 4) @ Matrix.Translation((0.35, -1.1, 0.02))); bark = image(trunk); thin(trunk, 700)
    part, pts = islands(leaf); at = [pts[np.unique([v for p in np.flatnonzero(part == i) for v in leaf.data.polygons[p].vertices])].mean(0) for i in np.unique(part)]; lo, hi = bounds(pts); mid = Vector((lo + hi) / 2); mid.z = lo[2] + (hi[2] - lo[2]) * 0.3; bpy.data.objects.remove(leaf)
    file = os.path.abspath('assets-src/foliage/olive_branch.png'); g = T['Tree'](7); half = (hi - lo) / 2
    for p in at:
        p = Vector(p); out = (p - mid).normalized(); size = g.r.uniform(1.0, 1.35); g.card(p - out * size * 0.45, out * 0.8 + Vector([g.r.gauss(0, 0.4) for _ in range(3)]), size, size, mid, squash=tuple(half))
    leaf = next(x for x in g.build('olive', None, file) if x); dress(leaf, 'Leaf', bpy.data.images.load(file), 0.8, 512, alpha=True); dress(trunk, 'Bark', bark, 0.95, 512); print('LEAVES', len(at)); tree('olive', [trunk, leaf])


def boat():
    """Whole: tools/assets/optimize.mjs makes it lighter, because collapsing its thin planks here tears it apart."""
    o = next(iter(load('mediterranean_fishing_boat').values())); settle([o], Matrix.Scale(7.2, 4) @ Matrix.Rotation(-math.pi / 2, 4, 'Z')); dress(o, 'Body', image(o), 0.6, 1024, two=True); o.name = 'Boat'; save('boat')


STREET = {'barrier': ('metal_barrier1', 700, 512), 'block': ('concrete_barrier', 700, 512), 'plastic_barrier': ('red_barrier', 600, 512), 'cone': ('Cone', 260, 256), 'crate': ('Cardboard_Box', 140, 256), 'barrel': ('Barrel', 420, 256), 'bin': ('Bin', 700, 512), 'hydrant': ('Hydrant', 600, 256), 'trashbag': ('trashbag', 300, 256), 'trashbag2': ('trashbag2', 300, 256)}
def street(name):
    start, faces, size = STREET[name]; o = [x for x in load('street_asset_pack').values() if x.name.startswith(start + '_')]; assert o, name; lo, hi = bounds(np.concatenate([verts(x) for x in o])); mid = (lo + hi) / 2; turn = math.pi / 2 if hi[1] - lo[1] > hi[0] - lo[0] else 0
    settle(o, Matrix.Scale(0.48, 4) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Translation((-mid[0], -mid[1], -lo[2])))
    for x in o: i = image(x); thin(x, faces // len(o)); dress(x, 'Street', i, 0.7, size, two=True)
    V['join'](o, name); save(name)


# ---------- weapons and supplies ----------
FACE = Matrix.Rotation(-math.pi / 2, 4, 'Z') # what points along +X then points along -Y, where barrels go
def place(k, at, to, turn=Matrix()):
    """Scales by k after the turn, so that the point `at` of the download comes to `to`."""
    return Matrix.Translation(to) @ Matrix.Scale(k, 4) @ turn @ Matrix.Translation([-x for x in at])


def pixels(img): w, h = img.size; a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1].copy()
def repaint(img, a): img.pixels.foreach_set(a[::-1].ravel()); img.update()


def coat(objs, size=1024, rough=0.5, name=None):
    """One plain material per picture: colour and relief, without the rest."""
    done = {}
    for x in objs: m = x.data.materials[0]; done.setdefault(m.name, []).append((x, image(x), image(x, 'Normal')))
    for i, (old, xs) in enumerate(list(done.items())):
        if metal := image(xs[0][0], 'Metallic'): # the game has hardly any reflections, so bare metal is painted darker instead
            a, m = pixels(xs[0][1]), pixels(metal); h, w = a.shape[:2]; a[..., :3] *= 1 - 0.42 * m[np.arange(h) * m.shape[0] // h][:, np.arange(w) * m.shape[1] // w, 2:3]; repaint(xs[0][1], a)
        for x, img, n in xs: dress(x, f'{name or "Gun"}{i or ""}', img, rough, size, normal=n, two=True) if x is xs[0][0] else (x.data.materials.clear(), x.data.materials.append(xs[0][0].data.materials[0]))


def pistol():
    o = load('pistol'); of = lambda n: o[f'{n}_pistol_0']; objs = [of(n) for n in ('lower', 'mag', 'trigger', 'slide')]; settle(objs, place(0.0073, (0, -0.4, 0), (0, 0.005, 0))); coat(objs)
    V['join']([objs[0], objs[2]], 'Body'); objs[1].name = 'Magazine'; objs[3].name = 'Slide'; save('gun_pistol')


def rifle():
    """Without the sling, which would hang stiff through the left hand."""
    o = load('classic_m4'); of = lambda n: next(x for k, x in o.items() if k.startswith(n)); body, scope, mag = [of(n) for n in ('Receiver', 'BoltCarrier', 'Stock', 'ChargingHandle')], of('Scope'), of('Magazine'); settle([*body, scope, mag], place(1.13, (0, 0.093, -0.082), (0, 0.1, 0))); coat([*body, scope, mag])
    V['join'](body, 'Body'); scope.name = 'Scope'; mag.name = 'Magazine'; save('gun_rifle')


def shotgun(): o = next(iter(load('remington_870_shotgun').values())); settle([o], place(0.8, (-0.245, 0.001, 0.036), (0, 0.1, 0.012), FACE)); coat([o]); o.name = 'Shotgun'; save('shotgun')


def launcher():
    """It is stored at an angle, so its barrel gives the directions. The front grip goes: the left hand holds the rail."""
    o = load('game_ready_pbr_grenade_launcher_gl-06'); num = lambda x: x.name.split('_Lowpoly')[0]; by = {num(x): x for x in o.values()}; r = by['Obj_11'].matrix_world.to_3x3(); ahead, up = r.col[2].normalized(), -r.col[1].normalized(); ahead = ahead if ahead.y < 0 else -ahead; side = ahead.cross(up); turn = Matrix((-side, -ahead, up)).to_4x4()
    for n in ('Obj_6', 'Obj_7', 'Obj_8', 'Obj_9'): bpy.data.objects.remove(by.pop(n))
    objs = list(by.values()); at = turn @ by['Obj_11'].matrix_world; settle(objs, Matrix.Translation((-0.0165, 0, 0)) @ Matrix.Scale(0.00025, 4) @ turn); names = {x: n for n, x in by.items()}
    coat(objs); barrel = [by[n] for n in BARREL if n in by]; rest = [x for x in objs if x not in barrel]; sight = [x for x in rest if names[x].startswith('Scope')]; rest = [x for x in rest if x not in sight]; V['join'](rest, 'Body'); 
    if sight: V['join'](sight, 'Sight')
    V['join'](barrel, 'Barrel'); save('gun_launcher')
BARREL = ('Obj_11', 'Obj_12')


def grenade():
    """The one that still has its pin."""
    o = [x for n, x in load('m67').items() if '.001_' not in n]; settle(o, Matrix.Scale(1.9, 4)); coat(o, 512, name='Grenade'); V['join'](o, 'Grenade'); save('grenade')


def still(o):
    """The mesh as its skeleton holds it now, without the skeleton."""
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); n = bpy.data.objects.new(o.name, m); bpy.context.scene.collection.objects.link(n); n.matrix_world = o.matrix_world.copy(); bpy.context.view_layer.update(); return n


def ammo(): o = still(next(x for n, x in load('ammocans_gameready_animated_pbr_free').items() if n.startswith('Object'))); settle([o]); coat([o], 512, 0.6, 'Ammo'); o.name = 'Ammo'; save('ammo')


def medkit():
    """Green with a white cross, the sign for first aid. The download has a red cross on white, which is the protected emblem of the Red Cross."""
    o = next(iter(load('first_aid_kit').values())); settle([o], place(0.14, (0, 0, 1.347), (0, 0, 0.05), Matrix.Rotation(math.pi, 4, 'Y')) @ o.matrix_world.inverted()); img = image(o); a = pixels(img); k = img.size[0] / 900 # in the 900-wide picture of the texture, from the top left
    r, g, b = a[..., 0].copy(), a[..., 1].copy(), a[..., 2].copy(); red = np.clip((r - g) / 0.7, 0, 1); a[..., 0], a[..., 1], a[..., 2] = g * 0.75 + (r - g) * 0.02, r * 0.62 + g * 0.38, b * 0.8 + red * 0.12
    y0, y1, x0, x1 = [int(v * k) for v in (509, 660, 151, 298)]; box, q = a[y0:y1, x0:x1], red[y0:y1, x0:x1, None]; box[..., :3] = q * 0.92 + (1 - q) * np.array((0.04, 0.52, 0.26))
    repaint(img, a); coat([o], 512, 0.55, 'Medkit'); o.name = 'Medkit'; save('medkit')


def armor():
    """The vest, with a Greek flag on its patch."""
    o = next(iter(load('tactical_plate_carrier_vest_-_game_ready').values())); settle([o], place(0.85, (0, 0, -0.5), (0, 0, 0.05))); img = image(o); a = pixels(img); k = img.size[0] / 4096
    tl, tr, br, bl = [np.array(p, float) * k + np.array((2720, 1180)) * k for p in ((139, 402), (194, 131), (363, 164), (313, 434))] # corners of the flag as one looks at it; the picture has it on its side
    x0, y0 = np.floor(np.min((tl, tr, br, bl), 0)).astype(int); x1, y1 = np.ceil(np.max((tl, tr, br, bl), 0)).astype(int); yy, xx = np.mgrid[y0:y1, x0:x1]; e, f = tr - tl, bl - tl; q = np.stack((xx, yy), -1) - tl; det = e[0] * f[1] - e[1] * f[0]; u, v = (q[..., 0] * f[1] - q[..., 1] * f[0]) / det, (e[0] * q[..., 1] - e[1] * q[..., 0]) / det
    inside = (u > 0) & (u < 1) & (v > 0) & (v < 1); row = np.floor(v * 9).astype(int); blue = row % 2 == 0; c = 5 / 13.5; canton = (u < c) & (row < 5); cross = (np.abs(u / c - 0.5) < 0.1) | (np.abs(v * 9 / 5 - 0.5) < 0.1); blue = np.where(canton, ~cross, blue); worn = 0.88 + 0.12 * np.random.default_rng(1).random(u.shape)
    box = a[y0:y1, x0:x1]; box[inside, :3] = (np.where(blue[..., None], (0.05, 0.17, 0.42), (0.72, 0.72, 0.68)) * worn[..., None])[inside]; repaint(img, a); coat([o], 1024, 0.8, 'Vest'); o.name = 'Armor'; save('armor')


def parcel():
    """One box without the maker's name; the game prints the courier firm on it."""
    o = load('set_of_cardboard_boxes')['290x290x400_1_Cardboard_Box_Mat_0']; o.matrix_world = o.matrix_world.to_scale().x * Matrix.Identity(4); bpy.context.view_layer.update(); img = image(o); a = pixels(img); k = img.size[0] / 859 # in the 859-wide picture of the texture, from the top left
    for x0, y0, x1, y1, down in ((288, 124, 372, 150, -1), (668, 124, 752, 151, -1), (4, 170, 94, 195, 1), (370, 170, 459, 195, 1), (478, 440, 560, 465, -1), (772, 440, 855, 465, -1), (4, 482, 94, 506, 1), (264, 482, 352, 506, 1)):
        x0, y0, x1, y1 = [int(q * k) for q in (x0, y0, x1, y1)]; d = down * (y1 - y0 + 6); a[y0:y1, x0:x1] = a[y0 + d:y1 + d, x0:x1]
    repaint(img, a); s = o.matrix_world.to_scale().x; settle([o], Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Scale(0.0143 / s, 4)); lo, hi = bounds(verts(o)); o.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))); coat([o], 1024, 0.85, 'Parcel'); o.name = 'Parcel'; save('parcel')


def glow(o, colour):
    """A surface that shines by itself: the game knows it by the name of the material."""
    m = bpy.data.materials.new('Glow'); m.use_nodes = True; nt = m.node_tree; n = nt.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'; nt.links.new(n.outputs[0], next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    c = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); c.data.foreach_set('color', np.tile((*colour, 1), len(c.data))); o.data.color_attributes.active_color = c; o.data.materials.clear(); o.data.materials.append(m)


def plain(o, name, colour, rough=0.6): m = bpy.data.materials.new(name); m.use_nodes = True; p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (*colour, 1); p.inputs['Roughness'].default_value = rough; o.data.materials.clear(); o.data.materials.append(m)


def streetlight():
    """One of the eight: a single arm over the road."""
    o = load('various_low-poly_street_lights'); pole, lamp = o['polySurface102_metal_0'], o['polySurface102_light_0']; settle([pole, lamp], place(1.29, (18.73, 0, 0), (0, 0, 0))); thin(pole, 330); plain(pole, 'Pole', (0.075, 0.085, 0.1)); glow(lamp, (1, 0.76, 0.39)); pole.name, lamp.name = 'Pole', 'Lamp'; save('streetlight')


def slab(name, lo, hi):
    bpy.ops.mesh.primitive_cube_add(size=1, location=[(a + b) / 2 for a, b in zip(lo, hi)]); o = bpy.context.object; o.scale = [b - a for a, b in zip(lo, hi)]; bpy.ops.object.transform_apply(scale=True); o.name = name; return o


def mailbox():
    """The two middle columns of the parcel locker, and a sign on top for the name of the firm. The whole one would block the pavements."""
    o = load('universal-city-h088-parcel-locker-cc0-model'); keep = [x for n, x in o.items() if not any(f'/   {c}0' in n for c in 'AD')]; settle(keep); L, R = -0.494, 0.42 # the outer columns fold away
    for x in keep:
        for v in x.data.vertices: v.co.x = v.co.x + 0.54 if v.co.x < -1 else max(v.co.x, L) if v.co.x < L else v.co.x - 0.593 if v.co.x > 1 else min(v.co.x, R) if v.co.x > R else v.co.x
        x.data.transform(Matrix.Translation((0.03, 0, 0)))
    doors = [x for x in keep if x.name.startswith('Door')]; rest = [x for x in keep if x not in doors]; img, n = image(rest[0]), image(rest[0], 'Normal')
    for x in keep: bpy.context.view_layer.objects.active = x; bpy.ops.object.select_all(action='DESELECT'); x.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.dissolve_degenerate(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
    a, b = V['join'](rest, 'Locker'), V['join'](doors, 'Doors'); dress(a, 'Locker', img, 0.55, 1024, normal=n, two=True); dress(b, 'Livery', img, 0.55, 1024, normal=n, two=True)
    head = slab('Head', (-0.46, -0.27, 1.98), (0.46, 0.27, 2.26)); plain(head, 'Head', (0.03, 0.035, 0.04)); lamp = slab('Lamp', (-0.47, -0.28, 2.26), (0.47, 0.28, 2.285)); glow(lamp, (0.05, 0.92, 0.79)); save('mailbox')


# ---------- plants and rocks ----------
def old_pictures(file):
    """The colour pictures of a download that keeps them in an old extension which Blender does not read, by material."""
    import json, struct
    b = open(f'assets-src/cc/{file}.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; out = {}; os.makedirs(TMP, exist_ok=True)
    for m in j['materials']:
        t = m['extensions']['KHR_materials_pbrSpecularGlossiness']['diffuseTexture']['index']; v = j['bufferViews'][j['images'][j['textures'][t]['source']]['bufferView']]; f = f'{TMP}/{file}_{m["name"]}.png'; open(f, 'wb').write(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]); out[m['name']] = bpy.data.images.load(f)
    return out


def pick(o, wanted):
    """Keeps only the faces that are wanted."""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); o.data.polygons.foreach_set('select', ~wanted); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')


def flat(o, share, grow, seed=1, low=0):
    """Swaps this share of the curved cards for flat ones of two triangles, placed by where their picture lies. None are left below `low`, where people walk."""
    part, _ = islands(o); p = verts(o); me = o.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); of = {}
    for i, f in enumerate(me.polygons): of.setdefault(part[i], []).extend(f.loop_indices)
    ids = np.array(sorted(of)); keep = np.random.default_rng(seed).permutation(ids)[:int(len(ids) * share)]; V_, F, U = [], [], []
    for i in keep:
        l = of[i]; q = np.array([p[me.loops[k].vertex_index] for k in l]); t = uv[l]; a, b = t.min(0), t.max(0); fit, *_ = np.linalg.lstsq(np.c_[t, np.ones(len(t))], q, rcond=None); mid = q.mean(0)
        if mid[2] < low: continue
        c = np.array(((a[0], a[1]), (b[0], a[1]), (b[0], b[1]), (a[0], b[1]))); n = len(V_); V_ += [tuple(mid + (x - mid) * grow) for x in np.c_[c, np.ones(4)] @ fit]; F.append((n, n + 1, n + 2, n + 3)); U += c.tolist()
    m = bpy.data.meshes.new('cards'); m.from_pydata(V_, [], F); m.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(U, np.float32).ravel()); m.materials.append(me.materials[0]); o.data = m


def tone(img, rgb, bold=1, wide=0):
    """Recolours a picture. `bold` and `wide` (in pixels) thicken what is cut out of it, because thin leaves vanish when the picture gets small."""
    a = pixels(img)
    for _ in range(wide):
        best = a.copy()
        for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): b = np.roll(a, d, (0, 1)); more = b[..., 3] > best[..., 3] + 0.02; best[more] = b[more]
        a = best
    a[..., :3] = np.clip(a[..., :3] * rgb, 0, 1); a[..., 3] = np.clip(a[..., 3] * bold, 0, 1); repaint(img, a); on = a[..., 3] > 0.5; print('TONE', img.name, a[on][:, :3].mean(0).round(3)); return img


def pine_umbrella():
    """The stone pine of the Mediterranean."""
    o = load('umbrella_pine'); leaf, bark = o['Umbrella Pine Leaves_0'], o['Umbrella Pine Main_0']; settle([leaf, bark], Matrix.Scale(1.35, 4)); p = old_pictures('umbrella_pine'); thin(bark, 1000); dress(leaf, 'Leaf', tone(p['Umbrella_Pine_Leaves_Material'], (1.05, 1.5, 1), 1.5), 0.8, 512, alpha=True); dress(bark, 'Bark', p['Umbrella_Pine_Bark_Material'], 0.9, 512); crown(leaf, 0.2); tree('pine_umbrella', [bark, leaf], 2.3, 0.45)


def pine_scots():
    """The tall pine of the north: a bare red trunk and a small crown."""
    o = load('scots_pine_1'); leaf, bark = o['tree_branch_0'], o['tree_trunk_0']; settle([leaf, bark], Matrix.Scale(0.75, 4)); a, b = image(leaf), image(bark); thin(bark, 800); dress(leaf, 'Leaf', tone(a, (0.75, 0.95, 0.85), 1.6, 3), 0.8, 512, alpha=True); dress(bark, 'Bark', tone(b, (0.62, 0.68, 0.75)), 0.9, 256); crown(leaf, 0.2); tree('pine_scots', [bark, leaf], 1.6, 0.6)


def cypress():
    o = load('cypress_tree'); leaf, bark = o['Cypress_V2_test_Cypress_2_sided_0'], o['Cypress_V2_test_Cypress_bark_0']; settle([leaf, bark], Matrix.Diagonal((1.7, 1.7, 1.85, 1))); flat(leaf, 0.75, 1.15); part, _ = islands(bark); big = max(np.unique(part), key=lambda i: (part == i).sum()); pick(bark, part == big); thin(bark, 350); dress(leaf, 'Leaf', tone(image(leaf), (0.85, 0.85, 0.62), 1.5), 0.8, 1024, alpha=True); dress(bark, 'Bark', image(bark), 0.9, 256); crown(leaf, 0.4); tree('cypress', [bark, leaf], 1.7, 0.45)


def broadleaf():
    o = load('oak_tree'); leaf, bark = o['oak leaf_1_oak leaf_1Mat_0'], o['mossybark02_0_mossybark02_0Mat_0']; settle([leaf, bark], Matrix.Scale(1.05, 4)); thin(bark, 1000); flat(leaf, 1, 1.45, low=3); part, pts = islands(bark); mid = np.array([pts[list(f.vertices)].mean(0) for f in bark.data.polygons]); pick(bark, (mid[:, 2] > 2.9) | (np.hypot(mid[:, 0], mid[:, 1]) < 0.9)); dress(leaf, 'Leaf', tone(image(leaf), (1.15, 0.95, 0.9), 2.4, 5), 0.8, 1024, alpha=True); dress(bark, 'Bark', image(bark), 0.9, 512); crown(leaf, 0.3); tree('broadleaf', [bark, leaf], 1.05, 0.45)


def bush(name, which, k):
    o = load('bush_models_pack_gameready_lods'); of = lambda m: next(x for n, x in o.items() if n.startswith(f'{which}_LOD1') and m in n); leaf, bark = of('Brunch'), of('Bark'); settle([leaf, bark], Matrix.Scale(k, 4)); lo, hi = bounds(np.concatenate([verts(leaf), verts(bark)])); foot = verts(bark); foot = foot[foot[:, 2] < lo[2] + 0.15 * (hi[2] - lo[2])].mean(0)
    for x in (leaf, bark): x.data.transform(Matrix.Translation((-foot[0], -foot[1], -lo[2])))
    dress(leaf, 'Leaf', tone(image(leaf), (0.95, 0.9, 0.9), 2.2, 2), 0.8, 512, alpha=True); dress(bark, 'Bark', image(bark), 0.9, 128); crown(leaf, 0.2); tree(name, [bark, leaf], 1.15, 0.45)


def rock(name, nth, size):
    """One stone with only its own piece of the big shared picture."""
    o = sorted(load('free_rock_assets_pack').values(), key=lambda x: -max(x.dimensions))[nth]; settle([o]); p = verts(o); lo, hi = bounds(p); k = size / max(hi - lo); o.data.transform(Matrix.Diagonal((k, k, k * 2.3, 1)) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2] - (hi[2] - lo[2]) * 0.38)))
    img, nor = image(o), image(o, 'Normal'); W = img.size[0]; uv = np.empty(len(o.data.loops) * 2, np.float32); layer = o.data.uv_layers[0].data; layer.foreach_get('uv', uv); uv = uv.reshape(-1, 2); a, b = uv.min(0), uv.max(0); print('PIECE', name, a.round(2), b.round(2)); x0, y0 = np.maximum(0, np.floor(a * W - 4)).astype(int); x1, y1 = np.minimum(W, np.ceil(b * W + 4)).astype(int)
    def piece(i): q = pixels(i)[::-1][y0:y1, x0:x1]; n = bpy.data.images.new(i.name + name, x1 - x0, y1 - y0); n.colorspace_settings.name = i.colorspace_settings.name; n.pixels.foreach_set(q.ravel()); n.update(); n.pack(); return n
    layer.foreach_set('uv', ((uv * W - (x0, y0)) / (x1 - x0, y1 - y0)).astype(np.float32).ravel()); dress(o, 'Stone', tone(piece(img), (1.45, 1.38, 1.28)), 0.9, 512, normal=piece(nor)); o.name = 'Rock'; save(name)


# ---------- the zebra ----------
def zebra():
    """The download stands still. This gives it bones, and a walk, a gallop, grazing and a rest."""
    K = 95; o = load('zebra'); coat_, hair = o['Zebra_Body_ZebraBody_0'], [x for n, x in o.items() if n != 'Zebra_Body_ZebraBody_0']; settle([coat_, *hair], Matrix.Scale(K, 4)); body_img, nor = image(coat_), image(coat_, 'Normal')
    kinds = ('DarkHairLong', 'DarkHairShort', 'WhiteHairLong', 'WhiteHairShort'); sheet = bpy.data.images.new('hair', 1024, 1024, alpha=True); S = np.zeros((1024, 1024, 4), np.float32) # the four pictures of hair on one sheet
    for i, n in enumerate(kinds):
        img = small(image(next(x for x in hair if x.data.materials[0].name == n)), 512); cx, cy = i % 2 * 512, i // 2 * 512; S[cy:cy + 512, cx:cx + 512] = pixels(img)[::-1]
    sheet.pixels.foreach_set(S.ravel()); sheet.update(); sheet.pack()
    for x in hair:
        i = kinds.index(x.data.materials[0].name); l = x.data.uv_layers[0].data; uv = np.empty(len(l) * 2, np.float32); l.foreach_get('uv', uv); uv = np.clip(uv.reshape(-1, 2), 0.004, 0.996) / 2 + (i % 2 / 2, i // 2 / 2); l.foreach_set('uv', uv.astype(np.float32).ravel())
    thin(coat_, 7000); mane = V['join'](hair, 'Hair'); dress(coat_, 'Coat', body_img, 0.8, 1024, normal=nor); dress(mane, 'Hair', sheet, 0.8, 1024, alpha=True)
    p = verts(coat_); at = lambda y, z, side: float(p[(np.abs(p[:, 2] - z) < 0.04) & (np.abs(p[:, 1] - y) < 0.12) & (p[:, 0] * side > 0.02)][:, 0].mean()) # where the leg is at this height
    bones = {'Root': ((0, 0.45, 1.2), (0, 0.1, 1.2), None), 'Chest': ((0, 0.1, 1.2), (0, -0.5, 1.2), 'Root'), 'Neck': ((0, -0.5, 1.22), (0, -0.88, 1.48), 'Chest'), 'Head': ((0, -0.88, 1.48), (0, -1.3, 1.28), 'Neck'), 'Tail': ((0, 0.8, 1.22), (0, 1, 0.75), 'Root')}
    for s, side in (('L', 1), ('R', -1)):
        f, h = at(-0.51, 0.35, side), at(0.7, 0.35, side); print('LEGS', s, round(f, 3), round(h, 3))
        bones |= {f'Arm{s}': ((f, -0.42, 0.98), (f, -0.51, 0.53), 'Chest'), f'Shin{s}': ((f, -0.51, 0.53), (f, -0.51, 0.17), f'Arm{s}'), f'Hoof{s}': ((f, -0.51, 0.17), (f, -0.58, 0.02), f'Shin{s}'), f'Thigh{s}': ((h, 0.52, 1.1), (h, 0.42, 0.85), 'Root'), f'Calf{s}': ((h, 0.42, 0.85), (h, 0.7, 0.55), f'Thigh{s}'), f'Hock{s}': ((h, 0.7, 0.55), (h, 0.7, 0.17), f'Calf{s}'), f'Toe{s}': ((h, 0.7, 0.17), (h, 0.6, 0.02), f'Hock{s}')}
    arm = bpy.data.objects.new('Zebra', bpy.data.armatures.new('Zebra')); bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n, (a, b, up) in bones.items(): e = arm.data.edit_bones.new(n); e.head, e.tail = a, b; e.parent = arm.data.edit_bones[up] if up else None
    bpy.ops.object.mode_set(mode='OBJECT'); coat_.select_set(True); mane.select_set(False); bpy.ops.object.parent_set(type='ARMATURE_AUTO'); names = [g.name for g in coat_.vertex_groups]; W = np.zeros((len(coat_.data.vertices), len(names)))
    for v in coat_.data.vertices:
        for g in v.groups: W[v.index, g.group] = g.weight
    print('BARE', int((W.sum(1) < 0.01).sum())); from mathutils.kdtree import KDTree; tree_ = KDTree(len(p)); p = verts(coat_); tree_ = KDTree(len(p))
    for i, q in enumerate(p):
        if W[i].sum() > 0.01: tree_.insert(q, i)
    tree_.balance(); dark = np.flatnonzero(W.sum(1) < 0.01); fix = [(i, tree_.find(p[i])[1]) for i in dark]
    for i, j in fix: [coat_.vertex_groups[g].add([int(i)], float(W[j, g]), 'REPLACE') for g in np.flatnonzero(W[j] > 0.01)]
    for n in names: mane.vertex_groups.new(name=n)
    for i, q in enumerate(verts(mane)): j = tree_.find(q)[1]; [mane.vertex_groups[g].add([i], float(W[j, g]), 'REPLACE') for g in np.flatnonzero(W[j] > 0.01)]
    mane.parent = arm; mane.modifiers.new('a', 'ARMATURE').object = arm; crown_n = None
    rest = {b.name: b.matrix_local.to_3x3() for b in arm.data.bones}; fps = bpy.context.scene.render.fps; arm.animation_data_create()
    def clip(name, secs, pose):
        act = bpy.data.actions.new(name); arm.animation_data.action = act; n = round(secs * fps)
        for f in range(0, n + 1, 1 if secs < 2 else 4):
            turns, lift = pose(f / n)
            for b in arm.pose.bones: x, z = turns.get(b.name, (0, 0)); r = rest[b.name]; b.rotation_mode = 'QUATERNION'; b.rotation_quaternion = (r.inverted() @ (Matrix.Rotation(z, 3, 'Z') @ Matrix.Rotation(x, 3, 'X')) @ r).to_quaternion(); b.keyframe_insert('rotation_quaternion', frame=f)
            b = arm.pose.bones['Root']; b.location = rest['Root'].inverted() @ Vector((0, 0, lift)); b.keyframe_insert('location', frame=f)
        t = arm.animation_data.nla_tracks.new(); t.name = name; t.strips.new(name, 0, act); arm.animation_data.action = None
    wave = lambda t, off=0: math.sin((t + off) * math.tau)
    def step(t, stand, A, B): # one leg: back along the ground, then forward through the air
        t %= 1; u = (t - stand) / (1 - stand); return (A * (2 * t / stand - 1), 0) if t < stand else (A * math.cos(math.pi * u), B * math.sin(math.pi * u))
    def gait(t, phase, stand, A, B, extra, lift):
        out = {}
        for s, h, f in (('L', phase[0], phase[1]), ('R', phase[2], phase[3])):
            a, b = step(t + f, stand, A, B); out |= {f'Arm{s}': (a - b * 0.25, 0), f'Shin{s}': (b, 0), f'Hoof{s}': (b * 0.6, 0)}; a, b = step(t + h, stand, A, B); out |= {f'Thigh{s}': (a - b * 0.45, 0), f'Calf{s}': (b * 0.95, 0), f'Hock{s}': (-b * 0.3, 0), f'Toe{s}': (b * 0.5, 0)}
        return out | extra, lift
    clip('Walk', 1.0, lambda t: gait(t, (0, 0.25, 0.5, 0.75), 0.62, 0.36, 0.75, {'Neck': (0.06 * wave(2 * t), 0), 'Head': (-0.03 * wave(2 * t), 0), 'Tail': (0.05, 0.2 * wave(t))}, 0.012 * wave(2 * t) - 0.02))
    clip('Run', 0.5, lambda t: gait(t, (0, 0.5, 0.12, 0.62), 0.34, 0.62, 1.35, {'Root': (0.09 * wave(t, 0.1), 0), 'Chest': (-0.06 * wave(t, 0.1), 0), 'Neck': (0.12 * wave(t, 0.3) + 0.12, 0), 'Head': (-0.12, 0), 'Tail': (0.75, 0.1 * wave(t))}, 0.05 * wave(t, 0.55) - 0.03))
    clip('Idle', 4.0, lambda t: ({'Neck': (0.03 * wave(t), 0.05 * wave(t, 0.2)), 'Head': (0.05 * wave(t, 0.3), 0.08 * wave(t, 0.1)), 'Tail': (0.05, 0.3 * wave(3 * t) * max(0, wave(t)))}, 0))
    clip('Eat', 4.0, lambda t: ({'Neck': (1.05 + 0.05 * wave(t), 0.08 * wave(t, 0.2)), 'Head': (0.25 + 0.07 * wave(4 * t), 0), 'Chest': (0.08, 0), 'ArmL': (-0.3, 0), 'ArmR': (0.12, 0), 'Tail': (0.05, 0.3 * wave(3 * t))}, 0))
    for x in (coat_, mane): x.data.update()
    os.makedirs(ALIVE, exist_ok=True); bpy.ops.export_scene.gltf(filepath=f'{ALIVE}/zebra.glb', export_format='GLB', export_yup=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='AUTO'); print('MADE zebra', sum(len(q.vertices) - 2 for x in (coat_, mane) for q in x.data.polygons))
ALIVE = os.path.abspath('assets-src/tmp/alive')


DO = {'pine_umbrella': pine_umbrella, 'pine_scots': pine_scots, 'cypress': cypress, 'broadleaf': broadleaf, 'bush': lambda: bush('bush', 'Bush_big_001', 1.3), 'bush2': lambda: bush('bush2', 'Bush_big_003', 1.4), 'rock': lambda: rock('rock', 0, 2.8), 'rock2': lambda: rock('rock2', 1, 2.6), 'rock3': lambda: rock('rock3', 2, 2.4), 'zebra': zebra, 'gun_pistol': pistol, 'gun_rifle': rifle, 'shotgun': shotgun, 'gun_launcher': launcher, 'grenade': grenade, 'ammo': ammo, 'medkit': medkit, 'armor': armor, 'parcel': parcel, 'streetlight': streetlight, 'mailbox': mailbox, 'jet': jet, 'bike': bike, 'palm': palm, 'palm_coco': palm_coco, 'olive': olive, 'boat': boat, **{n: (lambda n=n: street(n)) for n in STREET}}
if __name__ == '__main__':
    for n in NAMES or DO: DO[n]()
