# Usage : python3 scripts/3d/accueil/splash.py, puis python3 scripts/3d/accueil/range.py
# La couronne de sauce de l'écran 1 : des gouttes fondues ensemble (métaballes), en un seul maillage lisse. Rayon du bol = 1.
import bpy, math, os, random, struct
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(11)
mb = bpy.data.metaballs.new('s'); mb.resolution = .034; mb.render_resolution = .034; mb.threshold = .32
o = bpy.data.objects.new('s', mb); bpy.context.scene.collection.objects.link(o)
def goutte(x, y, z, r):
    e = mb.elements.new(); e.co = (x, y, z); e.radius = r * 1.75
N = 11
bras = []
for i in range(N):
    a = i / N * 2 * math.pi + random.uniform(-.12, .12)
    bras.append((a, (1.5, .85, 1.18, .78, 1.38, .95, 1.62, .8, 1.25, .9, 1.1)[i], random.uniform(.5, .74), random.uniform(-.16, .16)))
ecart = lambda a, b: (a - b + math.pi) % (2 * math.pi) - math.pi
def chemin(s, ev):  # s : de 0 (surface) à 1 (pointe) ; évasement
    return .6 + ev * s ** 1.7
# le voile : une paroi fine, plus haute près de chaque bras
for j in range(76):
    a = j / 76 * 2 * math.pi
    h = .3 + sum(.42 * H * math.exp(-(ecart(a, b) / .2) ** 2) for b, H, _, _ in bras)
    ev = .34
    for k in range(int(h / .055) + 1):
        z = k * .055
        r = chemin(z / 1.5, ev * 1.6)
        goutte(math.cos(a) * r, math.sin(a) * r, z, .062 + .05 * max(0, 1 - z / .22))
# les bras : ils s'affinent, puis finissent en perle
for a, H, ev, tw in bras:
    n = 26
    for k in range(n):
        s = k / (n - 1); r = chemin(s, ev); b = a + tw * s * s; z = .1 + H * (s - .18 * s ** 3)
        goutte(math.cos(b) * r, math.sin(b) * r, z, .1 * (1 - s) ** .8 + .034)
    r = chemin(1.03, ev); goutte(math.cos(b) * r, math.sin(b) * r, z + .02, .098)
    # une ou deux perles détachées, dans l'élan du bras
    for q in range(1 + (H > 1.2)):
        s = 1.22 + q * .2; r = chemin(s, ev * .95); goutte(math.cos(b) * r, math.sin(b) * r, z + .19 + q * .19, .072 - q * .02)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(q)
m = q.modifiers.new('l', 'SMOOTH'); m.iterations = 6; m.factor = .5
m = q.modifiers.new('d', 'DECIMATE'); me.calc_loop_triangles(); m.ratio = min(1, 26000 / len(me.loop_triangles))
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); me.calc_loop_triangles()
V = np.array([v.co[:] for v in me.vertices]); Nn = np.array([v.normal[:] for v in me.vertices]); I = np.array([t.vertices[:] for t in me.loop_triangles])
# plus clair là où la sauce est fine, plus profond à la base
h = np.clip(V[:, 2] / 1.5, 0, 1)[:, None]
srgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
C = srgb('#EE7F1F') * (1 - h) + srgb('#FFB23E') * h
V = V[:, [0, 2, 1]] * [1, 1, -1]; Nn = Nn[:, [0, 2, 1]] * [1, 1, -1]
k = np.abs(V).max(); n = len(V); P = np.round(V / k * 32767).astype('<i2'); Q = np.round(Nn * 127).astype('i1')
K = np.concatenate([np.round(C), np.full((n, 1), 36)], 1).astype('u1'); W = np.concatenate([Q, np.full((n, 1), 127)], 1).astype('i1')
out = os.path.dirname(os.path.abspath(__file__)) + '/out/splash.bin'; os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'wb').write(struct.pack('<IIf', n, len(I) * 3, k) + np.concatenate([P, np.zeros((n, 1), '<i2')], 1).astype('<i2').tobytes() + W.tobytes() + K.tobytes() + I.astype('<u2').tobytes())
print('splash', len(I), 'triangles', n, 'sommets', k)
