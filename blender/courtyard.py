# Бір аула — ойын локациясы (stylized historical environment). Жоспар — Houses.jsx (R09p 2009 бөлмелері: 5.8×3.6 және 3.6×2.8 м).
# Саман/сылақ қабырғалар — тегіс емес (voxel + екі масштабты displace), түбі кірлеген; жер — Poly Haven brown_mud_dry + жүру ізі;
# заттар: өз модельдеріміз (хұм, құмыра, тостаған, тандыр, себет, кілем, киіз, қамыс шатыр) + Kenney CC0 (келі, шелек, қап, сандық, тас).
import bpy, bmesh, sys, os, math, random
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from textures import rug_texture, ornament_strip, reed_texture
from mathutils import Vector
random.seed(7); reset()
LITE = '--lite' in sys.argv  # қаладағы ~140 үй үшін жеңіл нұсқа (house2.glb): ұсақ заттарсыз, аз полигон
HERE = os.path.dirname(os.path.abspath(__file__)); PH = os.path.join(HERE, '..', 'public', 'tex', 'ph'); K = os.path.join(HERE, '..', 'assets_src', 'kenney')
T = 0.8; H = 3.3; w, d = 12, 11; back = -d / 2  # қабырға 0,8 м (R09p, 4-қазба, 2009)
A = dict(x0=-w / 2, x1=-w / 2 + 5.8 + 2 * T, z0=back, z1=back + 3.6 + 2 * T, door=(0.6, 1.1))
B = dict(x0=A['x1'] - T, x1=A['x1'] - T + 3.6 + 2 * T, z0=back, z1=back + 2.8 + 2 * T, door=(0, 1.0))  # 2-бөлме 1-бөлмеге жабысқан, арасы өткел (R09p)
A['passage'] = (0.0, 0.9); B['shared_w'] = True
def P3(x, z, y): return (x, -z, y)

