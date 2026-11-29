# Кейіпкер v3 — қолданушының референс парағы бойынша (character sheet): үлкен кең бас, кішкентай жылтыр нүкте-көздер
# (жарқылымен), кішкентай күлкі, жұмсақ ұялшақ, алмұрт денe, қолғап-қолдар, дөңгелек етік, матовый «винил» тері.
# Киімдер: hero — көк шапан + жасыл тақия (референстегі 2-киім), rich — кремді шапан + қоңыр камзол + сәлде,
# kazakh — қызғылт-қоңыр шапан + бөрік (жүнді жиек, үкі-шашақ), poor — бозғылт шапан + тақия. ~8k tris, Idle/Walk/Run/Talk/Sit.
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from textures import face_dot, ornament_strip
from mathutils import Vector
style = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'hero'
ST = {
  'hero':   dict(robe='#3b78c4', trim='#f2d79a', trimfg='#c98a3a', pants='#3b312b', boots='#6b4a32', hair='#2b221d', hat='cap', cap='#3f8a64', band='#3b312b'),
  'rich':   dict(robe='#f1e6d2', trim='#c9a25a', trimfg='#7a5236', pants='#5a4232', boots='#4a3326', hair='#2b221d', hat='turban', cap='#fbf6ec', vest='#8a5a3a'),
  'kazakh': dict(robe='#9e4a30', trim='#f2d79a', trimfg='#8a3a2a', pants='#3b312b', boots='#4a3326', hair='#2b221d', hat='borik', cap='#8e3a2a', band='#7a5236'),
  'poor':   dict(robe='#cdb48c', trim='#9a7a52', trimfg='#e8d6b0', pants='#e8dcc4', boots='#6b4a32', hair='#2b221d', hat='cap', cap='#efe4cc', band='#9a7a52'),
}[style]
reset()
TXD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models', 'cozy', 'tex'); os.makedirs(TXD, exist_ok=True)
SKIN = '#f6d3b4'
def texmat(name, img, rough=0.6, sheen=0.0, sss=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; t.interpolation = 'Cubic'; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    if sss and 'Subsurface Weight' in b.inputs: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (0.08, 0.04, 0.03)
    return m
M = dict(face=texmat('face', face_dot(SKIN, os.path.join(TXD, 'face3.png')), 0.5, sss=0.12),
         skin=mat('skin', SKIN, 0.58, sss=0.12), eye=mat('eye', '#1d1512', 0.3), glint=mat('glint', '#ffffff', 0.3, emit='#ffffff', emit_s=1.5),
         robe=mat('robe', ST['robe'], 0.72, sheen=0.12), pants=mat('pants', ST['pants'], 0.8, sheen=0.3), boots=mat('boots', ST['boots'], 0.65),
         sole=mat('sole', '#3b2a20', 0.8), hair=mat('hair', ST['hair'], 0.6), cap=mat('cap', ST['cap'], 0.72, sheen=0.15),
         band=mat('band', ST.get('band', '#3b312b'), 0.7, sheen=0.4), trim=mat('trim', ST['trim'], 0.65, sheen=0.4),
         orn=texmat('ornament', ornament_strip(ST['trim'], ST['trimfg'], os.path.join(TXD, f'orn3_{style}.png')), 0.65, 0.4),
         fur=mat('fur', '#5e3a26', 0.95, sheen=0.6), pom=mat('pom', '#f4e8d2', 0.95, sheen=1.0), vest=mat('vest', ST.get('vest', '#8a5a3a'), 0.75, sheen=0.4))
HC = 1.08; AX, AY, AZ = 0.36, 0.33, 0.33  # бас центрі және жарты осьтері (м)

def remesh_group(name, objs, voxel=0.01, m=None, smooth_iters=4, budget=2500):
    for o in objs: apply_all(o)
    g = join_into(objs[0], objs[1:]) if len(objs) > 1 else objs[0]; g.name = name
    r = g.modifiers.new('rem', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; apply_all(g)
    sm = g.modifiers.new('sm', 'SMOOTH'); sm.iterations = smooth_iters; sm.factor = 0.6; apply_all(g)
    t = sum(len(p.vertices) - 2 for p in g.data.polygons)
    if t > budget: dm = g.modifiers.new('dec', 'DECIMATE'); dm.ratio = budget / t; apply_all(g)
    g.data.materials.clear()
    if m: g.data.materials.append(m)
    for p in g.data.polygons: p.use_smooth = True
    return g
def rigid(o, bone):
    """Бөлшекті бір сүйекке қатаң байлау (қолғап, манжет, етік, табан)."""
    apply_all(o); idx = [v.index for v in o.data.vertices]
    o.vertex_groups.new(name=bone).add(idx, 1.0, 'REPLACE'); o.vertex_groups.new(name='RIGID').add(idx, 1.0, 'REPLACE'); return o
def ellipsoid(name, c, ax, seg=40, rings=28, widen=0.05):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, 0), segments=seg, ring_count=rings); o = bpy.context.object; o.name = name
    for v in o.data.vertices:
        x, y, z = v.co; k = 1 + widen * max(0, -z)  # асты сәл кеңірек (референстегі «жұмсақ бет»)
        v.co = (x * ax[0] * k, y * ax[1] * k, z * ax[2])
    o.location = c; bpy.ops.object.transform_apply(location=True); return o
