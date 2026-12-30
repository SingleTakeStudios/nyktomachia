"""Turns the downloaded ships and machines of the aliens in assets-src/cc into models the game can use: facing forward, in metres, all in one dark violet with cyan or violet light.

blender -b --factory-startup -P tools/blender/ships.py -- [names…]     (then `npm run assets:models downloads`)

Writes assets-src/tmp/downloads/<name>.glb, and `plates` writes public/textures/plates.webp, the relief of the big mothership's hull. The craft of the peaceful aliens (`flyer`) keeps its own colours, so that nobody takes it for an enemy.
"""
import bpy, math, os, subprocess, sys, zipfile
import numpy as np
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__)); NAMES = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
D = {'__file__': os.path.join(HERE, 'downloads.py')}; exec(compile(open(D['__file__']).read().split('\nDO = ')[0], 'downloads.py', 'exec'), D)
load, settle, thin, small, dress, image, save, still, pixels, repaint, old_pictures = [D[n] for n in ('load', 'settle', 'thin', 'small', 'dress', 'image', 'save', 'still', 'pixels', 'repaint', 'old_pictures')]; verts, bounds, join = D['verts'], D['bounds'], D['V']['join']
CYAN, VIOLET, HULL = np.array((0.25, 1.0, 0.95)), np.array((0.72, 0.3, 1.0)), np.array((0.86, 0.72, 1.2))


def grey(a): return a[..., :3] @ np.array((0.3, 0.59, 0.11), np.float32)
def paint(img, gain, lift=0.0, keep=0.25, tint=HULL):
    """The picture in one colour: `keep` is how much of its own it holds on to."""
    a = pixels(img); g = grey(a)[..., None]; a[..., :3] = np.clip((g * (1 - keep) + a[..., :3] * keep) * gain * tint + lift * tint, 0, 1); a[..., 3] = 1; repaint(img, a); print('PAINT', img.name, a[..., :3].mean((0, 1)).round(3)); return img


def light(o, img, lamps, fill=0.12, body=None):
    """Lets the surface shine by the picture `img`. `lamps` turns its pixels into light, and `fill` is a little of the paint that shines too, because the sky it flies in is dark."""
    a = pixels(img); g = lamps(a); b = pixels(body) if body else None
    if b is not None: h, w = a.shape[:2]; g = g + fill * b[np.arange(h) * b.shape[0] // h][:, np.arange(w) * b.shape[1] // w, :3]
    a[..., :3] = np.clip(g, 0, 1); a[..., 3] = 1; repaint(img, a); m = o.data.materials[0]; nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.links.new(t.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1


def shell(o, size, body, glow, lamps, rough=0.5, fill=0.12, name='Ship', normal=None, alpha=False):
    n = normal or image(o, 'Normal'); small(glow, size); dress(o, name, body, rough, size, normal=n, alpha=alpha); light(o, glow, lamps, fill, body)


def fighter():
    """It is stored standing on its side, nose along +Y. The light of its engine is at the back."""
    o = next(iter(load('stealth_ship_-_vehicle_design').values())); settle([o], Matrix.Translation((0, 0, 0.55)) @ Matrix.Scale(0.42, 4) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Translation((0, -36, 0.2))); img, e = image(o), image(o, 'Emission Color')
    shell(o, 1024, paint(img, 0.85, 0.1), e, lambda a: np.clip(grey(a)[..., None] * 1.5, 0, 1) * CYAN); o.name = 'Fighter'; save('fighter')


def raptor():
    """The second kind of fighter, with hanging wings and a spiny tail."""
    o = next(iter(load('organic_alien_spaceship').values())); settle([o], Matrix.Translation((0, 0, 1.6)) @ Matrix.Scale(1.05, 4)); img, e = image(o), image(o, 'Emission Color'); thin(o, 9000)
    shell(o, 1024, paint(img, 1.5, 0.05), e, lambda a: np.clip((grey(a)[..., None] - 0.16) * 1.9, 0, 1) * (VIOLET * 1.1), 0.4); o.name = 'Raptor'; save('raptor')


def saucer():
    o = next(iter(load('ufo').values())); settle([o], Matrix.Translation((0, 0, 1.25)) @ Matrix.Scale(0.055, 4)); img, e = image(o), image(o, 'Emission Color')
    shell(o, 1024, paint(img, 0.42, 0, 0.12), e, lambda a: np.where((a[..., 1] > a[..., 2] * 1.6)[..., None], a[..., 1:2] * CYAN, np.clip(a[..., 2:3] * 1.5, 0, 1) * VIOLET)); o.name = 'Saucer'; save('saucer')


def pod():
    """A living seed, on the sac that glows."""
    o = still(next(x for n, x in load('alien_prop').items() if n.startswith('Object'))); n, e = image(o, 'Normal'), image(o, 'Emission Color'); img = next(iter(old_pictures('alien_prop').values())); settle([o], Matrix.Rotation(math.radians(42), 4, 'X')); lo, hi = bounds(verts(o)); k = 5.2 / (hi[2] - lo[2]); o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))); thin(o, 5000)
    shell(o, 1024, paint(img, 1.3, 0.03), e, lambda a: np.clip(grey(a)[..., None] * 2.2, 0, 1) * VIOLET, 0.4, normal=n); o.name = 'Pod'; save('pod')


