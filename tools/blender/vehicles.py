"""Takes the downloaded vehicle packs apart: one GLB per vehicle, facing forward, on its own wheels, with small textures.

blender -b --factory-startup -P tools/blender/vehicles.py -- [ids…]     (then `npm run assets:models vehicles`)

Writes assets-src/tmp/vehicles/<id>.glb and prints the measurements `src/config/vehicles.json` needs.
Bodies whose colour can change get the material "Paint": the texture is grey where the paint is, and its alpha says how much of a pixel is paint.
"""
import bpy, json, math, os, sys
import numpy as np
from mathutils import Matrix, Vector

CARS, SERVICE, TAXI = ('assets-src/cc/%s.glb' % n for n in ('generic_passenger_car_pack', 'generic_civil_service_vehicles_pack', 'canyon_75_taxi_-_low_poly_model'))
# id: (file, start of the body objects' names, which way it faces in the pack, whether its paint can change)
WHAT = {
    'compact': (CARS, 'Compact Body', (1, 1), True), 'coupe': (CARS, 'Coupe Body', (1, 0), True), 'hatchback': (CARS, 'Hatchback Body', (1, -1), True),
    'minivan': (CARS, 'minivan body', (1, 0), True), 'offroad': (CARS, 'Offroad Body', (-1, 0), True), 'pickup': (CARS, 'Pickup Body', (0, -1), True),
    'sedan': (CARS, 'Sedan Body', (0, 1), True), 'sport': (CARS, 'Sport body', (-1, -1), True), 'suv': (CARS, 'SUV Body', (-1, 0), False), 'wagon': (CARS, 'Wagon Body', (-1, 1), True),
    'ambulance': (SERVICE, 'ambulance_', (1, 0), False), 'bus': (SERVICE, 'citybus_', (0, -1), False), 'firetruck': (SERVICE, 'fire_truck_', (-1, -1), False),
    'garbage': (SERVICE, 'garbage_truck_', (1, -1), False), 'police': (SERVICE, 'police_sedan_', (-1, 1), False), 'post': (SERVICE, 'postvan_', (1, 0), False),
    'service': (SERVICE, 'rdservtruck_', (0, 1), False), 'schoolbus': (SERVICE, 'school_bus_', (-1, 0), False), 'taxi': (SERVICE, 'taxi_', (1, 1), False), 'towtruck': (SERVICE, 'towtruck_', (-1, 0), False),
    'van': (SERVICE, 'postvan_', (1, 0), False), # the couple's own: the same body without the letters, painted by src/world/livery.ts
    'cab': (TAXI, 'Canyon75_', None, False),
}
SKIP = ('Canyon75_Interior', 'Canyon75_Hood_inner', 'Canyon75_Trunkdoor_inner', 'Canyon75_Steering', 'Canyon75_Suspension')
OUT = 'assets-src/tmp/vehicles'
bounds = lambda pts: (np.min(pts, 0), np.max(pts, 0))


def verts(o):
    a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); m = np.array(o.matrix_world)
    return a.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]


def solid(o):
    """Only the points that belong to a face: cutting leaves loose ones behind."""
    i = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', i); return verts(o)[np.unique(i)]


def heading(pts, hint):
    """The angle that turns the vehicle to face -Y: the one with the smallest rectangle around it that agrees with the hint."""
    p = pts[:, :2]; best = (1e9, 0.0)
    for step, span in ((math.radians(1), math.pi / 2), (math.radians(0.05), math.radians(2))):
        mid = best[1] if step < 0.01 else math.pi / 4
        for a in np.arange(mid - span / 2, mid + span / 2, step):
            c, s = math.cos(a), math.sin(a); q = p @ np.array([[c, s], [-s, c]]); w = np.ptp(q, 0); best = min(best, (w[0] * w[1], a))
    def score(a):
        c, s = math.cos(a), math.sin(a); q = p @ np.array([[c, s], [-s, c]]); w = np.ptp(q, 0); h = (hint[0] * c - hint[1] * s, hint[0] * s + hint[1] * c)
        return (w[1] > w[0], -h[1])
    return max((best[1] + k * math.pi / 2 for k in range(4)), key=score)