def surf_y(x, z):  # бас бетінің алдыңғы нүктесі (жергілікті)
    return -AY * math.sqrt(max(0.0, 1 - (x / AX) ** 2 - (z / AZ) ** 2))

parts = []
# ---- бас + бет UV ----
head = ellipsoid('head', (0, 0, HC), (AX, AY, AZ), 48, 34)
me = head.data; uv = me.uv_layers.active
for poly in me.polygons:
    for li in poly.loop_indices:
        p = me.vertices[me.loops[li].vertex_index].co; lz = p.z - HC
        uv.data[li].uv = (0.5 + p.x / 1.0, 0.5 + lz / 0.8) if p.y < -0.05 else (0.02, 0.02)
head.data.materials.append(M['face'])
for p in me.polygons: p.use_smooth = True
parts.append(head)
for s in (-1, 1):  # құлақ
    o = sphere('ear', (s * 0.35, 0.01, HC - 0.03), 0.06, (0.45, 0.72, 0.92), M['skin'], subd=0, seg=20, rings=12); parts.append(o)
# ---- көздер: жалпақ жылтыр қара эллипсоид + ақ жарқыл ----
for s in (-1, 1):
    ex, ez = s * 0.118, -0.045; ey = surf_y(ex, ez); yaw = s * math.atan2(abs(ex) / AX ** 2, abs(ey) / AY ** 2)
    nrm = Vector((math.sin(yaw), -math.cos(yaw), 0))
    e = sphere('eye', (ex + nrm.x * 0.004, ey + nrm.y * 0.004, HC + ez), 0.032, (0.8, 0.32, 1.0), M['eye'], subd=0, seg=28, rings=18, rot=(0, 0, yaw)); parts.append(e)
    g = sphere('glint', (ex - 0.01 + nrm.x * 0.013, ey + nrm.y * 0.013, HC + ez + 0.012), 0.0065, (1, 0.5, 1), M['glint'], subd=0, seg=12, rings=8, rot=(0, 0, yaw)); parts.append(g)

