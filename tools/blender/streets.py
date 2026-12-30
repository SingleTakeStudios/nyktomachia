"""Turns the downloaded trams, trains and street furniture in assets-src/cc into models the game can use: facing forward, in metres, light, and without brands.

blender -b --factory-startup -P tools/blender/streets.py -- [names…]     (then `npm run assets:models downloads`)

Writes assets-src/tmp/downloads/<name>.glb. What had only plain colours, or a palette for a picture, keeps its colours in the points of the mesh.
"""
import bmesh, bpy, math, os, sys
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__)); NAMES = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
D = {'__file__': os.path.join(HERE, 'downloads.py')}; exec(compile(open(D['__file__']).read().split('\nDO = ')[0], 'downloads.py', 'exec'), D)
load, settle, dress, image, save, pixels, repaint, pick, slab, glow, FACE = [D[n] for n in ('load', 'settle', 'dress', 'image', 'save', 'pixels', 'repaint', 'pick', 'slab', 'glow', 'FACE')]; verts, bounds, join = D['verts'], D['bounds'], D['V']['join']


def linear(c): c = np.asarray(c, float); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def paint(o, colours):
    """Gives every face its colour (linear) and one shared material."""
    c = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a = np.ones((len(o.data.loops), 4)); 
    for f, k in zip(o.data.polygons, colours): a[list(f.loop_indices), :3] = k
    c.data.foreach_set('color', a.astype(np.float32).ravel()); o.data.color_attributes.active_color = c
    m = bpy.data.materials.get('Vtx') or bpy.data.materials.new('Vtx'); m.use_nodes = True; nt = m.node_tree
    if not any(n.type == 'VERTEX_COLOR' for n in nt.nodes): n = nt.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'Col'; nt.links.new(n.outputs[0], next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    o.data.materials.clear(); o.data.materials.append(m)
    for l in list(o.data.uv_layers): o.data.uv_layers.remove(l)


def base(o): return np.array(next(n for n in o.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value)[:3]
def sample(o, img):
    """The colour and the alpha of the picture in the middle of every face."""
    a = pixels(img); h, w = a.shape[:2]; uv = np.empty(len(o.data.loops) * 2, np.float32); o.data.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); t = np.array([uv[list(f.loop_indices)].mean(0) for f in o.data.polygons]) % 1
    px = a[np.minimum(h - 1, ((1 - t[:, 1]) * h).astype(int)), np.minimum(w - 1, (t[:, 0] * w).astype(int))]; return linear(px[:, :3]), px[:, 3]


def middle(objs): lo, hi = bounds(np.concatenate([verts(o) for o in objs])); return (lo + hi) / 2, lo, hi
def stand(objs, k, turn=Matrix()):
    """In metres, on the ground, in the middle."""
    settle(objs, Matrix.Scale(k, 4) @ turn); m, lo, _ = middle(objs)
    for o in objs: o.data.transform(Matrix.Translation((-m[0], -m[1], -lo[2])))


def tram():
    """The Tatra T2, its nose along +X in the file."""
    objs = list(load('tatra_t2').values()); stand(objs, 0.0088, FACE)
    for o in objs:
        c, a = sample(o, image(o)); print('ALPHA', o.name[:12], len(a), 'clear', int((a < 0.5).sum())); z = np.array([f.center.z for f in o.data.polygons]); clear = (a < 0.5) & (z > 1.6) & (z < 2.75); c[a < 0.5] = linear((0.93, 0.87, 0.72)); paint(o, c)
        if clear.any() and not clear.all(): pick(o, ~clear)
        if o.name.startswith('Tatra'): # its windows are lit
            f = o.data.polygons; col = np.array([o.data.color_attributes[0].data[p.loop_indices[0]].color[:3] for p in f]); z = np.array([p.center.z for p in f]); lit = (z > 1.7) & (z < 2.75) & (col[:, 2] > col[:, 0]) & (col.max(1) > 0.35); print('LIT', lit.sum()); panes = o.copy(); panes.data = o.data.copy(); bpy.context.scene.collection.objects.link(panes); pick(o, ~lit); pick(panes, lit); panes.name = 'Panes'; panes.data.color_attributes.remove(panes.data.color_attributes[0]); glow(panes, (0.8, 0.62, 0.36))
    o = join(objs, 'Tram'); save('tram')


def cablecar():
    """An open window is as good as a pane at this distance."""
    objs = [o for o in load('cable_car_tram__realistic_3d_model__free').values() if 'Glass' not in o.data.materials[0].name]; kinds = {}
    for o in objs: kinds.setdefault(o.data.materials[0].name.split('.')[0], []).append(o)
    pics = {n: (image(l[0]), image(l[0], 'Normal')) for n, l in kinds.items()}; stand(objs, 0.9)
    for n, l in kinds.items(): o = join(l, n); dress(o, n, pics[n][0], 0.6, 1024, normal=pics[n][1], two=True)
    save('cablecar')


def gondola():
    """Without the piece of rope it came with. Its middle is where the rope runs, so that it can hang."""
    objs = [o for o in load('cable_car').values() if max(abs(verts(o)[:, 1])) < 0.5]; settle(objs, Matrix.Scale(8.5, 4) @ Matrix.Translation((-0.03, 0, -0.95)))
    for o in objs:
        n = len(o.data.polygons); D['thin'](o, max(12, int(n * 0.36))) if n > 60 else None; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35)); c = base(o); paint(o, [c * (0.6 if c[0] > 0.3 and c[1] > 0.2 else 1) if c.max() < 0.9 else c] * len(o.data.polygons))
    join(objs, 'Gondola'); save('gondola')