# ---------- материалдар ----------
def img(path): return bpy.data.images.load(path, check_existing=True)
def pbr(name, diff, nor, tint, rough=0.9, scale=1.0, detail=0.6, nstr=0.8):
    """Түс = tint × (текстура жарықтығы / орташа, detail күшімен) × Wear (vertex color)."""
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
    rg = N('ShaderNodeMapRange'); Lk(bw.outputs['Val'], rg.inputs['Value']); rg.inputs['From Max'].default_value = mean * 2; rg.inputs['To Min'].default_value = rough - 0.12; rg.inputs['To Max'].default_value = min(1, rough + 0.08); Lk(rg.outputs['Result'], b.inputs['Roughness'])
    tn = N('ShaderNodeTexImage'); tn.image = img(nor); tn.image.colorspace_settings.name = 'Non-Color'; Lk(mp.outputs['Vector'], tn.inputs['Vector'])
    nm = N('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr; Lk(tn.outputs['Color'], nm.inputs['Color']); Lk(nm.outputs['Normal'], b.inputs['Normal'])
    return m
CP = (os.path.join(PH, 'clay_plaster_diff_1k.jpg'), os.path.join(PH, 'clay_plaster_nor_gl_1k.jpg'))
PLASTER = pbr('plaster', *CP, '#f0cf9e', 0.92, 0.4, 0.55, 1.2)
YARDW = pbr('plaster_yard', *CP, '#dcb582', 0.95, 0.4, 0.6, 1.3)
ROOF = pbr('roof', *CP, '#e6c99a', 0.96, 0.35, 0.5, 1.0)
GROUND = pbr('ground', os.path.join(PH, 'brown_mud_dry_diff_1k.jpg'), os.path.join(PH, 'brown_mud_dry_nor_gl_1k.jpg'), '#d7b48a', 0.97, 0.45, 0.65, 0.5)
WOOD = mat('wood', '#9a6a3e', 0.65); WDARK = mat('wood_dark', '#6e4628', 0.6); WOLD = mat('wood_old', '#8a6a4a', 0.75); CLAY = mat('clay', '#c47a4c', 0.55); IRON = mat('iron', '#3a3532', 0.4, metal=0.6)
DARK = mat('dark', '#1f130b', 1.0); STONE = mat('stone', '#8a7b66', 0.85); BUND = mat('reedbundle', '#a98250', 0.85, sheen=0.3); TIE = mat('tie', '#7a5a32', 0.9)
GLAZE = mat('glaze', '#f4f0e6', 0.2, coat=1.0); BLUE = mat('blue', '#2b5fb8', 0.2, coat=1.0); WICKER = mat('wicker', '#c99a5a', 0.85); BREAD = mat('bread', '#d79a52', 0.7)
def texmat(name, im, rough=0.9, sheen=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    return m
TX = os.path.join(HERE, '..', 'public', 'models', 'cozy', 'tex'); os.makedirs(TX, exist_ok=True)
RUG1 = texmat('rug1', rug_texture(os.path.join(TX, 'rug1.png')))
RUG2 = texmat('rug2', rug_texture(os.path.join(TX, 'rug2.png'), a='#1f4f8a', b='#f2c14e', c='#a8322a', d='#f6ead2'))
FELT = texmat('felt', rug_texture(os.path.join(TX, 'felt.png'), a='#e9dcc0', b='#a8322a', c='#5a3a24', d='#f6ead2'))
TRIM = texmat('trimcloth', ornament_strip('#b8402f', '#f2c14e', os.path.join(TX, 'trim_c.png')), 0.85, 0.6)
REED = texmat('reedmat', reed_texture(os.path.join(TX, 'reed.png')), 0.9, 0.3)

objs = []; ADOBE = set()
def O(o): objs.append(o); return o

# ---------- тегіс емес саман ----------
N1 = bpy.data.textures.new('adobe_big', 'CLOUDS'); N1.noise_scale = 1.6
N2 = bpy.data.textures.new('adobe_small', 'CLOUDS'); N2.noise_scale = 0.35
def adobe(o, s1=0.11, s2=0.03, voxel=0.09):
    r = o.modifiers.new('rem', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; apply_all(o)
    for tex, s in ((N1, s1), (N2, s2)):
        dsp = o.modifiers.new('dsp', 'DISPLACE'); dsp.texture = tex; dsp.strength = s; dsp.mid_level = 0.5; dsp.texture_coords = 'GLOBAL'; apply_all(o)
    sm = o.modifiers.new('sm', 'SMOOTH'); sm.iterations = 3; sm.factor = 0.5; apply_all(o)
    for p in o.data.polygons: p.use_smooth = True
    ADOBE.add(o.name); return o
def wall(x0, z0, x1, z1, h, t, m, gap=None):
    L = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / L, (z1 - z0) / L
    segs = [(0, L)] if not gap else [(0, L / 2 + gap[0] - gap[1] / 2), (L / 2 + gap[0] + gap[1] / 2, L)]
    for a, b in segs:
        if b - a < 0.05: continue
        cx, cz = x0 + ux * (a + b) / 2, z0 + uz * (a + b) / 2
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); o = bpy.context.object; o.name = 'wall'
        o.scale = (b - a + t * 0.98, t, h); bpy.ops.object.transform_apply(scale=True)
        sub = o.modifiers.new('sub', 'SUBSURF'); sub.levels = 0; bev = o.modifiers.new('bev', 'BEVEL'); bev.width = 0.12; bev.segments = 2; apply_all(o)
        bm = bmesh.new(); bm.from_mesh(o.data)
        for v in bm.verts:  # саман қабырға жоғары қарай жіңішкереді + жоғарғы жиегі толқынды
            k = (v.co.z + h / 2) / h; v.co.y *= 1 - 0.18 * k
            if k > 0.95: v.co.z += 0.06 * math.sin(v.co.x * 1.7 + cx) + 0.04 * math.sin(v.co.x * 4.1)
        bm.to_mesh(o.data); bm.free()
        o.location = P3(cx, cz, h / 2); o.rotation_euler = (0, 0, math.atan2(-uz, ux)); bpy.ops.object.transform_apply(location=True, rotation=True)
        o.data.materials.append(m); PENDING.append(o)
PENDING = []
def weld(name):
    """Барлық қабырға бөліктерін бір денеге біріктіріп, voxel remesh — бұрыштарда тігіс жоқ."""
    o = join_into(PENDING[0], PENDING[1:]) if len(PENDING) > 1 else PENDING[0]; o.name = name; PENDING.clear(); O(adobe(o)); return o
def plank_leaf(hinge, u, W, Hh, n, y0=0.04, studs=False):
    """Тақтайлы есік жапқышы: n тік тақтай + 2 көлденең бекіткіш. hinge=(x,z), u — жапқыш бағыты."""
    ang = math.atan2(-u[1], u[0]); pw = W / n
    for k in range(n):
        c = (hinge[0] + u[0] * pw * (k + 0.5), hinge[1] + u[1] * pw * (k + 0.5)); hh = Hh + random.uniform(-0.04, 0.02)
        O(rbox('plank', P3(c[0], c[1], y0 + hh / 2), (pw - 0.012, 0.06, hh), random.choice([WDARK, WOLD]), 0.012, rot=(0, 0, ang), segs=1))
    nx, nz = -u[1], u[0]
    for yy in (0.3, Hh - 0.3):
        c = (hinge[0] + u[0] * W / 2 + nx * 0.05, hinge[1] + u[1] * W / 2 + nz * 0.05)
        O(rbox('batten', P3(c[0], c[1], y0 + yy), (W * 0.92, 0.045, 0.12), WDARK, 0.01, rot=(0, 0, ang), segs=1))
        if studs:
            for t in (0.2, 0.5, 0.8): O(sphere('stud', P3(hinge[0] + u[0] * W * t + nx * 0.08, hinge[1] + u[1] * W * t + nz * 0.08, y0 + yy), 0.022, (1, 1, 1), IRON, subd=0, seg=10, rings=6))
def room(R):
    for k, args in enumerate([(R['x0'], R['z0'] + T / 2, R['x1'], R['z0'] + T / 2, None), (R['x0'] + T / 2, R['z0'], R['x0'] + T / 2, R['z1'], None), (R['x1'] - T / 2, R['z0'], R['x1'] - T / 2, R['z1'], R.get('passage')), (R['x0'], R['z1'] - T / 2, R['x1'], R['z1'] - T / 2, R['door'])]):
        if k == 1 and R.get('shared_w'): continue
        wall(*args[:4], H, T, PLASTER, args[4])
    weld('walls')
    W, D = R['x1'] - R['x0'], R['z1'] - R['z0']; cx, cz = (R['x0'] + R['x1']) / 2, (R['z0'] + R['z1']) / 2
    o = rbox('roof', P3(cx, cz, H + 0.1), (W + 0.35, D + 0.35, 0.3), ROOF, 0.04, segs=2); apply_all(o); O(adobe(o, 0.06, 0.02, 0.1))
    n = int(W / 0.62)
    for k in range(n):  # арқалық ұштары — әртүрлі, сәл қисық
        x = R['x0'] + 0.35 + k * (W - 0.7) / (n - 1) + random.uniform(-0.06, 0.06); L = random.uniform(0.22, 0.5); rr = random.uniform(0.06, 0.09); dy = random.uniform(-0.04, 0.03)
        O(capsule('beam', P3(x, R['z1'] - 0.1, H - 0.1 + dy), P3(x + random.uniform(-0.04, 0.04), R['z1'] + L, H - 0.1 + dy + random.uniform(-0.04, 0.02)), rr, random.choice([WDARK, WOLD])))
    dc = cx + R['door'][0]; dw = R['door'][1]; zf = R['z1'] - T / 2
    O(rbox('lintel', P3(dc, zf + 0.05, 2.2), (dw + 0.5, T + 0.16, 0.18), WOLD, 0.02, rot=(0, 0, random.uniform(-0.02, 0.02))))
    O(rbox('inside', P3(dc, R['z1'] - T + 0.05, 1.05), (dw, 0.04, 2.1), DARK, 0.0, segs=1))
    for s in (-1, 1):
        phi = math.radians(112); hinge = (dc + s * dw / 2, zf + T / 2); u = (-s * math.cos(phi), math.sin(phi))
        plank_leaf(hinge, u, dw / 2, 2.0, 3, studs=True)
    o = rbox('step', P3(dc, R['z1'] + 0.32, 0.06), (dw + 0.4, 0.55, 0.12), STONE, 0.05, segs=2); O(o)
    wx = cx + (-1.5 if R['door'][0] > 0 else 1.3)
    O(rbox('win', P3(wx, R['z1'] - 0.02, 1.8), (0.6, 0.04, 0.6), DARK, 0.0, segs=1))
    for zz in (1.47, 2.13): O(rbox('wf', P3(wx, R['z1'] + 0.02, zz), (0.76, 0.08, 0.08), WOLD, 0.015))
    for k in (-0.15, 0.0, 0.15):
        O(rbox('lat', P3(wx + k, R['z1'], 1.8), (0.03, 0.05, 0.6), WOOD, 0.006, segs=1)); O(rbox('lat', P3(wx, R['z1'], 1.8 + k), (0.6, 0.05, 0.03), WOOD, 0.006, segs=1))
    O(capsule('spout', P3(R['x1'] - 0.5, R['z1'] - 0.1, H + 0.12), P3(R['x1'] - 0.5, R['z1'] + 0.55, H + 0.05), 0.06, WOLD))
room(A); room(B)
for (x0, z0, x1, z1, gap) in [(B['x1'], back + 0.25, w / 2, back + 0.25, None), (w / 2 - 0.25, back, w / 2 - 0.25, d / 2, None), (-w / 2 + 0.25, A['z1'], -w / 2 + 0.25, d / 2, None), (-w / 2, d / 2 - 0.25, w / 2, d / 2 - 0.25, (1.5, 1.8))]:
    wall(x0, z0, x1, z1, 2.1, 0.55, YARDW, gap)
weld('yardwalls')
plank_leaf((2.4, d / 2 - 0.25), (-math.cos(1.15), -math.sin(1.15)), 1.7, 1.9, 5, studs=True)

# ---------- аула жері ----------
bpy.ops.mesh.primitive_grid_add(x_subdivisions=44, y_subdivisions=44, size=1, location=(0, 0, 0)); gnd = bpy.context.object; gnd.name = 'ground'; gnd.scale = (w + 8, d + 8, 1)
bpy.ops.object.transform_apply(scale=True)
bm = bmesh.new(); bm.from_mesh(gnd.data)
for v in bm.verts: v.co.z += 0.05 * math.sin(v.co.x * 0.9) * math.cos(v.co.y * 1.1) + 0.02 * math.sin(v.co.x * 3.1 + v.co.y * 2.3)
bm.to_mesh(gnd.data); bm.free(); gnd.data.materials.append(GROUND)
for p in gnd.data.polygons: p.use_smooth = True
O(gnd)

# ---------- аула тұрмысы ----------
def lat(name, prof, m, loc, s=1.0, seg=32):
    o = lathe(name, prof, m, loc=loc, seg=seg, subd=1, scale=(s, s, s)); apply_all(o); return O(o)
KHUM = [(0.001, 0), (0.18, 0.02), (0.32, 0.3), (0.37, 0.55), (0.3, 0.84), (0.17, 0.95), (0.2, 1.02), (0.16, 1.03), (0.13, 0.97), (0.001, 0.95)]
JUG = [(0.001, 0), (0.08, 0), (0.12, 0.1), (0.13, 0.2), (0.08, 0.3), (0.045, 0.38), (0.06, 0.43), (0.04, 0.43), (0.001, 0.41)]
BOWL = [(0.001, 0), (0.05, 0), (0.1, 0.04), (0.14, 0.085), (0.135, 0.095), (0.12, 0.088), (0.08, 0.05), (0.001, 0.035)]
TANDYR = [(0.6, 0), (0.62, 0.12), (0.56, 0.6), (0.44, 0.88), (0.3, 1.0), (0.24, 1.02), (0.2, 0.96)]
TX_, TZ_ = w / 2 - 1.5, 2.6
o = lat('tandyr', TANDYR, YARDW, P3(TX_, TZ_, 0), 0.484); ADOBE.add(o.name)  # Ø = 2×0,62×0,484 ≈ 0,60 м (R09p: тандырлар Ø60 және 42 см)
O(sphere('hole', P3(TX_, TZ_, 0.49), 0.1, (1, 1, 0.1), DARK, subd=0))
o = rbox('nanboard', P3(TX_ - 0.6, TZ_ - 0.75, 0.5), (1.0, 0.45, 0.05), WOLD, 0.02); O(o)
for dx in (-0.4, 0.4):
    for dz in (-0.18, 0.18): O(rbox('nbleg', P3(TX_ - 0.6 + dx, TZ_ - 0.75 + dz, 0.24), (0.05, 0.05, 0.48), WOLD, 0.01, segs=1))
for i in range(3): O(sphere('nan', P3(TX_ - 0.88 + i * 0.28, TZ_ - 0.75, 0.55), 0.12, (1, 1, 0.3), BREAD, subd=1))
for i, (x, z) in enumerate([(-1.0, 1.0), (-1.55, 1.35), (-0.45, 1.45)]): lat('khum', KHUM, CLAY, P3(x, z, 0), [0.85, 0.65, 0.5][i])
for x, z in [(w / 2 - 2.6, 1.3), (w / 2 - 2.95, 1.55)]: lat('jug', JUG, CLAY, P3(x, z, 0), 1.3)
# айуан: ағаш бағаналар + қамыс бойра шатыр (болжам) — сәкі (суфа 20–40 см, S16) үстінде
SX, SZ = -2.6, 3.7
o = rbox('sufa', P3(SX, SZ, 0.17), (3.2, 2.1, 0.34), YARDW, 0.06, segs=2); apply_all(o); O(adobe(o, 0.03, 0.015, 0.06))
for (dx, dz) in [(-1.5, -0.95), (1.5, -0.95), (-1.5, 0.95), (1.5, 0.95)]:
    O(capsule('post', P3(SX + dx, SZ + dz, 0.3), P3(SX + dx + random.uniform(-0.04, 0.04), SZ + dz, 2.55), 0.075, WOLD))
for dx in (-1.6, 1.6): O(capsule('beam2', P3(SX + dx, SZ - 1.1, 2.55), P3(SX + dx, SZ + 1.1, 2.55), 0.08, WDARK))
def sheet(name, cx, cz, y, sx, sz, nx, nz, m, fn, thick=0.03):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=nx, y_subdivisions=nz, size=1, location=(0, 0, 0)); o = bpy.context.object; o.name = name
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts:
        lx, lz = v.co.x * sx, v.co.y * sz; v.co.x, v.co.y = lx, lz; v.co.z = fn(lx, lz)
    bm.to_mesh(o.data); bm.free(); o.location = P3(cx, cz, y); o.data.materials.append(m)
    if thick: sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = thick; apply_all(o)
    for p in o.data.polygons: p.use_smooth = True
    return O(o)
sheet('awning', SX, SZ, 2.66, 3.6, 2.5, 36, 24, REED, lambda x, z: -0.07 * (1 - (x / 1.8) ** 2) + 0.012 * math.sin(z * 11), 0.04)
sheet('rug', SX, SZ, 0.355, 2.9, 1.9, 40, 26, RUG1, lambda x, z: -min(0.3, max(0, abs(x) - 1.45) * 1.1), 0.02)
for i, x in enumerate([-0.9, 0.0, 0.9]): O(sphere('cushion', P3(SX + x, SZ - 0.72, 0.47), 0.2, (1.25, 0.55, 0.5), [RUG2, FELT, RUG2][i], subd=2))
o = rbox('table', P3(SX, SZ + 0.05, 0.5), (1.0, 0.7, 0.06), WOOD, 0.02); O(o)
for (dx, dz) in [(-0.42, -0.28), (0.42, -0.28), (-0.42, 0.28), (0.42, 0.28)]: O(rbox('tleg', P3(SX + dx, SZ + 0.05 + dz, 0.43), (0.06, 0.06, 0.14), WOOD, 0.01, segs=1))
for (dx, dz, m) in [(-0.25, -0.1, BLUE), (0.15, 0.12, GLAZE), (0.3, -0.15, GLAZE)]: lat('bowl', BOWL, m, P3(SX + dx, SZ + 0.05 + dz, 0.535), 1.2)
O(sphere('nan2', P3(SX - 0.05, SZ + 0.18, 0.56), 0.12, (1, 1, 0.28), BREAD, subd=1))
# кептірілетін киіз бен кілем (арқан + екі бағана)
RX0, RX1, RZ = -w / 2 + 0.9, -w / 2 + 4.9, 0.6
for x in (RX0, RX1): O(capsule('rpost', P3(x, RZ, 0), P3(x, RZ, 2.1), 0.055, WOLD))
O(tube('rope', [P3(RX0, RZ, 2.05), P3((RX0 + RX1) / 2, RZ, 1.9), P3(RX1, RZ, 2.05)], 0.014, TIE))
for i, (x, m) in enumerate([(RX0 + 2.0, FELT)]):
    o = sheet('hang', x, RZ, 0, 1.5, 1.15, 16, 24, m, lambda a, b, i=i: 0.05 * math.sin(a * 5 + i) * (0.6 - b), 0.015)
    o.rotation_euler = (math.radians(-90), 0, 0); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=True)
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; o.location.z += 1.95 - max(v.z for v in bb)
# тоқылған себеттер
def basket(x, z, r=0.28, h=0.32, m=WICKER):
    lat('basket', [(0.001, 0), (r * 0.8, 0), (r, h * 0.5), (r * 1.08, h), (r * 0.98, h), (r * 0.9, h * 0.5), (r * 0.72, 0.03), (0.001, 0.03)], m, P3(x, z, 0))
    O(torus('brim', P3(x, z, h), r * 1.06, 0.022, WDARK))
