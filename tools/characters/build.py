"""Builds the realistic people from Microsoft Rocketbox avatars (MIT) and Quaternius clips (CC0).

blender -b --factory-startup -P tools/characters/build.py -- avatar <avatarDir> <out.glb> <textureSize> [danae|nikos]
blender -b --factory-startup -P tools/characters/build.py -- soldier <uniformDir> <out.glb> <textureSize> [headDir]
blender -b --factory-startup -P tools/characters/build.py -- clips  <avatarDir> <animDir> <m|f> <library.gltf> <out.glb>
See tools/characters/fetch.sh for where the inputs come from.
"""
import bpy, bmesh, sys, glob, os, math
import numpy as np
from mathutils import Matrix, Quaternion, Vector

args = sys.argv[sys.argv.index('--') + 1:]
NAMES = {'Pelvis': 'Hips', 'Spine': 'Spine', 'Spine1': 'Torso', 'Spine2': 'Chest', 'Neck': 'Neck', 'Head': 'Head', 'MJaw': 'Jaw'}
for s in 'LR':
    NAMES |= {f'{s} Clavicle': f'Shoulder{s}', f'{s} UpperArm': f'UpperArm{s}', f'{s} Forearm': f'LowerArm{s}', f'{s} Hand': f'Wrist{s}', f'{s} Thigh': f'UpperLeg{s}',
              f'{s} Calf': f'LowerLeg{s}', f'{s} Foot': f'Foot{s}', f'{s} Toe0': f'Toe{s}', f'{s}EyeBlinkTop': f'LidTop{s}', f'{s}EyeBlinkBottom': f'LidLow{s}', f'{s}Eye': f'Eye{s}'}
    for f in range(5):
        for j in ('', '1', '2'): NAMES[f'{s} Finger{f}{j}'] = f'Finger{s}{f}{j or "0"}'
short = lambda n: n.replace('Bip01 ', '')

