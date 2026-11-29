# Сүйкімді адам кейіпкерлері (чиби пропорция, үлкен дөңгелек бас) + сүйек + анимациялар (Idle, Walk, Run, Talk).
# Іске қосу: Blender -b -P person.py -- <style>
import bpy, sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from mathutils import Vector

STYLES = {
  # шәкірт: көк шапан, алтын жиек, жасыл тақия (Пугаченкова 1952: тақия + сәлде; шәкірттің тек тақиямен жүруі — болжам)
  'hero':   dict(robe='#2f6db5', trim='#f2b63c', pants='#4b3a2c', boots='#7a4a2a', hat='cap', hatc='#1f7a55', hair='#2a1d16', skin='#efc09a', long=False, belt='#f2b63c'),
  # бай қала тұрғыны: жама + фараджи + ұшы салбыраған сәлде
  'rich':   dict(robe='#3e5f8c', trim='#e8c46a', pants='#3a2a20', boots='#3a2416', hat='turban', hatc='#f6f1e6', hair='#2a1d16', skin='#e6b892', long=True, cloak='#8a2f28', belt='#e8c46a', beard='#3a2a20'),
  # кедей: тізеге дейінгі шапан, қарапайым сәлде
  'poor':   dict(robe='#a8865c', trim='#7a5a3a', pants='#d8cbb0', boots='#4a3222', hat='turban', hatc='#e3d6bb', hair='#2a1d16', skin='#dca983', long=False, belt='#6b4a2f'),
  # қазақ: тон (бұлғын/тиін — Рұзбихан, 94), жүн жаға; бөрік — болжам
  'kazakh': dict(robe='#9a6238', trim='#f0dcb8', pants='#3a2a20', boots='#2a1c14', hat='borik', hatc='#c0392b', hair='#1d1410', skin='#e0ad86', long=True, belt='#b8402f', fur=True),
}
style = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'hero'
S = STYLES[style]
reset()

M = dict(skin=mat('skin', S['skin'], 0.55, sss=0.15), robe=mat('robe', S['robe'], 0.78, sheen=0.6), trim=mat('trim', S['trim'], 0.35, metal=0.35),
         pants=mat('pants', S['pants'], 0.85, sheen=0.3), boot=mat('boot', S['boots'], 0.45, coat=0.3), sole=mat('sole', '#2a1a12', 0.8),
         hair=mat('hair', S['hair'], 0.5, sheen=0.4), eye=mat('eye', '#140d0a', 0.12, coat=1.0), white=mat('white', '#ffffff', 0.2, emit='#ffffff', emit_s=0.6),
         blush=mat('blush', '#f59c8c', 0.7), mouth=mat('mouth', '#7a3a2a', 0.5), hat=mat('hat', S['hatc'], 0.6, sheen=0.25), gold=mat('gold', '#f2c14e', 0.3, metal=0.6),
         belt=mat('belt', S['belt'], 0.5), cloak=mat('cloak', S.get('cloak', S['robe']), 0.8, sheen=0.6), fur=mat('fur', '#f0dcb8', 0.95, sheen=1.0))
parts = []  # (object, bone)
def P(o, bone): parts.append((o, bone)); return o

# ---- бас (бастың үлкендігі — чиби: биіктіктің ~38%) ----
H = 1.22  # бастың орталығы
P(sphere('head', (0, 0, H), 0.3, (1.0, 0.94, 0.96), M['skin'], subd=2), 'head')
for s in (-1, 1): P(sphere('ear', (s * 0.29, 0.01, H - 0.01), 0.07, (0.45, 0.7, 0.8), M['skin']), 'head')
for s in (-1, 1):
    P(sphere('eye', (s * 0.095, -0.272, H - 0.02), 0.042, (1, 0.5, 1.25), M['eye'], subd=1), 'head')
    P(sphere('glint', (s * 0.095 + 0.013, -0.3, H + 0.005), 0.012, (1, 0.6, 1), M['white'], subd=0, seg=12, rings=8), 'head')
    P(sphere('glint2', (s * 0.095 - 0.01, -0.302, H - 0.035), 0.006, (1, 0.6, 1), M['white'], subd=0, seg=10, rings=6), 'head')
    P(sphere('blush', (s * 0.165, -0.245, H - 0.075), 0.045, (1, 0.35, 0.6), M['blush'], subd=1), 'head')
    P(tube('brow', [(s * 0.06, -0.286, H + 0.05), (s * 0.095, -0.289, H + 0.058), (s * 0.13, -0.279, H + 0.051)], 0.009, M['hair']), 'head')
