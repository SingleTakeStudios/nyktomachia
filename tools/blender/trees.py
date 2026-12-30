"""What downloads.py needs for its trees: cards of leaves, and a flat picture of a tree for the distance (<name>_far.glb, material "Far": three crossed pictures of the same tree).

Leaf normals point away from the middle of the crown, so a crown shades like one round thing instead of a pile of paper.
"""
import bpy, math, os, random, sys
from mathutils import Matrix, Quaternion, Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]; CARDS, OUT, ONLY = os.path.abspath(ARGS[0]), os.path.abspath(ARGS[1]), set(ARGS[2:])
UP = Vector((0, 0, 1))


class Tree:
    def __init__(self, seed): self.r = random.Random(seed); self.bv, self.bf, self.bu = [], [], []; self.lv, self.lf, self.lu, self.ln = [], [], [], []

    def limb(self, pts, r0, r1, sides, flare=0.0, tile=1.6):
        """A tapering tube through `pts`."""
        base, n = len(self.bv), len(pts); run = 0; side = None
        for i, p in enumerate(pts):
            d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); side = (side or Vector((1, .2, .1))); side = (side - d * side.dot(d)).normalized(); up = d.cross(side); t = i / (n - 1); r = r0 + (r1 - r0) * t + flare * max(0, 1 - t * 5) ** 2
            if i: run += (p - pts[i - 1]).length
            for k in range(sides + 1):
                a = k / sides * math.tau; w = 1 + (.12 * math.sin(a * 3 + seed_of(p)) if flare else 0); self.bv.append(p + (side * math.cos(a) + up * math.sin(a)) * r * w); self.bu.append((k / sides * max(1, round(math.tau * r0 / tile * 1.6)), run / tile))
        w = sides + 1
        for i in range(n - 1):
            for k in range(sides): a = base + i * w + k; self.bf.append((a, a + 1, a + w + 1, a + w))

    def path(self, p, d, length, steps, wander, lift):
        """A wandering line that slowly turns towards the light (`lift` > 0) or droops."""
        out = [p.copy()]; d = d.normalized()
        for _ in range(steps): d = (d + Vector([self.r.gauss(0, wander) for _ in range(3)]) + UP * lift).normalized(); p = p + d * (length / steps); out.append(p.copy())
        return out, d

    def card(self, p, d, w, h, centre, roll=None, bend=0.0, cut=1, squash=(1, 1, 1), uv=(0, 1)):
        """A leaf card with its stem at `p`, growing along `d`; `bend` curls it over in `cut` pieces."""
        d = d.normalized(); s = d.cross(UP); s = s.normalized() if s.length > .05 else Vector((1, 0, 0)); s = Quaternion(d, self.r.uniform(0, math.tau) if roll is None else roll) @ s; f = d.cross(s); b = len(self.lv); q = p.copy()
        for i in range(cut + 1):
            t = i / cut
            for x, u in ((-1, uv[0]), (1, uv[1])):
                v = q + s * (x * w / 2); self.lv.append(v); self.lu.append((u, t)); o = v - centre; o = Vector((o.x / squash[0], o.y / squash[1], o.z / squash[2])); self.ln.append((o.normalized() + UP * .35).normalized())
            q = q + d * (h / cut); r = Quaternion(s, bend / cut); d = r @ d
        for i in range(cut): a = b + i * 2; self.lf.append((a, a + 1, a + 3, a + 2))

    def build(self, name, bark, leaf):
        obs = []
        for tag, v, f, u, tex in (("Bark", self.bv, self.bf, self.bu, bark), ("Leaf", self.lv, self.lf, self.lu, leaf)):
            if not f: continue
            me = bpy.data.meshes.new(tag); me.from_pydata(v, [], f); l = me.uv_layers.new(name="UVMap")
            for poly in me.polygons:
                poly.use_smooth = True
                for li in poly.loop_indices: l.data[li].uv = u[me.loops[li].vertex_index]
            if tag == "Leaf": me.normals_split_custom_set_from_vertices(self.ln)
            me.materials.append(material(tag, tex)); o = bpy.data.objects.new(f"{name}_{tag}", me); bpy.context.collection.objects.link(o); obs.append(o)
        return obs