def fbx(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    return next(o for o in new if o.type == 'ARMATURE'), next((o for o in new if o.type == 'MESH'), None)

def load_avatar(folder):
    """Avatar at rest, in metres, with every object transform applied."""
    arm, mesh = fbx(next(p for p in glob.glob(folder + '/*.fbx')))
    for o in [o for o in bpy.data.objects if o.type == 'EMPTY']: bpy.data.objects.remove(o)
    arm.animation_data_clear()
    for b in arm.pose.bones: b.matrix_basis.identity()
    bpy.ops.object.select_all(action='DESELECT')
    for o in (arm, mesh): o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return arm, mesh

def rename(arm, mesh):
    for b in arm.data.bones:
        n = NAMES.get(short(b.name))
        if n: b.name = n  # Blender renames the vertex groups too
        else: b.name = 'x_' + short(b.name).replace(' ', '')
    arm.name = 'Armature'

def drop_minor_bones(arm, mesh):
    """Folds small facial bones into the head: they are never animated, and fewer bones skin faster."""
    head = mesh.vertex_groups['Head']
    minor = [g for g in mesh.vertex_groups if g.name.startswith('x_')]
    ids = {g.index for g in minor}
    for v in mesh.data.vertices:
        w = sum(g.weight for g in v.groups if g.group in ids)
        if w > 0: head.add([v.index], w, 'ADD')
    for g in minor: mesh.vertex_groups.remove(g)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for b in [b for b in arm.data.edit_bones if b.name.startswith('x_')]: arm.data.edit_bones.remove(b)
    bpy.ops.object.mode_set(mode='OBJECT')

# --- uniforms -------------------------------------------------------------
def uniform(px, who):
    """Recolours cloth only (chosen by hue), keeping the photographed folds."""
    r, g, b = px[..., 0], px[..., 1], px[..., 2]; hi = px[..., :3].max(-1); lo = px[..., :3].min(-1); sat = (hi - lo) / np.maximum(hi, 1e-3)
    soft = lambda x, a, c: np.clip((x - a) / (c - a), 0, 1)
    orange, navy = np.array([0.90, 0.49, 0.22]), np.array([0.13, 0.19, 0.30])
    if who == 'danae': shirt = soft(b - g, 0.0, 0.05) * soft(r - g, 0.08, 0.2); jeans = soft(b - r, 0.02, 0.09); ref = 0.62
    else: shirt = soft(b - r, 0.04, 0.12) * soft(hi, 0.32, 0.5); jeans = np.zeros_like(r); ref = 0.70
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    ref = float(np.median(lum[shirt > 0.9]))
    for mask, col, k in ((shirt, orange, ref), (jeans, navy, 0.36)):
        shade = np.clip(lum / k, 0, 1.55)[..., None] * col
        px[..., :3] = px[..., :3] * (1 - mask[..., None]) + np.clip(shade, 0, 1) * mask[..., None]
    return px

def army(px, head=False):
    """Turns the grey digital camouflage olive, and the flag patch blue and white."""
    r, g, b = px[..., 0].copy(), px[..., 1].copy(), px[..., 2].copy(); lum = 0.3 * r + 0.59 * g + 0.11 * b; hi = px[..., :3].max(-1); sat = (hi - px[..., :3].min(-1)) / np.maximum(hi, 1e-3)
    skin = np.clip((r - b - 0.16) / 0.1, 0, 1) * np.clip((r - g - 0.05) / 0.05, 0, 1); patch = (((r - g) > 0.2) & ((r - b) > 0.1) & (sat > 0.45) & (g - b < 0.04)) | ((b - r) > 0.14)
    if head: skin = np.maximum(skin, np.clip((sat - 0.2) / 0.1, 0, 1)); patch[:] = False # only a cap or straps
    olive = np.stack([lum * 0.93, lum * 0.97, lum * 0.66], -1); keep = skin[..., None]
    px[..., :3] = px[..., :3] * keep + np.clip(olive, 0, 1) * (1 - keep); px[patch, :3] = lum[patch, None] * np.array([0.3, 0.75, 1.7]); np.clip(px, 0, 1, out=px); return px

def texture(path, size, edit=None, data=False):
    img = bpy.data.images.load(path); img.scale(size, size)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(size, size, 4)
    if edit: px = edit(px)
    if not path.lower().count('opacity'): px[..., 3] = 1
    out = bpy.data.images.new(os.path.basename(path)[:-4], size, size, alpha=True)
    if data: out.colorspace_settings.name = 'Non-Color'
    out.pixels = px.ravel().tolist(); out.pack(); return out

KINDS = {'body': ('Clothes', 0.86), 'head': ('Skin', 0.62), 'opacity': ('Hair', 0.7), 'helmet': ('Helmet', 0.6), 'equipment': ('Kit', 0.8)}
def material(old, folder, size, who):
    kind = next(k for k in KINDS if k in old.name.lower())
    find = lambda t: next((p for p in sorted(glob.glob(folder + '/*.tga')) if f'{kind}_{t}' in p.lower()), None)
    m = bpy.data.materials.new(KINDS[kind][0]); m.use_nodes = True
    t, p = m.node_tree, m.node_tree.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = KINDS[kind][1]; p.inputs['Metallic'].default_value = 0
    c = t.nodes.new('ShaderNodeTexImage'); c.image = texture(find('color'), size, (lambda px: army(px, kind == 'head')) if who == 'army' else (lambda px: uniform(px, who)) if who and kind == 'body' else None); t.links.new(c.outputs[0], p.inputs['Base Color'])
    if kind == 'opacity': t.links.new(c.outputs[1], p.inputs['Alpha'])
    elif find('normal'):
        n, nm = t.nodes.new('ShaderNodeTexImage'), t.nodes.new('ShaderNodeNormalMap'); n.image = texture(find('normal'), size, data=True); t.links.new(n.outputs[0], nm.inputs[1]); t.links.new(nm.outputs[0], p.inputs['Normal'])
    return m

def export(path, **kw):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_image_format='WEBP', export_image_quality=86, export_skins=True, export_morph=False, **kw)

def avatar(folder, out, size, who=None):
    arm, mesh = load_avatar(folder); rename(arm, mesh); drop_minor_bones(arm, mesh); mesh.name = 'Body'
    for i, m in enumerate(list(mesh.data.materials)): mesh.data.materials[i] = material(m, folder, int(size), who)
    export(out, export_animations=False)

def keep_faces(mesh, wanted):
    """Deletes every face whose material is not wanted, and any vertex left without one."""
    ids = {i for i, m in enumerate(mesh.data.materials) if any(k in m.name.lower() for k in wanted)}; bm = bmesh.new(); bm.from_mesh(mesh.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index not in ids], context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(mesh.data); bm.free()