P(tube('mouth', [(-0.035, -0.283, H - 0.085), (-0.012, -0.293, H - 0.105), (0.012, -0.293, H - 0.105), (0.035, -0.283, H - 0.085)], 0.008, M['mouth']), 'head')
P(sphere('nose', (0, -0.3, H - 0.045), 0.022, (1.1, 0.8, 0.8), M['skin'], subd=1), 'head')
# шаш: бастың артқы жартысы + кекіл
P(sphere('hair', (0, 0.02, H + 0.03), 0.305, (1.01, 0.98, 0.98), M['hair'], subd=2, rot=(math.radians(-38), 0, 0)), 'head')
import bmesh
def shell(name, r, cut_z, keep_front=True):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(0, 0, H), segments=48, ring_count=32); o = bpy.context.object; o.name = name
    bm = bmesh.new(); bm.from_mesh(o.data)
    kill = [v for v in bm.verts if (v.co.z + H) < cut_z or (keep_front and v.co.y > 0.06)]
    bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(o.data); bm.free()
    o.scale = (1.02, 0.97, 0.98); o.data.materials.append(M['hair'])
    sol = o.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.025; sol.offset = 1
    sub = o.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
    for p in o.data.polygons: p.use_smooth = True
    return o
P(shell('fringe', 0.303, H + 0.085), 'head')
for i, x in enumerate((-0.12, 0.0, 0.12)):
    P(sphere('tip', (x, -0.268, H + 0.085 - (0.012 if i == 1 else 0)), 0.05, (1.25, 0.45, 0.7), M['hair'], subd=1), 'head')
# бас киім
if S['hat'] == 'cap':
    P(lathe('cap', [(0.001, 0.2), (0.12, 0.185), (0.2, 0.13), (0.245, 0.05), (0.25, 0.0)], M['hat'], loc=(0, 0.01, H + 0.17)), 'head')
    P(torus('capband', (0, 0.01, H + 0.19), 0.25, 0.022, M['gold']), 'head')
    for i in range(8):
        a = i / 8 * 2 * math.pi; P(sphere('stud', (math.cos(a) * 0.17, 0.01 + math.sin(a) * 0.17, H + 0.33), 0.02, (1, 1, 1), M['gold'], subd=0, seg=10, rings=8), 'head')
    P(sphere('top', (0, 0.01, H + 0.38), 0.025, (1, 1, 1), M['gold'], subd=0, seg=10, rings=8), 'head')
elif S['hat'] == 'turban':
    for k in range(3): P(torus('turb', (0, 0.02, H + 0.16 + k * 0.06), 0.25 - k * 0.04, 0.07, M['hat'], rot=(0.12 * (k - 1), 0.1 * k, 0)), 'head')
    P(sphere('turbtop', (0, 0.02, H + 0.3), 0.13, (1, 1, 0.55), M['hat'], subd=1), 'head')
    P(capsule('tail', (0.12, 0.2, H + 0.18), (0.16, 0.3, H - 0.08), 0.045, M['hat']), 'head')
else:  # бөрік
    P(lathe('borik', [(0.001, 0.3), (0.12, 0.28), (0.2, 0.18), (0.245, 0.05), (0.25, 0.0)], M['hat'], loc=(0, 0.01, H + 0.15)), 'head')
    P(torus('borikfur', (0, 0.01, H + 0.17), 0.26, 0.065, M['fur']), 'head')
    P(sphere('boriktop', (0, 0.01, H + 0.46), 0.03, (1, 1, 1), M['gold'], subd=0, seg=10, rings=8), 'head')
if S.get('beard'):
    P(sphere('beard', (0, -0.2, H - 0.18), 0.12, (1.1, 0.7, 0.9), mat('beard', S['beard'], 0.7), subd=1), 'head')

