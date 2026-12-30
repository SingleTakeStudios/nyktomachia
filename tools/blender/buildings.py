"""Fits the downloaded buildings in assets-src/cc into the places of the simple ones, and adds the parts of ours that the game needs: the lamp, the flag, the pelican, the control tower.

blender -b --factory-startup -P tools/blender/buildings.py -- [names…]     (then `npm run assets:models downloads`)

Writes assets-src/tmp/downloads/<name>.glb. Metres, on the ground, front towards -Y, as in build_models.py.
"""
import bmesh, bpy, math, os, sys
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__)); NAMES = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; OUT = os.path.abspath('assets-src/tmp/downloads')
def borrow(file, end, args=()):
    """The functions of another script here, without running it."""
    old = sys.argv; sys.argv = ['x', '--', *args]; space = {'__file__': os.path.join(HERE, file), '__name__': file}; exec(compile(open(os.path.join(HERE, file)).read().split(end)[0], file, 'exec'), space); sys.argv = old; return space
D = borrow('downloads.py', '\nDO = '); B = borrow('build_models.py', '\nfor name, fn in MODELS', [OUT])
load, settle, thin, dress, image, pixels, repaint, small, verts, bounds = (D[n] for n in ('load', 'settle', 'thin', 'dress', 'image', 'pixels', 'repaint', 'small', 'verts', 'bounds'))
box, cyl, ball, mesh = (B[n] for n in ('box', 'cyl', 'ball', 'mesh'))
BACK = Matrix.Rotation(math.pi, 4, 'Z')


def ours(parts, name):
    """Parts in our own flat colours, as one object."""
    o = B['join'](parts, name)
    if o is None: o = bpy.context.view_layer.objects.active
    for u in list(o.data.uv_layers): o.data.uv_layers.remove(u)
    return o


def fit(objs, scale, turn=Matrix(), at=(0, 0, 0)):
    """Turns and scales the objects, and stands them with the middle of their outline on `at`."""
    k = scale if isinstance(scale, tuple) else (scale,) * 3
    if any(o.parent or o.matrix_world != Matrix() for o in objs): settle(objs)
    for o in objs: o.data.transform(Matrix.Diagonal((*k, 1)) @ turn)
    lo, hi = bounds(np.concatenate([verts(o) for o in objs]))
    move = Matrix.Translation((at[0] - (lo[0] + hi[0]) / 2, at[1] - (lo[1] + hi[1]) / 2, at[2] - lo[2]))
    for o in objs: o.data.transform(move); [o.data.color_attributes.remove(c) for c in list(o.data.color_attributes)]
    print('FIT', [round(float(x), 2) for x in hi - lo])


def trim(o, gone):
    """Drops the faces for which gone(centre, normal) is true."""
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if gone(f.calc_center_median(), f.normal)], context='FACES'); b.to_mesh(o.data); b.free()


def slice_off(o, at, normal):
    """Cuts along a plane and drops what lies on the side of `normal`."""
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.bisect_plane(b, geom=[*b.verts, *b.edges, *b.faces], plane_co=at, plane_no=normal, clear_outer=True); b.to_mesh(o.data); b.free()


def picture(o, name, paint=None, size=1024, rough=0.85, relief=True):
    img, n = image(o) or next(x.image for x in o.data.materials[0].node_tree.nodes if x.type == 'TEX_IMAGE'), image(o, 'Normal') if relief else None
    if paint: small(img, size); a = pixels(img); paint(a); a[..., :3] = np.clip(a[..., :3], 0, 1); repaint(img, a)
    dress(o, name, img, rough, size, normal=n, two=True)


def light(a): return a[..., :3] @ np.array((0.3, 0.59, 0.11), np.float32)