def islands(o):
    """Loose parts, joined where vertices only differ by their UVs. One number for each polygon."""
    me, pts = o.data, verts(o); _, same = np.unique(np.round(pts, 4), axis=0, return_inverse=True); same = same.ravel(); up = list(range(same.max() + 1))
    def find(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for p in me.polygons:
        a = find(same[p.vertices[0]])
        for v in p.vertices[1:]: up[find(same[v])] = a
    return np.array([find(same[p.vertices[0]]) for p in me.polygons]), pts


def split_wheels(o, look=False):
    """Service vehicles are one mesh. A tyre is a part that stands on the ground and is as long as it is high; everything inside it goes along."""
    part, pts = islands(o); boxes = {}
    for i in np.unique(part): boxes[i] = bounds(pts[np.unique([v for p in np.flatnonzero(part == i) for v in o.data.polygons[p].vertices])])
    tyres = []
    for lo, hi in sorted(boxes.values(), key=lambda b: -(b[1][2] - b[0][2])):
        w = hi - lo
        if lo[2] < 0.06 and 0.45 < w[2] < 1.3 and abs(w[1] - w[2]) < 0.08 * w[2] and w[0] < 0.9 and not any((abs((lo + hi) / 2 - (a + b) / 2)[[1, 2]] < 0.15).all() and (lo + hi)[0] * (a + b)[0] > 0 for a, b in tyres): tyres.append((lo, hi))
    if look: return [(lo + hi) / 2 for lo, hi in tyres]
    out = []
    for lo, hi in tyres:
        mid, r = (lo + hi) / 2, (hi[2] - lo[2]) / 2; side = 1 if mid[0] > 0 else -1
        def inside(b):
            c = (b[0] + b[1]) / 2; return c[0] * side > 0.25 and all(max(abs(y - mid[1]), abs(z - mid[2])) < r * 1.03 for y in (b[0][1], b[1][1]) for z in (b[0][2], b[1][2])) and math.hypot(c[1] - mid[1], c[2] - mid[2]) < r * 0.3 and b[1][0] - b[0][0] < 0.8
        mine = {i for i, b in boxes.items() if inside(b)}; out.append(mine)
    made = []
    for mine in out:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; part, _ = islands_cached(o, part, made)
        o.data.polygons.foreach_set('select', np.isin(part, list(mine))); o.data.update()
        before = set(bpy.data.objects); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); o.data.polygons.foreach_set('select', np.isin(part, list(mine)))
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
        part = part[~np.isin(part, list(mine))]; made += [n for n in bpy.data.objects if n not in before]
    return made


def islands_cached(o, part, _): assert len(part) == len(o.data.polygons), 'separate changed the order'; return part, None


