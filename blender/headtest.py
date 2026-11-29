import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import *
from textures import face_texture
reset(); H = 1.22
img = face_texture('#f1c4a0', path=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex_out', 'face_test.png'))
m = bpy.data.materials.new('f'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.links.new(t.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.3, location=(0, 0, H), segments=64, ring_count=40); head = bpy.context.object
me = head.data; uv = me.uv_layers.active
for poly in me.polygons:
    for li in poly.loop_indices:
        p = me.vertices[me.loops[li].vertex_index].co
        uv.data[li].uv = (0.5 + p.x / 0.86, 0.5 + p.z / 0.66) if p.y < 0.02 else (0.03, 0.03)
head.data.materials.append(m)
for p in me.polygons: p.use_smooth = True
studio(target=(0, 0, H), dist=2.2, h=0.0, yaw=0.0, res=(500, 500)); render('headtest')