# ---- шаш (тақия/бөрік астынан көрінетін «бокс» кекіл) ----
if ST['hat'] in ('cap', 'borik'):
    # параметрлік қабық: төменгі шекарасы тегіс қисық (баспалдақсыз)
    def zcut(a):
        th = abs(a); t = min(1, max(0, (th - 0.8) / 1.6)); t = t * t * (3 - 2 * t); return 0.06 - 0.205 * t
    kx, ky, kz = 1.03, 1.035, 1.035; NA, NR = 72, 22
    hme = bpy.data.meshes.new('hair'); bm = bmesh.new(); rows = []
    for i in range(NA):
        a = -math.pi + 2 * math.pi * i / NA; e0 = math.asin(max(-0.99, zcut(a) / (AZ * kz))); col = []
        for j in range(NR + 1):
            el = e0 + (math.pi / 2 - e0) * (j / NR) ** 0.85; sz = math.sin(el); w_ = 1 + 0.05 * max(0, -sz)
            col.append(bm.verts.new((AX * kx * w_ * math.cos(el) * math.sin(a), -AY * ky * w_ * math.cos(el) * math.cos(a), HC + AZ * kz * sz)))
        rows.append(col)
    for i in range(NA):
        A_, B_ = rows[i], rows[(i + 1) % NA]
        for j in range(NR): bm.faces.new((A_[j], B_[j], B_[j + 1], A_[j + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(hme); bm.free(); hs = bpy.data.objects.new('hair', hme); bpy.context.collection.objects.link(hs)
    sol = hs.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.024; sol.offset = -1.0; sol.use_rim = True; apply_all(hs)
    sm = hs.modifiers.new('sm', 'SMOOTH'); sm.iterations = 2; apply_all(hs); hs.data.materials.append(M['hair'])
    for p in hs.data.polygons: p.use_smooth = True
    parts.append(hs)
# ---- бас киім ----
def ring(name, z, rx, ry, hgt, m, verts=72):
    bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=hgt, vertices=verts, location=(0, 0, z), end_fill_type='NOTHING'); o = bpy.context.object; o.name = name
    o.scale = (rx, ry, 1); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def ell_r(zl, k=1.0):  # бастың осы биіктіктегі жарты осьтері
    f = math.sqrt(max(0.0, 1 - (zl / AZ) ** 2)); return AX * f * k, AY * f * k
def shell_above(name, z0, k, m, thick=0.02):
    """Басқа жабысқан күмбез (тақия/бөрік): эллипсоид қабығы, z0-ден жоғары."""
    o = ellipsoid(name, (0, 0, HC), (AX * k, AY * k, AZ * k), 48, 32, widen=0)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z - HC < z0], context='VERTS'); bm.to_mesh(o.data); bm.free()
    sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = thick; sol.use_rim = True; apply_all(o); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
if ST['hat'] == 'cap':
    parts.append(shell_above('cap', 0.15, 1.085, M['cap']))
    rx, ry = ell_r(0.16, 1.1); parts.append(ring('capband', HC + 0.165, rx, ry, 0.04, M['band']))
elif ST['hat'] == 'borik':
    top = shell_above('borik', 0.14, 1.09, M['cap']); bm = bmesh.new(); bm.from_mesh(top.data)
    for v in bm.verts:
        if v.co.z - HC > 0.2: v.co.z += (v.co.z - HC - 0.2) * 0.6  # сәл биік төбе
    bm.to_mesh(top.data); bm.free(); parts.append(top)
    rx, ry = ell_r(0.17, 1.0); fr = torus('fur', (0, 0, HC + 0.17), 1.0, 0.075, None); fr.scale = (rx + 0.03, ry + 0.03, 1.0)
    bm = bmesh.new(); apply_all(fr); bpy.ops.object.select_all(action='DESELECT'); fr.select_set(True); bpy.context.view_layer.objects.active = fr; bpy.ops.object.transform_apply(scale=True)
    parts.append(remesh_group('furband', [fr], 0.012, M['fur'], 3, 1500))
    parts.append(sphere('pom', (0, 0, HC + 0.43), 0.06, (1, 1, 0.9), M['pom'], subd=1))
else:  # сәлде
    tb = []
    for k in range(3):
        rx, ry = ell_r(0.15 + k * 0.06, 1.0); t_ = torus('t', (0, 0, HC + 0.15 + k * 0.06), 1.0, 0.08 - k * 0.008, None, rot=(0.08 * (k - 1), 0.05 * k, 0)); t_.scale = (rx + 0.04, ry + 0.04, 1); tb.append(t_)
    tb.append(sphere('tt', (0, 0, HC + 0.3), 0.2, (1.15, 1.05, 0.5), None, subd=1))
    parts.append(remesh_group('turban', tb, 0.011, M['cap'], 3, 2200))

# ---- дене: алмұрт пішінді шапан + жеңдер (бір тігіссіз пішін) ----
PROF = [(0.001, 0.775), (0.12, 0.77), (0.18, 0.735), (0.205, 0.64), (0.225, 0.5), (0.245, 0.36), (0.25, 0.26), (0.245, 0.2), (0.13, 0.195), (0.001, 0.195)]
def r_at(z):
    for (r0, z0), (r1, z1) in zip(PROF[1:-2], PROF[2:-1]):
        if z1 <= z <= z0: return r0 + (r1 - r0) * (z0 - z) / (z0 - z1)
    return PROF[2][0]