def metro(nose=False):
    """A middle car, higher than in the file, because the clamps of the ship sit on its roof. `nose` slants one end into a windscreen."""
    objs = list(load('high_speed__wagon').values()); settle(objs, Matrix.Diagonal((1.5, 1.54, 1.86, 1)) @ FACE)
    for o in objs:
        if nose: # cuts along the edges of the windscreen
            b = bmesh.new(); b.from_mesh(o.data)
            for z in (1.65, 3.12): bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1))
            b.to_mesh(o.data); b.free()
        c = np.tile(base(o), (len(o.data.polygons), 1)); n = o.data.materials[0].name
        if n == 'Black': c[:] = (0.012, 0.018, 0.024)
        if nose:
            for i, f in enumerate(o.data.polygons):
                if f.normal.y < -0.6 and f.center.y < -8.2 and 1.65 < f.center.z < 3.12: c[i] = (0.012, 0.02, 0.03)
            for v in o.data.vertices:
                t = max(0, -v.co.y - 7.2) / 1.4
                if t > 0: v.co.y -= t * 1.5 * (1 - min(1, v.co.z / 3.5)) ** 0.7; v.co.x *= 1 - 0.14 * min(1, t); v.co.z *= 1 - 0.05 * min(1, t)
        paint(o, c)
    join(objs, 'Metro'); save('metro_nose' if nose else 'metro')


def bench(): o = next(iter(load('park_bench_game_ready').values())); i, n = image(o), image(o, 'Normal'); stand([o], 0.0092); dress(o, 'Bench', i, 0.75, 512, normal=n); o.name = 'Bench'; save('bench')


def shelter():
    """Open to the road. The panes are one thin sheet each."""
    objs = list(load('old_bus_shelter_-_bigger_version').values()); kind = {o: o.data.materials[0].name for o in objs}; stand(objs, 0.92, FACE); of = lambda n: [o for o in objs if kind[o].startswith(n)]
    a, b, c = of('Wooden'), of('Dlc'), of('glass'); wood, steel, pane = join(a, 'Seat'), join(b, 'Frame'), join(c, 'Panes'); paint(wood, [linear((0.5, 0.35, 0.22))] * len(wood.data.polygons)); paint(steel, [linear((0.42, 0.09, 0.12))] * len(steel.data.polygons)); join([steel, wood], 'Shelter')
    m = bpy.data.materials.new('Pane'); m.use_nodes = True; p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (0.55, 0.68, 0.7, 1); p.inputs['Alpha'].default_value = 0.22; p.inputs['Roughness'].default_value = 0.1; m.use_backface_culling = True; pane.data.materials.clear(); pane.data.materials.append(m)
    for l in list(pane.data.uv_layers): pane.data.uv_layers.remove(l)
    save('shelter')


