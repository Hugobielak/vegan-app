"""Décors 3D des captures des stores : un vrai téléphone, des aliments et des plats, éclairés ensemble.

  python3 scripts/captures/decors.py <scène> <sortie> [hauteur] [samples] [threads] [ios|android]

ios et android n'ont pas la même largeur : les objets à cheval sur deux images sont coupés au bon endroit dans chacun.

Écrit <scène>.png (le décor), <scène>-masque.png (où l'écran se voit) et <scène>.json (ses coins). Il faut bpy.
"""
import sys, os, json, math
ici = os.path.dirname(os.path.abspath(__file__)); depot = os.path.dirname(os.path.dirname(ici)); sys.path.insert(0, os.path.join(ici, '../3d'))
scene, sortie = sys.argv[1], sys.argv[2]; H = int(sys.argv[3]) if len(sys.argv) > 3 else 717; S = int(sys.argv[4]) if len(sys.argv) > 4 else 24; TH = int(sys.argv[5]) if len(sys.argv) > 5 else 4
LARGE = (1434 if sys.argv[6:] == ['android'] else 1320) / 2868
from kit import *
from bpy_extras.object_utils import world_to_camera_view
W = round(H * (2.048 if scene == 'banniere' else LARGE)); pi = math.pi
s = reset(W, H, S, transparent=False); s.render.threads_mode = 'FIXED'; s.render.threads = TH
s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'
IMG = os.path.join(depot, 'assets/images')

# --- les objets de l'app, repris de leurs scripts -------------------------
_a = open(os.path.join(depot, 'scripts/3d/aliment.py')).read()
_outils = _a[_a.index('def outline'):_a.index('\ne=empty()\n')]; _corps = _a[_a.index('\ne=empty()\n'):_a.index('# cadrage automatique')]
_o = open(os.path.join(depot, 'scripts/3d/obj.py')).read(); _obj = _o[_o.index("if name=='scan'"):_o.index("if name[:5] in(")]
def groupe(code, loc, rot, k, **var):
    avant = set(bpy.data.objects); g = dict(globals()); g.update(var); exec(code, g)
    neufs = [o for o in bpy.data.objects if o not in avant]; e = empty(loc, rot, k)
    for o in neufs:
        if o.parent is None: o.parent = e
    DERNIER.append(e); return e
def aliment(nom, loc, k, rot=(.25, 0, 0)): return groupe(_outils + _corps, loc, rot, k, name=nom)
def objet(nom, loc, k, rot=(0, 0, 0), couleurs={}):
    code = _obj
    for a, b in couleurs.items(): code = code.replace(a, b)
    if nom == 'scan':  # la brique seule, sans le viseur
        i, j = code.index('    # viseur'), code.index('    cam.update(t=(0,0,1.36)'); code = code[:i] + "    text('avoine',.36,mat('#FFFDF6',.45,0),e,(0,-.535,.4),(math.pi/2,0,0),.015,.006)\n" + code[j:]
    return groupe(code, loc, rot, k, name=nom, cam={}, W=W)

def arrondi(w, h, r, n=14):
    P = []
    for cx, cz, a in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, pi/2), (-w/2+r, -h/2+r, pi), (w/2-r, -h/2+r, 1.5*pi)):
        P += [(cx + r*math.cos(a+i*pi/2/n), cz + r*math.sin(a+i*pi/2/n)) for i in range(n+1)]
    return P
def plaque(P, ep, m, parent, y=0, bev=.03, seg=5):
    N = len(P); v = [(x, yy, z) for yy in (y-ep/2, y+ep/2) for x, z in P]
    f = [tuple(range(N)), tuple(range(2*N-1, N-1, -1))] + [(i, i+N, (i+1) % N+N, (i+1) % N) for i in range(N)]
    me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); me.update(); o = link(bpy.data.objects.new('p', me), m, parent, False)
    if bev: md = o.modifiers.new('b', 'BEVEL'); md.width = bev; md.segments = seg; md.limit_method = 'ANGLE'
    return o
def photo(chemin, lum=.55, alpha=False):
    m = bpy.data.materials.new('photo'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = .15
    i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(chemin); i.interpolation = 'Cubic'
    k = t.nodes.new('ShaderNodeMix'); k.data_type = 'RGBA'; k.blend_type = 'MULTIPLY'; k.inputs[0].default_value = 1; k.inputs[7].default_value = (.5, .5, .5, 1)
    t.links.new(i.outputs[0], k.inputs[6]); t.links.new(k.outputs[2], b.inputs['Base Color'])
    t.links.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = lum
    if alpha: t.links.new(i.outputs[1], b.inputs['Alpha'])
    return m
def quad(w, h, m, parent, y=0, P=None):
    """Surface texturée face à -y ; P : contour, sinon un rectangle."""
    P = P or [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)]
    me = bpy.data.meshes.new('q'); me.from_pydata([(x, y, z) for x, z in P], [], [tuple(range(len(P)))]); u = me.uv_layers.new()
    for l in me.loops: x, z = P[l.vertex_index]; u.data[l.index].uv = (x/w+.5, z/h+.5)
    return link(bpy.data.objects.new('q', me), m, parent, False)

