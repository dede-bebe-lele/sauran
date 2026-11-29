# Кархана XVI в. — зал № 25 «ханаки/раннего медресе» (раскоп 3, объект 3, центральная площадь Саурана) + угол айвана перед ним.
# Источник: Смагулов 2016 (S16), с. 102–106, рис. 6, 8, 10, 11; Ержигитова 2007/2008 (R07k, R08k). Подробно: sources/KARKHANA_NOTES.md.
#   РАСКОП: восьмигранный купольный зал «квадрат 6,15 × 6,15 м со срезанными углами», грани 2,5 м, срезы 2,45 м;
#           стены С 1,1 / В 1,2 / Ю 1,05 / З 1,2 м (жжёный кирпич, штукатурка); вход в ЮВ углу, арка 2,45 м от пола;
#           печь‑камин в ЮЗ угловой нише; 9 очагов круглых и прямоугольных вдоль входа, Ю и З стен (зола, угли, шлак);
#           тигли Ø6–7 см, h ≈ 15 см; глиняный лоток 18 × 30 × 3,5 см (пом. 25); айван: пол 3,3 м из квадратного
#           жжёного кирпича + подпорная стенка 1,1 м, 6 рядов кладки = 42–45 см над двором; на айване — круглые ямы плавильных печей.
#   ГИПОТЕЗА: высота стен 4,2 м, купол с окном‑дымником, ниши в СЗ/СВ срезах (на плане видны угловые ниши, функция — наша),
#           крыша айвана — плоская: балки + камыш + глина на деревянных столбах (R08k: «на ней, вероятно, стояли колонны»;
#           перекрытие айвана в тексте не описано — выбрана самая скромная конструкция), глиняные купола над тремя очагами,
#           меха, наковальня, медная посуда, рама со шкурами, рога.
# Оси: +Y = «север» по тексту S16 (оси здания; на местности здание повёрнуто ≈ 40°, зал стоит в С углу комплекса).
# Начало координат: центр зала, z = 0 — уровень двора (снаружи). Пол зала и айвана: z = 0,42.
# Купол — отдельный меш m_dome, крыша айвана — m_roof: игра может их прятать, когда герой входит внутрь.
import bpy, bmesh, sys, os, math, random
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from textures import _img, _srgb2lin, hexrgb, _grid
from mathutils import Vector
random.seed(25); reset()
HERE = os.path.dirname(os.path.abspath(__file__)); PH = os.path.join(HERE, '..', 'public', 'tex', 'ph'); TXD = os.path.join(HERE, 'tex_out'); os.makedirs(TXD, exist_ok=True)
R2 = math.sqrt(2)
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def sel(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))

# ======================= размеры (S16, с. 103–104) =======================
A = 2.98; C = 1.732; SS = A - C          # полуширина зала по граням; катет среза (срез 2,45 м = C·√2); полугрань 1,25 (грань 2,5 м)
XW, XE, YS, YN = -A - 1.2, A + 1.2, -A - 1.05, A + 1.1   # толщина стен: З 1,2, В 1,2, Ю 1,05, С 1,1
H = 4.2; F = 0.42                         # высота стен (гипотеза); пол зала/айвана над двором (6 рядов = 42–45 см)
CH = 4.55                                 # срез наружного ЮВ угла (входная ниша, гипотеза): проход 1,56 м
DOOR_W, ARCH = 1.2, 2.45                  # ширина входа (гипотеза), высота арки от пола (раскоп)
AIV, RW = 3.3, 1.1                        # пол айвана, подпорная стенка
XR = XE + AIV + RW; YB = YS - AIV - RW    # внешние края айвана (Г‑образный угол вокруг ЮВ угла зала)
YEN, XSW = -0.8, 0.2                      # где обрезаем айван в ассете
d_se = Vector((1, -1, 0)) / R2; d_sw = Vector((-1, -1, 0)) / R2; d_nw = Vector((-1, 1, 0)) / R2; d_ne = Vector((1, 1, 0)) / R2
CUT = (A + SS) / R2                       # расстояние от центра до срезанной грани (2,99 м)