basket(w / 2 - 1.1, -0.1); basket(w / 2 - 0.95, 0.45, 0.22, 0.26)
APR = mat('apricot', '#e8952e', 0.6)
for i in range(5): O(sphere('apricot', P3(w / 2 - 1.1 + random.uniform(-0.12, 0.12), -0.1 + random.uniform(-0.12, 0.12), 0.31), 0.06, (1, 1, 0.9), APR, subd=1))
# отын жинағы
for a in range(3):
    for b in range(5 - a):
        zz = 4.4 + b * 0.17 + a * 0.085
        O(capsule('log', P3(-w / 2 + 0.6, zz, 0.08 + a * 0.15), P3(-w / 2 + 1.6 + random.uniform(-0.1, 0.1), zz, 0.08 + a * 0.15), random.uniform(0.065, 0.085), random.choice([WOOD, WOLD])))
# қамыс бумалары — байлаулы
for k in range(5):
    bx, bz = w / 2 - 0.62, -0.2 + k * 0.3
    O(capsule('reed', P3(bx, bz, 0.0), P3(bx + 0.12 + random.uniform(-0.04, 0.04), bz, 2.0), 0.1, BUND, r2=0.06))
    for yy in (0.6, 1.4): O(torus('tie', P3(bx + 0.12 * yy / 2.0, bz, yy), 0.095 - yy * 0.015, 0.014, TIE))