TEL = None
def telephone(loc, rot, k=1):
    """Large de 2, écran 440 × 956."""
    global TEL
    e = empty(loc, rot, k); h = 1.9*956/440
    plaque(arrondi(2.0, h+.1, .33), .2, mat('#3A3742', .28, 0, sss=0, coat=.5, metal=.85), e, 0, .05)
    plaque(arrondi(1.965, h+.065, .315), .02, mat('#08070A', .12, 0, sss=0, coat=1), e, -.105, .008)
    for z, l in ((1.05, .5), (.35, .28), (-.02, .28)): box((1.0 if l == .5 else -1.0, 0, z), (.035, .07, l), mat('#3A3742', .3, 0, sss=0, metal=.85), e, .012)
    TEL = (e, quad(1.9, h, mat('#101010', .3, 0, sss=0), e, -.117, arrondi(1.9, h, .27)), h); return e
def brocco(nom, loc, haut, rot=(0, 0, 0)):
    from PIL import Image
    im = Image.open(f'{IMG}/brocco/{nom}.webp').convert('RGBA'); im = im.crop(im.getbbox()); p = f'{sortie}/_{nom}.png'; im.save(p)
    e = empty(loc, rot); quad(haut*im.width/im.height, haut, photo(p, .62, True), e); return e
def assiette(nom, cx, cy, r, loc, k, rot, bord='#FFFFFF'):
    """Un vrai plat, photographié du dessus, posé dans un bol en 3D."""
    from PIL import Image
    im = Image.open(f'{IMG}/recettes/{nom}.jpg').convert('RGB'); p = f'{sortie}/_{nom}.png'; im.crop((cx-r, cy-r, cx+r, cy+r)).save(p)
    e = empty(loc, rot, k); o = lathe([(0, -.42), (.5, -.42), (.8, -.3), (1.06, .02), (1.09, .07), (1.05, .09), (.985, .03), (.9, -.12), (0, -.14)], mat(bord, .22, 0, sss=.05, coat=.8), e); o.rotation_euler = (pi/2, 0, 0)
    quad(2, 2, photo(p, .55), e, -.03, [(math.cos(2*pi*i/90), math.sin(2*pi*i/90)) for i in range(90)]); DERNIER.append(e); return e
def carte(nom, loc, rot, k=1):
    e = empty(loc, rot, k); plaque(arrondi(1.56, 1.96, .2), .07, mat('#FFFFFF', .4, 0, sss=0), e, 0, .02)
    quad(1.44, 1.8, photo(f'{IMG}/recettes/{nom}.jpg', .55), e, -.037, arrondi(1.44, 1.8, .15)); DERNIER.append(e); return e
def fond(c, y=1.5): 
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, y, 0), rotation=(pi/2, 0, 0)); last(mat(c, .8, 0, sss=0), None, False)

def bord(cote, y, dec=0):
    """Position et angle d'un objet coupé par le bord : le même objet, vu pareil, finit l'image d'à côté."""
    c = cote * 5.65 * LARGE / 2 + dec; return c * (15 + y) / 15, -math.atan(c / 15)
def cheval(faire, gauche, droite, y, z, dec=0):
    """faire(position, angle) construit l'objet ; gauche et droite : les scènes qui se le partagent ; dec : décalage du bord."""
    if scene not in (gauche, droite): return
    x, a = bord(1 if scene == gauche else -1, y, dec); faire((0, 0, 0)); e = empty((x, y, z), (0, 0, a))
    dernier = DERNIER[-1]; dernier.parent = e
DERNIER = []
world('#FFFFFF', .62)
def vue(x=0):
    c = camera((0, -15, 0), (0, 0, 0), 50); c.data.sensor_fit = 'VERTICAL'; c.data.sensor_height = 36; c.data.lens = 36*15/5.65; c.data.shift_x = x
R = math.radians
exec(open(os.path.join(ici, 'scenes.py')).read())
vue()
d = Vector((-.5, -1, .8)).normalized(); o = sun((0, 0, 0), 2.6, '#FFF4E4', 5); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
area((-4, -7, 5), (0, 0, 0), 4, 260); area((5, -4, -1), (0, 0, 0), 4, 110, '#FFE9D2')
render(f'{sortie}/{scene}.png')

e, ecran, h = TEL; bpy.context.view_layer.update(); mw = ecran.matrix_world
coins = [world_to_camera_view(s, s.camera, mw @ Vector((x, -.117, z))) for x, z in ((-.95, h/2), (.95, h/2), (.95, -h/2), (-.95, -h/2))]
json.dump([[c.x, 1-c.y] for c in coins], open(f'{sortie}/{scene}.json', 'w'))
def uni(v, alpha=None):
    m = bpy.data.materials.new('u'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); em = t.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (v, v, v, 1); sh = em.outputs[0]
    if alpha: i = t.nodes.new('ShaderNodeTexImage'); i.image = alpha; tr = t.nodes.new('ShaderNodeBsdfTransparent'); mx = t.nodes.new('ShaderNodeMixShader'); t.links.new(i.outputs[1], mx.inputs[0]); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(sh, mx.inputs[2]); sh = mx.outputs[0]
    t.links.new(sh, o.inputs[0]); return m
noir = uni(0)
for o in s.objects:
    if o.type not in ('MESH', 'CURVE', 'FONT'): continue
    for i in range(len(o.data.materials)):
        m = o.data.materials[i]; im = [n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE'] if m else []
        o.data.materials[i] = uni(0, im[0]) if im and im[0].channels == 4 and '_' in im[0].name[:1] and im[0].name[1:].split('.')[0] in BROCCOS else noir
ecran.data.materials.clear(); ecran.data.materials.append(uni(1)); world('#000000', 0)
for o in s.objects:
    if o.type == 'LIGHT': o.hide_render = True
s.view_settings.view_transform = 'Standard'; s.cycles.samples = 12; s.cycles.use_denoising = False; s.cycles.max_bounces = 1
render(f'{sortie}/{scene}-masque.png')
