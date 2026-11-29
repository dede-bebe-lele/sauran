# Кейіпкер v2: тігіссіз пішін (voxel remesh + subdivision), бет — салынған текстура (ACNH стилі),
# біртұтас шаш, жалпақ оюлы жиек (қошқар мүйіз), стильдендірілген PBR. Сүйек + Idle/Walk/Run/Talk.
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from textures import face_texture, ornament_strip
from mathutils import Vector
style = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'hero'
ST = {
  'hero':   dict(robe='#2d6fbf', robe2='#1f5aa0', pants='#4a3a2e', boots='#8a5232', hair='#2a1c15', skin='#f1c4a0', cap='#1f7a55', capfg='#fbf3df', trimbg='#b8402f', trimfg='#f2c14e', hat='cap'),
  'rich':   dict(robe='#3e6ea8', robe2='#2c5488', pants='#3a2a20', boots='#4a2c1a', hair='#2a1c15', skin='#e6b892', cap='#f6f1e6', capfg='#d9c8a0', trimbg='#7a2a24', trimfg='#e8c46a', hat='turban', cloak='#8a3a2c'),
  'poor':   dict(robe='#b08a5c', robe2='#94724a', pants='#d8cbb0', boots='#5a3a24', hair='#2a1c15', skin='#dca983', cap='#e8dcc2', capfg='#c9b48a', trimbg='#6b4a2f', trimfg='#d8c08a', hat='turban'),
  'kazakh': dict(robe='#a0663a', robe2='#86532e', pants='#3a2a20', boots='#2a1c14', hair='#1d1410', skin='#e0ad86', cap='#c0392b', capfg='#f2c14e', trimbg='#f0dcb8', trimfg='#a0663a', hat='borik', fur=True),
}[style]
reset()
OUTDIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex_out'); os.makedirs(OUTDIR, exist_ok=True)

def texmat(name, img, rough=0.6, sheen=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; t.interpolation = 'Cubic'; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    return m
faceimg = face_texture(ST['skin'], path=os.path.join(OUTDIR, f'face_{style}.png'))
ornimg = ornament_strip(ST['trimbg'], ST['trimfg'], path=os.path.join(OUTDIR, f'orn_{style}.png'))
capimg = ornament_strip(ST['cap'], ST['capfg'], path=os.path.join(OUTDIR, f'cap_{style}.png'))
M = dict(face=texmat('face', faceimg, 0.55), orn=texmat('ornament', ornimg, 0.6, 0.6), capm=texmat('capband', capimg, 0.65, 0.8),
         robe=mat('robe', ST['robe'], 0.72, sheen=0.7), pants=mat('pants', ST['pants'], 0.8, sheen=0.4), boots=mat('boots', ST['boots'], 0.42, coat=0.35),
         hands=mat('hands', ST['skin'], 0.55, sss=0.12), hair=mat('hair', ST['hair'], 0.42, coat=0.15), cap=mat('cap', ST['cap'], 0.65, sheen=0.6),
         sole=mat('sole', '#3a2418', 0.8), cloak=mat('cloak', ST.get('cloak', ST['robe']), 0.75, sheen=0.7), fur=mat('fur', '#f3e2c2', 0.95, sheen=1.0))
H = 1.22

def remesh_group(name, objs, voxel=0.012, m=None, smooth_iters=4, budget=3000):
    for o in objs: apply_all(o)
    g = join_into(objs[0], objs[1:]); g.name = name
    r = g.modifiers.new('rem', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    apply_all(g)
    sm = g.modifiers.new('sm', 'SMOOTH'); sm.iterations = smooth_iters; sm.factor = 0.6; apply_all(g)
    t = sum(len(p.vertices) - 2 for p in g.data.polygons)
    if t > budget: dm = g.modifiers.new('dec', 'DECIMATE'); dm.ratio = budget / t; apply_all(g)
    g.data.materials.clear()
    if m: g.data.materials.append(m)
    for p in g.data.polygons: p.use_smooth = True
    return g

parts = []
# ---- бас: тегіс сфера + бет UV ----
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.3, location=(0, 0, H), segments=48, ring_count=32); head = bpy.context.object; head.name = 'head'
head.scale = (1.0, 0.95, 0.96); bpy.ops.object.transform_apply(scale=True)
me = head.data; uv = me.uv_layers.active  # бар UVMap-ты қайта жазамыз (рендер соны қолданады)
for poly in me.polygons:
    for li in poly.loop_indices:
        p = me.vertices[me.loops[li].vertex_index].co
        if p.y < 0.02: uv.data[li].uv = (0.5 + p.x / 0.86, 0.5 + p.z / 0.66)
        else: uv.data[li].uv = (0.03, 0.03)
head.data.materials.append(M['face'])
for p in me.polygons: p.use_smooth = True
for s in (-1, 1):  # құлақ — бетке жабысқан
    o = sphere('ear', (s * 0.285, 0.02, H - 0.01), 0.07, (0.5, 0.75, 0.85), None, subd=1); apply_all(o)
    o.data.materials.append(M['hands']); parts.append(o)
sub = head.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; apply_all(head); parts.append(head)

# ---- шаш: біртұтас қабық + кекіл + самай → remesh ----
hairbits = []
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.318, location=(0, 0.012, H + 0.02), segments=48, ring_count=32); hs = bpy.context.object
bm = bmesh.new(); bm.from_mesh(hs.data)
kill = [v for v in bm.verts if (v.co.z < 0.1 - 0.06 * abs(v.co.x) / 0.3 and v.co.y < 0.0) or (v.co.z < -0.2)]
bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(hs.data); bm.free()
sol = hs.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.04; hairbits.append(hs)
for x, z, rx in ((-0.16, 0.1, 0.5), (-0.055, 0.115, 0.15), (0.06, 0.115, -0.15), (0.165, 0.1, -0.5)):
    hairbits.append(sphere('bang', (x, -0.25 + abs(x) * 0.16, H + z), 0.062, (1.25, 0.3, 0.8), None, subd=1, rot=(0.4, 0, rx)))