# ---- дене: шапан (етегі кеңейген) ----
bottom = 0.12 if S['long'] else 0.32
P(lathe('robe', [(0.001, 0.92), (0.13, 0.91), (0.19, 0.84), (0.21, 0.7), (0.22, 0.55), (0.26, bottom + 0.08), (0.27, bottom)], M['robe'], loc=(0, 0, 0)), 'spine')
P(torus('hem', (0, 0, bottom + 0.005), 0.268, 0.018, M['trim']), 'spine')
P(torus('belt', (0, 0, 0.6), 0.225, 0.03, M['belt'], scale=(1, 0.92, 1)), 'spine')
P(rbox('buckle', (0, -0.215, 0.6), (0.06, 0.02, 0.05), M['gold'], 0.008), 'spine')
P(capsule('lapel', (-0.02, -0.19, 0.9), (0.03, -0.235, 0.62), 0.014, M['trim']), 'spine')
P(capsule('lapel2', (0.03, -0.235, 0.6), (0.09, -0.255, bottom + 0.03), 0.014, M['trim']), 'spine')
P(torus('collar', (0, 0, 0.91), 0.12, 0.03, M['trim'] if not S.get('fur') else M['fur'], scale=(1, 0.95, 1)), 'spine')
if S.get('cloak'):  # фараджи — иықта жамылған
    P(lathe('cloak', [(0.001, 0.95), (0.15, 0.94), (0.24, 0.86), (0.27, 0.7), (0.28, 0.5), (0.29, 0.25)], M['cloak'], loc=(0, 0.03, 0), scale=(1.02, 1.0, 1)), 'spine')
if S.get('fur'):
    P(torus('furhem', (0, 0, bottom + 0.02), 0.275, 0.04, M['fur']), 'spine')

# ---- қолдар ----
for s, side in ((-1, 'L'), (1, 'R')):
    P(capsule('upper', (s * 0.2, 0, 0.86), (s * 0.25, 0, 0.66), 0.062, M['robe']), 'upperarm.' + side)
    P(capsule('lower', (s * 0.25, 0, 0.66), (s * 0.27, -0.02, 0.5), 0.058, M['robe'], r2=0.066), 'lowerarm.' + side)
    P(torus('cuff', (s * 0.27, -0.02, 0.5), 0.062, 0.014, M['trim']), 'lowerarm.' + side)
    P(sphere('hand', (s * 0.275, -0.025, 0.44), 0.058, (0.9, 0.8, 1.05), M['skin']), 'lowerarm.' + side)
    P(sphere('thumb', (s * 0.255, -0.06, 0.46), 0.022, (1, 1, 1.3), M['skin'], subd=0, seg=12, rings=8), 'lowerarm.' + side)
# ---- аяқтар ----
for s, side in ((-1, 'L'), (1, 'R')):
    P(capsule('thigh', (s * 0.09, 0, 0.42), (s * 0.09, 0, 0.24), 0.07, M['pants']), 'thigh.' + side)
    P(capsule('shin', (s * 0.09, 0, 0.24), (s * 0.09, 0, 0.1), 0.066, M['boot']), 'shin.' + side)
    P(sphere('boot', (s * 0.09, -0.04, 0.06), 0.085, (1, 1.45, 0.72), M['boot']), 'shin.' + side)
    P(sphere('sole', (s * 0.09, -0.045, 0.018), 0.088, (1, 1.45, 0.22), M['sole'], subd=0), 'shin.' + side)

# ---- сүйек ----
arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
B = {}
def bone(n, h, t, parent=None):
    b = arm.edit_bones.new(n); b.head = h; b.tail = t; b.roll = 0
    if parent: b.parent = B[parent]
    B[n] = b
bone('root', (0, 0, 0), (0, 0.1, 0))
bone('hips', (0, 0, 0.45), (0, 0, 0.6), 'root')
bone('spine', (0, 0, 0.6), (0, 0, 0.92), 'hips')
bone('head', (0, 0, 0.92), (0, 0, 1.4), 'spine')
for s, side in ((-1, 'L'), (1, 'R')):
    bone('upperarm.' + side, (s * 0.2, 0, 0.86), (s * 0.25, 0, 0.66), 'spine')
    bone('lowerarm.' + side, (s * 0.25, 0, 0.66), (s * 0.27, 0, 0.48), 'upperarm.' + side)
    bone('thigh.' + side, (s * 0.09, 0, 0.44), (s * 0.09, 0, 0.24), 'hips')
    bone('shin.' + side, (s * 0.09, 0, 0.24), (s * 0.09, 0, 0.04), 'thigh.' + side)