bits = [lathe('torso', PROF, None, seg=48, subd=1)]
for s in (-1, 1):
    bits.append(capsule('sleeve', (s * 0.17, 0, 0.7), (s * 0.26, -0.01, 0.5), 0.064, None, r2=0.072))
ROBE = remesh_group('robe', bits, 0.01, M['robe'], 5, 2400); parts.append(ROBE)
PROXY = remesh_group('proxy', [lathe('torso2', PROF, None, seg=48, subd=1)], 0.01, None, 5, 6000)  # тек дене (жеңсіз) — жиектерді жабыстыру үшін
def hug(o, off):
    sw = o.modifiers.new('sw', 'SHRINKWRAP'); sw.target = PROXY; sw.wrap_method = 'NEAREST_SURFACEPOINT'; sw.wrap_mode = 'OUTSIDE_SURFACE'; sw.offset = off; apply_all(o); return o
def strip(name, z0, z1, wdt, m, lift=0.006, n=24):
    """Шапанның алдыңғы бетіне жабысатын жалпақ жолақ (жиек)."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=2, y_subdivisions=n, size=1); o = bpy.context.object; o.name = name
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts:
        z = z0 + (v.co.y + 0.5) * (z1 - z0); x = v.co.x * wdt; r = r_at(z) + lift
        v.co = (x, -math.sqrt(max(0, r * r - x * x)), z)
    bm.to_mesh(o.data); bm.free(); o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
parts.append(hug(strip('front', 0.23, 0.755, 0.032, M['orn'] if style == 'hero' else M['trim']), 0.003))
def wrap(name, z0, z1, m, lift=0.007):
    """Шапан бетіне жабысқан сақина-жолақ (етек, белбеу)."""
    bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=1, vertices=72, location=(0, 0, 0), end_fill_type='NOTHING'); o = bpy.context.object; o.name = name
    for v in o.data.vertices:
        z = z0 if v.co.z < 0 else z1; r = r_at(z) + lift; a = math.atan2(v.co.y, v.co.x); v.co = (r * math.cos(a), r * math.sin(a), z)
    o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
parts.append(hug(wrap('hem', 0.212, 0.262, M['orn']), 0.004))
if style != 'hero': parts.append(hug(wrap('belt', 0.42, 0.47, M['trim'] if style != 'poor' else M['band'], 0.01), 0.006))
parts.append(torus('collar', (0, 0, 0.765), 0.115, 0.022, M['trim']))
for s in (-1, 1): parts.append(rigid(torus('cuff', (s * 0.262, -0.012, 0.49), 0.07, 0.016, M['trim'], rot=(0, s * -0.42, 0), scale=(1, 1, 0.45)), 'lowerarm.' + ('L' if s < 0 else 'R')))
if ST.get('vest'):  # камзол: алды ашық
    ZS = [0.74, 0.7, 0.64, 0.58, 0.52, 0.46, 0.41, 0.36]; NA = 44; vme = bpy.data.meshes.new('vest'); bm = bmesh.new(); rows = []
    for z in ZS:
        g = 0.2 + 0.25 * (z - 0.36) / 0.38  # алдыңғы саңылау жоғары қарай кеңейеді (V-жаға)
        a0, a1 = -math.pi / 2 + g, 3 * math.pi / 2 - g; r = r_at(z) + 0.012
        rows.append([bm.verts.new((r * math.cos(a0 + (a1 - a0) * i / NA), r * math.sin(a0 + (a1 - a0) * i / NA), z)) for i in range(NA + 1)])
    for A_, B_ in zip(rows, rows[1:]):
        for i in range(NA): bm.faces.new((A_[i], A_[i + 1], B_[i + 1], B_[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(vme); bm.free(); v = bpy.data.objects.new('vest', vme); bpy.context.collection.objects.link(v)
    sol = v.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.012; apply_all(v); v.data.materials.append(M['vest']); [setattr(p, 'use_smooth', True) for p in v.data.polygons]; parts.append(v)
# ---- қолғап-қолдар, аяқ, етік ----
for s in (-1, 1):
    hb = [sphere('palm', (s * 0.27, -0.015, 0.435), 0.062, (0.85, 0.85, 1.0), None, subd=1), sphere('thumb', (s * 0.247, -0.052, 0.452), 0.024, (1, 1, 1.2), None, subd=1)]
    parts.append(rigid(remesh_group('hand', hb, 0.006, M['skin'], 3, 700), 'lowerarm.' + ('L' if s < 0 else 'R')))
    parts.append(remesh_group('leg', [capsule('leg', (s * 0.085, 0, 0.3), (s * 0.085, 0, 0.1), 0.068, None)], 0.01, M['pants'], 2, 500))
    bt = [capsule('shaft', (s * 0.085, 0, 0.17), (s * 0.085, -0.005, 0.06), 0.074, None), sphere('toe', (s * 0.085, -0.04, 0.055), 0.08, (1, 1.3, 0.72), None, subd=1)]
    parts.append(rigid(remesh_group('boot', bt, 0.008, M['boots'], 3, 900), 'shin.' + ('L' if s < 0 else 'R')))
    parts.append(rigid(sphere('sole', (s * 0.085, -0.035, 0.018), 0.083, (1, 1.32, 0.22), M['sole'], subd=0, seg=28, rings=10), 'shin.' + ('L' if s < 0 else 'R')))

bpy.data.objects.remove(PROXY, do_unlink=True)
for o in parts: apply_all(o)
body = join_into(parts[0], parts[1:]); body.name = 'person'
for p in body.data.polygons: p.use_smooth = True
tris = sum(len(p.vertices) - 2 for p in body.data.polygons); print('TRIS', tris)

# ---- сүйек (бұрынғы атаулар) + салмақ ----
arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); B = {}
def bone(n, h, t, parent=None):
    b = arm.edit_bones.new(n); b.head = h; b.tail = t; b.roll = 0
    if parent: b.parent = B[parent]
    B[n] = b
bone('root', (0, 0, 0), (0, 0.1, 0)); bone('hips', (0, 0, 0.3), (0, 0, 0.45), 'root'); bone('spine', (0, 0, 0.45), (0, 0, 0.76), 'hips'); bone('head', (0, 0, 0.76), (0, 0, 1.45), 'spine')
for s, sd in ((-1, 'L'), (1, 'R')):
    bone('upperarm.' + sd, (s * 0.17, 0, 0.7), (s * 0.22, 0, 0.58), 'spine'); bone('lowerarm.' + sd, (s * 0.22, 0, 0.58), (s * 0.27, 0, 0.42), 'upperarm.' + sd)
    bone('thigh.' + sd, (s * 0.085, 0, 0.3), (s * 0.085, 0, 0.17), 'hips'); bone('shin.' + sd, (s * 0.085, 0, 0.17), (s * 0.085, 0, 0.02), 'thigh.' + sd)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
body.parent = rig; amod = body.modifiers.new('Armature', 'ARMATURE'); amod.object = rig
# қолмен салмақ (чиби үшін таза деформация): бас / дене / жең→қол / аяқ
VG = {n: (body.vertex_groups.get(n) or body.vertex_groups.new(name=n)) for n in [b.name for b in arm.bones] if n != 'root'}
RG = body.vertex_groups['RIGID'].index
def sleeve(x, y, z):
    S = Vector((math.copysign(0.17, x), 0, 0.7)); E = Vector((math.copysign(0.26, x), -0.01, 0.5)); P = Vector((x, y, z))
    t = (P - S).dot(E - S) / (E - S).length_squared; d = (P - (S + (E - S) * max(0.0, min(1.0, t)))).length
    return ((abs(x) > r_at(z) + 0.004) or (t > 0.55 and d < 0.085)) and t > -0.1, t
def sstep(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
for v in body.data.vertices:
    if any(g.group == RG for g in v.groups): continue
    x, y, z = v.co; sd = 'L' if x < 0 else 'R'; rr = math.hypot(x, y); W = {}
    if z > 0.78: W['head'] = 1.0
    elif z > 0.36 and sleeve(x, y, z)[0]:
        _, t = sleeve(x, y, z)
        wa = max(sstep(0.0, 0.035, abs(x) - r_at(z)), sstep(0.55, 0.85, t)); wl = sstep(0.35, 0.7, t)
        W['upperarm.' + sd] = wa * (1 - wl); W['lowerarm.' + sd] = wa * wl; W['spine'] = 1 - wa
    elif z < 0.37 and rr < 0.18:
        wsh = 1 - sstep(0.17, 0.24, z); W['thigh.' + sd] = 1 - wsh; W['shin.' + sd] = wsh
    else:
        ws = sstep(0.4, 0.56, z); W['spine'] = ws; W['hips'] = 1 - ws
    for n, wv in W.items():
        if wv > 0.001: VG[n].add([v.index], wv, 'REPLACE')

body.vertex_groups.remove(body.vertex_groups['RIGID'])
# ---- анимациялар (референс: idle / walk / run / talk / sit) ----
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
    pb['spine'].rotation_euler.x = math.sin(t) * 0.02; pb['head'].rotation_euler.z = math.sin(t) * 0.1; pb['head'].rotation_euler.y = math.sin(t * 2) * 0.03
    pb['upperarm.L'].rotation_euler.y = -0.05; pb['upperarm.R'].rotation_euler.y = 0.05; pb['hips'].location.y = math.sin(t * 2) * 0.006
def walk(t, k=1.0, lean=0.05):
    sw = math.sin(t) * 0.55 * k
    pb['thigh.L'].rotation_euler.x = sw; pb['thigh.R'].rotation_euler.x = -sw
    pb['shin.L'].rotation_euler.x = -max(0, math.cos(t)) * 0.7 * k; pb['shin.R'].rotation_euler.x = -max(0, -math.cos(t)) * 0.7 * k
    pb['upperarm.L'].rotation_euler.x = -sw * 0.9; pb['upperarm.R'].rotation_euler.x = sw * 0.9
    pb['spine'].rotation_euler.x = lean * k; pb['spine'].rotation_euler.z = math.sin(t) * 0.06; pb['head'].rotation_euler.x = -lean * k * 0.5; pb['head'].rotation_euler.z = -math.sin(t) * 0.04
    pb['hips'].location.y = abs(math.sin(t)) * 0.035 * k
def run(t): walk(t, 1.5, 0.22); pb['lowerarm.L'].rotation_euler.x = 0.9; pb['lowerarm.R'].rotation_euler.x = 0.9
def talk(t):
    idle(t); pb['upperarm.R'].rotation_euler.x = -0.6 + math.sin(t * 2) * 0.25; pb['lowerarm.R'].rotation_euler.x = 0.9; pb['head'].rotation_euler.x = math.sin(t * 3) * 0.05
def sit(t):
    pb['hips'].location.y = -0.16; pb['thigh.L'].rotation_euler.x = 1.45; pb['thigh.R'].rotation_euler.x = 1.45; pb['shin.L'].rotation_euler.x = -1.2; pb['shin.R'].rotation_euler.x = -1.2
    pb['upperarm.L'].rotation_euler.x = 0.35; pb['upperarm.R'].rotation_euler.x = 0.35; pb['head'].rotation_euler.x = 0.06 + math.sin(t) * 0.02
act('Idle', 60, idle); act('Walk', 24, walk); act('Run', 16, run); act('Talk', 40, talk); act('Sit', 40, sit)
rig.animation_data.action = bpy.data.actions['Idle']; bpy.context.scene.frame_set(8)

# ---- рендер (референс сияқты: жылы жарық, жұмсақ көлеңке) ----
sc = bpy.context.scene
co = studio(target=(0, 0, 0.72), dist=3.4, h=0.35, yaw=-0.45, res=(800, 1000))
bpy.data.objects['cam'].data.lens = 60
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Base Contrast'
except Exception as e: print('LOOK', e)
try: sc.eevee.use_raytracing = True
except Exception: pass
render('hero3_' + style)
def view(name, yaw):
    co.location = (math.sin(yaw) * 3.4, -math.cos(yaw) * 3.4, 0.72 + 0.35); co.rotation_euler = (Vector((0, 0, 0.72)) - co.location).to_track_quat('-Z', 'Y').to_euler(); render(name)
if style == 'hero':
    view('hero3_front', 0.0); view('hero3_side', 1.5708); view('hero3_back', 3.1416)
    rig.animation_data.action = bpy.data.actions['Walk']; sc.frame_set(6); view('hero3_walk', -0.45); rig.animation_data.action = bpy.data.actions['Idle']
print('GLB', export_glb('person3_' + style, [rig, body], anim=True))