for s in (-1, 1): hairbits.append(sphere('sidelock', (s * 0.27, -0.06, H - 0.02), 0.075, (0.55, 0.85, 1.5), None, subd=1))
hairbits.append(sphere('nape', (0, 0.16, H - 0.12), 0.2, (1.1, 0.7, 0.7), None, subd=1))
parts.append(remesh_group('hair', hairbits, 0.009, M['hair'], 6, 4500))

# ---- бас киім ----
if ST['hat'] == 'cap':
    cap = lathe('cap', [(0.001, 0.2), (0.13, 0.19), (0.22, 0.14), (0.27, 0.07), (0.292, 0.0)], M['cap'], loc=(0, 0.02, H + 0.19), subd=2); apply_all(cap); parts.append(cap)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.296, depth=0.08, vertices=96, location=(0, 0.02, H + 0.225), end_fill_type='NOTHING'); band = bpy.context.object
    band.data.materials.append(M['capm']); [setattr(p, 'use_smooth', True) for p in band.data.polygons]; parts.append(band)
elif ST['hat'] == 'turban':
    tb = [torus('t', (0, 0.02, H + 0.17 + k * 0.065), 0.255 - k * 0.04, 0.075, None, rot=(0.12 * (k - 1), 0.08 * k, 0)) for k in range(3)] + [sphere('tt', (0, 0.02, H + 0.31), 0.14, (1, 1, 0.55), None, subd=1)]
    parts.append(remesh_group('turban', tb, 0.01, mat('turbanm', ST['cap'], 0.8, sheen=0.9), 3))
else:
    bo = lathe('borik', [(0.001, 0.3), (0.12, 0.28), (0.2, 0.18), (0.245, 0.05), (0.255, 0.0)], mat('borikm', ST['cap'], 0.65, sheen=0.7), loc=(0, 0.01, H + 0.16), subd=2); apply_all(bo); parts.append(bo)
    fr = torus('fur', (0, 0.01, H + 0.18), 0.265, 0.07, M['fur']); apply_all(fr); parts.append(fr)

