# Базар дүңгіршегі (XV–XVI ғ., болжам). Қазба деректері: дүкендер көбіне үй қасбетіндегі доғалы қуыстар болған;
# бөлек тұрған сөре — гипотеза, сондықтан қарапайым: аласа ағаш сөре (дөңгелек жиекті тақтайлар), 4 сәл қисық бағана,
# салбыраған қамыс бойра шатыр (табиғи түс, жолақсыз). Тауар: көк-ақ сырлы тостағандар (Сауран керамикасы сияқты),
# саз құмыралар, астық қаптары, кептірілген өрік толы себет, кішкентай кілем. Табан ≈ 2.4 × 1.6 м, биіктігі ≈ 2.3 м, ≤ 6k tris.
import bpy, bmesh, sys, os, math, random
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from textures import rug_texture, reed_texture, _img, _srgb2lin, hexrgb, _grid, _down
from mathutils import Vector
random.seed(11); reset()
HERE = os.path.dirname(os.path.abspath(__file__)); TXD = os.path.join(HERE, 'tex_out'); os.makedirs(TXD, exist_ok=True)
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def sel(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o

# ---------------- текстуралар ----------------
def bowl_texture(path, bg='#f3eee2', fg='#2a4f9e', W=512):
    """Тостаған (үстінен UV): жиекте кобальт жолақ, ортада 8 жапырақты розетка — көк-ақ сырлы ыдыс."""
    ss = 2; X, Y = _grid(W, W, ss); col = np.ones((W * ss, W * ss, 4), np.float32); col[..., :3] = hexrgb(bg)
    dx, dy = X - 0.5, Y - 0.5; r = np.sqrt(dx * dx + dy * dy) * 2; th = np.arctan2(dy, dx)
    def put(mask, c): col[..., :3] = np.where(mask[..., None], hexrgb(c), col[..., :3])
    put((r > 0.86) & (r < 0.97), fg); put((r > 0.74) & (r < 0.78), fg)
    petal = (np.abs(np.sin(4 * th)) ** 0.6) * 0.38 + 0.2; put((r > 0.2) & (r < petal + 0.12) & (r < 0.66), fg)
    put((r > 0.26) & (r < petal) & (r < 0.58) & (np.abs(np.sin(4 * th)) > 0.55), bg)
    put(r < 0.12, fg); put(r < 0.06, bg)
    dots = (np.abs(np.sin(12 * th)) > 0.92) & (r > 0.66) & (r < 0.72); put(dots, fg)
    out = _down(col, ss); out[..., :3] = _srgb2lin(out[..., :3]); return _img(os.path.basename(path), out, path)
def burlap_texture(path, base='#b99d6e', W=256):
    """Қап матасы: ұсақ тоқыма (көлденең/тік жіптер) + аздаған дақ."""
    rng = np.random.default_rng(5); X, Y = _grid(W, W, 1); n = 48
    wx = 0.5 + 0.5 * np.sin(X * n * 2 * math.pi); wy = 0.5 + 0.5 * np.sin(Y * n * 2 * math.pi)
    chk = ((np.floor(X * n) + np.floor(Y * n)) % 2).astype(np.float32)
    k = 0.86 + 0.1 * (chk * wx + (1 - chk) * wy) + rng.normal(0, 0.025, X.shape)
    col = np.ones((W, W, 4), np.float32); col[..., :3] = _srgb2lin(np.clip(hexrgb(base)[None, None, :] * k[..., None], 0, 1)); return _img(os.path.basename(path), col, path)
def texmat(name, img, rough=0.85, sheen=0.5, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    if coat and 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = coat
    return m
WOOD = mat('wood', '#9a6a3e', 0.65); WOLD = mat('wood_old', '#8a6a4a', 0.75); WDARK = mat('wood_dark', '#6e4628', 0.6)
REED = texmat('reedmat', reed_texture(os.path.join(TXD, 'stall_reed.png')), 0.9, 0.3)
RUG = texmat('stall_rug', rug_texture(os.path.join(TXD, 'stall_rug.png'), W=640, H=448, a='#9e3a2c', b='#e8c46a', c='#2c4a78', d='#f3e6cc'), 0.9, 0.15)
BOWLW = texmat('bowl_white', bowl_texture(os.path.join(TXD, 'bowl_white.png')), 0.18, 0.0, 0.8)
BOWLB = texmat('bowl_blue', bowl_texture(os.path.join(TXD, 'bowl_blue.png'), bg='#2b58ad', fg='#f2efe6'), 0.18, 0.0, 0.8)
CLAY = mat('clay', '#c47a4c', 0.55); CLAY2 = mat('clay_pale', '#d9a274', 0.6)
SACK = texmat('sackcloth', burlap_texture(os.path.join(TXD, 'burlap.png')), 0.95, 0.3); GRAIN = mat('grain', '#d9b45a', 0.85); ROPE = mat('rope', '#7a5a32', 0.9)
APR = mat('apricot_dried', '#e0861f', 0.5)

objs = []
def O(o): objs.append(o); return o

# ---------------- жіңішке «бөрене» (аз полигон, дөңгелек ұштар) ----------------
def stick(name, pts, r, m, n=8, rtaper=1.0):
    pts = [Vector(p) for p in pts]; bm = bmesh.new(); rings = []
    def frame(t):
        ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0)); u = t.cross(ref).normalized(); return u, t.cross(u).normalized()
    def ring(c, t, rr):
        u, v = frame(t); return [bm.verts.new(c + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * rr) for k in range(n)]
    tans = []
    for i, p in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]; tans.append((b - a).normalized())
    t0, t1 = tans[0], tans[-1]
    rings.append(ring(pts[0] - t0 * r * 0.55, t0, r * 0.72))
    for i, p in enumerate(pts): rings.append(ring(p, tans[i], r * (1 + (rtaper - 1) * i / (len(pts) - 1))))
    rings.append(ring(pts[-1] + t1 * r * 0.55 * rtaper, t1, r * 0.72 * rtaper))
    for A, B in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    c0 = bm.verts.new(pts[0] - t0 * r * 0.85); c1 = bm.verts.new(pts[-1] + t1 * r * 0.85 * rtaper)
    for k in range(n):
        bm.faces.new((rings[0][(k + 1) % n], rings[0][k], c0)); bm.faces.new((rings[-1][k], rings[-1][(k + 1) % n], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return O(o)
def lat(name, prof, m, loc, s=1.0, seg=16, wobble=0.0, uvmode=None):
    o = lathe(name, prof, m, seg=seg, loc=(0, 0, 0), subd=0)
    me = o.data
    if wobble:
        ph = random.uniform(0, 6.28)
        for v in me.vertices:
            a = math.atan2(v.co.y, v.co.x); k = 1 + wobble * (math.sin(3 * a + ph) * 0.6 + math.sin(5 * a + ph * 2) * 0.4) * min(1, v.co.z / 0.1 + 0.2)
            v.co.x *= k; v.co.y *= k
    if uvmode:
        uvl = me.uv_layers.new(name='UVMap'); R = max(math.hypot(v.co.x, v.co.y) for v in me.vertices)
        for poly in me.polygons:
            for li in poly.loop_indices:
                c = me.vertices[me.loops[li].vertex_index].co
                if uvmode == 'top': uvl.data[li].uv = (0.5 + c.x / (2 * R), 0.5 + c.y / (2 * R))
                else: uvl.data[li].uv = ((math.atan2(c.y, c.x) / (2 * math.pi)) % 1.0 * uvmode, c.z * 1.5)
    o.scale = (s, s, s); o.location = loc; apply_all(o); sel(o); bpy.ops.object.transform_apply(location=True, scale=True)
    return O(o)
def sheet(name, nx, ny, fn, m, thick=0.0):
    """fn(u, v) → (x, y, z), u,v ∈ [0,1]; UV = (u, v)."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); g = [[bm.verts.new(fn(i / nx, j / ny)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
            for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): lp[uvl].uv = (a / nx, b / ny)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
    if thick: s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = thick; s_.offset = -1; apply_all(o)
    o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return O(o)

# ---------------- сөре (платформа) ----------------
PX, PY, TOP = 1.02, 0.66, 0.5
NPL = 5; pw = 2 * PY / NPL
for k in range(NPL):
    y = -PY + pw * (k + 0.5); dz = random.uniform(-0.004, 0.003)
    O(rbox('plank', (random.uniform(-0.02, 0.02), y, TOP - 0.025 + dz), (2 * PX + random.uniform(-0.04, 0.04), pw - 0.014, 0.05), random.choice([WOOD, WOLD]), 0.018, rot=(0, 0, random.uniform(-0.008, 0.008)), segs=2))
for x in (-0.8, 0.8):
    for y in (-0.45, 0.45): stick('stump', [(x, y, 0.02), (x + random.uniform(-0.01, 0.01), y, TOP - 0.06)], 0.065, WOLD, 6)

# ---------------- бағаналар + арқалықтар ----------------
QX, QY = 1.1, 0.72; FT, BT = 2.12, 1.98
TOPS = {}
for sx in (-1, 1):
    for sy in (-1, 1):
        x0, y0 = sx * QX, sy * QY; top = FT if sy < 0 else BT; lean = (random.uniform(-0.03, 0.03), random.uniform(-0.03, 0.03))
        pts = [(x0 + lean[0] * t * t + random.uniform(-0.012, 0.012) * (0 < t < 1), y0 + lean[1] * t * t + random.uniform(-0.012, 0.012) * (0 < t < 1), t * top) for t in (0.0, 0.33, 0.66, 1.0)]
        stick('pole', pts, 0.058, WOLD, 8, 0.85); TOPS[(sx, sy)] = Vector(pts[-1])
for sy in (-1, 1):  # алдыңғы/артқы арқалық (бойра осыларға жатады)
    a, b = TOPS[(-1, sy)], TOPS[(1, sy)]; d = (b - a).normalized()
    stick('beam', [a - d * 0.16 + Vector((0, 0, -0.03)), (a + b) / 2 + Vector((0, 0, -0.035)), b + d * 0.16 + Vector((0, 0, -0.03))], 0.05, WDARK, 8)
for sx in (-1, 1):  # бүйір байлауыш (сәл төмен)
    a, b = TOPS[(sx, -1)], TOPS[(sx, 1)]
    stick('tie', [a + Vector((0, 0.02, -0.16)), b + Vector((0, -0.02, -0.16))], 0.04, WOOD, 6)

# ---------------- қамыс бойра шатыр (салбыраған) ----------------
ZF, ZB = TOPS[(-1, -1)].z + 0.03, TOPS[(-1, 1)].z + 0.03
def awn(u, v):
    x = -1.27 + 2.54 * u; y = -0.86 + 1.72 * v
    yc = max(-QY, min(QY, y)); z = ZF + (ZB - ZF) * (yc + QY) / (2 * QY)
    z -= 0.11 * (1 - (yc / QY) ** 2)                       # арқалықтар арасында салбырау
    z -= 0.35 * max(0, abs(y) - QY) + 0.12 * max(0, abs(x) - QX) ** 1.4 * 3  # шеттері төмен иіледі
    z += 0.012 * math.sin(x * 9.0) * (1 - (yc / QY) ** 2)    # қамыс толқыны
    return (x, y, z)
sheet('awning', 14, 8, awn, REED, 0.03)

# ---------------- кілем (сөре үстінде, алдыңғы жиектен салбырайды) ----------------
RX0, RX1, RY0, RY1 = -0.98, 0.12, -0.62, 0.3
def rugf(u, v):
    x = RX0 + (RX1 - RX0) * u; RT = TOP + 0.018; rr = 0.026
    if v <= 0.66: return (x, RY1 + (-PY - RY1) * v / 0.66, RT)
    w = (v - 0.66) / 0.34  # жиектен дөңгелене иіліп, төмен салбырайды
    if w < 0.5: a = w / 0.5 * math.pi / 2; return (x, -PY - rr * math.sin(a), RT - rr * (1 - math.cos(a)))
    return (x, -PY - rr, RT - rr - (w - 0.5) / 0.5 * 0.15)
sheet('rug', 9, 12, rugf, RUG)

# ---------------- көк-ақ тостағандар (бір lathe — бірнеше тостаған үйіндісі) ----------------
def bowl_stack(n, R=0.13, h=0.085, step=0.03):
    prof = [(0.001, 0.0), (R * 0.42, 0.0)]
    for k in range(n):
        z = k * step; prof += ([(R * 0.82, z + h * 0.45)] if k == 0 else [(R * 0.93, z + h * 0.72)]) + [(R, z + h * 0.92), (R * 1.03, z + h)]
        if k < n - 1: prof += [(R * 0.86, z + h * 0.98)]
    z = (n - 1) * step; prof += [(R * 0.93, z + h * 0.97), (R * 0.72, z + h * 0.55), (R * 0.4, z + h * 0.3), (0.001, z + h * 0.28)]
    return prof
lat('bowls', bowl_stack(3), BOWLW, (-0.68, -0.22, TOP + 0.02), seg=16, uvmode='top')
lat('bowls', bowl_stack(2, 0.12), BOWLB, (-0.36, 0.06, TOP + 0.02), seg=16, uvmode='top')
lat('bowls', bowl_stack(1, 0.12), BOWLB, (-0.3, -0.36, TOP + 0.02), seg=16, uvmode='top')

# ---------------- саз құмыралар ----------------
def jr(z):  # құмыра сыртының тегіс радиусы
    body = 0.128 * math.sin(math.pi * min(1, z / 0.36) ** 0.85) if z < 0.36 else 0.0
    neck = 0.043 + 0.012 * max(0, (z - 0.39) / 0.07) ** 2
    return max(body, neck) if z > 0.02 else 0.072 + (0.09 - 0.072) * z / 0.02
JUG = [(0.001, 0)] + [(jr(z), z) for z in (0.0, 0.04, 0.11, 0.19, 0.27, 0.33, 0.385, 0.44)] + [(0.06, 0.465), (0.042, 0.462), (0.001, 0.43)]
def jug(x, y, s, m, handle=True, rot=0.0):
    lat('jug', JUG, m, (x, y, TOP + 0.003), s, seg=14)
    if handle:
        a = rot; c, sn = math.cos(a), math.sin(a)
        P = lambda r, z: (x + c * r * s, y + sn * r * s, TOP + z * s)
        stick('handle', [P(0.05, 0.42), P(0.13, 0.43), P(0.155, 0.36), P(0.12, 0.27)], 0.014 * s, m, 6)
jug(0.62, 0.36, 1.0, CLAY, rot=0.6); jug(0.86, 0.12, 0.8, CLAY2, rot=2.4); jug(0.36, 0.46, 0.65, CLAY, rot=-0.4)

# ---------------- себет + кептірілген өрік ----------------
BX, BY = 0.5, -0.3
lat('basket', [(0.001, 0), (0.17, 0), (0.21, 0.08), (0.235, 0.15), (0.245, 0.17), (0.225, 0.17), (0.2, 0.1), (0.001, 0.09)], REED, (BX, BY, TOP + 0.004), seg=20, uvmode=3)
stick('rim', [(BX + 0.24 * math.cos(a), BY + 0.24 * math.sin(a), TOP + 0.172) for a in [2 * math.pi * k / 20 for k in range(21)]], 0.014, WDARK, 5)
for k in range(9):
    a = k * 2.4; rr = 0.16 * math.sqrt((k + 0.5) / 9); z = TOP + 0.15 + 0.035 * (1 - rr / 0.165)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, segments=6, ring_count=4, location=(BX + rr * math.cos(a), BY + rr * math.sin(a), z), rotation=(random.uniform(-0.4, 0.4), random.uniform(-0.4, 0.4), 0))
    o = bpy.context.object; o.scale = (1.0, 0.85, 0.5); o.data.materials.append(APR); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; O(o)

# ---------------- астық қаптары ----------------
OPEN = [(0.001, 0), (0.15, 0), (0.2, 0.05), (0.215, 0.16), (0.2, 0.28), (0.17, 0.34), (0.185, 0.37), (0.17, 0.39), (0.15, 0.37), (0.14, 0.33)]
lat('sack', OPEN, SACK, (-0.62, 0.47, TOP + 0.003), 1.0, seg=14, wobble=0.07, uvmode=2)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.15, segments=10, ring_count=5, location=(-0.62, 0.47, TOP + 0.33)); o = bpy.context.object; o.scale = (1, 1, 0.28)
o.data.materials.append(GRAIN); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; O(o)
TIED = [(0.001, 0), (0.17, 0), (0.23, 0.07), (0.245, 0.2), (0.22, 0.34), (0.15, 0.44), (0.06, 0.5), (0.045, 0.53), (0.07, 0.57), (0.085, 0.61), (0.05, 0.635), (0.001, 0.63)]
for (x, y, s) in [(0.86, -0.97, 1.0)]:
    lat('sack', TIED, SACK, (x, y, 0), s, seg=14, wobble=0.08, uvmode=2)
    stick('tie', [(x + 0.055 * s * math.cos(a), y + 0.055 * s * math.sin(a), 0.525 * s) for a in [2 * math.pi * k / 8 for k in range(9)]], 0.013, ROPE, 5)

# ---------------- бюджет + материал бойынша біріктіру ----------------
for o in objs: apply_all(o)
print('TRIS raw', sum(tris(o) for o in objs))
from collections import Counter
cnt = Counter()
for o in objs: cnt[o.name.split('.')[0]] += tris(o)
print('BYNAME', dict(cnt))
from collections import defaultdict
groups = defaultdict(list)
for o in objs: groups[o.data.materials[0].name].append(o)
final = []
for k, g in groups.items():
    j = join_into(g[0], g[1:]) if len(g) > 1 else g[0]; j.name = 'm_' + k; j.data.name = 'm_' + k; final.append(j)
total = sum(tris(o) for o in final)
print('TRIS', total, {o.name: tris(o) for o in final})
bb = [Vector(c) for o in final for c in [o.matrix_world @ Vector(cc) for cc in o.bound_box]]
print('BBOX', [round(min(v[i] for v in bb), 2) for i in range(3)], [round(max(v[i] for v in bb), 2) for i in range(3)])
print('GLB', export_glb('stall', final))

# ---------------- рендер ----------------
sc = bpy.context.scene
co = studio(target=(0, 0, 0.95), dist=6.4, h=1.3, yaw=-0.6, res=(1000, 900))
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Base Contrast'
except Exception as e: print('LOOK', e)
try: sc.eevee.use_raytracing = True
except Exception: pass
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', 'public', 'models', 'cozy', 'person3_hero.glb'))
HERO = [o for o in bpy.data.objects if o not in before]
for o in HERO:
    if o.parent is None: o.location = (-1.75, -1.25, 0); o.rotation_euler = (0, 0, -0.4)
render('stall')
def view(name, yaw, dist, h, tgt):
    tg = Vector(tgt); co.location = (tg.x + math.sin(yaw) * dist, tg.y - math.cos(yaw) * dist, tg.z + h)
    co.rotation_euler = (tg - co.location).to_track_quat('-Z', 'Y').to_euler(); render(name)
for o in HERO: o.hide_render = True
view('stall_goods', -0.25, 2.6, 0.9, (-0.05, -0.05, 0.6))
if '--views' in sys.argv: view('stall_back', 2.5, 6.4, 1.3, (0, 0, 0.95)); view('stall_top', -0.4, 6.0, 4.5, (0, 0, 0.9))