# сатыбасқыш
lx, lz = B['x1'] - 1.0, B['z1'] + 0.55
for s in (-0.25, 0.25): O(capsule('lrail', P3(lx + s, lz + 0.55, 0.0), P3(lx + s, lz - 0.02, 3.75), 0.045, WOLD))
for k in range(8): O(capsule('rung', P3(lx - 0.25, lz + 0.5 - k * 0.07, 0.3 + k * 0.45), P3(lx + 0.25, lz + 0.5 - k * 0.07, 0.3 + k * 0.45), 0.03, WOOD))

# ---------- Kenney (CC0) заттары ----------
def kenney(pack, name, loc, size, rot=0.0):
    p = os.path.join(K, pack, 'Models', 'GLB format', name + '.glb'); before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=p); new = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in new: o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    if len(new) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    k = size / max(o.dimensions); o.scale = (k, k, k); bpy.ops.object.transform_apply(scale=True)
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; o.location = (loc[0], loc[1], loc[2] - min(v.z for v in bb)); o.rotation_euler = (0, 0, rot)
    for p_ in o.data.polygons: p_.use_smooth = True
    o.name = 'k_' + name; return O(o)
if not LITE:
  kenney('food-kit', 'mortar-pestle', P3(0.15, 1.0, 0), 0.4, 0.3)
  kenney('survival-kit', 'bucket', P3(w / 2 - 2.3, 0.85, 0), 0.4)
  kenney('food-kit', 'bag', P3(w / 2 - 1.2, 3.8, 0), 0.65, 0.4); kenney('food-kit', 'bag', P3(w / 2 - 1.7, 4.15, 0), 0.52, -0.3); kenney('food-kit', 'bag-flat', P3(w / 2 - 1.3, 4.5, 0), 0.6, 0.2)
  kenney('survival-kit', 'rock-sand-a', P3(3.0, 4.7, 0), 0.5, 0.7); kenney('survival-kit', 'rock-sand-a', P3(-5.0, 5.9, 0), 0.4, 2.0)