# ======================= материалы =======================
def img(path): return bpy.data.images.load(path, check_existing=True)
def pbr(name, diff, nor, tint, rough=0.9, scale=1.0, detail=0.6, nstr=0.8):
    """как в courtyard.py: tint × яркость текстуры × Wear (vertex color)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; N = nt.nodes.new; Lk = nt.links.new
    tc = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, scale); Lk(tc.outputs['UV'], mp.inputs['Vector'])
    t = N('ShaderNodeTexImage'); t.image = img(diff); Lk(mp.outputs['Vector'], t.inputs['Vector'])
    px = np.empty(len(t.image.pixels), np.float32); t.image.pixels.foreach_get(px); mean = float(px.reshape(-1, 4)[:, :3].mean())
    bw = N('ShaderNodeRGBToBW'); Lk(t.outputs['Color'], bw.inputs['Color'])
    ma = N('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; Lk(bw.outputs['Val'], ma.inputs[0]); ma.inputs[1].default_value = detail / mean; ma.inputs[2].default_value = 1 - detail
    mix = N('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1.0; mix.inputs['A'].default_value = hexc(tint)
    cv = N('ShaderNodeCombineColor'); [Lk(ma.outputs[0], cv.inputs[i]) for i in range(3)]; Lk(cv.outputs['Color'], mix.inputs['B'])
    vc = N('ShaderNodeVertexColor'); vc.layer_name = 'Wear'
    mul = N('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
    Lk(mix.outputs['Result'], mul.inputs['A']); Lk(vc.outputs['Color'], mul.inputs['B']); Lk(mul.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough   # постоянная шероховатость: экспортёр не печёт лишнюю PNG‑карту
    tn = N('ShaderNodeTexImage'); tn.image = img(nor); tn.image.colorspace_settings.name = 'Non-Color'; Lk(mp.outputs['Vector'], tn.inputs['Vector'])
    nm = N('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr; Lk(tn.outputs['Color'], nm.inputs['Color']); Lk(nm.outputs['Normal'], b.inputs['Normal'])
    m['pbr'] = 1; return m
def brick_texture(path, W=512, n=4, base='#bba893'):
    """Квадратный жжёный кирпич (≈26 см): 4 × 4 кирпича на 1,04 м, светлые глиняные швы, тон каждого кирпича свой."""
    rng = np.random.default_rng(3); X, Y = _grid(W, W, 1)
    bx = np.floor(X * n).astype(int) % n; by = np.floor(Y * n).astype(int) % n
    tone = rng.uniform(0.96, 1.03, (n, n))[by, bx]; warm = rng.uniform(-0.02, 0.02, (n, n))[by, bx]
    fx = (X * n) % 1.0; fy = (Y * n) % 1.0; j = 0.028
    k = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy))
    c = hexrgb(base)[None, None, :] * (tone + rng.normal(0, 0.03, X.shape))[..., None]
    c[..., 0] += warm; c[..., 2] -= warm * 0.6
    c *= (0.92 + 0.08 * np.clip((k - j) / 0.1, 0, 1))[..., None]
    c = np.where((k < j)[..., None], hexrgb('#d9c4a0')[None, None, :] * 0.92, c)
    col = np.ones((W, W, 4), np.float32); col[..., :3] = _srgb2lin(np.clip(c, 0, 1)); return _img(os.path.basename(path), col, path)
def texmat(name, im, rough=0.9):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.links.new(t.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    return m
def phtex(n):   # Poly Haven 1k → берём уменьшенные 512 из tex_out (лёгкий GLB), иначе оригинал
    p5 = os.path.join(TXD, n + '_512.jpg'); return p5 if os.path.exists(p5) else os.path.join(PH, n + '_1k.jpg')
CP = (phtex('clay_plaster_diff'), phtex('clay_plaster_nor_gl'))
MUD = (phtex('brown_mud_dry_diff'), phtex('brown_mud_dry_nor_gl'))
DIRT = (phtex('dirt_floor_diff'), phtex('dirt_floor_nor_gl'))
PLASTER = pbr('plaster', *CP, '#ecc996', 0.92, 0.4, 0.55, 1.2)
DOME = pbr('dome', *CP, '#efcd9c', 0.94, 0.4, 0.5, 1.0)
ROOF = pbr('roof', *CP, '#dcbb8a', 0.96, 0.35, 0.5, 1.0)
FLOOR = pbr('floor', *DIRT, '#b59a7b', 0.96, 0.5, 0.6, 0.6)      # утоптанный пол с золой (верхний пол СГ2)
GROUND = pbr('ground', *MUD, '#cdb28f', 0.97, 0.45, 0.6, 0.5)     # двор: «золистый грунт» 1,0–1,2 м (S16, с. 103)
BRICK = texmat('brick', brick_texture(os.path.join(TXD, 'karkhana_brick.png'), W=256), 0.88)
WOOD = mat('wood', '#9a6a3e', 0.65); WDARK = mat('wood_dark', '#6e4628', 0.6)
CLAY = mat('clay', '#a97a57', 0.85); CRUC = mat('crucible', '#cf6a3c', 0.7)   # тигли: оранжевая прокалённая глина (рис. 11: 3)
SOOT = mat('soot', '#2b2420', 0.95); ASH = mat('ash', '#665f57', 0.95)
EMBER = mat('ember', '#ff8a3a', 0.6, emit='#ff5a14', emit_s=5.0)              # игра может менять Emission
SLAG = mat('slag', '#464a3e', 0.8, metal=0.05)                     # зелёно‑серый «ноздреватый» шлак
CHAR = mat('charcoal', '#1d1b19', 0.8); STONE = mat('stone', '#6f665a', 0.85); IRON = mat('iron', '#3a3532', 0.45, metal=0.6)
COPPER = mat('copper', '#c4703e', 0.3, metal=0.9)
LEATHER = mat('leather', '#7a4a2a', 0.7, sheen=0.3); HIDE = mat('hide', '#dcb88c', 0.75, sheen=0.2, sss=0.15); HORN = mat('horn', '#8a6e4c', 0.45, coat=0.3)
ROPE = mat('rope', '#7a5a32', 0.9)

objs = []
def O(o): objs.append(o); return o

# ======================= геометрические помощники =======================
def prism(name, pts, z0, z1, m=None):
    bm = bmesh.new(); vb = [bm.verts.new((x, y, z0)) for x, y in pts]; vt = [bm.verts.new((x, y, z1)) for x, y in pts]; n = len(pts)
    bm.faces.new(vb[::-1]); bm.faces.new(vt)
    for i in range(n): bm.faces.new((vb[i], vb[(i + 1) % n], vt[(i + 1) % n], vt[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if m: o.data.materials.append(m)
    return o
def boxuv(o, size=1.0, vsize=None):
    """UV по миру: сверху (x, y), с боков (горизонталь, z). vsize — отдельный масштаб по высоте (кирпичные ряды)."""
    me = o.data
    uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap')
    vs = vsize or size
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            c = o.matrix_world @ me.vertices[me.loops[li].vertex_index].co
            uvl.data[li].uv = (c.x / size, c.y / size) if ax == 2 else ((c.y / size, c.z / vs) if ax == 0 else (c.x / size, c.z / vs))
def set_wear(o, fn):
    me = o.data; ca = me.color_attributes.new('Wear', 'FLOAT_COLOR', 'CORNER')
    cache = {}
    for p in me.polygons:
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index
            if vi not in cache: cache[vi] = fn(o.matrix_world @ me.vertices[vi].co)
            ca.data[li].color = (*cache[vi], 1)
    me.color_attributes.active_color = ca
N1 = bpy.data.textures.new('adobe_big', 'CLOUDS'); N1.noise_scale = 1.6
N2 = bpy.data.textures.new('adobe_small', 'CLOUDS'); N2.noise_scale = 0.35
def adobe(o, s1=0.09, s2=0.025, voxel=0.085):
    r = o.modifiers.new('rem', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; apply_all(o)
    for tex, s in ((N1, s1), (N2, s2)):
        dsp = o.modifiers.new('dsp', 'DISPLACE'); dsp.texture = tex; dsp.strength = s; dsp.mid_level = 0.5; dsp.texture_coords = 'GLOBAL'; apply_all(o)
    sm = o.modifiers.new('sm', 'SMOOTH'); sm.iterations = 3; sm.factor = 0.5; apply_all(o)
    for p in o.data.polygons: p.use_smooth = True
    return o
def decimate(o, cap):
    if tris(o) > cap: dm = o.modifiers.new('dec', 'DECIMATE'); dm.ratio = cap / tris(o); apply_all(o)
def stick(name, pts, r, m, n=8, rtaper=1.0):
    """Тонкое «бревно» по точкам (из stall.py): мало полигонов, скруглённые концы."""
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
    for A_, B_ in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((A_[k], A_[(k + 1) % n], B_[(k + 1) % n], B_[k]))
    c0 = bm.verts.new(pts[0] - t0 * r * 0.85); c1 = bm.verts.new(pts[-1] + t1 * r * 0.85 * rtaper)
    for k in range(n):
        bm.faces.new((rings[0][(k + 1) % n], rings[0][k], c0)); bm.faces.new((rings[-1][k], rings[-1][(k + 1) % n], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return O(o)
def lat(name, prof, m, loc, s=1.0, seg=12, wobble=0.0, rot=0.0):
    o = lathe(name, prof, m, seg=seg, loc=(0, 0, 0), subd=0)
    if wobble:
        ph = random.uniform(0, 6.28)
        for v in o.data.vertices:
            a = math.atan2(v.co.y, v.co.x); k = 1 + wobble * (math.sin(3 * a + ph) * 0.6 + math.sin(5 * a + ph * 2) * 0.4); v.co.x *= k; v.co.y *= k
    o.scale = (s, s, s); o.location = loc; o.rotation_euler = (0, 0, rot); sel(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return O(o)
def lump(name, loc, r, h, m, sub=2, rough=0.22, seed=0, flat=True, rot=0.0, hf=0.0):
    """Куча/ком: икосфера с шумом; низ срезан на уровень loc.z."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=(0, 0, 0)); o = bpy.context.object; o.name = name
    rg = random.Random(seed); ph = [rg.uniform(0, 6.28) for _ in range(4)]
    for v in o.data.vertices:
        x, y, z = v.co; k = 1 + rough * (0.6 * math.sin(3.1 * x + ph[0]) * math.sin(2.7 * y + ph[1]) + 0.4 * math.sin(4.3 * z + ph[2] + 2 * x)) + hf * math.sin(9.3 * x + ph[3]) * math.sin(8.1 * y + ph[0]) * math.sin(7.7 * z + ph[1])
        if flat: z = max(z, -0.15) + 0.15; z /= 1.15
        v.co = (x * r * k, y * r * k, z * h * k)
    o.location = loc; o.rotation_euler = (0, 0, rot); sel(o); bpy.ops.object.transform_apply(location=True, rotation=True)
    o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return O(o)