def picture(img, size, paint=False):
    """A smaller copy as PNG, with the paint taken out into the alpha."""
    w, h = img.size; a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(h, w, 4); alpha = bool(a[..., 3].min() < 0.99)
    if paint: # pixels are linear or sRGB as stored; the paint is the only strong colour on these bodies
        rgb = a[..., :3]; hi, lo = rgb.max(2), rgb.min(2); sat = (hi - lo) / np.maximum(hi, 1e-4); mask = np.clip((sat - 0.12) / 0.2, 0, 1) * np.clip(hi / 0.03, 0, 1)
        lit = hi[mask > 0.9]; top = np.percentile(lit, 92); grey = np.clip(hi / top, 0, 1) * 0.92; a[..., :3] = rgb * (1 - mask[..., None]) + grey[..., None] * mask[..., None]; a[..., 3] = 0.25 + 0.75 * (1 - mask); alpha = True
    k = max(1, max(w, h) // size); h2, w2 = h // k * k, w // k * k; a = a[:h2, :w2].reshape(h2 // k, k, w2 // k, k, 4).mean((1, 3))
    n = bpy.data.images.new(img.name + '_s', w2 // k, h2 // k, alpha=alpha); n.alpha_mode = 'CHANNEL_PACKED' if paint else 'STRAIGHT'; n.colorspace_settings.name = img.colorspace_settings.name; n.pixels.foreach_set(a.ravel()); n.pack(); return n


def skin(m, painted, cache):
    """Rebuilds a material with only what the game draws: a colour, a roughness and, on service vehicles, the panel lines."""
    low = m.name.lower(); tree = m.node_tree; b = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    def source(name):
        todo = [l.from_node for l in b.inputs[name].links]
        while todo:
            n = todo.pop()
            if n.type == 'TEX_IMAGE': return n.image
            todo += [l.from_node for i in n.inputs for l in i.links]
    kind = 'Glass' if 'glass' in low and m.name != 'UCB_Lights_and_Glass' else 'Lights' if 'optics' in low or 'lights' in low else 'Decal' if 'decal' in low or 'badges' in low or 'plates' in low else 'Tyre' if 'whee' in low or 'tire' in low else 'Under' if 'bottom' in low else 'Paint' if painted else 'Body'
    base, bump = source('Base Color'), source('Normal') if kind == 'Body' else None; n = bpy.data.materials.new(kind); n.use_nodes = True; nt = n.node_tree; p = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); p.inputs['Metallic'].default_value = 0
    p.inputs['Roughness'].default_value = {'Glass': 0.12, 'Lights': 0.2, 'Paint': 0.32, 'Body': 0.4, 'Decal': 0.5, 'Tyre': 0.6, 'Under': 0.8}[kind]; n.use_backface_culling = kind != 'Glass'
    if kind == 'Glass': p.inputs['Base Color'].default_value = (0.012, 0.014, 0.017, 1); return n
    def tex(img, size, paint=False):
        key = (img.name, size, paint)
        if key not in cache: cache[key] = picture(img, size, paint)
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = cache[key]; return t
    if base:
        t = tex(base, {'Lights': 512, 'Tyre': 256, 'Under': 512, 'Decal': 512}.get(kind, 1024), kind == 'Paint'); nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
        if kind in ('Decal', 'Paint'): nt.links.new(t.outputs['Alpha'], p.inputs['Alpha'])
    if bump: t = tex(bump, 512); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    return n


def crooked(centres):
    """How far the line through the wheels of each side is off the straight."""
    out = []
    for side in (-1, 1): row = sorted((c for c in centres if c[0] * side > 0), key=lambda c: c[1]); d = row[-1] - row[0]; out.append(math.atan2(d[0], d[1]))
    return sum(out) / 2


def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = objs[0].data.name = name; return objs[0]


def build(vid):
    path, start, hint, painted = WHAT[vid]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(path))
    every = [o for o in bpy.data.objects if o.type == 'MESH']; body = [o for o in every if o.name.startswith(start) and not o.name.startswith(SKIP) and not (vid == 'van' and 'decal' in o.name)]; assert body, vid; wheels = []
    if path == CARS: # its wheels are the ones under it
        lo, hi = bounds(np.concatenate([verts(o) for o in body])); mid = lambda o: verts(o).mean(0); wheels = [o for o in every if o.name.startswith('Wheel') and (mid(o)[:2] > lo[:2]).all() and (mid(o)[:2] < hi[:2]).all()]
    if path == TAXI: wheels = [o for o in body if 'WheelStock' in o.name]; body = [o for o in body if o not in wheels]
    keep = body + wheels
    for o in keep: m = o.matrix_world.copy(); o.parent = None; o.matrix_world = m
    for o in list(bpy.data.objects):
        if o not in keep: bpy.data.objects.remove(o)
    pts = np.concatenate([verts(o) for o in keep]); turn = heading(pts, hint) if hint else 0.0
    if not hint: # the taxi stands straight already; its front bumper says which way
        f = verts(next(o for o in body if 'Bumper_front' in o.name)).mean(0) - pts.mean(0); turn = -math.pi / 2 - math.atan2(f[1], f[0])
    R = Matrix.Rotation(turn, 4, 'Z')
    for o in keep: o.matrix_world = R @ o.matrix_world
    bpy.context.view_layer.update(); lo, hi = bounds(np.concatenate([verts(o) for o in body])); shift = Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -min(verts(o)[:, 2].min() for o in keep)))
    bpy.ops.object.select_all(action='DESELECT')
    for o in keep: o.data = o.data.copy(); o.matrix_world = shift @ o.matrix_world; o.select_set(True)
    bpy.context.view_layer.objects.active = keep[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    big = [o for o in body if len(o.data.polygons) > 3000]; a = crooked([c for o in big for c in split_wheels(o, True)] if path == SERVICE else [verts(w).mean(0) for w in wheels]); print('TURN', vid, round(math.degrees(a), 2))
    for o in keep: o.matrix_world = Matrix.Rotation(a, 4, 'Z')
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    if path == SERVICE: wheels = [w for o in list(body) if len(o.data.polygons) > 3000 for w in split_wheels(o)]
    cache, done = {}, {}
    for o in body + wheels:
        for s in o.material_slots:
            if s.material.name not in done or done[s.material.name] is None: done[s.material.name] = skin(s.material, painted, cache)
            s.material = done.get(s.material.name, s.material)
            if vid == 'van' and s.material.name.startswith('Body') and o in body: s.material.name = 'Livery'
    spots = {}
    for w in wheels: a, b = bounds(solid(w)); c = (a + b) / 2; spots.setdefault((round(c[1] / 0.35), c[0] > 0), []).append(w)
    cs = []
    for i, (_, group) in enumerate(sorted(spots.items())): w = join(group, 'Wheel_%d' % i); a, b = bounds(solid(w)); cs.append(((a + b) / 2, (b[2] - a[2]) / 2))
    shell = join(body, 'Body'); p = solid(shell); lo, hi = bounds(p); mirror = np.abs(p[(p[:, 2] < hi[2] * 0.42)][:, 0]).max() * 2; assert len(cs) >= 4, (vid, len(cs))
    front, back = min(c[1] for c, _ in cs), max(c[1] for c, _ in cs)
    size = {'length': float(hi[1] - lo[1]), 'width': float(mirror), 'height': float(hi[2]), 'wheelbase': float(back - front), 'wheelRadius': float(np.mean([r for _, r in cs])), 'wheels': len(cs), 'triangles': sum(len(q.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for q in o.data.polygons)}
    os.makedirs(OUT, exist_ok=True); bpy.ops.export_scene.gltf(filepath=os.path.abspath(f'{OUT}/{vid}.glb'), export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')
    return size


ids = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for vid in ids or WHAT: print('SIZE', json.dumps({vid: {k: round(v, 3) for k, v in build(vid).items()}}))