def seed_of(p): return round(p.x + p.y, 2)


def material(name, tex, emit=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); i = nt.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(tex if os.path.isabs(tex) else f"{CARDS}/{tex}.png", check_existing=True)
    nt.links.new(i.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .8
    for k in ("Specular IOR Level", "Specular"):
        if k in b.inputs: b.inputs[k].default_value = .15
    if name != "Bark": nt.links.new(i.outputs[1], b.inputs["Alpha"]); m.use_backface_culling = False
    return m


def far(name, obs):
    """Photographs the tree from three sides without sunlight, and puts the pictures on crossed planes."""
    sc = bpy.context.scene; lo = Vector((1e9,) * 3); hi = -lo
    for o in obs:
        for v in o.data.vertices: lo = Vector(map(min, lo, v.co)); hi = Vector(map(max, hi, v.co))
    R = max(abs(lo.x), abs(hi.x), abs(lo.y), abs(hi.y)); H = hi.z; W, T = 192, max(192, int(192 * H / (2 * R)) // 2 * 2); T = min(T, 512)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = W, T; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.0
    cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = max(2 * R, H); cam.clip_end = 200; import numpy as np; strip = np.zeros((T, W * 3, 4), dtype="float32")
    for i in range(3):
        a = i * math.pi / 3; co.location = (math.sin(a) * 40, -math.cos(a) * 40, H / 2); co.rotation_euler = (math.pi / 2, 0, a); sc.render.filepath = f"{CARDS}/far_{name}_{i}.png"; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath); strip[:, i * W:(i + 1) * W] = np.array(im.pixels[:], dtype="float32").reshape(T, W, 4)
    rgb, al = strip[..., :3], strip[..., 3]
    for _ in range(24):  # bleed colour outwards, so the edges stay green when the picture is small
        e = al < .05 if _ == 0 else hole; s = np.zeros_like(rgb); n = np.zeros(al.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): ok = ~np.roll(e, (dy, dx), (0, 1)); s += np.roll(rgb, (dy, dx), (0, 1)) * ok[..., None]; n += ok
        rgb[e & (n > 0)] = (s / np.maximum(n, 1)[..., None])[e & (n > 0)]; hole = e & (n == 0)
    atlas = bpy.data.images.new(f"far_{name}", W * 3, T, alpha=True); atlas.pixels = strip.ravel().tolist(); atlas.filepath_raw = f"{CARDS}/far_{name}.png"; atlas.file_format = 'PNG'; atlas.save()
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    t = Tree(1); sx = cam.ortho_scale * (W / max(W, T)) / 2
    for i in range(3):
        a = i * math.pi / 3; s = Vector((math.cos(a), math.sin(a), 0)); b = len(t.lv); f = s.cross(UP)
        for x, z, u, v in ((-1, 0, 0, 0), (1, 0, 1, 0), (1, 1, 1, 1), (-1, 1, 0, 1)): t.lv.append(s * (x * sx) + UP * (H / 2 + (z - .5) * cam.ortho_scale * (T / max(W, T)))); t.lu.append(((i + .01 + u * .98) / 3, v)); t.ln.append((s * x * .7 + UP * (.35 + z * .55)).normalized())
        t.lf.append((b, b + 1, b + 2, b + 3))
    o = t.build(name, None, f"{CARDS}/far_{name}.png"); o[0].data.materials[0].name = "Far"; export(f"{name}_far")


def export(name): bpy.ops.export_scene.gltf(filepath=f"{OUT}/{name}.glb", export_format='GLB', export_yup=True, export_apply=True, export_image_format='WEBP', export_image_quality=82)
