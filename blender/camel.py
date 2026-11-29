# Түйе (қос өркешті, бактриан) — керуен жануары. Чиби пропорция (hero3-пен бір стиль): дөңгелек дене, сәл үлкен бас,
# жылтыр нүкте-көздер (ақ жарқылымен). Пішін — metaball (жұмсақ ауысулар) + жүн шоқтары → voxel remesh → тегістеу → decimate.
# Түс — vertex color: құм-қоңыр #c9a06a, ашық құрсақ/тұмсық, қою жүн (өркеш төбесі, маңдай, мойын асты, алдыңғы сан).
# Жүк ('cargo', ойында жасыруға болады): киіз тоқым + екі тоқыма қоржын + оюлы таспа + оралған киіз.
# Сүйектер: root, body, neck, head, ear.L/R, tail, upperleg/lowerleg × FL FR BL BR. Әрекеттер: Idle (60), Walk (32, «иноходь»).
# Бағыт: түйе −Y жаққа қарайды (hero3 сияқты). Сол жақ (.L) = +X.
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from textures import rug_texture, ornament_strip
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree
reset()
HERE = os.path.dirname(os.path.abspath(__file__)); TXD = os.path.join(HERE, 'tex_out'); os.makedirs(TXD, exist_ok=True)

def ss(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def sel(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o

# ---------------- материалдар ----------------
def vcmat(name, rough=0.72, sheen=0.12):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    return m
def texmat(name, img, rough=0.85, sheen=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    return m
FUR = vcmat('camel_fur')
EYE = mat('eye', '#1d1512', 0.22, coat=0.6); GLINT = mat('glint', '#ffffff', 0.3, emit='#ffffff', emit_s=1.5)
NOSE = mat('nose', '#4a3322', 0.6)
FELT = texmat('cargo_felt', rug_texture(os.path.join(TXD, 'camel_felt.png'), W=512, H=512, a='#e6d9bd', b='#9a3b2a', c='#5a3a24', d='#f4ead4'))
BAG = texmat('cargo_bag', rug_texture(os.path.join(TXD, 'camel_bag.png'), W=512, H=640, a='#8e3b2a', b='#e2b85a', c='#2f4d6e', d='#efe2c4'), 0.9, 0.5)
STRAP = texmat('cargo_strap', ornament_strip('#7a2f22', '#e2b85a', os.path.join(TXD, 'camel_strap.png'), W=512, H=64), 0.85, 0.5)
ROLL = mat('cargo_roll', '#8f7a5c', 0.9, sheen=0.3)
C = {k: Vector(hexc(v)[:3]) for k, v in dict(sand='#c9a06a', belly='#e6cc9c', muzzle='#e9d3aa', fur='#7a5030', leg='#d0a874', pad='#6a5038', ear='#b48552').items()}

# ---------------- пішін: metaball ----------------
K = 0.574  # stiffness=2: оқшау шардың беті ≈ 0.574·R
mb = bpy.data.metaballs.new('camel_mb'); mb.resolution = 0.018; mb.render_resolution = 0.018; mb.threshold = 0.6
def m_ell(c, semi, st=2.0):
    e = mb.elements.new(); e.type = 'ELLIPSOID'; e.co = c; R = max(semi) / K; e.radius = R
    e.size_x, e.size_y, e.size_z = (s / max(semi) for s in semi); e.stiffness = st
def m_cap(a, b, r, st=2.0):
    a, b = Vector(a), Vector(b); d = b - a; e = mb.elements.new(); e.type = 'CAPSULE'; e.co = (a + b) / 2; e.radius = r / K
    e.size_x = d.length / 2; e.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized()); e.stiffness = st
# дене: жұмыртқа + терең кеуде + жамбас
m_ell((0, 0.02, 1.2), (0.40, 0.72, 0.37))
m_ell((0, -0.40, 1.14), (0.37, 0.36, 0.41))
m_ell((0, 0.44, 1.18), (0.37, 0.34, 0.36))
# өркештер (бактриан — екеу)
HUMPS = [(-0.34, 1.47), (0.36, 1.45)]
for hy, hz in HUMPS: m_ell((0, hy, hz), (0.22, 0.24, 0.27))
# мойын (төмен иіліп, қайта көтеріледі) + бас + тұмсық
NECK = [Vector((0, -0.6, 1.38)), Vector((0, -0.97, 1.32)), Vector((0, -1.12, 1.63))]
m_cap(NECK[0], NECK[1], 0.165); m_cap(NECK[1], NECK[2], 0.14)
HEADC = Vector((0, -1.18, 1.81))
m_ell(HEADC, (0.215, 0.23, 0.2))
MUZ = Vector((0, -1.39, 1.74))
m_ell(MUZ, (0.145, 0.16, 0.125))
m_ell((0, -1.37, 1.655), (0.105, 0.11, 0.06))  # салбыраған ерін
# аяқтар: сан → дөңгелек тізе → жіңішке сирақ → жалпақ табан
LEGS = {'FL': (0.235, -0.47), 'FR': (-0.235, -0.47), 'BL': (0.235, 0.50), 'BR': (-0.235, 0.50)}
for n, (lx, ly) in LEGS.items():
    if n[0] == 'B': m_ell((lx * 0.96, ly + 0.02, 0.98), (0.14, 0.2, 0.25))  # артқы сан
    m_cap((lx, ly, 1.0), (lx, ly, 0.56), 0.115)
    m_ell((lx, ly, 0.52), (0.085, 0.085, 0.085))
    m_cap((lx, ly, 0.5), (lx, ly, 0.12), 0.07)
    m_ell((lx, ly - 0.03, 0.065), (0.115, 0.145, 0.07))
# құйрық
m_cap((0, 0.74, 1.3), (0, 0.83, 1.0), 0.035)
m_ell((0, 0.85, 0.93), (0.05, 0.05, 0.08))
mo = bpy.data.objects.new('camel_mb', mb); bpy.context.collection.objects.link(mo)
sel(mo); bpy.ops.object.convert(target='MESH'); body = bpy.context.object; body.name = 'body'

# ---------------- жүн шоқтары (қою, бұдырлы) ----------------
NZ = bpy.data.textures.new('furnoise', 'CLOUDS'); NZ.noise_scale = 0.045; NZ.noise_depth = 1
TUFTS = []  # (центр, жарты осьтер) — бояу маскасы үшін
def tuft(c, semi, strength=0.035, dark=1.0, soft=0.0):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=4, location=(0, 0, 0)); o = bpy.context.object
    for v in o.data.vertices: v.co = Vector((v.co.x * semi[0], v.co.y * semi[1], v.co.z * semi[2]))
    o.location = c; d = o.modifiers.new('d', 'DISPLACE'); d.texture = NZ; d.strength = strength; d.texture_coords = 'GLOBAL'
    apply_all(o); TUFTS.append((Vector(c), Vector(semi), dark, soft)); return o
tufts = []
for hy, hz in HUMPS:
    tufts.append(tuft((0, hy, hz + 0.21), (0.17, 0.19, 0.12), 0.06))
tufts.append(tuft((0, -1.13, 1.95), (0.1, 0.09, 0.065), 0.03, 0.8))           # маңдай шоғы
tufts.append(tuft((0, -0.86, 1.19), (0.12, 0.2, 0.13), 0.05, 0.55, 0.5))             # мойын асты «сақал»
for n in ('FL', 'FR'):
    lx, ly = LEGS[n]; tufts.append(tuft((lx * 1.05, ly, 0.86), (0.13, 0.13, 0.16), 0.035, 0.35, 0.6))  # алдыңғы санның жүні
tufts.append(tuft((0, 0.855, 0.9), (0.055, 0.055, 0.09), 0.02))          # құйрық ұшы
body = join_into(body, tufts); body.name = 'body'
r = body.modifiers.new('rem', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = 0.014; apply_all(body)
sm = body.modifiers.new('sm', 'SMOOTH'); sm.iterations = 3; sm.factor = 0.5; apply_all(body)
t0 = tris(body); dm = body.modifiers.new('dec', 'DECIMATE'); dm.ratio = 5500 / t0; apply_all(body)
print('BODY tris before/after', t0, tris(body))
# жерге қою: табан асты z=0
DZ = -min(v.co.z for v in body.data.vertices)
for v in body.data.vertices: v.co.z += DZ
def P(x, y, z): return Vector((x, y, z + DZ))
HEADC = HEADC + Vector((0, 0, DZ)); MUZ = MUZ + Vector((0, 0, DZ))
body.data.materials.append(FUR)
for p in body.data.polygons: p.use_smooth = True
print('HEIGHT', max(v.co.z for v in body.data.vertices), 'DZ', DZ)

# ---------------- бет бөлшектері (raycast арқылы бетке қонады) ----------------
dg = bpy.context.evaluated_depsgraph_get(); BVH = BVHTree.FromObject(body, dg)
def hit(center, direction, far=1.5):
    d = Vector(direction).normalized(); loc, nrm, _, _ = BVH.ray_cast(Vector(center) + d * far, -d)
    return loc, nrm
RIGID = []
def rigid(o, bone):
    apply_all(o); idx = [v.index for v in o.data.vertices]
    o.vertex_groups.new(name=bone).add(idx, 1.0, 'REPLACE'); o.vertex_groups.new(name='RIGID').add(idx, 1.0, 'REPLACE'); RIGID.append(o); return o
def oriented_sphere(name, loc, n, semi, m, seg, rings):
    """Жергілікті Y осі = беттің нормалі (n), Z ≈ жоғары."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, 0), segments=seg, ring_count=rings); o = bpy.context.object; o.name = name
    for v in o.data.vertices: v.co = Vector((v.co.x * semi[0], v.co.y * semi[1], v.co.z * semi[2]))
    q = Vector((0, -1, 0)).rotation_difference(Vector(n).normalized())
    for v in o.data.vertices: v.co = q @ v.co + Vector(loc)
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
EYES = []
for s in (-1, 1):
    loc, n = hit(HEADC, (s * 0.62, -0.7, 0.34)); EYES.append((loc, n))
    rigid(oriented_sphere('eye', loc + n * 0.004, n, (0.034, 0.016, 0.04), EYE, 14, 9), 'head')
    up = Vector((0, 0, 1)); tng = n.cross(up).normalized() * s
    rigid(oriented_sphere('glint', loc + n * 0.019 + up * 0.014 + tng * 0.008, n, (0.008, 0.004, 0.009), GLINT, 8, 6), 'head')
    # ноздрі — тұмсық алдында кішкентай қиғаш саңылау
    loc2, n2 = hit(MUZ + Vector((s * 0.06, 0, 0.04)), (s * 0.35, -1, 0.25))
    o = oriented_sphere('nostril', loc2 + n2 * 0.002, n2, (0.016, 0.006, 0.009), NOSE, 10, 6)
    rigid(o, 'head')
# кішкентай күлкі (ауыз сызығы)
pts = []
for k in range(5):
    u = (k - 2) / 2.0; loc3, n3 = hit(MUZ + Vector((u * 0.036, 0, -0.05 + 0.012 * u * u)), (u * 0.45, -1, -0.15)); pts.append(loc3 + n3 * 0.004)
cu = bpy.data.curves.new('mouth', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.0055; cu.bevel_resolution = 1; cu.resolution_u = 3; cu.use_fill_caps = True
spl = cu.splines.new('NURBS'); spl.points.add(len(pts) - 1); spl.use_endpoint_u = True; spl.order_u = 4
for i, p_ in enumerate(pts): spl.points[i].co = (*p_, 1)
mo_ = bpy.data.objects.new('mouth', cu); bpy.context.collection.objects.link(mo_); sel(mo_); bpy.ops.object.convert(target='MESH'); mo_ = bpy.context.object
mo_.data.materials.append(NOSE); [setattr(p_, 'use_smooth', True) for p_ in mo_.data.polygons]; rigid(mo_, 'head')
# құлақтар — кішкентай, дөңгелек, артқа қараған
EARS = {}
for s, sd in ((1, 'L'), (-1, 'R')):
    loc, n = hit(HEADC, (s * 0.7, 0.35, 0.62)); d = (n + Vector((0, 0.35, 0.1))).normalized()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=12, ring_count=8); o = bpy.context.object; o.name = 'ear'
    for v in o.data.vertices: v.co = Vector((v.co.x * 0.038, v.co.y * 0.026, v.co.z * 0.068))
    q = Vector((0, 0, 1)).rotation_difference(d)
    for v in o.data.vertices: v.co = q @ v.co + loc + d * 0.035
    o.data.materials.append(FUR)
    for p in o.data.polygons: p.use_smooth = True
    rigid(o, 'ear.' + sd); EARS[sd] = (loc, d)

for o in RIGID: apply_all(o)
body = join_into(body, RIGID); body.name = 'body'
for p in body.data.polygons: p.use_smooth = True

# ---------------- vertex color ----------------
me = body.data; col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
RGI = body.vertex_groups['RIGID'].index
def inside(p, c, semi):
    q = Vector(((p.x - c.x) / semi.x, (p.y - c.y) / semi.y, (p.z - c.z) / semi.z)); return q.length
for v in me.vertices:
    p = v.co; n = v.normal
    if any(g.group == RGI for g in v.groups):
        col.data[v.index].color = (*C['ear'], 1); continue
    c = C['sand'].copy()
    # ашық құрсақ: төмен қараған беттер (дене тұсында)
    if p.z > 0.6 + DZ: c = c.lerp(C['belly'], ss(-0.15, -0.75, n.z) * 0.85)
    # аяқтар төменге қарай сәл ашықтау, табан — қою
    if p.z < 0.75 + DZ: c = c.lerp(C['leg'], ss(0.75 + DZ, 0.4 + DZ, p.z) * 0.6)
    c = c.lerp(C['pad'], ss(0.1 + DZ, 0.05 + DZ, p.z))
    # тұмсық — кремді
    c = c.lerp(C['muzzle'], ss(0.2, 0.13, (p - MUZ).length) * 0.9)
    # қою жүн шоқтары
    w = 0.0
    for tc, semi, dk, sf in TUFTS:
        w = max(w, dk * ss(1.4 + sf, 1.05 - sf * 0.3, inside(p, tc + Vector((0, 0, DZ)), semi)))
    c = c.lerp(C['fur'], w)
    col.data[v.index].color = (*c, 1)

# ---------------- қаңқа ----------------
arm = bpy.data.armatures.new('camel_rig'); rig = bpy.data.objects.new('rig', arm); bpy.context.collection.objects.link(rig)
sel(rig); bpy.ops.object.mode_set(mode='EDIT'); B = {}
def bone(nm, h, t, parent=None):
    b = arm.edit_bones.new(nm); b.head = h; b.tail = t; b.roll = 0
    if parent: b.parent = B[parent]
    B[nm] = b
bone('root', (0, 0, 0), (0, -0.3, 0))
bone('body', P(0, 0.15, 1.2), P(0, -0.45, 1.25), 'root')
bone('neck', NECK[0] + Vector((0, 0, DZ)), P(0, -1.08, 1.6), 'body')
bone('head', P(0, -1.1, 1.66), P(0, -1.32, 1.98), 'neck')
for sd, (loc, d) in EARS.items(): bone('ear.' + sd, loc, loc + d * 0.12, 'head')
bone('tail', P(0, 0.76, 1.3), P(0, 0.86, 0.92), 'body')
for n, (lx, ly) in LEGS.items():
    bone('upperleg.' + n, P(lx, ly, 1.0), P(lx, ly, 0.52), 'root')  # аяқтар root-қа бағынады: дене тербелгенде табан жерде қалады
    bone('lowerleg.' + n, P(lx, ly, 0.52), P(lx, ly, 0.03), 'upperleg.' + n)
bpy.ops.object.mode_set(mode='OBJECT')
body.parent = rig; am = body.modifiers.new('Armature', 'ARMATURE'); am.object = rig
VG = {b.name: (body.vertex_groups.get(b.name) or body.vertex_groups.new(name=b.name)) for b in arm.bones if b.name != 'root'}
for v in me.vertices:
    if any(g.group == RGI for g in v.groups): continue
    x, y, z = v.co.x, v.co.y, v.co.z - DZ; W = {}
    # аяқ
    best = None
    for n, (lx, ly) in LEGS.items():
        d = math.hypot(x - lx, y - (ly - 0.01)); best = (d, n) if best is None or d < best[0] else best
    d, n = best; reach = 0.2 if n[0] == 'F' else 0.24
    wl = (1 - ss(0.76, 1.02, z)) * (1 - ss(reach - 0.05, reach + 0.04, d)) if z < 1.05 else 0.0
    if z < 0.66: wl = max(wl, 1 - ss(reach - 0.02, reach + 0.06, d))
    wlow = 1 - ss(0.44, 0.6, z)
    # мойын / бас / құйрық
    wn = ss(-0.6, -0.84, y) * ss(1.0, 1.2, z)
    wh = ss(1.52, 1.66, z) * ss(-0.92, -1.02, y) + ss(-1.25, -1.32, y) * ss(1.45, 1.6, z)
    wh = min(1.0, wh)
    wt = ss(0.8, 0.86, y) * (1 - ss(0.07, 0.12, abs(x))) * (1 - ss(1.25, 1.35, z))
    rest = 1 - wl
    if wl > 0.001: W['upperleg.' + n] = wl * (1 - wlow); W['lowerleg.' + n] = wl * wlow
    if wt > 0.001: W['tail'] = rest * wt; rest *= 1 - wt
    if wn > 0.001:
        W['head'] = rest * wn * wh; W['neck'] = rest * wn * (1 - wh); rest *= 1 - wn
    W['body'] = rest
    for b_, wv in W.items():
        if wv > 0.001: VG[b_].add([v.index], wv, 'REPLACE')
body.vertex_groups.remove(body.vertex_groups['RIGID'])

# ---------------- жүк (cargo) ----------------
dg = bpy.context.evaluated_depsgraph_get(); BVH = BVHTree.FromObject(body, dg)
cargo_parts = []
AXZ = 1.2 + DZ
def wrap_pt(th, y, off):
    """Дененің бойлық осінен th бұрышпен сыртқа сәуле → бет + offset."""
    d = Vector((math.sin(th), 0, math.cos(th))); loc, nrm, _, _ = BVH.ray_cast(Vector((0, y, AXZ)) + d * 2.0, -d)
    return loc + nrm * off if loc else Vector((0, y, AXZ)) + d * 0.5
# киіз тоқым (екі өркеш арасы)
NU, NV = 18, 6; TH = math.radians(104)
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); grid = []
for i in range(NU + 1):
    th = -TH + 2 * TH * i / NU; row = []
    for j in range(NV + 1):
        y = -0.2 + 0.4 * j / NV; row.append(bm.verts.new(wrap_pt(th, y, 0.022)))
    grid.append(row)
for i in range(NU):
    for j in range(NV):
        f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
        for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): lp[uvl].uv = (a / NU, b / NV)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me_ = bpy.data.meshes.new('blanket'); bm.to_mesh(me_); bm.free(); bl = bpy.data.objects.new('blanket', me_); bpy.context.collection.objects.link(bl)
# нормаль сыртқа қарасын
if (bl.data.polygons[NU // 2 * NV].normal.z < 0): bl.data.flip_normals()
so = bl.modifiers.new('s', 'SOLIDIFY'); so.thickness = 0.018; so.offset = -1; apply_all(bl)
bl.data.materials.append(FELT); [setattr(p, 'use_smooth', True) for p in bl.data.polygons]; cargo_parts.append(bl)
# қоржындар (тоқыма, «жастық» пішінді)
def bag(s):
    loc, nrm, _, _ = BVH.ray_cast(Vector((s * 2.0, 0, 1.0 + DZ)), Vector((-s, 0, 0))); x0 = loc.x + s * 0.03
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=16, ring_count=10); o = bpy.context.object; o.name = 'bag'
    e = 0.45; hx, hy, hz = 0.1, 0.27, 0.22
    for v in o.data.vertices:
        q = [math.copysign(abs(c) ** e, c) for c in v.co]; v.co = Vector((q[0] * hx, q[1] * hy, q[2] * hz))
    uv = o.data.uv_layers.active
    for poly in o.data.polygons:
        for li in poly.loop_indices:
            c = o.data.vertices[o.data.loops[li].vertex_index].co; uv.data[li].uv = (0.5 - s * c.y / (2 * hy) * 0.98, 0.5 + c.z / (2 * hz) * 0.98)
    o.location = (x0 + s * hx, 0, 0.98 + DZ); o.rotation_euler = (0, s * 0.1, 0); apply_all(o)
    sel(o); bpy.ops.object.transform_apply(location=True, rotation=True)
    o.data.materials.append(BAG); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o, Vector((x0 + s * hx * 0.6, 0, 0.98 + DZ + hz * 0.85))
bagL, topL = bag(1); bagR, topR = bag(-1); cargo_parts += [bagL, bagR]
# оюлы таспа: бір қоржыннан арқа арқылы екіншісіне
NS = 22; bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); rows = []
for i in range(NS + 1):
    th = -math.radians(96) + 2 * math.radians(96) * i / NS; c = wrap_pt(th, 0.0, 0.045)
    rows.append([bm.verts.new(c + Vector((0, -0.045, 0))), bm.verts.new(c + Vector((0, 0.045, 0)))])
for i in range(NS):
    f = bm.faces.new((rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]))
    for lp, (a, b) in zip(f.loops, ((i, 0), (i + 1, 0), (i + 1, 1), (i, 1))): lp[uvl].uv = (a / NS * 3.0, b)
me_ = bpy.data.meshes.new('strap'); bm.to_mesh(me_); bm.free(); st_ = bpy.data.objects.new('strap', me_); bpy.context.collection.objects.link(st_)
if st_.data.polygons[NS // 2].normal.z < 0: st_.data.flip_normals()
so = st_.modifiers.new('s', 'SOLIDIFY'); so.thickness = 0.012; so.offset = -1; apply_all(st_)
st_.data.materials.append(STRAP); [setattr(p, 'use_smooth', True) for p in st_.data.polygons]; cargo_parts.append(st_)
# оралған киіз (өркештер арасында, көлденең)
top = wrap_pt(0.0, 0.0, 0.07)
roll = lathe('roll', [(0.001, -0.3), (0.06, -0.3), (0.085, -0.27), (0.09, -0.2), (0.09, 0.2), (0.085, 0.27), (0.06, 0.3), (0.001, 0.3)], ROLL, seg=12, subd=0)
roll.rotation_euler = (0, math.pi / 2, 0); roll.location = top + Vector((0, 0, 0.05)); apply_all(roll); sel(roll); bpy.ops.object.transform_apply(location=True, rotation=True)
cargo_parts.append(roll)
for o in cargo_parts: apply_all(o)
cargo = join_into(cargo_parts[0], cargo_parts[1:]); cargo.name = 'cargo'; cargo.data.name = 'cargo'
body.name = 'camel_body'; body.data.name = 'camel_body'  # сүйек 'body'-мен аттас болмасын (three.js атауларды қайталамайды)
cargo.vertex_groups.new(name='body').add([v.index for v in cargo.data.vertices], 1.0, 'REPLACE')
cargo.parent = rig; cm = cargo.modifiers.new('Armature', 'ARMATURE'); cm.object = rig
print('TRIS body', tris(body), 'cargo', tris(cargo), 'total', tris(body) + tris(cargo))

# ---------------- анимация ----------------
pb = rig.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
def wloc(bn, v):
    """Арматура кеңістігіндегі ығысуды сүйектің жергілікті осьтеріне аудару."""
    M = arm.bones[bn].matrix_local.to_3x3(); return M.transposed() @ Vector(v)
# бағытты тексеру: upperleg.x > 0 табанды алға (−Y) жылжыта ма?
pb['upperleg.FL'].rotation_euler.x = 0.3; bpy.context.view_layer.update()
FWD = 1.0 if (rig.matrix_world @ pb['lowerleg.FL'].tail).y < pb['upperleg.FL'].head.y else -1.0
pb['upperleg.FL'].rotation_euler.x = 0.0
pb['neck'].rotation_euler.x = 0.2; bpy.context.view_layer.update(); UPN = 1.0 if pb['head'].head.z > P(0, -1.1, 1.66).z else -1.0
pb['neck'].rotation_euler.x = 0.0; bpy.context.view_layer.update()
print('FWD', FWD, 'UPN', UPN)
def act(name, n, fn, step=1):
    a = bpy.data.actions.new(name); a.use_fake_user = True; rig.animation_data_create(); rig.animation_data.action = a
    for f in range(0, n + 1, step):
        t = (f % n) / n * 2 * math.pi
        for b in pb: b.rotation_euler = (0, 0, 0); b.location = (0, 0, 0)
        fn(t)
        for b in pb:
            b.keyframe_insert('rotation_euler', frame=f)
            if b.name in ('root', 'body'): b.keyframe_insert('location', frame=f)
def pulse(t, c, w):
    d = (t - c + math.pi) % (2 * math.pi) - math.pi; return math.exp(-(d / w) ** 2)
def idle(t):
    pb['body'].location = wloc('body', (0, 0, 0.012 * math.sin(t)))               # тыныс
    pb['body'].rotation_euler.y = 0.01 * math.sin(t)
    pb['neck'].rotation_euler.x = UPN * (0.04 * math.sin(t + 0.6))
    pb['head'].rotation_euler.x = UPN * (-0.06 * math.sin(t + 1.3) + 0.03 * math.sin(2 * t))  # басын изеу
    pb['head'].rotation_euler.z = 0.1 * math.sin(t)
    pb['ear.L'].rotation_euler.x = 0.55 * pulse(t, 1.4, 0.22)                       # құлақ қағу
    pb['ear.R'].rotation_euler.x = 0.5 * pulse(t, 4.3, 0.2) + 0.4 * pulse(t, 4.95, 0.18)
    pb['tail'].rotation_euler.z = 0.18 * math.sin(t * 2)
def walk(t):
    for n in LEGS:
        ph = t if n[1] == 'L' else t + math.pi  # иноходь: бір жақтың екі аяғы бірге
        sw = math.sin(ph); lift = max(0.0, math.cos(ph)) ** 1.5
        pb['upperleg.' + n].rotation_euler.x = FWD * (0.3 * sw + 0.12 * lift)
        pb['lowerleg.' + n].rotation_euler.x = -FWD * (0.75 * lift if n[0] == 'F' else 0.55 * lift)
    pb['body'].location = wloc('body', (0.02 * math.sin(t), 0, -0.022 * math.cos(2 * t)))
    pb['body'].rotation_euler.y = 0.05 * math.sin(t)                                  # жанынан жанына тербелу
    pb['neck'].rotation_euler.x = UPN * 0.06 * math.sin(2 * t + 0.6)
    pb['head'].rotation_euler.x = -UPN * 0.05 * math.sin(2 * t + 0.6)
    pb['head'].rotation_euler.z = -0.04 * math.sin(t)
    pb['tail'].rotation_euler.z = 0.22 * math.sin(t)
act('Idle', 60, idle, 1); act('Walk', 32, walk, 2)
rig.animation_data.action = bpy.data.actions['Idle']; bpy.context.scene.frame_set(0)
print('GLB', export_glb('camel', [rig, body, cargo], anim=True))

# ---------------- рендер ----------------
sc = bpy.context.scene
co = studio(target=(0, -0.3, 1.05 + DZ), dist=7.6, h=0.9, yaw=-0.75, res=(1000, 900))
bpy.data.objects['cam'].data.lens = 55
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Base Contrast'
except Exception as e: print('LOOK', e)
try: sc.eevee.use_raytracing = True
except Exception: pass
# масштаб үшін кейіпкер (экспортқа кірмейді)
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', 'public', 'models', 'cozy', 'person3_hero.glb'))
for o in bpy.data.objects:
    if o not in before and o.parent is None: o.location = (1.0, -2.1, 0); o.rotation_euler = (0, 0, -0.75)
HERO = [o for o in bpy.data.objects if o not in before]
rig.animation_data.action = bpy.data.actions['Idle']; sc.frame_set(0)
render('camel')
def view(name, yaw, dist=7.6, h=0.9, tgt=(0, -0.3, 1.05)):
    tg = Vector((tgt[0], tgt[1], tgt[2] + DZ)); co.location = (tg.x + math.sin(yaw) * dist, tg.y - math.cos(yaw) * dist, tg.z + h)
    co.rotation_euler = (tg - co.location).to_track_quat('-Z', 'Y').to_euler(); render(name)
if '--views' in sys.argv:
    view('camel_side', 1.5708); view('camel_front', 0.0, 6.0, 0.5); view('camel_face', -0.5, 3.2, 0.25, (0, -1.2, 1.8)); view('camel_back', 2.6)
for o in HERO: o.hide_render = True
rig.animation_data.action = bpy.data.actions['Walk']; sc.frame_set(8); view('camel_walk', -1.2)
sc.frame_set(24); view('camel_walk2', -1.57)