def box(name, loc, size, m, bevel=0.01, rot=0.0, segs=1):
    o = rbox(name, loc, size, m, bevel, rot=(0, 0, rot), segs=segs); apply_all(o); return O(o)
def sheet(name, nx, ny, fn, m, thick=0.0):
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); g = [[bm.verts.new(fn(i / nx, j / ny)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
            for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): lp[uvl].uv = (a / nx, b / ny)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if thick: s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = thick; s_.offset = 0; apply_all(o)
    o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return O(o)
def cutter_box(center, d, length, width, z0, z1, arch_r=None):
    """Вырез вдоль направления d: прямоугольник + полуцилиндр арки сверху."""
    ang = math.atan2(d.y, d.x)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(center.x, center.y, (z0 + z1) / 2), rotation=(0, 0, ang)); c = bpy.context.object; c.scale = (length, width, z1 - z0)
    parts = [c]
    if arch_r:
        bpy.ops.mesh.primitive_cylinder_add(radius=arch_r, depth=length, vertices=28, location=(center.x, center.y, z1), rotation=(0, math.pi / 2, ang)); parts.append(bpy.context.object)
    for p in parts: sel(p); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return join_into(parts[0], parts[1:]) if len(parts) > 1 else parts[0]

# ======================= стены зала № 25 =======================
OCT = [(SS, -A), (A, -SS), (A, SS), (SS, A), (-SS, A), (-A, SS), (-A, -SS), (-SS, -A)]
OUT = [(XW, YS), (YS + CH * R2, YS), (XE, XE - CH * R2), (XE, YN), (XW, YN)]
hall = prism('walls', OUT, 0.0, H, PLASTER)
cutters = [prism('c_oct', OCT, -1.0, H + 1.0)]
cutters.append(cutter_box(d_se * (CUT + CH) / 2, d_se, CH - CUT + 1.2, DOOR_W, -1.0, F + ARCH - DOOR_W / 2, DOOR_W / 2))   # вход (арка 2,45 м)
FP_D = 0.85; cutters.append(cutter_box(d_sw * (CUT + FP_D / 2 - 0.3), d_sw, FP_D + 0.6, 1.5, F + 0.12, F + 1.45, 0.75))   # ниша печи‑камина (ЮЗ)
bpy.ops.mesh.primitive_cylinder_add(radius=0.2, depth=4, vertices=12, location=tuple(d_sw * (CUT + FP_D - 0.25) + Vector((0, 0, H)))); cutters.append(bpy.context.object)  # дымоход (гипотеза)
for dn in (d_nw, d_ne): cutters.append(cutter_box(dn * (CUT + 0.05), dn, 0.8, 1.1, F + 0.55, F + 1.55, 0.55))   # угловые ниши (гипотеза по рис. 6)
print('WALLS pre', tris(hall))
for i, c in enumerate(cutters):
    bo = hall.modifiers.new('cut', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = c; bo.solver = 'EXACT'; bo.use_self = True
    apply_all(hall); print('WALLS cut', i, tris(hall))
for c in cutters: bpy.data.objects.remove(c, do_unlink=True)
O(adobe(hall)); hall.data.materials.clear(); hall.data.materials.append(PLASTER); print('WALLS raw', tris(hall))

# пол зала, пол прохода, порог; печь‑камин
O(prism('floor', [(x * 1.02, y * 1.02) for x, y in OCT], 0.0, F, FLOOR))
pc = d_se * ((CUT + CH) / 2); u_se = Vector((1, 1, 0)) / R2
pp = [pc + d_se * s * ((CH - CUT) / 2 + 0.25) + u_se * t * (DOOR_W / 2 + 0.15) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
O(prism('passage', [(p.x, p.y) for p in pp], 0.0, F, BRICK))
O(stick('threshold', [d_se * (CH - 0.06) - u_se * DOOR_W / 2 + Vector((0, 0, F + 0.02)), d_se * (CH - 0.06) + u_se * DOOR_W / 2 + Vector((0, 0, F + 0.02))], 0.06, STONE, 6))   # порог‑камень (как у худжр, гипотеза)
fpc = d_sw * (CUT + 0.25)
o = box('fp_hearth', (fpc.x, fpc.y, F + 0.06), (0.95, 1.25, 0.12), BRICK, 0.02, math.atan2(d_sw.y, d_sw.x))
O(lat('fp_ash', [(0.001, 0), (0.42, 0), (0.4, 0.03), (0.001, 0.045)], ASH, (fpc.x + d_sw.x * 0.2, fpc.y + d_sw.y * 0.2, F + 0.12), seg=12))
for k in range(6):
    a = k * 1.1; p = fpc + d_sw * 0.25 + Vector((math.cos(a), math.sin(a), 0)) * 0.2 * (k % 3) / 2
    lump('ember', (p.x, p.y, F + 0.15), 0.08, 0.06, EMBER, sub=1, seed=40 + k)
for k in range(3):
    p = fpc + d_sw * 0.35 + u_se * (k - 1) * 0.16
    stick('log', [(p.x - 0.13, p.y + 0.08 * (k - 1), F + 0.19), (p.x + 0.12, p.y - 0.06 * (k - 1), F + 0.17 + 0.03 * k)], 0.028, CHAR, 5)

# ======================= 9 очагов (S16, с. 104–105) =======================
nin = Vector((-1, 1, 0)) / R2; M = d_se * CUT
HEARTHS = [  # (x, y, тип, размер, угли горят?)  тип: pit — круглая яма, rect — прямоугольная, dome — с глиняным куполом (гипотеза)
    (*(M + u_se * 0.93 + nin * 0.4).xy, 'pit', 0.2, True),
    (*(M - u_se * 0.93 + nin * 0.4).xy, 'rect', 0.2, False),
    (0.35, -A + 0.4, 'dome', 0.26, True),
    (-0.35, -A + 0.38, 'pit', 0.19, False),
    (-1.05, -A + 0.38, 'rect', 0.2, False),
    (-A + 0.38, -1.05, 'pit', 0.19, False),
    (-A + 0.42, -0.3, 'dome', 0.27, True),
    (-A + 0.38, 0.42, 'rect', 0.2, False),
    (-A + 0.4, 1.08, 'pit', 0.2, True),
]
def coals(x, y, z, r, hot, seed):
    rg = random.Random(seed)
    for k in range(4 if hot else 2):
        a = rg.uniform(0, 6.28); rr = rg.uniform(0, r * 0.6)
        lump('coal', (x + rr * math.cos(a), y + rr * math.sin(a), z), rg.uniform(0.035, 0.05), 0.035, EMBER if (hot and k < 3) else CHAR, sub=1, seed=seed * 7 + k)
for i, (x, y, kind, r, hot) in enumerate(HEARTHS):
    z = F
    to_c = Vector((-x, -y, 0)).normalized(); ang = math.atan2(to_c.y, to_c.x)
    if kind == 'pit':   # круглая яма с обмазкой: валик‑бортик, внутри зола и угли
        lat('rim', [(r * 0.75, 0.0), (r + 0.05, 0.0), (r + 0.06, 0.045), (r + 0.02, 0.07), (r * 0.82, 0.05), (r * 0.75, 0.01)], CLAY, (x, y, z), seg=10, wobble=0.04)
        lat('ash', [(0.001, 0.0), (r * 0.85, 0.0), (r * 0.8, 0.025), (0.001, 0.035)], SOOT if hot else ASH, (x, y, z), seg=10)
        coals(x, y, z + 0.03, r, hot, i)
    elif kind == 'rect':   # прямоугольный: обкладка из кирпичей на ребро (как сандал, R08k/S16 с. 104)
        w, d = 0.46, 0.36
        for sx, sy, L, W_ in ((0, -d / 2, w, 0.06), (0, d / 2, w, 0.06), (-w / 2, 0, 0.06, d), (w / 2, 0, 0.06, d)):
            cx = x + sx * math.cos(ang) - sy * math.sin(ang); cy = y + sx * math.sin(ang) + sy * math.cos(ang)
            box('rim_b', (cx, cy, z + 0.055), (L + 0.03, W_, 0.11), CLAY, 0.012, ang)
        box('ash_r', (x, y, z + 0.03), (w - 0.06, d - 0.08, 0.05), ASH, 0.02, ang)
        coals(x, y, z + 0.055, 0.16, hot, i)
    else:   # dome: низкий глиняный купол‑горн (гипотеза), закопчённый верх, устье к центру зала
        lat('furnace', [(0.001, 0.0), (r + 0.03, 0.0), (r + 0.04, 0.08), (r * 0.95, 0.22), (r * 0.7, 0.36), (r * 0.42, 0.43), (r * 0.3, 0.45)], CLAY, (x, y, z), seg=14, wobble=0.03)
        lat('furnace_top', [(r * 0.62, 0.38), (r * 0.44, 0.435), (r * 0.31, 0.455), (r * 0.26, 0.45), (r * 0.24, 0.41)], SOOT, (x, y, z + 0.003), seg=14)
        lump('ember', (x, y, z + 0.4), r * 0.22, 0.04, EMBER if hot else CHAR, sub=1, seed=90 + i)
        mo = Vector((x, y, 0)) + to_c * (r + 0.0)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, segments=10, ring_count=6, location=(mo.x, mo.y, z + 0.08)); o = bpy.context.object; o.scale = (0.5, 1.15, 0.85); o.rotation_euler = (0, 0, ang)
        o.data.materials.append(SOOT); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; O(o)   # устье
        mo2 = Vector((x, y, 0)) + to_c * (r + 0.035)
        lump('ember', (mo2.x, mo2.y, z), 0.07, 0.06, EMBER if hot else ASH, sub=1, seed=70 + i)

# ======================= тигли, лоток, клещи =======================
CRU = [(0.001, 0.0), (0.028, 0.0), (0.034, 0.03), (0.035, 0.13), (0.03, 0.15), (0.024, 0.14), (0.001, 0.03)]   # Ø ≈ 7 см, h 15 см (S16, с. 106)
CRU_HALF = [(0.001, 0.0), (0.028, 0.0), (0.034, 0.03), (0.036, 0.075), (0.026, 0.07), (0.001, 0.03)]
def crucible(x, y, z, used=False, half=False, tilt=0.0, rot=0.0):
    o = lat('crucible', CRU_HALF if half else CRU, SLAG if used else CRUC, (0, 0, 0), seg=8, wobble=0.05)
    o.rotation_euler = (tilt, 0, rot); o.location = (x, y, z); sel(o); bpy.ops.object.transform_apply(location=True, rotation=True); return o
crucible(HEARTHS[0][0], HEARTHS[0][1], F + 0.02, True)       # в горящем очаге
crucible(HEARTHS[8][0] + 0.03, HEARTHS[8][1] - 0.02, F + 0.02, True)
for k, (dx, dy) in enumerate([(0.0, 0.0), (0.09, 0.02), (0.04, 0.085), (0.13, 0.1), (0.07, 0.17)]):   # запас новых тиглей у З стены
    crucible(-A + 0.32 + dx, 1.62 + dy, F, False, rot=k)
crucible(-1.7, 1.5, F + 0.035, False, tilt=1.57, rot=0.4)    # лежит
crucible(-0.62, -2.18, F, True, True); crucible(-0.5, -2.08, F + 0.03, True, True, 1.4, 2.0)   # обломки
TX, TY = 0.45, -1.95   # глиняный лоток для слива металла 18 × 30 × 3,5 см (пом. 25, S16 с. 105)
sheet('trough', 6, 3, lambda u, v: (TX + (u - 0.5) * 0.3, TY + 0.09 * math.sin((v - 0.5) * 2.2) , F + 0.018 + 0.07 * (1 - math.cos((v - 0.5) * 2.2))), CLAY, 0.03)
stick('tongs', [(-0.75, -0.62, F + 0.013), (-0.45, -0.5, F + 0.018), (-0.15, -0.42, F + 0.013)], 0.012, IRON, 5)   # клещи (гипотеза)
stick('tongs', [(-0.75, -0.58, F + 0.013), (-0.47, -0.42, F + 0.018), (-0.19, -0.33, F + 0.013)], 0.012, IRON, 5)

# ======================= меха (гипотеза): пара кожаных мешков к куполу у З стены =======================
def bellows(x, y, ang, tip, s=1.0):
    """Кожаный мешок (козья шкура) + две дощечки‑ручки сверху + глиняное сопло к горну."""
    c, sn = math.cos(ang), math.sin(ang)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=12, ring_count=8, location=(0, 0, 0)); o = bpy.context.object; o.name = 'bellows'
    for v in o.data.vertices:
        X_, Y_, Z_ = v.co; t = (X_ + 1) / 2   # к соплу (X+) сужается
        k = 1 - 0.55 * t ** 2; v.co = (X_ * 0.28 * s, Y_ * 0.21 * s * k, (Z_ + 1) * 0.085 * s * (k * 0.8 + 0.2))
    o.rotation_euler = (0, 0, ang); o.location = (x, y, F); sel(o); bpy.ops.object.transform_apply(location=True, rotation=True)
    o.data.materials.append(LEATHER); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; O(o)
    for sy in (-1, 1):
        bx, by = x - c * 0.1 * s - sn * sy * 0.05 * s, y - sn * 0.1 * s + c * sy * 0.05 * s
        box('bel_board', (bx, by, F + 0.165 * s), (0.32 * s, 0.05, 0.025), WOOD, 0.008, ang + sy * 0.05)
    stick('tuyere', [(x + c * 0.24 * s, y + sn * 0.24 * s, F + 0.05), (tip.x, tip.y, F + 0.06)], 0.025, CLAY, 6)
W2 = Vector((HEARTHS[6][0], HEARTHS[6][1], 0))
for sy in (-0.17, 0.17):
    bellows(W2.x + 0.82, W2.y + sy, math.pi + sy * 0.5, W2 + Vector((0.24, sy * 0.25, 0)))

# ======================= наковальня, молот, уголь, шлак (в зале) =======================
box('anvil', (-1.15, -1.45, F + 0.15), (0.3, 0.24, 0.3), STONE, 0.045, 0.3, 2)          # наковальня‑камень (гипотеза)
stick('hammer_h', [(-0.86, -1.3, F + 0.03), (-0.62, -1.12, F + 0.03)], 0.016, WOOD, 6)
box('hammer', (-0.86, -1.3, F + 0.045), (0.06, 0.13, 0.06), IRON, 0.01, math.atan2(0.18, 0.24))
lump('charcoal_pile', (-1.55, 2.05, F), 0.42, 0.26, CHAR, sub=2, rough=0.3, seed=11, hf=0.25)
for k in range(3):
    a = k * 2.1; lump('coal', (-1.55 + 0.45 * math.cos(a), 2.05 + 0.38 * math.sin(a), F), 0.06, 0.05, CHAR, sub=1, seed=20 + k)
lump('ashheap', (1.3, 1.55, F), 0.38, 0.13, ASH, sub=2, rough=0.25, seed=3)
for k in range(3): lump('slag', (1.2 + 0.17 * k, 1.5 + 0.1 * (k % 2), F + 0.06), 0.08, 0.07, SLAG, sub=1, rough=0.45, seed=13 + k, flat=False, hf=0.3)
for k in range(2): lump('fwall', (1.0 + 0.2 * k, 1.25 - 0.05 * k, F), 0.08, 0.05, CLAY, sub=1, rough=0.3, seed=60 + k, rot=k)   # обломки стенок печей

# ======================= медная посуда (продукция; формы — гипотеза) =======================
def kumgan(x, y, z, s=1.0, rot=0.0):
    lat('kumgan', [(0.001, 0), (0.06, 0), (0.07, 0.02), (0.1, 0.09), (0.095, 0.15), (0.05, 0.2), (0.032, 0.25), (0.045, 0.29), (0.035, 0.295), (0.001, 0.28)], COPPER, (x, y, z), s, seg=10)
    c, sn = math.cos(rot), math.sin(rot)
    stick('spout', [(x + c * 0.08 * s, y + sn * 0.08 * s, z + 0.12 * s), (x + c * 0.16 * s, y + sn * 0.16 * s, z + 0.22 * s)], 0.012 * s, COPPER, 6)
    stick('handle', [(x - c * 0.05 * s, y - sn * 0.05 * s, z + 0.24 * s), (x - c * 0.13 * s, y - sn * 0.13 * s, z + 0.2 * s), (x - c * 0.1 * s, y - sn * 0.1 * s, z + 0.11 * s)], 0.01 * s, COPPER, 5)
NWn = d_nw * (CUT + 0.3)
kumgan(NWn.x + 0.12, NWn.y + 0.12, F + 0.55, 1.0, -0.8)
lat('bowl_cu', [(0.001, 0), (0.06, 0), (0.12, 0.05), (0.14, 0.09), (0.13, 0.09), (0.11, 0.055), (0.001, 0.015)], COPPER, (NWn.x - 0.2, NWn.y - 0.2, F + 0.55), seg=10)
lat('basin_cu', [(0.001, 0), (0.14, 0), (0.24, 0.07), (0.27, 0.12), (0.255, 0.12), (0.22, 0.075), (0.001, 0.02)], COPPER, (-0.4, 2.45, F), seg=12)
kumgan(0.25, 2.5, F, 1.2, 1.2)
torus_o = None
for k in range(1):   # моток медной проволоки («хвостовики» слитков от волочения — S16, с. 106)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.09, minor_radius=0.014, major_segments=12, minor_segments=4, location=(0.75 + 0.05 * k, 2.42 - 0.04 * k, F + 0.014 + 0.025 * k), rotation=(0.05 * k, 0, 0))
    o = bpy.context.object; o.data.materials.append(COPPER); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; O(o)

# ======================= айван: кирпичный пол + подпорная стенка (S16, с. 103) =======================
e = 0.15   # заходит под стены зала
AIVP = [(XSW, YB), (XR, YB), (XR, YEN), (XE - e, YEN), (XE - e, XE - (CH - e) * R2), (YS + e + (CH - e) * R2 - 2 * e, YS + e), (XSW, YS + e)]
# точка на срезе: x − y = (CH−e)·√2
AIVP[4] = (XE - e, XE - e - (CH - e) * R2); AIVP[5] = (YS + e + (CH - e) * R2, YS + e)
aiv = O(prism('aivan', AIVP, 0.0, F, BRICK))
for p in aiv.data.polygons: p.use_smooth = False
# ступени‑кирпичи у края (подпорная стенка — бровка из целого кирпича, низ — 6 рядов)
# столбы и крыша айвана (гипотеза: плоская крыша на балках, камыш + глина)
ZR = F + 3.0; RT = 0.28
PX_, PY_ = XR - RW / 2, YB + RW / 2   # линия столбов по оси подпорной стенки
POSTS = [(PX_, YEN - 0.3), (PX_, -4.5), (PX_, PY_), (4.2, PY_), (XSW + 0.3, PY_)]
for (x, y) in POSTS:
    stick('post', [(x, y, F), (x + random.uniform(-0.03, 0.03), y + random.uniform(-0.03, 0.03), ZR - 0.16)], 0.09, WOOD, 8, 0.88)
    lump('post_base', (x, y, F), 0.16, 0.08, STONE, sub=1, rough=0.1, seed=int(x * 10 + y))
stick('beam', [(PX_, YEN + 0.05, ZR - 0.12), (PX_, (YEN + PY_) / 2, ZR - 0.14), (PX_, PY_ - 0.15, ZR - 0.12)], 0.1, WDARK, 8)
stick('beam', [(PX_ + 0.15, PY_, ZR - 0.12), ((XSW + PX_) / 2, PY_, ZR - 0.14), (XSW - 0.05, PY_, ZR - 0.12)], 0.1, WDARK, 8)
REX, REY = XR + 0.25, YB - 0.25
roofp = [(XSW - 0.1, REY), (REX, REY), (REX, YEN + 0.1), (XE - 0.12, YEN + 0.1), (XE - 0.12, YS + 0.12 - 0.0), (XSW - 0.1, YS + 0.12)]
roof = prism('roof', roofp, ZR, ZR + RT, ROOF); O(adobe(roof, 0.05, 0.015, 0.1))
n = 10
for k in range(n):   # балки (вдоль В крыла) — концы торчат наружу
    y = YEN - 0.25 - k * (YEN - 0.25 - (YB + 0.3)) / (n - 1) + random.uniform(-0.05, 0.05); rr = random.uniform(0.06, 0.075)
    stick('joist', [(XE - 0.05, y, ZR - 0.05), (REX + random.uniform(0.18, 0.35), y + random.uniform(-0.04, 0.04), ZR - 0.05 + random.uniform(-0.02, 0.01))], rr, random.choice([WDARK, WOOD]), 6)
for k in range(3):   # балки Ю крыла
    x = XSW + 0.25 + k * (2.2 - XSW - 0.25) / 2 + random.uniform(-0.05, 0.05); rr = random.uniform(0.06, 0.075)
    stick('joist', [(x, YS + 0.05, ZR - 0.05), (x + random.uniform(-0.04, 0.04), REY - random.uniform(0.18, 0.35), ZR - 0.05)], rr, random.choice([WDARK, WOOD]), 6)

# ======================= айван: плавильная яма + меха + уголь (одна из «производственных площадок») =======================
FX, FY = 6.0, -2.0
lat('pitfurnace', [(0.2, 0.0), (0.38, 0.0), (0.4, 0.1), (0.36, 0.2), (0.28, 0.24), (0.22, 0.2), (0.2, 0.05)], CLAY, (FX, FY, F), seg=16, wobble=0.04)
lat('pit_soot', [(0.001, 0.0), (0.24, 0.0), (0.27, 0.2), (0.24, 0.215), (0.001, 0.1)], SOOT, (FX, FY, F), seg=12)
coals(FX, FY, F + 0.12, 0.2, True, 33)
crucible(FX + 0.05, FY - 0.03, F + 0.1, True)
bellows(FX + 0.78, FY + 0.12, math.pi - 0.15, Vector((FX + 0.3, FY + 0.06, 0)), 1.1)
lump('slag', (FX + 0.35, FY - 0.6, F + 0.03), 0.12, 0.08, SLAG, sub=1, rough=0.5, seed=8, flat=False, hf=0.3)
for k in range(4): lump('splash', (FX - 0.55 + 0.25 * k, FY + 0.5 - 0.15 * k, F), 0.07, 0.008, SLAG, sub=1, rough=0.4, seed=50 + k)   # зелёные выплески на кирпич
lump('charcoal_pile', (XE + 0.62, -1.4, F), 0.5, 0.3, CHAR, sub=2, rough=0.3, seed=12, hf=0.25)
for k in range(3): lump('coal', (XE + 0.57 + 0.48 * math.cos(k * 1.6 - 1.2), -1.4 + 0.45 * math.sin(k * 1.6 - 1.2), F), 0.06, 0.05, CHAR, sub=1, seed=30 + k)
for (qx, qy) in ((3.3, -5.9), (6.4, -6.1)):   # ещё две остывшие плавильные ямы на айване («три производственные площадки», S16 с. 104)
    lat('pitfurnace', [(0.18, 0.0), (0.33, 0.0), (0.35, 0.08), (0.3, 0.16), (0.23, 0.18), (0.18, 0.04)], CLAY, (qx, qy, F), seg=12, wobble=0.05)
    lat('pit_ash', [(0.001, 0.0), (0.21, 0.0), (0.22, 0.1), (0.001, 0.08)], ASH, (qx, qy, F), seg=10)
box('anvil2', (FX - 0.1, FY - 1.25, F + 0.16), (0.36, 0.28, 0.32), STONE, 0.05, 0.4, 2)
box('ingot', (FX - 0.1, FY - 1.25, F + 0.335), (0.12, 0.04, 0.025), COPPER, 0.008, 0.6)

# ======================= рог и кожа (S16, с. 102, 109; место и вид — гипотеза) =======================
HX, HY = 5.2, -5.6   # верстак костореза на Ю‑В углу айвана
box('block', (HX, HY, F + 0.2), (0.5, 0.36, 0.4), WOOD, 0.03, 0.3, 2)
for k in range(5):   # роговые чехлы (баран/козёл/корова) — кривые конусы
    rg = random.Random(100 + k); a = rg.uniform(0, 6.28); bx, by = HX + 0.55 + rg.uniform(-0.18, 0.18), HY + 0.15 + rg.uniform(-0.25, 0.25)
    L = rg.uniform(0.22, 0.34); c, sn = math.cos(a), math.sin(a); cz = F + 0.045 + 0.03 * (k % 2)
    pts = [(bx + c * L * t - sn * 0.08 * t * t, by + sn * L * t + c * 0.08 * t * t, cz + 0.05 * t * t) for t in (0, 0.5, 1.0)]
    stick('horn', pts, 0.048, HORN, 6, 0.22)
for k in range(4):   # распиленные роговые пластинки на верстаке
    box('hornplate', (HX - 0.12 + 0.08 * k, HY + 0.02 * k, F + 0.408), (0.07, 0.11, 0.012), HORN, 0.004, 0.3 + 0.2 * k)
box('saw', (HX + 0.12, HY - 0.05, F + 0.41), (0.26, 0.04, 0.008), IRON, 0.002, 0.3)
# рама для сушки шкур во дворе (восточнее айвана)
FRX, FY0, FY1, FH = XR + 1.0, -1.0, -4.0, 1.75
for y in (FY0, FY1): stick('frame_post', [(FRX, y, 0), (FRX, y, FH)], 0.055, WOOD, 6)
for z in (0.32, FH - 0.1): stick('frame_rail', [(FRX, FY0 + 0.1, z), (FRX, FY1 - 0.1, z)], 0.04, WDARK, 6)
def hide(yc, w, h, z0, seed):
    rg = random.Random(seed)
    def f(u, v):
        ww = w * (0.72 + 0.28 * math.sin(math.pi * v) + 0.2 * (math.exp(-((v - 0.1) / 0.07) ** 2) + math.exp(-((v - 0.9) / 0.07) ** 2)))
        return (FRX + 0.02 * math.sin(u * 7 + v * 5), yc + (u - 0.5) * ww, z0 + v * h)
    sheet('hide', 6, 8, f, HIDE, 0.012)
    for u in (0.25, 0.75): stick('lace', [(FRX, yc + (u - 0.5) * w * 0.8, z0 + h), (FRX, yc + (u - 0.5) * w * 0.8, FH - 0.1)], 0.007, ROPE, 4)
    stick('lace', [(FRX, yc, z0), (FRX, yc, 0.32)], 0.007, ROPE, 4)
hide(-1.72, 1.05, 1.12, 0.42, 1); hide(-3.28, 0.95, 1.05, 0.46, 2)

# ======================= двор: шлак, уголь, зола =======================
lump('ashheap', (XR + 1.1, -6.4, 0), 1.05, 0.3, ASH, sub=2, rough=0.3, seed=21, hf=0.2)   # отвал: зола + шлак + обломки печей
for k in range(7):
    a = k * 0.9 + 0.3; rr = 0.25 + 0.45 * ((k * 37) % 10) / 10
    lump('slag', (XR + 1.1 + rr * math.cos(a), -6.4 + rr * math.sin(a), 0.3 * max(0, 1 - (rr / 1.05) ** 2) - 0.03), 0.1 + 0.03 * (k % 3), 0.08, SLAG, sub=1, rough=0.5, seed=22 + k, flat=False, hf=0.3)
for k in range(3): lump('fwall', (XR + 0.4 + 0.3 * k, -5.3 - 0.35 * (k % 2), 0), 0.11, 0.07, CLAY, sub=1, rough=0.3, seed=70 + k, rot=k)
for k in range(3): crucible(XR + 0.9 + 0.2 * k, -5.0 - 0.12 * k, 0.0, True, True, 1.5 * (k % 2), k)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=18, y_subdivisions=18, size=1, location=(0, 0, 0)); gnd = bpy.context.object; gnd.name = 'ground'
GX0, GX1, GY0, GY1 = XW - 0.8, XR + 2.4, YB - 1.0, YN + 0.8
for v in gnd.data.vertices:
    x = GX0 + (v.co.x + 0.5) * (GX1 - GX0); y = GY0 + (v.co.y + 0.5) * (GY1 - GY0)
    edge = min(x - GX0, GX1 - x, y - GY0, GY1 - y); v.co = (x, y, 0.012 + 0.018 * math.sin(x * 1.3) * math.cos(y * 1.1) - 0.03 * clamp(1 - edge / 0.6))
