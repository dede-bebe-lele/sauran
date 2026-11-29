# Уютты ағаш: иілген діңгек + бұтақтар (түтік), тәж — жапырақ «бұлттары» (дисплейс + түс градиенті). Түрі белгісіз (Рұзбихан: «әр түрлі әдемі ағаштар») → болжам.
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from mathutils import Vector
reset(); random.seed(int(sys.argv[-1]) if sys.argv[-1].isdigit() else 3)
variant = sys.argv[-1] if sys.argv[-1].isdigit() else '1'
bark = mat('bark', '#7a5236', 0.9); leafA = mat('leafA', '#6aa23a', 0.75, sheen=0.5); leafB = mat('leafB', '#4f8a2e', 0.75, sheen=0.5); leafC = mat('leafC', '#8cc04a', 0.75, sheen=0.5)
objs = []
trunk = tube('trunk', [(0, 0, 0), (0.14, 0.03, 0.8), (-0.08, 0.06, 1.6), (0.06, 0, 2.5)], 0.22, bark); objs.append(trunk)
# діңгек түбін жуандату
objs.append(lathe('root', [(0.34, 0), (0.24, 0.25), (0.19, 0.5)], bark, subd=1))
tips = []
for k in range(4):
    a = k * math.pi / 2 + random.uniform(-0.4, 0.4); L = random.uniform(0.9, 1.3); z0 = random.uniform(1.4, 2.0)
    p1 = (math.cos(a) * L * 0.5, math.sin(a) * L * 0.5, z0 + 0.45); p2 = (math.cos(a) * L, math.sin(a) * L, z0 + 0.8)
    objs.append(tube('branch', [(0, 0, z0), p1, p2], 0.07, bark)); tips.append(p2)
# тәж: үлкен орталық + бұтақ ұштарындағы бұлттар
clusters = [((0, 0, 3.0), 1.25)] + [((t[0] * 1.05, t[1] * 1.05, t[2] + 0.3), random.uniform(0.75, 0.95)) for t in tips] + [((random.uniform(-0.4, 0.4), random.uniform(-0.4, 0.4), 3.7), 0.85)]
tex = bpy.data.textures.new('n', 'CLOUDS'); tex.noise_scale = 0.35
for i, (c, r) in enumerate(clusters):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=4, location=c); o = bpy.context.object
    d = o.modifiers.new('disp', 'DISPLACE'); d.texture = tex; d.strength = 0.22; d.mid_level = 0.5
    o.scale = (1, 1, 0.82); o.data.materials.append([leafA, leafB, leafC][i % 3])
    for p in o.data.polygons: p.use_smooth = True
    objs.append(o)
    # «гүлді қырыққабат»: үстіңгі жартыда ұсақ жапырақ топтары
    for j in range(7):
        a = random.uniform(0, 2 * math.pi); el = random.uniform(0.15, 1.2)
        q = (c[0] + math.cos(a) * math.cos(el) * r * 0.85, c[1] + math.sin(a) * math.cos(el) * r * 0.85, c[2] + math.sin(el) * r * 0.7)
        bpy.ops.mesh.primitive_ico_sphere_add(radius=r * random.uniform(0.38, 0.5), subdivisions=3, location=q); b = bpy.context.object
        b.data.materials.append([leafC, leafA, leafB][(i + j) % 3])
        for p in b.data.polygons: p.use_smooth = True
        objs.append(b)
for o in objs: apply_all(o)
tree = join_into(objs[0], objs[1:]); tree.name = 'tree'
collapse_materials(tree)
# тәжге градиент: асты күңгірт, үсті ашық (vertex color-ды көбейту)
me = tree.data; col = me.color_attributes['Col']
for poly in me.polygons:
    for li in poly.loop_indices:
        z = me.vertices[me.loops[li].vertex_index].co.z
        if z > 2.0:
            k = 0.72 + 0.4 * min(1, (z - 2.0) / 2.4); c = col.data[li].color; col.data[li].color = (c[0] * k, c[1] * k, c[2] * k, 1)
tris = sum(len(p.vertices) - 2 for p in me.polygons); print('TRIS', tris)
me = tree.data
if tris > 5000:
    dm = tree.modifiers.new('dec', 'DECIMATE'); dm.ratio = 5000 / tris; bpy.ops.object.select_all(action='DESELECT'); tree.select_set(True); bpy.context.view_layer.objects.active = tree; bpy.ops.object.modifier_apply(modifier='dec')
for p in me.polygons: p.use_smooth = True
studio(target=(0, 0, 2.2), dist=8.5, h=1.2, yaw=-0.5, res=(700, 800))
render('tree' + variant)
print('GLB', export_glb('tree' + variant, [tree]))