def save(name):
    os.makedirs(OUT, exist_ok=True); same = {}
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and len(o.data.materials) == 1]: same.setdefault(o.data.materials[0].name, []).append(o)
    for objs in same.values(): # one draw for each material
        if len(objs) > 1:
            with bpy.context.temp_override(active_object=objs[0], object=objs[0], selected_objects=objs, selected_editable_objects=objs): bpy.ops.object.join()
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data.color_attributes: o.data.color_attributes.active_color_index = 0
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_image_format='AUTO', export_vertex_color='ACTIVE')
    O = [o for o in bpy.data.objects if o.type == 'MESH']; lo, hi = bounds(np.concatenate([verts(o) for o in O])); print('MADE', name, 'triangles', sum(len(p.vertices) - 2 for o in O for p in o.data.polygons), 'from', lo.round(2).tolist(), 'to', hi.round(2).tolist())


def lighthouse():
    o = next(iter(load('lighthouse').values())); fit([o], 2.62, BACK); o.data.transform(Matrix.Translation((0, 0, 1.3))); picture(o, 'Lighthouse', lambda a: a.__setitem__((..., slice(0, 3)), a[..., :3] * (0.95, 0.93, 0.88))); o.name = 'Lighthouse'
    v = verts(o); top = v[v[:, 2] > 23]; x, y = (top[:, 0].min() + top[:, 0].max()) / 2, (top[:, 1].min() + top[:, 1].max()) / 2; o.data.transform(Matrix.Translation((-x, -y, 0)))
    B['paints'](); p = [cyl(4.6, 1.4, (0, 0, .7), "8b8680", n=20), cyl(2.05, 1.6, (0, 0, 20.15), "fff2c4", n=24, glow=True), cyl(2.1, .07, (0, 0, 20.15), "f4efe4", n=24)]
    ours(p + [box((.07, .07, 1.7), (2.06 * math.cos(i * math.pi / 6), 2.06 * math.sin(i * math.pi / 6), 20.15), "f4efe4") for i in range(12)], 'Lamp'); save('lighthouse')


def observatory():
    """The model lies on its back: its dome looks along -Y and its door along +Z."""
    objs = list(load('esa_optical_ground_station').values()); fit(objs, 0.047, BACK @ Matrix.Rotation(-math.pi / 2, 4, 'X'), (0, 0, .6))
    for i, o in enumerate(objs):
        if o.name.startswith('Object_3'): thin(o, 5000)
        picture(o, f'Observatory{i}', None, 1024, 0.8); o.name = f'Observatory{i}'
    B['paints'](); p = [cyl(11.4, .7, (0, 0, .35), "b3a892", n=36), box((18, 12, 4.6), (17, 4, 2.3), "ddd8cc", bevel=.1), box((18.6, 12.6, .5), (17, 4, 4.8), "8d929b"), box((5, 2, .35), (0, -11.9, .17), "b3a892")]
    for i in range(5): p += [box((2.2, .2, 1.6), (11 + i * 3.2, -2.05, 2.7), "31465a"), box((2.5, .3, .14), (11 + i * 3.2, -2.1, 1.85), "f4efe4")]
    ours(p, 'Wing'); save('observatory')