gnd.data.materials.append(GROUND); [setattr(p, 'use_smooth', True) for p in gnd.data.polygons]; O(gnd)

# ======================= бюджет =======================
for o in objs: apply_all(o)
CAPS = {'walls': 4400, 'roof': 900, 'ground': 1000}
for o in objs:
    nm_ = o.name.split('.')[0]
    if nm_ in CAPS: decimate(o, CAPS[nm_])

# ======================= купол (гипотеза: на тромпах, с окном‑дымником) =======================
RO, RI, Z0 = 3.55, 3.2, H - 0.06
prof = [(RO, Z0), (RO, Z0 + 0.35)]
for k in range(1, 9):
    t = k / 9 * math.radians(80); prof.append((RO * math.cos(t), Z0 + 0.35 + 2.55 * math.sin(t)))
top = prof[-1][1]; ri_top = RO * math.cos(math.radians(80))
prof += [(ri_top - 0.03, top + 0.12), (ri_top - 0.15, top + 0.1)]
for k in range(8, 0, -1):
    t = k / 9 * math.radians(80); prof.append((RI * math.cos(t) + (ri_top - 0.15 - RI * math.cos(math.radians(80))) * (k / 8), Z0 + 0.25 + 2.3 * math.sin(t)))
prof += [(RI, Z0 + 0.25), (RI, Z0), (RO, Z0)]
dome = lathe('dome', prof, DOME, seg=24, subd=0); dome.location = (0, 0, 0); O(dome)
for p in dome.data.polygons: p.use_smooth = True
apply_all(dome)
# нормали лейзы смотрят наружу? — пересчитать
sel(dome); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')