def stall():
    """The goods face -Y, towards the customers."""
    objs = list(load('fruit_stand').values()); pics = {o: (o.data.materials[0].name, image(o)) for o in objs}; stand(objs, 0.042, Matrix.Rotation(math.pi, 4, 'Z')); by = {}
    for o in objs: by.setdefault(pics[o][0], []).append(o)
    for i, (n, l) in enumerate(by.items()):
        img = pics[l[0]][1]; o = join(l, f'Stall{i}')
        if img: dress(o, f'Stall{i}', img, 0.9, 256, two=True)
        else: paint(o, [linear((0.3, 0.2, 0.13))] * len(o.data.polygons))
    save('stall')


def shelves(name, N=512):
    """What the kiosk sells, painted here, because the picture in the file was a photo of a real shop with its brands."""
    r = np.random.default_rng(4); a = np.ones((N, N, 4), np.float32); a[..., :3] = (0.1, 0.11, 0.13); row = 64
    for y in range(0, N, row):
        x = 4
        while x < N - 12:
            w = int(r.integers(16, 40)); h = int(r.integers(34, 52)); c = np.array(((0.75, 0.2, 0.18), (0.85, 0.7, 0.25), (0.2, 0.42, 0.62), (0.82, 0.8, 0.74), (0.25, 0.5, 0.32), (0.7, 0.42, 0.5), (0.55, 0.35, 0.2)))[r.integers(7)] * r.uniform(0.6, 0.95); y1 = y + row - 8; b = a[y1 - h:y1, x:min(N - 2, x + w), :3]; b[:] = c; b[h // 6:h // 3, 3:-3] = c * 0.45 + 0.4; b[h // 2:h - 5, 4:-4] = c * 0.7; x += w + int(r.integers(2, 6))
        a[y + row - 8:y + row - 3, :, :3] = (0.42, 0.44, 0.46)
    i = bpy.data.images.new(name, N, N); repaint(i, a); i.pack(); return i


def kiosk():
    objs = list(load('simple_90s_kiosk').values()); got = [(o, o.data.materials[0].name, image(o)) for o in objs]; keep = [g for g in got if not g[1].startswith('win')]; stand([g[0] for g in keep], 0.62)
    for i, (o, n, img) in enumerate(keep): dress(o, f'Kiosk{i}', shelves('goods') if n == 'vitea' else img, 0.75, 512, two=True)
    save('kiosk')


def parasol(name, n):
    """Two kinds: green and white, and all colours. The foot goes into the sand."""
    all_ = load('parasol_lowpoly_-_beach_umbrella'); objs = [all_[k] for k in n]; img = image(objs[0]); settle(objs, Matrix.Scale(0.66, 4)); m, lo, _ = middle(objs)
    for o in objs: o.data.transform(Matrix.Translation((-m[0], -m[1], -lo[2] - 0.25))); paint(o, sample(o, img)[0])
    join(objs, 'Parasol'); save(name)


DO = {'tram': tram, 'cablecar': cablecar, 'gondola': gondola, 'metro': metro, 'metro_nose': lambda: metro(True), 'bench': bench, 'shelter': shelter, 'stall': stall, 'kiosk': kiosk, 'parasol': lambda: parasol('parasol', ('Sphere_0', 'Sphere.001_0')), 'parasol2': lambda: parasol('parasol2', ('Sphere.003_0', 'Sphere.002_0'))}
for n in NAMES or DO: DO[n]()