def smallship():
    """In the units of our own mothership, 45 to the rim, and as high in the middle, so that what the jet hits stays where it was. tools/assets/optimize.mjs makes it lighter."""
    objs = list(load('ufo_doodle').values()); img, n, e = image(objs[0]), image(objs[0], 'Normal'), image(objs[0], 'Emission Color'); settle(objs, Matrix.Diagonal((45 / 9.22, 45 / 9.22, 5.8 / 1.75, 1))); o = join(objs, 'SmallShip'); small(n, 1024); small(e, 1024)
    p = verts(o); r = np.hypot(p[:, 0], p[:, 1]); near = {d: p[np.abs(r - d) < 3.5, 2] for d in (0, 7, 13, 22, 31, 40, 44)}; print('PROFILE', [(d, float(z.min().round(1)), float(z.max().round(1))) for d, z in near.items() if len(z)])
    shell(o, 2048, paint(img, 1.35, 0.05), e, lambda a: np.where((a[..., 0] > a[..., 1] * 1.5)[..., None], np.clip(a[..., :1] * 2.2, 0, 1) * VIOLET, np.clip(grey(a)[..., None] * 1.8, 0, 1) * CYAN), 0.55, 0.35, normal=n); save('smallship')


def flyer():
    """The present of the peaceful aliens. Its nose points along +X."""
    objs = list(load('i_ship').values()); at = [(x, x.data.materials[0].name) for x in objs]; settle(objs, Matrix.Translation((0, 0, 1.75)) @ Matrix.Scale(0.72, 4) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Translation((-0.45, 0, 0))); parts = []
    for i, m in enumerate(sorted({m for _, m in at})):
        o = join([x for x, n in at if n == m], m); img, e = image(o), image(o, 'Emission Color'); n = image(o, 'Normal'); a = pixels(img); a[..., :3] = np.clip(a[..., :3] * (1.3, 1.45, 1.6) + 0.08, 0, 1)
        if e: b = pixels(e); k = b.shape[0] // a.shape[0]; lit = b[::k, ::k, :3].max(2) > 0.12; a[..., 3] = a[..., 3] > 0.9; a[lit, 3] = 1
        repaint(img, a)
        if e: shell(o, 1024, img, e, lambda a: np.clip(a[..., :3] * 2.5, 0, 1), 0.45, 0.12, f'Ship{i}', n, True) # the game leaves the panes out, so that one sees the lit cockpit
        else: dress(o, f'Ship{i}', img, 0.45, 1024, normal=n)
        parts.append(o)
    save('flyer')


def plates():
    """Red and green: the slope of the hull's plates; blue: how light they are. The game draws it only near by."""
    os.makedirs(D['TMP'], exist_ok=True); N = 1024; got = {}
    with zipfile.ZipFile('assets-src/cc/MetalPlates006_8K-JPG.zip') as z:
        for k in ('Color', 'NormalGL'):
            f = f"{D['TMP']}/plates_{k}.jpg"; open(f, 'wb').write(z.read(f'MetalPlates006_8K-JPG_{k}.jpg')); i = bpy.data.images.load(f); i.scale(N, N); got[k] = pixels(i)
    g = grey(got['Color']); out = np.ones((N, N, 4), np.float32); out[..., :2] = got['NormalGL'][..., :2]; s = got['NormalGL'][..., :2] - 0.5; out[..., 2] = np.clip(0.5 + (g / g.mean() - 1) * 1.3 + s[..., 0] * 0.9 + s[..., 1] * 0.5, 0, 1); print('PLATES', out[..., 2].std().round(3)); i = bpy.data.images.new('plates', N, N); i.colorspace_settings.name = 'Non-Color'; repaint(i, out); f = f"{D['TMP']}/plates.png"; i.filepath_raw = f; i.file_format = 'PNG'; i.save()
    subprocess.run(['node', '-e', "require('sharp')(process.argv[1]).webp({quality:85}).toFile(process.argv[2])", f, 'public/textures/plates.webp'], check=True); print('MADE plates')


# ---------- the weapon, the machines and the growth ----------
def cyan(o, colour=(0.25, 1.0, 0.95)): D['glow'](o, colour); return o


