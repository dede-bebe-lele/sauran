# Ауласы бар тұрғын үй (R09p 2009: бөлмелер 5,8×3,6 және 3,6×2,8 м; қамыс төбе; тандыр). Жоспар Houses.jsx-пен бірдей.
# Blender координаты: (x, -z_three, y). Материал аттары three.js-те өз материалдарымызға ауыстырылады.
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from mathutils import Vector
reset()
T = 0.6; H = 3.3; w, d = 12, 11; back = -d / 2
A = dict(x0=-w / 2, x1=-w / 2 + 5.8 + 2 * T, z0=back, z1=back + 3.6 + 2 * T, door=(0.6, 1.1))
B = dict(x0=A['x1'] + 0.4, x1=A['x1'] + 0.4 + 3.6 + 2 * T, z0=back, z1=back + 2.8 + 2 * T, door=(0, 1.0))
M = dict(plaster=mat('plaster', '#e9cfa6', 0.92), yard=mat('plaster_yard', '#d9b98e', 0.95), roof=mat('roof', '#e2c497', 0.95), wood=mat('wood', '#9a6a3e', 0.7),
         wdark=mat('wood_dark', '#6e4628', 0.7), clay=mat('clay', '#c27c52', 0.6), iron=mat('iron', '#3a3532', 0.4, metal=0.6), dark=mat('dark', '#24160e', 1.0),
         rug=mat('rug', '#b8402f', 0.95, sheen=1.0), rug2=mat('rug2', '#2f6db5', 0.95, sheen=1.0), cush=mat('cushion', '#f2b63c', 0.9, sheen=1.0), reed=mat('reed', '#d6bb7c', 0.95), stone=mat('stone', '#bdb3a3', 0.9))
objs = []
def O(o): objs.append(o); return o
def P3(x, z, y): return (x, -z, y)  # three (x, y, z) → blender

def wall(x0, z0, x1, z1, h, t, m, gap=None, bev=0.14):
    L = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / L, (z1 - z0) / L
    segs = [(0, L)] if not gap else [(0, L / 2 + gap[0] - gap[1] / 2), (L / 2 + gap[0] + gap[1] / 2, L)]
    for a, b in segs:
        if b - a < 0.05: continue
        cx, cz = x0 + ux * (a + b) / 2, z0 + uz * (a + b) / 2
        O(rbox('wall', P3(cx, cz, h / 2), (b - a + t * 0.98, t, h), m, bev, rot=(0, 0, math.atan2(-uz, ux))))
def room(R):
    for args in [(R['x0'], R['z0'] + T / 2, R['x1'], R['z0'] + T / 2, None), (R['x0'] + T / 2, R['z0'], R['x0'] + T / 2, R['z1'], None), (R['x1'] - T / 2, R['z0'], R['x1'] - T / 2, R['z1'], None), (R['x0'], R['z1'] - T / 2, R['x1'], R['z1'] - T / 2, R['door'])]:
        wall(*args[:4], H, T, M['plaster'], args[4])
    W, D = R['x1'] - R['x0'], R['z1'] - R['z0']; cx, cz = (R['x0'] + R['x1']) / 2, (R['z0'] + R['z1']) / 2
    O(rbox('roof', P3(cx, cz, H + 0.17), (W + 0.3, D + 0.3, 0.34), M['roof'], 0.12))
    for (rx, rz, rw, rd) in [(cx, R['z0'] - 0.05, W + 0.3, 0.24), (cx, R['z1'] + 0.05, W + 0.3, 0.24), (R['x0'] - 0.05, cz, 0.24, D + 0.3), (R['x1'] + 0.05, cz, 0.24, D + 0.3)]:
        O(rbox('rim', P3(rx, rz, H + 0.46), (rw, rd, 0.3), M['roof'], 0.1))
    n = int(W / 0.62)
    for k in range(n):  # арқалық ұштары
        x = R['x0'] + 0.35 + k * (W - 0.7) / (n - 1); O(capsule('beam', P3(x, R['z1'] - 0.1, H - 0.08), P3(x, R['z1'] + 0.35, H - 0.08), 0.075, M['wdark']))
    # есік: жақтау + екі жарма (тақтай + шегелер), табалдырық тас
    dc = cx + R['door'][0]; dw = R['door'][1]; zf = R['z1'] - T / 2
    O(rbox('lintel', P3(dc, zf, 2.18), (dw + 0.36, T + 0.12, 0.2), M['wood'], 0.04))
    for s in (-1, 1): O(rbox('jamb', P3(dc + s * (dw / 2 + 0.07), zf, 1.05), (0.14, T + 0.08, 2.1), M['wood'], 0.03))
    O(rbox('inside', P3(dc, R['z1'] - T + 0.05, 1.05), (dw, 0.04, 2.1), M['dark'], 0.0, segs=1))
    for s in (-1, 1):  # жармалар сыртқа ~110° ашық, топсасы есік шетінде
        phi = math.radians(108); hx, hz = dc + s * dw / 2, zf + T / 2
        dx, dz = -s * math.cos(phi), math.sin(phi)  # three xz бағыты
        cxl, czl = hx + dx * dw / 4, hz + dz * dw / 4
        rotz = math.atan2(-dz, dx)
        O(rbox('leaf', P3(cxl, czl, 1.02), (dw / 2, 0.07, 2.0), M['wdark'], 0.03, rot=(0, 0, rotz)))
        for yy in (0.4, 1.0, 1.6):
            for t in (0.3, 0.7): O(sphere('stud', P3(hx + dx * dw / 2 * t + 0.0, hz + dz * dw / 2 * t + 0.045, yy), 0.028, (1, 1, 1), M['iron'], subd=0, seg=10, rings=6))
    O(rbox('step', P3(dc, R['z1'] + 0.35, 0.07), (dw + 0.5, 0.6, 0.14), M['stone'], 0.05))
    # кішкене терезе + панджара
    wx = cx + (-1.5 if R['door'][0] > 0 else 1.3)
    O(rbox('win', P3(wx, R['z1'] + 0.005, 1.8), (0.62, 0.04, 0.62), M['dark'], 0.0, segs=1))
    O(rbox('winframe', P3(wx, R['z1'] + 0.03, 1.8), (0.74, 0.06, 0.08), M['wood'], 0.02)); O(rbox('winframe', P3(wx, R['z1'] + 0.03, 2.14), (0.74, 0.06, 0.08), M['wood'], 0.02)); O(rbox('winframe', P3(wx, R['z1'] + 0.03, 1.46), (0.74, 0.06, 0.08), M['wood'], 0.02))
    for k in (-0.18, 0, 0.18):
        O(rbox('lat', P3(wx + k, R['z1'] + 0.04, 1.8), (0.04, 0.05, 0.62), M['wood'], 0.01)); O(rbox('lat', P3(wx, R['z1'] + 0.04, 1.8 + k), (0.62, 0.05, 0.04), M['wood'], 0.01))
    O(rbox('spout', P3(R['x1'] - 0.5, R['z1'] + 0.35, H + 0.24), (0.16, 0.7, 0.12), M['wood'], 0.03))