# ---- шапан (жұмсақ силуэт) + жеңдер → бір тігіссіз пішін ----
robebits = [lathe('robe', [(0.001, 0.95), (0.12, 0.945), (0.19, 0.9), (0.215, 0.8), (0.215, 0.62), (0.235, 0.45), (0.265, 0.3), (0.28, 0.26), (0.14, 0.255), (0.001, 0.255)], None, subd=1)]
for s in (-1, 1):
    robebits.append(capsule('sh', (s * 0.12, 0, 0.9), (s * 0.22, 0, 0.86), 0.085, None))
    robebits.append(capsule('slv', (s * 0.21, 0, 0.86), (s * 0.27, -0.01, 0.62), 0.072, None, r2=0.08))
    robebits.append(capsule('slv2', (s * 0.27, -0.01, 0.62), (s * 0.285, -0.025, 0.5), 0.08, None, r2=0.088))
robe = remesh_group('robe', robebits, 0.011, M['robe'], 5, 6000); parts.append(robe)
if ST.get('cloak'):
    parts.append(remesh_group('cloak', [lathe('cl', [(0.001, 0.98), (0.15, 0.97), (0.235, 0.9), (0.27, 0.75), (0.285, 0.5), (0.3, 0.22), (0.15, 0.215), (0.001, 0.215)], None, loc=(0, 0.025, 0), subd=1)], 0.012, M['cloak'], 3))
# жалпақ оюлы жиектер: етек, белбеу, алдыңғы ашық жиек, жең ұшы
def band_ring(name, z, r, hgt, m):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=hgt, vertices=96, location=(0, 0, z), end_fill_type='NOTHING'); o = bpy.context.object; o.name = name
    o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
parts.append(band_ring('hem', 0.29, 0.283, 0.065, M['orn']))
parts.append(band_ring('belt', 0.6, 0.222, 0.075, M['orn']))
bpy.ops.mesh.primitive_plane_add(size=1, location=(0.0, -0.236, 0.43)); fr = bpy.context.object; fr.scale = (0.06, 1, 0.33); fr.rotation_euler = (math.radians(90), 0, 0); apply_all(fr)
bm = bmesh.new(); bm.from_mesh(fr.data)
for v in bm.verts: v.co.y = -0.218 - 0.04 * max(0, (0.6 - v.co.z)) - 0.02
bm.to_mesh(fr.data); bm.free(); fr.data.materials.append(M['orn']); parts.append(fr)
for s in (-1, 1):
    c = band_ring('cuff', 0.0, 0.09, 0.05, M['orn']); c.location = (s * 0.285, -0.025, 0.505); parts.append(c)
if ST.get('fur'):
    parts.append(torus('collarfur', (0, 0, 0.93), 0.13, 0.04, M['fur']))
# ---- қолдар, аяқтар ----
for s in (-1, 1):
    hb = [sphere('palm', (s * 0.29, -0.03, 0.44), 0.06, (0.85, 0.75, 1.05), None, subd=1), sphere('thumb', (s * 0.265, -0.07, 0.465), 0.026, (1, 1, 1.25), None, subd=1)]
    parts.append(remesh_group('hand', hb, 0.006, M['hands'], 3))
    lg = [capsule('leg', (s * 0.09, 0, 0.42), (s * 0.09, 0, 0.12), 0.07, None)]
    parts.append(remesh_group('leg', lg, 0.01, M['pants'], 2))
    bt = [capsule('shaft', (s * 0.09, 0, 0.22), (s * 0.09, 0, 0.07), 0.072, None), sphere('toe', (s * 0.09, -0.05, 0.06), 0.085, (1, 1.4, 0.72), None, subd=1)]
    parts.append(remesh_group('boot', bt, 0.008, M['boots'], 3))
    parts.append(sphere('sole', (s * 0.09, -0.05, 0.02), 0.088, (1, 1.42, 0.2), M['sole'], subd=1))

# ---- біріктіру, оңтайландыру ----
for o in parts: apply_all(o)
body = join_into(parts[0], parts[1:]); body.name = 'person'
tris = sum(len(p.vertices) - 2 for p in body.data.polygons); print('TRIS', tris)
for p in body.data.polygons: p.use_smooth = True

# ---- сүйек (person.py-мен бірдей атаулар) + автоматты салмақ ----
arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); B = {}
def bone(n, h, t, parent=None):
    b = arm.edit_bones.new(n); b.head = h; b.tail = t; b.roll = 0
    if parent: b.parent = B[parent]
    B[n] = b