# ======================= износ / копоть (vertex color 'Wear') + UV =======================
SOOT_SPOTS = [(x, y) for (x, y, k, r, h) in HEARTHS]
def blot(co): return 0.5 + 0.5 * math.sin(co.x * 2.3 + co.z * 1.7) * math.sin(co.y * 1.9 - co.x * 0.7)
def w_plaster(co):
    z = co.z; k = (0.64 + 0.36 * clamp((z - 0.05) / 0.9) ** 0.7) * (0.94 + 0.08 * blot(co)); s = 0.0
    fp = d_sw * (CUT + 0.4); dd = (co.x - fp.x) ** 2 + (co.y - fp.y) ** 2
    fq = d_sw * (CUT + 0.65); dq = (co.x - fq.x) ** 2 + (co.y - fq.y) ** 2
    s += 0.6 * math.exp(-dd / 0.7) * clamp((z - F) / 0.4) + 0.9 * math.exp(-dq / 0.35) * clamp((z - F) / 0.2)                      # печь‑камин: закопчённая ниша и полоса вверх
    fl = d_sw * (CUT + FP_D - 0.25); s += 0.6 * math.exp(-((co.x - fl.x) ** 2 + (co.y - fl.y) ** 2) / 0.12) * clamp((z - H + 0.3) / 0.3)   # устье дымохода на крыше
    for (x, y) in SOOT_SPOTS:
        dd = (co.x - x) ** 2 + (co.y - y) ** 2; s += 0.5 * math.exp(-dd / 0.16) * clamp((z - F) / 0.25) * clamp((F + 3.6 - z) / 1.5)
    dc = d_se * CH; dd = (co.x - dc.x) ** 2 + (co.y - dc.y) ** 2; s += 0.4 * math.exp(-dd / 0.5) * clamp((z - F - ARCH + 0.2) / 0.4)   # дым из двери
    k *= 1 - min(0.82, s); top = 1.04 if z > H - 0.12 else 1.0
    return (k * top, k * 0.97 * top, k * 0.92 * top)