# ---------- полигон бюджеті ----------
SKIP = {'cushion', 'table', 'tleg', 'bowl', 'nan2', 'rpost', 'rope', 'hang', 'basket', 'brim', 'apricot', 'log', 'tie', 'reed', 'stud', 'ground', 'nanboard', 'nbleg', 'nan'}
if LITE:
    keep = []
    for o in objs:
        if o.name.split('.')[0] in SKIP: bpy.data.objects.remove(o, do_unlink=True)
        else: keep.append(o)
    objs[:] = keep
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
for o in objs:
    apply_all(o)
    nm_ = o.name.split('.')[0]
    cap = 5000 if nm_ in ('walls', 'yardwalls') else 1400 if o.name in ADOBE else 1400 if nm_ in ('awning', 'rug', 'hang') else 900 if nm_.startswith('k_') else 650 if nm_ in ('khum', 'jug', 'tandyr', 'basket') else 260
    if LITE: cap = 1100 if nm_ in ('walls', 'yardwalls') else 300 if o.name in ADOBE else 300 if nm_ in ('awning', 'rug') else 200 if nm_ in ('khum', 'jug', 'tandyr') else 56
    if o.type == 'MESH' and o.name != 'ground' and tris(o) > cap:
        dm = o.modifiers.new('dec', 'DECIMATE'); dm.ratio = cap / tris(o); apply_all(o)