bpy.ops.object.mode_set(mode='OBJECT')

# бөлшектерді біріктіру (әрқайсысы өз сүйегіне 100%)
objs = []
for o, bn in parts:
    apply_all(o)
    vg = o.vertex_groups.new(name=bn); vg.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE'); objs.append(o)
body = join_into(objs[0], objs[1:]); body.name = 'person'
collapse_materials(body)
# ойынға оңтайландыру: ~14k үшбұрышқа дейін азайту (пішін тегіс қалады)
tris = sum(len(p.vertices) - 2 for p in body.data.polygons); print('TRIS before', tris)
if tris > 20000:
    dm = body.modifiers.new('dec', 'DECIMATE'); dm.ratio = 20000 / tris; dm.use_collapse_triangulate = True
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body; bpy.ops.object.modifier_apply(modifier='dec')
print('TRIS after', sum(len(p.vertices) - 2 for p in body.data.polygons))
for p in body.data.polygons: p.use_smooth = True
mod = body.modifiers.new('arm', 'ARMATURE'); mod.object = rig; body.parent = rig

# ---- анимациялар ----
pb = rig.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
FPS = 30; bpy.context.scene.render.fps = FPS
def act(name, n, fn):
    a = bpy.data.actions.new(name); a.use_fake_user = True
    rig.animation_data_create(); rig.animation_data.action = a
    for f in range(0, n + 1, 2):
        t = f / n * 2 * math.pi
        for b in pb: b.rotation_euler = (0, 0, 0); b.location = (0, 0, 0)
        fn(t)
        for b in pb:
            b.keyframe_insert('rotation_euler', frame=f)
            if b.name in ('root', 'hips'): b.keyframe_insert('location', frame=f)
    return a
def idle(t):
    pb['spine'].rotation_euler.x = math.sin(t) * 0.03
    pb['head'].rotation_euler.z = math.sin(t) * 0.12; pb['head'].rotation_euler.x = math.sin(t * 2) * 0.03
    for s, sd in ((1, 'L'), (-1, 'R')): pb['upperarm.' + sd].rotation_euler.x = math.sin(t) * 0.05; pb['upperarm.' + sd].rotation_euler.y = s * 0.05
    pb['hips'].location.y = math.sin(t * 2) * 0.006
def walk(t, k=1.0, lean=0.06):
    sw = math.sin(t) * 0.55 * k
    pb['thigh.L'].rotation_euler.x = sw; pb['thigh.R'].rotation_euler.x = -sw
    pb['shin.L'].rotation_euler.x = -max(0, math.cos(t)) * 0.9 * k; pb['shin.R'].rotation_euler.x = -max(0, -math.cos(t)) * 0.9 * k
    pb['upperarm.L'].rotation_euler.x = -sw * 0.9; pb['upperarm.R'].rotation_euler.x = sw * 0.9
    pb['lowerarm.L'].rotation_euler.x = 0.3 * k; pb['lowerarm.R'].rotation_euler.x = 0.3 * k
    pb['spine'].rotation_euler.x = lean * k + math.sin(t * 2) * 0.02; pb['spine'].rotation_euler.z = math.sin(t) * 0.06
    pb['head'].rotation_euler.x = -lean * k * 0.6
    pb['hips'].location.y = abs(math.sin(t)) * 0.045 * k  # bone-local Y = жоғары
def run(t): walk(t, 1.5, 0.22)
def talk(t):
    idle(t); pb['upperarm.R'].rotation_euler.x = -0.6 + math.sin(t * 2) * 0.25; pb['lowerarm.R'].rotation_euler.x = 0.9; pb['head'].rotation_euler.y = math.sin(t * 3) * 0.08
act('Idle', 60, idle); act('Walk', 24, walk); act('Run', 16, run); act('Talk', 40, talk)
rig.animation_data.action = bpy.data.actions['Idle']

# ---- тексеру рендері ----
bpy.context.scene.frame_set(10)
studio(target=(0, 0, 0.75), dist=3.4, h=0.55, yaw=-0.45)
render('person_' + style)
rig.animation_data.action = bpy.data.actions['Walk']; bpy.context.scene.frame_set(6); render('person_' + style + '_walk')
rig.animation_data.action = bpy.data.actions['Idle']
print('GLB', export_glb('person_' + style, [rig, body], anim=True))