def w_floor(co):
    k = 0.92 + 0.08 * blot(co); s = 0.0; g = 0.0
    for (x, y) in SOOT_SPOTS + [tuple((d_sw * (CUT - 0.1)).xy)]:
        dd = (co.x - x) ** 2 + (co.y - y) ** 2; s += 0.45 * math.exp(-dd / 0.25)
    for (x, y) in [(0.1, -2.1), (-0.8, -1.9), (-2.0, 0.1), (-1.4, -1.0)]:
        g += math.exp(-((co.x - x) ** 2 + (co.y - y) ** 2) / 0.03)   # зелёные пятна выплесков металла (S16, с. 104)
    k *= 1 - min(0.6, s); g = min(1, g)
    return (k * (1 - 0.35 * g), k * (1 - 0.08 * g), k * (1 - 0.25 * g))
def w_ground(co):
    k = (0.9 + 0.1 * blot(co)); s = 0.0
    for (x, y, r) in [(XR + 1.1, -6.2, 1.6), (XR + 0.5, -7.3, 1.0), (XR + 0.8, -5.0, 0.8)]:
        s += 0.35 * math.exp(-((co.x - x) ** 2 + (co.y - y) ** 2) / r)
    k *= 1 - min(0.5, s); return (k * 0.98, k * 0.97, k * 0.95)