def hangar():
    def clean(a):
        h, w = a.shape[:2]; r = lambda f: int(f * h); a[r(.2):r(.385), int(.12 * w):int(.93 * w), :3] = a[r(.3), int(.13 * w), :3]; a[r(.72):r(.81), int(.24 * w):int(.70 * w)] = a[r(.85):r(.85) + r(.81) - r(.72), int(.24 * w):int(.70 * w)]; a[..., :3] *= (0.9, 0.92, 0.84)
    o = next(iter(load('daily_news_hangar_at_zahns_airport').values())); settle([o], Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    fit([o], (0.86, 0.84, 0.92)); v = verts(o); v = v[v[:, 1] > 0]; o.data.transform(Matrix.Translation((-(v[:, 0].min() + v[:, 0].max()) / 2, 0, 0))); print('WALLS', bounds(v)); picture(o, 'Hangar', clean, 1024, 0.7); o.name = 'Hangar'; B['paints']()
    p = [box((26, 22, .3), (0, 0, .05), "8f8d86"), box((5, 5, 11), (18, 4, 5.5), "e9e2d2", bevel=.1), box((6.6, 6.6, .4), (18, 4, 11.2), "fbf9f2"), box((5.6, 5.6, 2.2), (18, 4, 12.5), "1b2a36"), box((6.8, 6.8, .4), (18, 4, 13.8), "1357ae"), cyl(.06, 4, (18, 4, 16), "c9ccd1", n=6), ball(.2, (18, 4, 18), "ff5030", sub=1, glow=True), box((1.1, .2, 2.2), (18, 1.45, 1.2), "31465a")]
    ours(p + [box((1.6, .3, .2), (x, -8.6, 5.9), "fff2c8", glow=True) for x in (-7, -2.5, 2.5, 7)], 'Tower'); save('hangar')


def bunker():
    objs = list(load('ww2_field_bunker').values()); fit(objs, 1.5, BACK, (0, 0, .1))
    for i, o in enumerate(objs): picture(o, f'Bunker{i}', lambda a: a.__setitem__((..., slice(0, 3)), a[..., :3] * (1.75, 1.8, 1.5)), 1024, 0.95); o.name = f'Bunker{i}'
    B['paints'](); p = [box((13, 18, .24), (0, 0, .06), "8b8680"), cyl(.12, 7, (2.6, 3, 7), "50545c", n=6), ball(1.3, (-1.8, 3.4, 4.7), "c9ccd1", scale=(1, 1, .7), sub=2), cyl(.1, 9, (-8.5, -7, 4.6), "e8e8e8", n=8)]
    for i in range(9): p.append(box((4.2 if i > 4 else 2.55, .05, .3), (-6.4 if i > 4 else -5.55, -7, 8.8 - i * .3), "1357ae" if i % 2 == 0 else "f7f9fb"))  # the flag
    p += [box((1.67, .05, 1.5), (-7.66, -7, 8.2), "1357ae"), box((1.67, .07, .3), (-7.66, -7, 8.2), "f7f9fb"), box((.3, .07, 1.5), (-7.66, -7, 8.2), "f7f9fb")]
    ours(p, 'Flag'); save('bunker')


def depot():
    """Three halls side by side in the colours of Pelekanos Express."""
    def walls(a):
        h, w = a.shape[:2]; l = light(a); roof = np.zeros_like(l, bool); roof[:int(.43 * h), :int(.375 * w)] = True; m = max(1e-3, l[roof].mean()); a[..., :3] = np.where(roof[..., None], (l / m)[..., None] * np.array((.075, .16, .27)), np.clip(.5 + l * .85, 0, .93)[..., None] * np.array((1, .98, .93)))
    def gates(a):
        h, w = a.shape[:2]; l = light(a); g = np.zeros_like(l, bool); g[:int(.72 * h), :int(.72 * w)] = True; a[..., :3] = np.where(g[..., None], np.clip(.45 + l * .7, 0, 1)[..., None] * np.array((.95, .40, .13)), a[..., :3] * 1.5)
    def wedge(*c): return mesh([(x, y, z - 1.9) for y in (-8.8, -8.5) for x, z in c], [(0, 1, 2), (5, 4, 3), (1, 0, 3, 4), (2, 1, 4, 5), (0, 2, 5, 3)], "ff7a2f", glow=True)
    objs = [o for n, o in load('small_warehouse').items() if not n.startswith(('internal', 'warehouseCeiling', 'warehouseFloor'))]; settle(objs)
    shut = next(o for o in objs if o.name.startswith('wareHouse-Gate_')); second = shut.copy(); second.data = shut.data.copy(); second.data.transform(Matrix.Translation((3.65, 0, 0))); bpy.context.scene.collection.objects.link(second); objs.append(second)
    fit(objs, (1.13, 1.64, 1.95)); done = {}
    for o in objs:
        old = o.data.materials[0].name
        if old in done: o.data.materials.clear(); o.data.materials.append(done[old]); continue
        picture(o, 'DepotGates' if old.endswith('-2') else 'DepotWalls', gates if old.endswith('-2') else walls, 1024, 0.8); done[old] = o.data.materials[0]
    bpy.ops.object.select_all(action='DESELECT')
    for x in (-11.35, 11.35):
        for o in objs: c = o.copy(); c.data = o.data.copy(); c.data.transform(Matrix.Translation((x, 0, 0))); bpy.context.scene.collection.objects.link(c)
    B['paints'](); up = -1.9; p = [box((34.6, .5, .75), (0, -10, 6.25), "ff7a2f"), box((34.8, .56, .2), (0, -10, 6.7), "173a5e")] + [box((1.9, 1.3, .16), (x - 3.5, -10.6, 4.25), "173a5e") for x in (-11.35, 0, 11.35)]
    p += [ball(2.1, (0, -8.6, 11.4 + up), "173a5e", scale=(1.3, .25, .85)), ball(1.05, (-2.6, -8.6, 13.1 + up), "173a5e", scale=(1, .3, 1)), wedge((-3.2, 13.6), (-3.2, 12.4), (-7, 12.1)), wedge((-.6, 12.3), (2, 11), (4.2, 13.6)), cyl(.14, 3.4, (-1, -8.6, 9.3 + up), "50545c", n=8), cyl(.14, 3.4, (1, -8.6, 9.3 + up), "50545c", n=8)]
    ours(p, 'Pelican'); save('depot')


BLUE = "1f63b5"


def lime(a, tiles=()):
    """Whitewash over bare plaster. Wood stays as it is; `tiles` are the parts of the picture with roof tiles."""
    l = light(a); r, b = a[..., 0], a[..., 2]; plaster = np.clip((l - .16) / .08, 0, 1) * np.clip((.505 - (r - b) / np.maximum(r, 1e-3)) / .04, 0, 1); white = np.clip(.5 + l * .8, 0, .95)[..., None] * np.array((1, .985, .95)); a[..., :3] = a[..., :3] * 1.25 * (1 - plaster[..., None]) + white * plaster[..., None]; h, w = l.shape
    for x0, x1, y0, y1 in tiles: s = np.s_[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]; a[(*s, np.s_[:3])] = np.clip(l[s] / l[s].mean(), .3, 1.6)[..., None] * np.array((.60, .33, .23))


def pair():
    """Two whitewashed houses that share a yard."""
    O = load('desert_houses'); a, b = O['House_01_House_02_0'], O['House_02_House_01_0']; settle([a, b]); fit([a], 0.0125, BACK, (-2.5, 0, 0)); fit([b], 0.0125, BACK, (2.35, .3, 0))
    for i, (o, tiles) in enumerate(((a, ((0, .2, .67, .9), (.695, .985, .67, .9))), (b, ((.255, .77, .685, .925),)))): picture(o, f'Limed{i}', lambda p: lime(p, tiles)); o.name = f'House{i}'
    B['paints'](); S = B['shutters']; ours([*S(-4.96, 0, 2, 3, BLUE), *S(-4.96, 2.8, 2, 3, BLUE), *S(4.3, .4, 2, 1, BLUE), *S(4.3, 3.2, 2, 1, BLUE), *S(-2.5, 4.72, 2, 2, BLUE), *S(2.35, 5.02, 2, 2, BLUE), box((1.3, .12, 2.3), (-2.5, -1.8, 1.25), BLUE), box((1.3, .12, 2.3), (2.35, -1.52, 1.25), BLUE)], 'Shutters'); save('house_d')


def tower():
    """The tall one, with its outside stair and its well."""
    O = load('desert_houses'); a, w = O['House_03_House_03_0'], O['Weel_Weel_0']; settle([a, w]); fit([a], 0.0125); fit([w], 0.0095, Matrix(), (4.8, -2.2, 0)); picture(a, 'Limed', lime); picture(w, 'Well', None, 512); a.name = 'House'; w.name = 'Well'; B['paints'](); S = B['shutters']
    ours([box((1.25, .14, 2.25), (.9, -3.18, 1.2), BLUE), box((1.55, .1, 2.5), (.9, -3.17, 1.25), "e4ddcd"), box((.14, 1.15, 2.1), (-1.12, 1.8, 4.95), BLUE), *S(.9, -3.16, 5.6, 0, BLUE), *S(2.75, -1.5, 2, 1, BLUE), *S(2.75, 1.5, 2, 1, BLUE), *S(2.75, -1.5, 5.6, 1, BLUE), *S(2.75, 1.5, 5.6, 1, BLUE), *S(.9, 3.16, 2, 2, BLUE), *S(.9, 3.16, 5.6, 2, BLUE)], 'Shutters'); save('house_e')


def stone():
    """The stone house: without its shed, and with clay tiles instead of slate."""
    def tiles(a): h, w = a.shape[:2]; s = np.s_[int(.285 * h):int(.555 * h), int(.29 * w):int(.555 * w)]; l = light(a)[s]; a[(*s, np.s_[:3])] = (l / l.mean())[..., None] ** .8 * np.array((.56, .29, .20))
    objs = list(load('lowpoly_building').values()); settle(objs)
    for o in objs: slice_off(o, (0, .95, 0), (0, 1, 0)); trim(o, lambda c, n: c.y > .3 and c.z < 8)
    fit(objs, 0.8)
    for i, o in enumerate(objs): alpha = 'alpha' in o.data.materials[0].name; img = image(o); a = pixels(img); a[..., :3] = np.clip(a[..., :3] * 1.55, 0, .95); tiles(a); repaint(img, a); m = dress(o, f'Stone{i}', img, 0.9, 1024, alpha=alpha, two=True); o.name = f'House{i}'
    B['paints'](); ours([box((3.3, .2, 3.5), (4.85, 2.8, 1.75), "6b4a34"), box((.08, .06, 3.4), (4.85, 2.92, 1.7), "3d2a1e"), box((3.5, .3, .25), (4.85, 2.85, 3.55), "8b8680")], 'Door'); save('house_f')


def church():
    """Panagia Koumbelidiki of Kastoria: scanned, so the slab of ground under it has to go."""
    o = next(iter(load('dd3f37c1d3f44997ab2f45f568d115ee').values())); settle([o]); slice_off(o, (0, 0, 1.04), (0, 0, -1)); trim(o, lambda c, n: c.z < 1.2 and n.z > .6)
    fit([o], 1.95, BACK); part, pts = D['islands'](o); low = {i for i in np.unique(part) if pts[np.unique([v for p in np.flatnonzero(part == i) for v in o.data.polygons[p].vertices])][:, 2].max() < .9}; b = bmesh.new(); b.from_mesh(o.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[k] for k in np.flatnonzero([p in low for p in part])], context='FACES'); b.to_mesh(o.data); b.free(); trim(o, lambda c, n: c.y < -3.4 and c.z < .32); lo, hi = bounds(verts(o)); o.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, 0, -.3))); thin(o, 9000); picture(o, 'Brick', lambda a: a.__setitem__((..., slice(0, 3)), a[..., :3] * 1.25), 2048, 0.9, False); o.name = 'Church'; save('church_brick')


DO = {'lighthouse': lighthouse, 'observatory': observatory, 'hangar': hangar, 'bunker': bunker, 'depot': depot, 'house_d': pair, 'house_e': tower, 'house_f': stone, 'church_brick': church}
for n in NAMES or DO: DO[n]()