# ---------- тозу (vertex color 'Wear') ----------
for o in objs:
    if o.type != 'MESH' or not o.data.materials: continue
    n0 = o.data.materials[0].name
    if not n0.startswith(('plaster', 'roof', 'ground')): continue
    me = o.data; ca = me.color_attributes.new('Wear', 'FLOAT_COLOR', 'CORNER')
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = o.matrix_world @ me.vertices[me.loops[li].vertex_index].co
            blot = 0.5 + 0.5 * math.sin(co.x * 2.3 + co.z * 1.7) * math.sin(co.y * 1.9 - co.x * 0.7)
            if n0 == 'ground':
                px, pz = co.x, -co.y; t = max(0, min(1, (pz - A['z1']) / (d / 2 - A['z1']))); lx_ = -1.9 + (1.5 + 1.9) * t
                path = math.exp(-((px - lx_) ** 2) / 0.5) * (1 if pz < d / 2 + 1.5 else 0)
                inside = 1 if (-w / 2 < px < w / 2 and back < pz < d / 2) else 0
                k = (0.9 + 0.08 * blot) * (1.0 if inside else 0.94) + 0.2 * path
                c = (k * 1.02, k, k * 0.95)
            else:
                z = co.z; base = 0.62 + 0.38 * min(1, max(0, z - 0.05) / 0.8) ** 0.7
                k = base * (0.94 + 0.08 * blot); top = 1.04 if (z > H - 0.1 or (n0 == 'plaster_yard' and z > 1.95)) else 1.0
                c = (k * top, k * 0.97 * top, k * 0.92 * top)
            ca.data[li].color = (*c, 1)
    me.color_attributes.active_color = ca
