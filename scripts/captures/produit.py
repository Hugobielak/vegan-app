"""Une brique d'avoine fictive (aucune marque) sur fond transparent, pour les captures.

  python3 scripts/captures/produit.py <etiquette.png> <sortie.png> [largeur] [samples]     (étiquette : etiquette.html, photographiée par clair.js)
"""
import os, sys
etiquette, sortie = sys.argv[1], sys.argv[2]
W, S = int(sys.argv[3]) if len(sys.argv) > 3 else 1200, int(sys.argv[4]) if len(sys.argv) > 4 else 32
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../3d'))
from kit import *
s = reset(W, round(W * 1.7), S)
s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'
world('#FFFFFF', .7)
e = empty((0, 0, 0), (0, 0, -.38))
creme, vert = mat('#FFF3DA', .5, 0, sss=0, coat=.15), mat('#2F8F55', .5, 0, sss=0, coat=.15)
box((0, 0, 1.05), (1.35, 1.0, 2.1), creme, e, .035)
box((.0, 0, .56), (1.353, 1.003, 1.115), vert, e, .035)
a, b, h = .675, .5, .6
me = bpy.data.meshes.new('toit'); me.from_pydata([(-a, -b, 2.1), (a, -b, 2.1), (a, b, 2.1), (-a, b, 2.1), (-a, 0, 2.1+h), (a, 0, 2.1+h)], [], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)])
o = link(bpy.data.objects.new('toit', me), creme, e, False); md = o.modifiers.new('b', 'BEVEL'); md.width = .025; md.segments = 4
box((0, 0, 2.78), (1.35, .05, .24), vert, e, .02)
lathe([(0, 0), (.21, 0), (.21, .05), (.17, .06), (.17, .2), (.15, .22), (0, .22)], mat('#2F8F55', .3, 0, sss=0, coat=.5), e, (0, -.27, 2.36), (.88, 0, 0))
m = mat('#FFFFFF', .5, 0, sss=0, coat=.15); n = m.node_tree; t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(etiquette)); t.extension = 'EXTEND'
bsdf = next(x for x in n.nodes if x.type == 'BSDF_PRINCIPLED'); [n.links.remove(l) for l in list(bsdf.inputs['Base Color'].links)]; n.links.new(t.outputs[0], bsdf.inputs['Base Color'])
x, z0, z1 = .645, .04, 2.0
me = bpy.data.meshes.new('face'); me.from_pydata([(-x, -.503, z0), (x, -.503, z0), (x, -.503, z1), (-x, -.503, z1)], [], [(0, 1, 2, 3)])
uv = me.uv_layers.new(); [setattr(uv.data[i], 'uv', c) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
link(bpy.data.objects.new('face', me), m, e, False)
c = camera((0, -13, 2.7), (0, 0, 1.46), 50); c.data.sensor_fit = 'VERTICAL'; c.data.sensor_height = 36; c.data.lens = 36 * 13.1 / 3.25
area((-4, -7, 6), (0, 0, 1.3), 4, 520, '#FFF9F0'); area((6, -4, 2), (0, 0, 1.3), 4, 90); area((1, 5, 6), (0, 0, 2), 3, 200)
render(sortie)