def w_roof(co): k = 0.9 + 0.1 * blot(co); return (k, k * 0.98, k * 0.95)
def w_dome(co):
    k = (0.92 + 0.08 * blot(co)) * (1 - 0.5 * clamp((co.z - 7.0) / 0.6)); return (k, k * 0.97, k * 0.93)
for o in objs:
    if o.data.materials and o.data.materials[0].name in ('charcoal', 'slag'):
        for p in o.data.polygons: p.use_smooth = False
WEAR = {'plaster': w_plaster, 'floor': w_floor, 'ground': w_ground, 'roof': w_roof, 'dome': w_dome}
print('NOMAT', [o.name for o in objs if not o.data.materials])
for o in objs:
    mn = o.data.materials[0].name
    if mn in WEAR: set_wear(o, WEAR[mn]); boxuv(o, 1.0)
    elif mn == 'brick': boxuv(o, 1.04, 0.28)    # 26 см кирпич, ряды по 7 см (6 рядов = 42 см)

# ======================= объединение по материалу (как в courtyard.py) =======================
from collections import defaultdict
groups = defaultdict(list)
for o in objs: groups[o.data.materials[0].name].append(o)
final = []
for k, g in groups.items():
    j = join_into(g[0], g[1:]) if len(g) > 1 else g[0]; j.name = 'm_' + k; j.data.name = 'm_' + k; final.append(j)