def soldier(folder, out, size, head=None):
    """An army avatar as it is, or the same uniform worn by someone else's head."""
    arm, mesh = load_avatar(folder); rename(arm, mesh); drop_minor_bones(arm, mesh); mesh.name = 'Body';
    print('SOLDIER', folder, [m.name for m in mesh.data.materials]); mats = {m.name: (folder, 'army') for m in mesh.data.materials}
    keep_faces(mesh, ['body', 'equipment'] if head else list(KINDS)) # drops the holstered knife and pistol: the game has its own
    if head:
        mats = {m.name: (folder, 'army') for m in mesh.data.materials}; arm2, mesh2 = load_avatar(head); rename(arm2, mesh2); drop_minor_bones(arm2, mesh2); keep_faces(mesh2, ['head', 'opacity'])
        a, b = (x.data.bones['Neck'].head_local.copy() for x in (arm, arm2))
        for v in mesh2.data.vertices: v.co += a - b
        rest = {n: (arm2.data.bones[n].head_local + a - b, arm2.data.bones[n].tail_local + a - b, arm2.data.bones[n].matrix_local.to_3x3()) for n in ('Head', 'Jaw', 'LidTopL', 'LidTopR', 'LidLowL', 'LidLowR', 'EyeL', 'EyeR') if n in arm2.data.bones}
        bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
        for n, (h, t, m) in rest.items():
            e = arm.data.edit_bones.get(n)
            if e: mm = m.to_4x4(); mm.translation = h; e.head, e.tail = h, t; e.matrix = mm
        bpy.ops.object.mode_set(mode='OBJECT'); mats |= {m.name: (head, None) for m in mesh2.data.materials}
        bpy.ops.object.select_all(action='DESELECT'); mesh2.select_set(True); mesh.select_set(True); bpy.context.view_layer.objects.active = mesh; bpy.data.objects.remove(arm2); bpy.ops.object.join()
    used = {p.material_index for p in mesh.data.polygons}
    for i, m in enumerate(list(mesh.data.materials)):
        if i in used and any(k in m.name.lower() for k in KINDS): mesh.data.materials[i] = material(m, *mats[m.name][:1], int(size), mats[m.name][1])
    for i in reversed([i for i in range(len(mesh.data.materials)) if i not in used]): mesh.data.materials.pop(index=i)
    export(out, export_animations=False)

# --- clips ----------------------------------------------------------------
MOCAP = {'Idle': 'idle_breathe_01', 'Look': 'idle_look_around_01', 'Wait': 'idle_neutral_01', 'Walk': 'walk_neutral', 'Jog': 'run_neutral', 'Run': 'run_fast_01', 'Sit': 'sit_chair_idle_neutral_01'}
LIB = {'Roll': 'Roll', 'Death': 'Death01', 'Kneel': 'Fixing_Kneeling', 'Throw': 'Punch_Cross', 'Hit': 'Hit_Chest', 'Fall': 'Jump_Loop', 'Talk': 'Idle_Talking_Loop'}
LIB_BONES = {'Hips': 'DEF-hips', 'Spine': 'DEF-hips', 'Torso': 'DEF-spine.002', 'Chest': 'DEF-spine.003', 'Neck': 'DEF-neck', 'Head': 'DEF-head'}
for s in 'LR': LIB_BONES |= {f'Shoulder{s}': f'DEF-shoulder.{s}', f'UpperArm{s}': f'DEF-upper_arm.{s}', f'LowerArm{s}': f'DEF-forearm.{s}', f'Wrist{s}': f'DEF-hand.{s}', f'UpperLeg{s}': f'DEF-thigh.{s}', f'LowerLeg{s}': f'DEF-shin.{s}', f'Foot{s}': f'DEF-foot.{s}', f'Toe{s}': f'DEF-toe.{s}'}
NEXT = {'UpperArm': 'LowerArm', 'LowerArm': 'Wrist', 'UpperLeg': 'LowerLeg', 'LowerLeg': 'Foot', 'Foot': 'Toe'}

def order(arm):
    out = []
    def walk(b): out.append(b.name); [walk(c) for c in b.children]
    for b in arm.data.bones:
        if not b.parent: walk(b)
    return out

def bake(arm, name, frames):
    """frames: list of (hips position, {bone: world rotation}). Writes one action of local rotations."""
    act = bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action = act; last = {}
    seq, rest = order(arm), {b.name: b.matrix_local.to_quaternion() for b in arm.data.bones}
    for f, (hips, rot) in enumerate(frames):
        world = {}
        for n in seq:
            par = arm.data.bones[n].parent; pb = arm.pose.bones[n]; pb.rotation_mode = 'QUATERNION'
            base = (world[par.name] @ rest[par.name].inverted() @ rest[n]) if par else rest[n]
            world[n] = rot.get(n, base); q = base.inverted() @ world[n]
            if n in last and last[n].dot(q) < 0: q.negate()
            last[n] = q.copy(); pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f)
        h = arm.pose.bones['Hips']; h.location = rest['Hips'].inverted() @ (hips - arm.data.bones['Hips'].head_local); h.keyframe_insert('location', frame=f)
    act.use_fake_user = True