for o in objs:
    if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.startswith(('plaster', 'roof', 'ground')):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.cube_project(cube_size=1.0); bpy.ops.object.mode_set(mode='OBJECT')

if not LITE:
    # ---------- масштаб үшін кейіпкер (экспортқа кірмейді) ----------
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', 'public', 'models', 'cozy', 'person3_hero.glb'))
    for o in bpy.data.objects:
        if o not in before and o.parent is None: o.location = P3(-0.2, 2.1, 0.0); o.rotation_euler = (0, 0, 0.45)

    # ---------- жарық + рендер ----------
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
    for k, v in (('use_raytracing', True), ('taa_render_samples', 64), ('use_shadows', True)):
        try: setattr(sc.eevee, k, v)
        except Exception as e: print('EEVEE', k, e)
    wd = bpy.data.worlds.new('sky'); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; bgn = nt.nodes['Background']
    grad = nt.nodes.new('ShaderNodeTexGradient'); tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.5; ramp.color_ramp.elements[0].color = hexc('#f6dcb4'); ramp.color_ramp.elements[1].color = hexc('#9cc3e8'); ramp.color_ramp.elements[1].position = 0.75
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bgn.inputs['Color']); bgn.inputs[1].default_value = 0.85
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = 4.6; L.color = (1.0, 0.8, 0.58); L.angle = math.radians(5.5)
    lo = bpy.data.objects.new('sun', L); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(62), 0, math.radians(-55))
    F = bpy.data.lights.new('fill', 'AREA'); F.energy = 1400; F.size = 16; F.color = (0.72, 0.83, 1.0)
    fo = bpy.data.objects.new('fill', F); sc.collection.objects.link(fo); fo.location = (10, -12, 12); fo.rotation_euler = (Vector((0, 0, 0)) - fo.location).to_track_quat('-Z', 'Y').to_euler()
    try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception as e: print('LOOK', e)
    cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
    def shot(name, loc, tgt, lens=30):
        cam.lens = lens; co.location = loc; co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); render(name)
    shot('courtyard', (1.2, -4.9, 1.5), (-1.8, 0.0, 0.9), 22)
    shot('courtyard_wide', (3.2, -12.5, 6.8), (-0.6, -2.2, 0.8))
    shot('courtyard_top', (-10.5, -10.0, 9.5), (0.3, 0.0, 0.5))
# ---------- экспорт (ойын environment) ----------
scene_objs = [o for o in objs if o.type == 'MESH']
# статиканы материал бойынша біріктіру (draw call-дар азаяды)
from collections import defaultdict
groups = defaultdict(list)
for o in scene_objs: groups[o.data.materials[0].name if (o.data.materials and o.name != 'ground') else o.name].append(o)
scene_objs = []
for k, g in groups.items():
    j = join_into(g[0], g[1:]) if len(g) > 1 else g[0]; j.name = 'm_' + k; scene_objs.append(j)
print('DRAWS', len(scene_objs), 'MATS', len({m.name for o in scene_objs for m in o.data.materials}))
print('TRIS', sum(tris(o) for o in scene_objs), 'OBJS', len(scene_objs))
print('GLB', export_glb('house2' if LITE else 'courtyard', scene_objs))