total = sum(tris(o) for o in final)
print('TRIS', total, sorted(((tris(o), o.name) for o in final), reverse=True))
bb = [o.matrix_world @ Vector(c) for o in final for c in o.bound_box]
print('BBOX', [round(min(v[i] for v in bb), 2) for i in range(3)], [round(max(v[i] for v in bb), 2) for i in range(3)])
print('GLB', export_glb('karkhana', final))
DOMEO = [o for o in final if o.name == 'm_dome'][0]; ROOFO = [o for o in final if o.name == 'm_roof'][0]

# ======================= рендер (герой — только для масштаба) =======================
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', 'public', 'models', 'cozy', 'person3_hero.glb'))
HERO = [o for o in bpy.data.objects if o not in before]
for o in HERO:
    if o.parent is None: o.location = (5.3, -3.0, F); o.rotation_euler = (0, 0, 2.36)
sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = 1600, 1100
for k, v in (('use_raytracing', True), ('taa_render_samples', 64), ('use_shadows', True)):
    try: setattr(sc.eevee, k, v)
    except Exception as ex: print('EEVEE', k, ex)
wd = bpy.data.worlds.new('sky'); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; bgn = nt.nodes['Background']
tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.5; ramp.color_ramp.elements[0].color = hexc('#f6dcb4'); ramp.color_ramp.elements[1].color = hexc('#9cc3e8'); ramp.color_ramp.elements[1].position = 0.75
nt.links.new(sep.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bgn.inputs['Color']); bgn.inputs[1].default_value = 0.85
L = bpy.data.lights.new('sun', 'SUN'); L.energy = 4.4; L.color = (1.0, 0.8, 0.58); L.angle = math.radians(5.5)
lo = bpy.data.objects.new('sun', L); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(48), 0, math.radians(150))
Fl = bpy.data.lights.new('fill', 'AREA'); Fl.energy = 1600; Fl.size = 16; Fl.color = (0.72, 0.83, 1.0)
fo = bpy.data.objects.new('fill', Fl); sc.collection.objects.link(fo); fo.location = (14, 12, 12); fo.rotation_euler = (Vector((0, 0, 0)) - fo.location).to_track_quat('-Z', 'Y').to_euler()
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception as ex: print('LOOK', ex)
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.05)); pl = bpy.context.object; pl.data.materials.append(mat('floorplane', '#cdb595', 0.95))
cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
def shot(name, loc, tgt, lens=35):
    cam.lens = lens; co.location = loc; co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); render(name)
DOMEO.hide_render = True; ROOFO.hide_render = True
shot('karkhana', (10.5, 8.8, 15.0), (1.2, -1.6, 0.4), 30)          # 3/4 с СВ, купол снят (разрез)
if '--views' in sys.argv:
    DOMEO.hide_render = False; ROOFO.hide_render = False
    shot('karkhana_full', (16.0, -15.0, 9.0), (2.0, -2.0, 2.2), 30)   # с ЮВ: вход и айван, купол на месте
    DOMEO.hide_render = True; ROOFO.hide_render = True
    shot('karkhana_in', (1.5, 1.4, 3.0), (-1.3, -1.5, 0.6), 22)
    ROOFO.hide_render = False; shot('karkhana_door', (9.5, -9.0, 2.2), (3.0, -3.0, 1.4), 30)       # внутри зала: очаги у Ю и З стен