def clips(folder, anims, sex, library, out):
    arm, mesh = load_avatar(folder); rename(arm, mesh); drop_minor_bones(arm, mesh); bpy.data.objects.remove(mesh)
    sc = bpy.context.scene; made = []; dg = lambda: bpy.context.evaluated_depsgraph_get()
    for name, src in MOCAP.items():
        a, _ = fbx(f'{anims}/{sex}_{src}.max.fbx'); lo, hi = (int(v) for v in a.animation_data.action.frame_range); hi = min(hi, lo + 240) if name in ('Sit',) else hi; frames = []
        for f in range(lo, hi + 1):
            sc.frame_set(f); w = a.matrix_world.copy(); rot = {}
            for pb in a.pose.bones:
                n = NAMES.get(short(pb.name.split('.')[0]))
                if n and n in arm.data.bones: rot[n] = (w @ pb.matrix).to_quaternion()
            frames.append(((w @ a.pose.bones['Bip01 Pelvis'].matrix).translation.copy(), rot))
        drift = frames[-1][0] - frames[0][0]; drift.z = 0; n = len(frames) - 1; mid = sum((h for h, _ in frames), Vector()) / len(frames)
        frames = [(Vector((h.x - drift.x * (i / n - 0.5) - mid.x, h.y - drift.y * (i / n - 0.5) - mid.y, h.z)), r) for i, (h, r) in enumerate(frames)]
        print(f'CLIP {sex} {name} frames {n} drift {drift.length:.3f} m dir {drift.x:.2f},{drift.y:.2f} speed {drift.length / (n / 30):.2f} m/s'); made.append((name, frames))
        for o in [o for o in bpy.data.objects if o is not arm]: bpy.data.objects.remove(o)
    # Library clips use another skeleton: transfer how far each bone turned from a shared T-pose.
    bpy.ops.import_scene.gltf(filepath=library); lib = next(o for o in bpy.data.objects if o.type == 'ARMATURE' and o is not arm); tracks = {a.name: a for a in bpy.data.actions}
    lib.animation_data_create()
    for t in list(lib.animation_data.nla_tracks): lib.animation_data.nla_tracks.remove(t)
    def use(n):
        act = tracks.get(n) or next(a for k, a in tracks.items() if k.startswith(n)); lib.animation_data.action = act
        if act.slots: lib.animation_data.action_slot = act.slots[0]
        return act
    src = lambda n: lib.matrix_world @ lib.pose.bones[LIB_BONES[n]].matrix
    use('A_TPose'); sc.frame_set(0); tref = {n: src(n).to_quaternion() for n in LIB_BONES}; tpos = {n: src(n).translation.copy() for n in LIB_BONES}; ref = {}
    for n in LIB_BONES:
        q = arm.data.bones[n].matrix_local.to_quaternion(); nx = NEXT.get(n[:-1])
        if nx:
            d0 = arm.data.bones[nx + n[-1]].head_local - arm.data.bones[n].head_local; d1 = tpos[nx + n[-1]] - tpos[n]
            if n.startswith('Foot'): d0.z = d1.z = 0
            q = d0.rotation_difference(d1) @ q
        elif n.startswith('Wrist'): q = (ref['LowerArm' + n[-1]] @ arm.data.bones['LowerArm' + n[-1]].matrix_local.to_quaternion().inverted()) @ q
        ref[n] = q
    k = arm.data.bones['Hips'].head_local.z / tpos['Hips'].z
    for name, s in LIB.items():
        act = use(s); lo, hi = (int(round(v)) for v in act.frame_range); frames = []
        for f in range(lo, hi + 1):
            sc.frame_set(f); frames.append((src('Hips').translation * k, {n: src(n).to_quaternion() @ tref[n].inverted() @ ref[n] for n in LIB_BONES}))
        print(f'CLIP {sex} {name} frames {hi - lo}'); made.append((name, frames))
    for o in [o for o in bpy.data.objects if o is not arm]: bpy.data.objects.remove(o)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    sc.render.fps = 30
    for name, frames in made: bake(arm, name, frames)
    export(out, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_optimize_animation_size=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
{'avatar': avatar, 'soldier': soldier, 'clips': clips}[args[0]](*args[1:])