room(A); room(B)
# аула қоршауы (қақпасымен)
for (x0, z0, x1, z1, gap) in [(B['x1'], back + 0.25, w / 2, back + 0.25, None), (w / 2 - 0.25, back, w / 2 - 0.25, d / 2, None), (-w / 2 + 0.25, A['z1'], -w / 2 + 0.25, d / 2, None), (-w / 2, d / 2 - 0.25, w / 2, d / 2 - 0.25, (1.5, 1.8))]:
    wall(x0, z0, x1, z1, 2.2, 0.5, M['yard'], gap, bev=0.2)
O(rbox('gate', P3(1.5 + 0.9 - 0.75 * math.cos(1.1), d / 2 - 0.25 - 0.75 * math.sin(1.1), 1.0), (1.55, 0.09, 1.95), M['wdark'], 0.03, rot=(0, 0, 1.1)))
# аула: тандыр, хұмдар, отын, қамыс, сәкі+кілем+жастық, сатыбасқыш
O(lathe('tandyr', [(0.62, 0), (0.62, 0.15), (0.55, 0.7), (0.4, 0.95), (0.26, 1.02), (0.22, 0.97)], M['clay'], loc=P3(w / 2 - 1.6, 2.2, 0)))
O(sphere('tandyrhole', P3(w / 2 - 1.6, 2.2, 1.0), 0.2, (1, 1, 0.15), M['dark'], subd=0))
for (x, z, s) in [(-1.2, 1.8, 0.8), (-1.9, 2.3, 0.6)]:
    O(lathe('khum', [(0.001, 0), (0.18, 0.02), (0.32, 0.3), (0.37, 0.55), (0.3, 0.84), (0.17, 0.95), (0.2, 1.02), (0.16, 1.03)], M['clay'], loc=P3(x, z, 0), scale=(s, s, s)))
for a in range(3):
    for b in range(4 - a): O(capsule('log', P3(-w / 2 + 0.7 - 0.5, 3.6 + b * 0.17 + a * 0.085, 0.09 + a * 0.15), P3(-w / 2 + 0.7 + 0.5, 3.6 + b * 0.17 + a * 0.085, 0.09 + a * 0.15), 0.075, M['wood']))
for k in range(6): O(capsule('reed', P3(w / 2 - 0.65, -0.5 + k * 0.36, 0.0), P3(w / 2 - 0.55, -0.5 + k * 0.36, 2.0), 0.17, M['reed'], r2=0.12))
O(rbox('sufa', P3(-2.2, 3.8, 0.2), (2.4, 1.6, 0.4), M['yard'], 0.12)); O(rbox('rug', P3(-2.2, 3.8, 0.43), (2.1, 1.3, 0.05), M['rug'], 0.02))
for x in (-2.9, -1.5): O(sphere('cushion', P3(x, 3.25, 0.58), 0.22, (1.3, 0.55, 0.7), M['cush'], subd=1))
lx, lz = B['x1'] - 1.0, B['z1'] + 0.55
for s in (-0.25, 0.25): O(capsule('rail', P3(lx + s, lz + 0.55, 0.0), P3(lx + s, lz - 0.02, 3.75), 0.045, M['wood']))
for k in range(8): O(capsule('rung', P3(lx - 0.25, lz + 0.5 - k * 0.07, 0.3 + k * 0.45), P3(lx + 0.25, lz + 0.5 - k * 0.07, 0.3 + k * 0.45), 0.03, M['wood']))

# бір нысан + материалдар бойынша
for o in objs: apply_all(o)
house = join_into(objs[0], objs[1:]); house.name = 'house'
tris = sum(len(p.vertices) - 2 for p in house.data.polygons); print('TRIS', tris)
if tris > 11000:
    dm = house.modifiers.new('dec', 'DECIMATE'); dm.ratio = 11000 / tris
    bpy.ops.object.select_all(action='DESELECT'); house.select_set(True); bpy.context.view_layer.objects.active = house; bpy.ops.object.modifier_apply(modifier='dec')
print('TRIS after', sum(len(p.vertices) - 2 for p in house.data.polygons))
studio(target=(0, 0, 1.5), dist=24, h=11, yaw=-0.6, res=(1100, 760))
render('house')
studio_cam = bpy.context.scene.camera
print('GLB', export_glb('house', [house]))