def arcgun():
    """Its brass shines cyan. The loose cell goes up into the belly, where the hand of the reload finds it; the other loose part goes."""
    objs = list(load('awe-426').values()); o = objs[0] if len(objs) == 1 else join(objs, 'Arcgun'); img, n = image(o), image(o, 'Normal'); settle([o], Matrix.Scale(0.95, 4)); D['pick'](o, np.array([abs(f.center.x) < 0.1 or f.center.y < -0.3 for f in o.data.polygons]))
    cell = D['cut'](o, lambda lo, hi: hi[2] < -0.075 and hi[1] < 0.06 and lo[1] > -0.4, 'Cell'); cell.data.transform(Matrix.Translation((0, 0.03, 0.075))); print('CELL', bounds(verts(cell)))
    b = pixels(img); brass = np.clip((b[..., 0] - b[..., 2]) * 5 - 0.35, 0, 1) * (b[..., 0] > 0.3); e = bpy.data.images.new('light', *img.size); out = b.copy(); out[..., :3] = brass[..., None]; repaint(e, out); e.pack(); body = paint(img, 0.55, 0.03, 0.1)
    shell(o, 1024, body, e, lambda a: a[..., :3] * CYAN, 0.45, 0.04, 'Gun', n); cell.data.materials.clear(); cell.data.materials.append(o.data.materials[0]); o.name = 'Arcgun'
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=1, location=(0, -0.435, 0.02)); x = bpy.context.object; x.scale = (0.014, 0.05, 0.014); bpy.ops.object.transform_apply(scale=True, location=True); x.name = 'Spark'; cyan(x); save('arcgun')


def spire():
    """Thirty-four metres on long roots, with a light in its crown and more light in its veins."""
    o = next(iter(load('alien_rock').values())); img, n = image(o), image(o, 'Normal'); settle([o], Matrix.Diagonal((2.55, 2.55, 2.8, 1)) @ Matrix.Translation((0, -0.06, 7.45))); thin(o, 7000); b = pixels(img); e = bpy.data.images.new('light', *img.size); repaint(e, b); e.pack()
    shell(o, 1024, paint(img, 1.8, 0.13, 0.3), e, lambda a: np.clip((a[..., 2:3] - 0.1) * 5, 0, 1) * VIOLET, 0.4, 0.3, normal=n); o.name = 'Spire'; xs = []
    for i, (z, r, h) in enumerate(((31.5, 1.5, 2.6), (22, 2.2, 3.4))): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=(0, 0, z)); x = bpy.context.object; x.scale = (r, r, h); bpy.ops.object.transform_apply(scale=True, location=True); cyan(x); xs.append(x)
    join(xs, 'Light'); save('spire')


def generator():
    """With a bright core in its cage."""
    objs = list(load('sci-fi_generator').values()); img, e, n = image(objs[0]), image(objs[0], 'Emission Color'), image(objs[0], 'Normal'); o = join(objs, 'Generator'); k = 0.32; settle([o], Matrix.Diagonal((1.35 * k, 1.35 * k, k, 1)) @ Matrix.Translation((0.03, 0.18, 0.04))); thin(o, 6000)
    shell(o, 1024, paint(img, 0.75, 0.05, 0.1), e, lambda a: grey(a)[..., None] * 1.3 * CYAN, 0.45, 0.2, normal=n); bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=1.75 * k, depth=3.9 * k, location=(0, 0, 6.05 * k)); x = bpy.context.object; x.name = 'Core'; cyan(x); save('generator')


def beacon():
    """The cube half open, so that the light shows in its seams."""
    load('sci-fi_cube'); bpy.context.scene.frame_set(1); S = bpy.context.scene; ends = [f for a in bpy.data.actions for f in a.frame_range]; print('FRAMES', ends); S.frame_set(int(min(ends) + (max(ends) - min(ends)) * 0.68)); bpy.context.view_layer.update(); objs = [still(o) for o in list(bpy.data.objects) if o.type == 'MESH']; lamp = [o for o in objs if 'Emission' in o.data.materials[0].name]; rest = [o for o in objs if o not in lamp]; img, n = image(rest[0]), image(rest[0], 'Normal'); settle(objs); lo, hi = bounds(np.concatenate([verts(o) for o in objs])); k = 0.96 / (hi[0] - lo[0])
    for o in objs: o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    o = join(rest, 'Beacon') if len(rest) > 1 else rest[0]; dress(o, 'Cube', paint(img, 0.75, 0.03, 0.1), 0.5, 512, normal=n)
    for x in lamp: cyan(x)
    save('beacon')


def blob():
    """The growth round the spires. Its foot is on the ground."""
    o = still(next(x for n, x in load('living_flesh_blob_-_free_organic_horror_asset').items() if n.startswith('Object'))); img, n = image(o), image(o, 'Normal'); settle([o]); thin(o, 1000); b = pixels(img); e = bpy.data.images.new('light', *img.size); repaint(e, b); e.pack()
    shell(o, 512, paint(img, 0.7, 0.02, 0), e, lambda a: np.clip((a[..., :1] - a[..., 1:2] * 0.6 - 0.36) * 2.6, 0, 1) * VIOLET, 0.35, 0.05, normal=n); o.name = 'Blob'; save('blob')


ALL = (fighter, raptor, saucer, pod, smallship, flyer, plates, arcgun, spire, generator, beacon, blob)
for f in ALL:
    if not NAMES or f.__name__ in NAMES: f()
