# Blender көмекшілері: материалдар, жұмсақ бөлшектер, рендер, GLB экспорт.
import bpy, bmesh, math, os
from mathutils import Vector

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, '..', 'public', 'models', 'cozy')
REN = os.path.join(ROOT, 'renders')
os.makedirs(OUT, exist_ok=True); os.makedirs(REN, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def hexc(h):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), 1)

_MATS = {}
def mat(name, color, rough=0.6, metal=0.0, sheen=0.0, sss=0.0, coat=0.0, emit=None, emit_s=0.0):
    if name in _MATS: return _MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = hexc(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in (('Sheen Weight', sheen), ('Subsurface Weight', sss), ('Coat Weight', coat)):
        if k in b.inputs: b.inputs[k].default_value = v
    if sss and 'Subsurface Radius' in b.inputs: b.inputs['Subsurface Radius'].default_value = (0.08, 0.04, 0.03)
    if emit:
        b.inputs['Emission Color'].default_value = hexc(emit); b.inputs['Emission Strength'].default_value = emit_s
    _MATS[name] = m; return m

def _finish(o, m, subd=1, smooth=True):
    if m: o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if subd:
        mod = o.modifiers.new('sub', 'SUBSURF'); mod.levels = subd; mod.render_levels = subd
    return o

def sphere(name, loc, r, scale=(1, 1, 1), m=None, subd=1, seg=24, rings=16, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=rings, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scale; return _finish(o, m, subd)

def capsule(name, a, b, r, m=None, subd=1, r2=None):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=L, vertices=20, location=(a + b) / 2)
    o = bpy.context.object; o.name = name
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    if r2 is not None:  # конус
        bm = bmesh.new(); bm.from_mesh(o.data)
        for v in bm.verts:
            if v.co.z > 0: v.co.x *= r2 / r; v.co.y *= r2 / r
        bm.to_mesh(o.data); bm.free()
    _finish(o, m, 0)
    # ұштарына жарты шар
    for p, rr in ((a, r), (b, r2 if r2 is not None else r)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=rr, location=p, segments=20, ring_count=12); s = bpy.context.object; _finish(s, m, 0); join_into(o, [s])
    for p in o.data.polygons: p.use_smooth = True
    return o

def lathe(name, prof, m=None, seg=40, loc=(0, 0, 0), subd=1, scale=(1, 1, 1)):
    """prof: [(r, z)] — ось Z бойынша айналдыру."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for (r, z) in prof:
        ring = [bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)]; rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = loc; o.scale = scale
    me.flip_normals() if False else None
    return _finish(o, m, subd)

def torus(name, loc, R, r, m=None, rot=(0, 0, 0), arc=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=48, minor_segments=12)
    o = bpy.context.object; o.name = name; o.scale = scale; return _finish(o, m, 0)

def rbox(name, loc, size, m=None, bevel=0.05, rot=(0, 0, 0), segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    mod = o.modifiers.new('bev', 'BEVEL'); mod.width = bevel; mod.segments = segs; mod.limit_method = 'NONE'
    _finish(o, m, 0)
    return o

def join_into(target, others):
    bpy.ops.object.select_all(action='DESELECT')
    for o in others: o.select_set(True)
    target.select_set(True); bpy.context.view_layer.objects.active = target; bpy.ops.object.join(); return target

def apply_all(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        if m.type != 'ARMATURE':
            try: bpy.ops.object.modifier_apply(modifier=m.name)
            except RuntimeError: o.modifiers.remove(m)

def studio(target=(0, 0, 0.8), dist=4.2, h=1.6, yaw=-0.5, res=(720, 900), sun=True):
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.film_transparent = False
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = hexc('#f6e7cf'); bg.inputs[1].default_value = 0.9
    tx, ty, tz = target
    cam = bpy.data.cameras.new('cam'); cam.lens = 55; co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co)
    co.location = (tx + math.sin(yaw) * dist, ty - math.cos(yaw) * dist, tz + h)
    d = Vector(target) - co.location; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
    if sun:
        L = bpy.data.lights.new('sun', 'SUN'); L.energy = 3.2; L.color = (1.0, 0.86, 0.7); L.angle = math.radians(12)
        lo = bpy.data.objects.new('sun', L); bpy.context.collection.objects.link(lo); lo.rotation_euler = (math.radians(50), math.radians(-25), math.radians(-35))
    A = bpy.data.lights.new('fill', 'AREA'); A.energy = 260; A.size = 4; A.color = (0.8, 0.88, 1.0)
    ao = bpy.data.objects.new('fill', A); bpy.context.collection.objects.link(ao); ao.location = (tx - 3, ty - 3, tz + 3); ao.rotation_euler = (Vector((tx, ty, tz)) - ao.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); fl = bpy.context.object; fl.data.materials.append(mat('floor', '#e9d3ad', 0.9))
    return co

def render(name):
    sc = bpy.context.scene; sc.render.filepath = os.path.join(REN, name + '.png'); bpy.ops.render.render(write_still=True); return sc.render.filepath

def export_glb(name, objs, anim=False):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    p = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=p, use_selection=True, export_apply=True, export_animations=anim, export_animation_mode='ACTIONS', export_yup=True, export_texcoords=True, export_normals=True, export_materials='EXPORT')
    return p

def tube(name, pts, r, m=None):
    """Нүктелер бойымен жұмсақ түтік (күлкі, қас, жиек)."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (p[0], p[1], p[2], 1)
    sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
    o = bpy.context.object
    if m: o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o

def collapse_materials(o, groups=None):
    """Тегіс түсті материалдарды vertex color-ға көшіріп, 3 материалға біріктіру: matte / glossy / glow."""
    me = o.data
    if 'Col' not in me.color_attributes: me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    col = me.color_attributes['Col']
    info = []
    for m in me.materials:
        b = m.node_tree.nodes.get('Principled BSDF'); c = list(b.inputs['Base Color'].default_value)
        r = b.inputs['Roughness'].default_value; e = b.inputs['Emission Strength'].default_value if 'Emission Strength' in b.inputs else 0
        info.append((c, 'glow' if e > 0.1 else ('glossy' if r < 0.5 or b.inputs['Metallic'].default_value > 0.3 else 'matte')))
    new = {'matte': mat('V_matte', '#ffffff', 0.72, sheen=0.4), 'glossy': mat('V_glossy', '#ffffff', 0.3, coat=0.5), 'glow': mat('V_glow', '#ffffff', 0.2, emit='#ffffff', emit_s=0.6)}
    for k, m in new.items():
        m.node_tree.nodes.get('Principled BSDF')
        # vertex color → base color
        nt = m.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    for poly in me.polygons:
        c, kind = info[poly.material_index]
        for li in poly.loop_indices: col.data[li].color = c
    order = ['matte', 'glossy', 'glow']; idx = [order.index(k) for _, k in info]
    for poly in me.polygons: poly.material_index = idx[poly.material_index] + 100
    me.materials.clear()
    for k in order: me.materials.append(new[k])
    for poly in me.polygons: poly.material_index -= 100