bone('root', (0, 0, 0), (0, 0.1, 0)); bone('hips', (0, 0, 0.45), (0, 0, 0.6), 'root'); bone('spine', (0, 0, 0.6), (0, 0, 0.92), 'hips'); bone('head', (0, 0, 0.92), (0, 0, 1.4), 'spine')
for s, sd in ((-1, 'L'), (1, 'R')):
    bone('upperarm.' + sd, (s * 0.2, 0, 0.86), (s * 0.27, 0, 0.64), 'spine'); bone('lowerarm.' + sd, (s * 0.27, 0, 0.64), (s * 0.29, 0, 0.44), 'upperarm.' + sd)
    bone('thigh.' + sd, (s * 0.09, 0, 0.44), (s * 0.09, 0, 0.24), 'hips'); bone('shin.' + sd, (s * 0.09, 0, 0.24), (s * 0.09, 0, 0.04), 'thigh.' + sd)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
# бас пен бас киімге қатаң: head сүйегі 100% (бет созылмасын)
for v in body.data.vertices:
    if v.co.z > 0.98:
        for g in list(v.groups): body.vertex_groups[g.group].remove([v.index])
        body.vertex_groups.get('head').add([v.index], 1.0, 'REPLACE')

# ---- анимациялар ----
pb = rig.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
def act(name, n, fn):
    a = bpy.data.actions.new(name); a.use_fake_user = True; rig.animation_data_create(); rig.animation_data.action = a
    for f in range(0, n + 1, 2):
        t = f / n * 2 * math.pi
        for b in pb: b.rotation_euler = (0, 0, 0); b.location = (0, 0, 0)
        fn(t)
        for b in pb:
            b.keyframe_insert('rotation_euler', frame=f)
            if b.name in ('root', 'hips'): b.keyframe_insert('location', frame=f)
def idle(t):
    pb['spine'].rotation_euler.x = math.sin(t) * 0.025; pb['head'].rotation_euler.z = math.sin(t) * 0.12; pb['head'].rotation_euler.x = math.sin(t * 2) * 0.025
    pb['upperarm.L'].rotation_euler.y = -0.04; pb['upperarm.R'].rotation_euler.y = 0.04; pb['hips'].location.y = math.sin(t * 2) * 0.005
def walk(t, k=1.0, lean=0.06):
    sw = math.sin(t) * 0.5 * k
    pb['thigh.L'].rotation_euler.x = sw; pb['thigh.R'].rotation_euler.x = -sw
    pb['shin.L'].rotation_euler.x = -max(0, math.cos(t)) * 0.8 * k; pb['shin.R'].rotation_euler.x = -max(0, -math.cos(t)) * 0.8 * k
    pb['upperarm.L'].rotation_euler.x = -sw * 0.8; pb['upperarm.R'].rotation_euler.x = sw * 0.8
    pb['lowerarm.L'].rotation_euler.x = 0.25 * k; pb['lowerarm.R'].rotation_euler.x = 0.25 * k
    pb['spine'].rotation_euler.x = lean * k; pb['spine'].rotation_euler.z = math.sin(t) * 0.05; pb['head'].rotation_euler.x = -lean * k * 0.6
    pb['hips'].location.y = abs(math.sin(t)) * 0.04 * k
def run(t): walk(t, 1.45, 0.2)
def talk(t):
    idle(t); pb['upperarm.R'].rotation_euler.x = -0.55 + math.sin(t * 2) * 0.22; pb['lowerarm.R'].rotation_euler.x = 0.85; pb['head'].rotation_euler.y = math.sin(t * 3) * 0.07
act('Idle', 60, idle); act('Walk', 24, walk); act('Run', 16, run); act('Talk', 40, talk)
rig.animation_data.action = bpy.data.actions['Idle']; bpy.context.scene.frame_set(8)

# ---- рендер: жұмсақ байланыс көлеңкесі, жылы күн + салқын толтыру ----
sc = bpy.context.scene
studio(target=(0, 0, 0.78), dist=3.3, h=0.42, yaw=-0.4, res=(800, 1000))
sc.eevee.use_shadows = True if hasattr(sc.eevee, 'use_shadows') else None
render('hero2_' + style)
rig.animation_data.action = bpy.data.actions['Walk']; sc.frame_set(6); render('hero2_' + style + '_walk'); rig.animation_data.action = bpy.data.actions['Idle']
print('GLB', export_glb('person2_' + style, [rig, body], anim=True))
