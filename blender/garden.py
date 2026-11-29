# Қала маңындағы қоныс-бақ телімі (B09: Сауран маңында ~350 қоныс, 0.5–1 га — үй + қоршалған жер: бақ, жүзімдік, бақша).
# Маусым: 1509 ж. наурыз ортасы (Рузбиханның сапары) → жүзім жапырақсыз (діңдер, сырыққа байланған иықтар мен сабақтар),
# қауын жоқ — себуге дайын жыртылған пушталар, екеуінде жас егін өскіндері; жеміс ағаштары (түрі белгісіз → жалпы) —
# жалаңаш бұтақтар, ұштарында сирек ашық-жасыл жас жапырақ пен ақшыл гүл. 12 × 10 м плитка: екі жағында аласа саман дуал
# (кіреберіс саңылауы бар), бір жағында арық (бөлек 'water' меш). Мақта, сексеуіл, терек — ЖОҚ.
# Текстура: Poly Haven CC0 (brown_mud_dry, dirt_floor, clay_plaster), 512 px-ке кішірейтілген. ≤ 15k tris, ≤ 1.5 МБ.
import bpy, bmesh, sys, os, math, random
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from textures import _img, _srgb2lin, hexrgb, _grid, _down
from mathutils import Vector, noise
random.seed(21); reset()
HERE = os.path.dirname(os.path.abspath(__file__)); PH = os.path.join(HERE, '..', 'public', 'tex', 'ph'); TXD = os.path.join(HERE, 'tex_out'); os.makedirs(TXD, exist_ok=True)
W2, D2 = 6.0, 5.0          # плитка: x ∈ [−6, 6], y ∈ [−5, 5]
AX0, AX1 = 4.7, 6.0        # арық жолағы
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def sel(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def ss(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# ---------------- материалдар ----------------
def img(path):
    """1k Poly Haven суретін 512-ге кішірейтіп (tex_out/*_512.jpg) жүктеу — GLB ≤ 1.5 МБ болуы үшін."""
    out = os.path.join(TXD, os.path.basename(path).replace('_1k.jpg', '_512.jpg'))
    if not os.path.exists(out):
        im = bpy.data.images.load(path); im.scale(512, 512); im.filepath_raw = out; im.file_format = 'JPEG'; im.save(); bpy.data.images.remove(im)
    return bpy.data.images.load(out, check_existing=True)
def pbr(name, diff, nor, tint, rough=0.92, scale=0.5, detail=0.6, nstr=0.8):
    """Түс = tint × (текстура жарықтығы / орташа). UV — метрмен (дүниелік проекция), scale = 1/плитка өлшемі."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; N = nt.nodes.new; Lk = nt.links.new
    tc = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, scale); Lk(tc.outputs['UV'], mp.inputs['Vector'])
    t = N('ShaderNodeTexImage'); t.image = img(diff); Lk(mp.outputs['Vector'], t.inputs['Vector'])
    px = np.empty(len(t.image.pixels), np.float32); t.image.pixels.foreach_get(px); mean = float(px.reshape(-1, 4)[:, :3].mean())
    bw = N('ShaderNodeRGBToBW'); Lk(t.outputs['Color'], bw.inputs['Color'])
    ma = N('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; Lk(bw.outputs['Val'], ma.inputs[0]); ma.inputs[1].default_value = detail / mean; ma.inputs[2].default_value = 1 - detail
    mix = N('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1.0; mix.inputs['A'].default_value = hexc(tint)
    cv = N('ShaderNodeCombineColor'); [Lk(ma.outputs[0], cv.inputs[i]) for i in range(3)]; Lk(cv.outputs['Color'], mix.inputs['B']); Lk(mix.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    tn = N('ShaderNodeTexImage'); tn.image = img(nor); tn.image.colorspace_settings.name = 'Non-Color'; Lk(mp.outputs['Vector'], tn.inputs['Vector'])
    nm = N('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr; Lk(tn.outputs['Color'], nm.inputs['Color']); Lk(nm.outputs['Normal'], b.inputs['Normal'])
    m['planar'] = True; return m
def vcmat(name, rough=0.75, sheen=0.4):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    return m
GROUND = pbr('ground', os.path.join(PH, 'brown_mud_dry_diff_1k.jpg'), os.path.join(PH, 'brown_mud_dry_nor_gl_1k.jpg'), '#d4b088', 0.96, 0.45, 0.6, 0.6)
SOIL = pbr('soil_tilled', os.path.join(PH, 'dirt_floor_diff_1k.jpg'), os.path.join(PH, 'dirt_floor_nor_gl_1k.jpg'), '#8f6844', 0.97, 0.6, 0.7, 1.0)
ADOBE = pbr('adobe', os.path.join(PH, 'clay_plaster_diff_1k.jpg'), os.path.join(PH, 'clay_plaster_nor_gl_1k.jpg'), '#dcb582', 0.95, 0.4, 0.6, 1.3)
WOLD = mat('wood_old', '#8a6a4a', 0.75); BARK = mat('bark', '#7a5236', 0.9)
LEAF = vcmat('leaf'); ROPE = mat('rope', '#9a7a4e', 0.9)
WATER = mat('water', '#4f8a98', 0.06, coat=0.0)
bw_ = WATER.node_tree.nodes['Principled BSDF']; bw_.inputs['Alpha'].default_value = 0.78
try: WATER.surface_render_method = 'BLENDED'
except Exception: WATER.blend_method = 'BLEND'
LEAFC = [Vector(hexc(h)[:3]) for h in ('#5d9636', '#447a2a', '#76aa42')]

objs = []
def O(o): objs.append(o); return o
def setvc(o, fn):
    me = o.data; ca = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices: ca.data[v.index].color = (*fn(v.co, v.normal), 1)

# ---------------- жіңішке бөрене / сабақ ----------------
def stick(name, pts, r, m, n=6, rtaper=1.0):
    pts = [Vector(p) for p in pts]; bm = bmesh.new(); rings = []
    def ring(c, t, rr):
        ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0)); u = t.cross(ref).normalized(); v = t.cross(u).normalized()
        return [bm.verts.new(c + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * rr) for k in range(n)]
    tans = [(pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]).normalized() for i in range(len(pts))]
    for i, p in enumerate(pts): rings.append(ring(p, tans[i], r * (1 + (rtaper - 1) * i / (len(pts) - 1))))
    for A, B in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    c0 = bm.verts.new(pts[0] - tans[0] * r * 0.5); c1 = bm.verts.new(pts[-1] + tans[-1] * r * 0.5 * rtaper)
    for k in range(n): bm.faces.new((rings[0][(k + 1) % n], rings[0][k], c0)); bm.faces.new((rings[-1][k], rings[-1][(k + 1) % n], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return O(o)
def blobs(name, spheres, voxel, disp, budget, m, smooth=2, noise_scale=0.35, sub=3, post=2):
    """Бірнеше сфераны бір тегіс денеге біріктіру (жапырақ бұлты, жүзім шоғы)."""
    parts = []
    for c, r, sc in spheres:
        bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=sub, location=c); o = bpy.context.object; o.scale = sc; apply_all(o); parts.append(o)
    o = join_into(parts[0], parts[1:]) if len(parts) > 1 else parts[0]; o.name = name; sel(o); bpy.ops.object.transform_apply(scale=True)
    rm = o.modifiers.new('r', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = voxel; apply_all(o)
    if disp:
        tx = bpy.data.textures.get('leafnoise') or bpy.data.textures.new('leafnoise', 'CLOUDS'); tx.noise_scale = noise_scale
        d = o.modifiers.new('d', 'DISPLACE'); d.texture = tx; d.strength = disp; d.texture_coords = 'GLOBAL'; apply_all(o)
    if smooth: s_ = o.modifiers.new('s', 'SMOOTH'); s_.iterations = smooth; s_.factor = 0.5; apply_all(o)
    if tris(o) > budget:
        dm = o.modifiers.new('dec', 'DECIMATE'); dm.ratio = budget / tris(o); apply_all(o)
        s2 = o.modifiers.new('s2', 'SMOOTH'); s2.iterations = post; s2.factor = 0.5; apply_all(o)
    o.data.materials.clear(); o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o

# ---------------- жер (негізгі бөлік + арық жолағы) ----------------
def gz(x, y):  # жұмсақ толқын; плитка шеттерінде және арық жиегінде 0
    w = math.sin(math.pi * (x + W2) / (AX0 + W2)) * math.sin(math.pi * (y + D2) / (2 * D2))
    return 0.035 * w * (math.sin(x * 0.9 + 1.0) * math.cos(y * 1.1) + 0.5 * math.sin(x * 2.3 + y * 1.7))
def mound(x0, x1, y, w, h, nl=10, nw=6):
    """Жұмсақ атыз: көлденең қимасы cos², ұштары тегіс сүйірленеді; шеттері жерге батады."""
    bm = bmesh.new(); g = []
    for i in range(nl + 1):
        u = i / nl; x = x0 + (x1 - x0) * u; tp = ss(0, 0.12, u) * ss(1, 0.88, u); row = []
        for j in range(nw + 1):
            vv = j / nw - 0.5; z = h * math.cos(vv * math.pi) ** 2 * (0.35 + 0.65 * tp) - 0.025
            row.append(bm.verts.new((x, y + vv * w * (0.75 + 0.25 * tp), z + gz(x, y))))
        g.append(row)
    for i in range(nl):
        for j in range(nw): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    me = bpy.data.meshes.new('ridge'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('ridge', me); bpy.context.collection.objects.link(o)
    if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
    o.data.materials.append(SOIL); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return O(o)
NX, NY = 24, 20
bm = bmesh.new(); g = [[bm.verts.new((-W2 + (AX0 + W2) * i / NX, -D2 + 2 * D2 * j / NY, 0)) for j in range(NY + 1)] for i in range(NX + 1)]
for row in g:
    for v in row: v.co.z = gz(v.co.x, v.co.y)
for i in range(NX):
    for j in range(NY): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
me = bpy.data.meshes.new('ground'); bm.to_mesh(me); bm.free(); gnd = bpy.data.objects.new('ground', me); bpy.context.collection.objects.link(gnd)
gnd.data.materials.append(GROUND); [setattr(p, 'use_smooth', True) for p in gnd.data.polygons]; O(gnd)
# арық: көлденең профиль (x ығысуы, z) — жағалау үйінділері + U-тәрізді арна
APROF = [(0, 0), (0.1, 0.045), (0.22, 0.07), (0.31, 0.03), (0.37, -0.1), (0.44, -0.2), (0.6, -0.22), (0.76, -0.2), (0.83, -0.1), (0.89, 0.03), (0.98, 0.07), (1.12, 0.04), (1.3, 0)]
AY = 24; bm = bmesh.new(); g = [[bm.verts.new((AX0 + px, -D2 + 2 * D2 * j / AY, pz + (0.012 * math.sin(j * 1.9 + k) if 0 < k < len(APROF) - 1 and 0 < j < AY else 0))) for j in range(AY + 1)] for k, (px, pz) in enumerate(APROF)]
for i in range(len(APROF) - 1):
    for j in range(AY): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
me = bpy.data.meshes.new('aryk'); bm.to_mesh(me); bm.free(); ark = bpy.data.objects.new('aryk', me); bpy.context.collection.objects.link(ark)
ark.data.materials.append(GROUND); [setattr(p, 'use_smooth', True) for p in ark.data.polygons]; O(ark)
WZ = -0.115
bpy.ops.mesh.primitive_grid_add(x_subdivisions=1, y_subdivisions=8, size=1); water = bpy.context.object; water.name = 'water'
water.scale = (0.47, 2 * D2, 1); water.location = (AX0 + 0.6, 0, WZ); apply_all(water); sel(water); bpy.ops.object.transform_apply(location=True, scale=True)
water.data.materials.append(WATER); water.data.name = 'water'

# ---------------- саман дуал (екі жақта, кіреберіс саңылауы) ----------------
WH, WT = 0.95, 0.42
GAP = (0.9, 2.3)
segs = [((-W2, D2 - WT / 2), (GAP[0], D2 - WT / 2)), ((GAP[1], D2 - WT / 2), (AX0 - 0.15, D2 - WT / 2)), ((-W2 + WT / 2, -D2), (-W2 + WT / 2, D2))]
parts = []
for (x0, y0), (x1, y1) in segs:
    L = math.hypot(x1 - x0, y1 - y0); bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object
    o.scale = (L, WT, WH); bpy.ops.object.transform_apply(scale=True)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = 0.14; bv.segments = 3; apply_all(o)
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts:
        k = (v.co.z + WH / 2) / WH; v.co.y *= 1 - 0.2 * k
        if k > 0.9: v.co.z += 0.04 * math.sin(v.co.x * 1.3 + x0)
    bm.to_mesh(o.data); bm.free()
    o.location = ((x0 + x1) / 2, (y0 + y1) / 2, WH / 2 - 0.05); o.rotation_euler = (0, 0, math.atan2(y1 - y0, x1 - x0))
    sel(o); bpy.ops.object.transform_apply(location=True, rotation=True); parts.append(o)
wall = join_into(parts[0], parts[1:]); wall.name = 'duval'
rm = wall.modifiers.new('r', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.06; apply_all(wall)
for nsc, st in ((1.4, 0.09), (0.3, 0.025)):
    tx = bpy.data.textures.new('adobe%.1f' % nsc, 'CLOUDS'); tx.noise_scale = nsc
    d = wall.modifiers.new('d', 'DISPLACE'); d.texture = tx; d.strength = st; d.texture_coords = 'GLOBAL'; apply_all(wall)
s_ = wall.modifiers.new('s', 'SMOOTH'); s_.iterations = 3; s_.factor = 0.5; apply_all(wall)
bm = bmesh.new(); bm.from_mesh(wall.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.04], context='VERTS'); bm.to_mesh(wall.data); bm.free()
dm = wall.modifiers.new('dec', 'DECIMATE'); dm.ratio = 1700 / tris(wall); apply_all(wall)
wall.data.materials.clear(); wall.data.materials.append(ADOBE); [setattr(p, 'use_smooth', True) for p in wall.data.polygons]; O(wall)

# ---------------- жүзімдік: 3 қатар сөре, наурыз — жапырақсыз ----------------
VX0, VX1 = -5.0, 0.4; ROWS = [1.3, 2.55, 3.8]
for yr in ROWS:
    mound(VX0 - 0.55, VX1 + 0.55, yr, 0.75, 0.11)   # атыз (жал) — қатар бойымен жыртылған топырақ
    for x in (VX0, (VX0 + VX1) / 2, VX1):
        jx, jy = random.uniform(-0.03, 0.03), random.uniform(-0.03, 0.03)
        stick('post', [(x, yr, -0.05), (x + jx * 0.5, yr + jy * 0.5, 0.8), (x + jx, yr + jy, 1.62)], 0.05, WOLD, 6, 0.85)
    for zr in (0.95, 1.5):
        stick('rail', [(VX0 - 0.12, yr, zr), ((VX0 + VX1) / 2, yr + random.uniform(-0.02, 0.02), zr - 0.03), (VX1 + 0.12, yr, zr)], 0.026, WOLD, 5)
    # ағаш діңдері → төменгі сырыққа байланған екі иық (кордон) → жоғары қарай қысқа сабақтар (бұтаудан кейінгі түрі)
    for k in range(4):
        x = VX0 + 0.68 + k * (VX1 - VX0 - 1.36) / 3 + random.uniform(-0.08, 0.08); ph = random.uniform(0, 6.28)
        stick('vine', [(x + 0.03 * math.sin(ph + t * 4), yr + 0.03 * math.cos(ph + t * 3), -0.02 + t * 0.9) for t in (0, 0.25, 0.5, 0.75, 1.0)], 0.05, BARK, 6, 0.65)
        for sd in (-1, 1):
            L = random.uniform(0.5, 0.62); arm = [(x, yr, 0.9)] + [(x + sd * L * t, yr + 0.035 * math.sin(t * 5 + ph), 0.985 + 0.02 * math.sin(t * 7 + ph)) for t in (0.3, 0.65, 1.0)]
            stick('vine', arm, 0.03, BARK, 5, 0.6)
            for t in (0.35, 0.75):
                bx, by, bz = x + sd * L * t, yr, 1.0; h = random.uniform(0.25, 0.5); lean = random.uniform(-0.08, 0.08)
                stick('cane', [(bx, by, bz - 0.01), (bx + lean * 0.5, by + random.uniform(-0.04, 0.04), bz + h * 0.5), (bx + lean, by + random.uniform(-0.05, 0.05), bz + h)], 0.014, BARK, 4, 0.6)
        stick('band', [(x + 0.04 * math.cos(a_), yr + 0.04 * math.sin(a_), 0.97) for a_ in [2 * math.pi * j / 5 for j in range(6)]], 0.009, ROPE, 3)  # байлау

# ---------------- жеміс ағаштары: жалаңаш бұтақтар + сирек жас жапырақ / ақшыл гүл ----------------
NEWLEAF = Vector(hexc('#a6cc66')[:3]); BLOSSOM = Vector(hexc('#f0c6d0')[:3])
def fruit_tree(cx, cy, s, seed):
    rnd = random.Random(seed); C = Vector((cx, cy, 0))
    stick('trunk', [(cx, cy, -0.05), (cx + 0.08 * s, cy + 0.03 * s, 0.6 * s), (cx - 0.05 * s, cy + 0.05 * s, 1.15 * s), (cx + 0.03 * s, cy, 1.6 * s)], 0.16 * s, BARK, 8, 0.55)
    stick('flare', [(cx, cy, -0.05), (cx, cy, 0.3 * s)], 0.25 * s, BARK, 8, 0.7)
    puffs = []
    for k in range(5):
        a = k * 2 * math.pi / 5 + rnd.uniform(-0.35, 0.35); L = rnd.uniform(1.0, 1.3) * s; z0 = rnd.uniform(1.2, 1.55) * s
        base = C + Vector((0, 0, z0)); d = Vector((math.cos(a), math.sin(a), 0))
        mid = base + d * L * 0.5 + Vector((0, 0, L * 0.45)); tip = base + d * L + Vector((0, 0, L * 0.8))
        stick('branch', [base, mid, tip], 0.07 * s, BARK, 6, 0.4)
        for t_, sgn in ((0.45, 1), (0.7, -1), (0.9, 1)):
            p0 = base.lerp(tip, t_); a2 = a + sgn * rnd.uniform(0.5, 0.9); L2 = rnd.uniform(0.4, 0.6) * s
            p2 = p0 + Vector((math.cos(a2) * L2, math.sin(a2) * L2, L2 * 0.7))
            stick('twig', [p0, p0.lerp(p2, 0.5) + Vector((0, 0, 0.04)), p2], 0.028 * s, BARK, 4, 0.5)
            puffs.append(p2)
        puffs.append(tip)
    # бұтақ ұштарында сирек ұсақ жас жапырақ (ашық жасыл) пен ақшыл-қызғылт гүл түйіршіктері
    for tp in puffs:
        for j in range(3):
            q = Vector(tp) + Vector((rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), rnd.uniform(-0.06, 0.1))) * s; bl = rnd.random() < 0.4
            bpy.ops.mesh.primitive_uv_sphere_add(radius=(0.06 if bl else 0.075) * s, segments=6, ring_count=4, location=q, rotation=(rnd.uniform(0, 3), rnd.uniform(0, 3), 0))
            o = bpy.context.object; o.scale = (1, 1, 0.75) if bl else (1.3, 0.8, 0.55); o.data.materials.append(LEAF); [setattr(p_, 'use_smooth', True) for p_ in o.data.polygons]
            apply_all(o); setvc(o, lambda p_, n_, c=(BLOSSOM if bl else NEWLEAF): c * (0.88 + 0.15 * ss(-0.3, 0.6, n_.z))); O(o)
fruit_tree(3.05, 2.1, 1.0, 1); fruit_tree(2.55, -2.5, 0.9, 2)

# ---------------- себуге дайын жыртылған пушталар + екі пуштада жас егін өскіндері ----------------
MX0, MX1 = -5.0, -0.7; BEDS = [-4.2, -3.5, -2.8, -2.1, -1.4]; BW, BH = 0.56, 0.13
for yr in BEDS: mound(MX0, MX1, yr, BW, BH)
def bed_h(x, yc):
    u = (x - MX0) / (MX1 - MX0); tp = ss(0, 0.12, u) * ss(1, 0.88, u); return BH * (0.35 + 0.65 * tp) - 0.025 + gz(x, yc)
bm = bmesh.new(); shoots = []
for yc in BEDS[-2:]:
    for off in (-0.09, 0.09):
        x = MX0 + 0.3
        while x < MX1 - 0.3:
            y = yc + off + random.uniform(-0.015, 0.015); z = bed_h(x, yc) * math.cos(off / BW * math.pi) ** 2 - 0.012
            for j in range(3):
                a = j * math.pi / 3 + random.uniform(-0.3, 0.3); h = random.uniform(0.06, 0.11); lean = random.uniform(-0.03, 0.03)
                v1 = bm.verts.new((x + 0.012 * math.cos(a), y + 0.012 * math.sin(a), z)); v2 = bm.verts.new((x - 0.012 * math.cos(a), y - 0.012 * math.sin(a), z))
                v3 = bm.verts.new((x + lean * math.cos(a + 1.57), y + lean * math.sin(a + 1.57), z + h)); bm.faces.new((v1, v2, v3))
            x += random.uniform(0.13, 0.19)
me = bpy.data.meshes.new('shoots'); bm.to_mesh(me); bm.free(); sh = bpy.data.objects.new('shoots', me); bpy.context.collection.objects.link(sh)
sh.data.materials.append(LEAF); [setattr(p, 'use_smooth', False) for p in sh.data.polygons]
setvc(sh, lambda p, n: Vector(hexc('#7fb83e')[:3]) * (0.7 + 0.4 * ss(0.05, 0.2, p.z))); O(sh)

# ---------------- UV (жазықтық проекция, метрмен) + материал бойынша біріктіру ----------------
def planar_uv(o):
    me = o.data
    if not me.uv_layers: me.uv_layers.new(name='UVMap')
    uv = me.uv_layers.active
    for poly in me.polygons:
        n = poly.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in poly.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (c.x, c.y) if ax == 2 else ((c.x, c.z) if ax == 1 else (c.y, c.z))
for o in objs: apply_all(o)
from collections import Counter, defaultdict
cnt = Counter()
for o in objs: cnt[o.name.split('.')[0]] += tris(o)
print('BYNAME', dict(cnt))
groups = defaultdict(list)
for o in objs: groups[o.data.materials[0].name].append(o)
final = []
for k, gr in groups.items():
    j = join_into(gr[0], gr[1:]) if len(gr) > 1 else gr[0]; j.name = 'm_' + k; j.data.name = 'm_' + k
    if j.data.materials[0].get('planar'): planar_uv(j)
    final.append(j)
final.append(water)
print('TRIS', sum(tris(o) for o in final), {o.name: tris(o) for o in final})
print('GLB', export_glb('garden', final))

# ---------------- жарық + рендер (courtyard.py сияқты: жылы күн + салқын толтырушы) ----------------
sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
for k, v in (('use_raytracing', True), ('taa_render_samples', 64), ('use_shadows', True)):
    try: setattr(sc.eevee, k, v)
    except Exception as e: print('EEVEE', k, e)
wd = bpy.data.worlds.new('sky'); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; bgn = nt.nodes['Background']
tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.5; ramp.color_ramp.elements[0].color = hexc('#f6dcb4'); ramp.color_ramp.elements[1].color = hexc('#9cc3e8'); ramp.color_ramp.elements[1].position = 0.75
nt.links.new(sep.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bgn.inputs['Color']); bgn.inputs[1].default_value = 0.85
L = bpy.data.lights.new('sun', 'SUN'); L.energy = 4.6; L.color = (1.0, 0.8, 0.58); L.angle = math.radians(5.5)
lo = bpy.data.objects.new('sun', L); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(55), 0, math.radians(-40))
F = bpy.data.lights.new('fill', 'AREA'); F.energy = 1400; F.size = 16; F.color = (0.72, 0.83, 1.0)
fo = bpy.data.objects.new('fill', F); sc.collection.objects.link(fo); fo.location = (10, -12, 12); fo.rotation_euler = (Vector((0, 0, 0)) - fo.location).to_track_quat('-Z', 'Y').to_euler()
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception as e: print('LOOK', e)
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.3)); bd = bpy.context.object; bd.data.materials.append(mat('backdrop', '#d9c09a', 0.95))
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', 'public', 'models', 'cozy', 'person3_hero.glb'))
for o in bpy.data.objects:
    if o not in before and o.parent is None: o.location = (-0.3, -0.3, 0); o.rotation_euler = (0, 0, 0.5)
cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
def shot(name, loc, tgt, lens=30):
    cam.lens = lens; co.location = loc; co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); render(name)
shot('garden', (9.5, -12.5, 8.5), (-0.4, 0.2, 0.4), 30)
shot('garden_close', (2.2, -6.8, 2.2), (-2.0, 0.2, 0.8), 28)
if '--views' in sys.argv:
    shot('garden_top', (0.01, -0.01, 22), (0, 0, 0), 35); shot('garden_aryk', (6.8, -6.5, 1.6), (4.8, 1.0, 0.2), 30)
