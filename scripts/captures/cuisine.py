"""La cuisine 3D qui traverse les sept captures : mur, plan de travail, plats, brique et légumes, éclairés ensemble.

  python3 scripts/captures/cuisine.py <etiquette.png> <sortie> [ios|android] [échelle] [samples] [net]

Écrit cuisine.png (tout le décor) et cuisine-devant.png (seulement ce qui passe devant les téléphones). clair.html pose
les vrais écrans entre les deux, donc TELS doit suivre les positions de clair.html. Il faut bpy.
"""
import os, sys
ici = os.path.dirname(os.path.abspath(__file__)); depot = os.path.dirname(os.path.dirname(ici)); sys.path.insert(0, os.path.join(ici, '../3d'))
etiquette, sortie = os.path.abspath(sys.argv[1]), sys.argv[2]; P = 1434 if sys.argv[3:4] == ['android'] else 1320
E = float(sys.argv[4]) if len(sys.argv) > 4 else .25; S = int(sys.argv[5]) if len(sys.argv) > 5 else 16
from kit import *
from PIL import Image, ImageFilter
L, H, U, D = P * 7, 2868, 500, (P - 1320) / 2   # U : pixels par unité
pi, T = math.pi, math.radians(12); BAS = -.42                # caméra un peu plongeante ; BAS : bas de l'image
s = reset(round(L * E), round(H * E), S, transparent=False); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'
IMG = os.path.join(depot, 'assets/images'); os.makedirs(sortie, exist_ok=True)
X = lambda page, px: (page * P + px - L / 2) / U
Z = lambda py, y: ((H - py) / U + BAS - y * math.sin(T)) / math.cos(T)   # hauteur vue à la ligne py, à la profondeur y

# --- repris des scripts existants
_d = open(os.path.join(ici, 'decors.py')).read(); exec(_d[_d.index('def photo'):_d.index('TEL = None')]); exec(_d[_d.index('def arrondi'):_d.index('def photo')])
_a = open(os.path.join(depot, 'scripts/3d/aliment.py')).read(); _aliment = _a[_a.index('def outline'):_a.index('\ne=empty()\n')] + _a[_a.index('\ne=empty()\n'):_a.index('# cadrage automatique')]
_p = open(os.path.join(ici, 'produit.py')).read(); _brique = _p[_p.index('creme, vert'):_p.index('c = camera')]
def groupe(code, **var):
    avant = set(bpy.data.objects); g = dict(globals()); g.update(var); exec(code, g); r = empty()
    for o in set(bpy.data.objects) - avant - {r}:
        if o.parent is None: o.parent = r
    return r
def maillages(r): return [o for o in r.children_recursive if o.type in ('MESH', 'CURVE', 'FONT')]
def pose(r, x, y, haut=None, rot=(0, 0, 0), z=0):
    """Met à la hauteur voulue, puis pose sur le plan de travail."""
    def boite():
        g = bpy.context.evaluated_depsgraph_get(); g.update(); q = [e.matrix_world @ Vector(c) for o in maillages(r) for e in [o.evaluated_get(g)] for c in e.bound_box]; return min(v.z for v in q), max(v.z for v in q)
    r.rotation_euler = rot; r.location = (x, y, 0); bas, sommet = boite()
    if haut: r.scale = (haut / (sommet - bas),) * 3; bas, _ = boite()
    r.location.z = z - bas; return r

# --- la pièce
mur = [mat(c, .22, .05, 9, sss=0, coat=.35) for c in ('#DDEFD6', '#D5EACD', '#E3F2DC', '#CFE6C6')]
large = L / U / 2 + 1; HAUT_CARREAUX = Z(1130, 1)
box((0, 1.2, 4), (large * 2, .2, 12), mat('#E1F0DB', .85, .03, 30, sss=0), None, .001)
box((0, 1.06, HAUT_CARREAUX / 2), (large * 2, .12, HAUT_CARREAUX), mat('#EAF5E2', .9, 0, sss=0), None, .001)
l, h = .36, .86
for i in range(int(large * 2 / l) + 1):
    for j in range(int(HAUT_CARREAUX / h) + 1):
        z = HAUT_CARREAUX - h * (j + .5)
        if z > -h: box((-large + i * l, 1.0, z), (l - .025, .06, h - .025), random.choice(mur), None, .018, (random.gauss(0, .012), 0, random.gauss(0, .012)))
box((0, .99, HAUT_CARREAUX + .035), (large * 2, .14, .07), mat('#E6F3DD', .35, 0, sss=0, coat=.3), None, .025)
bois = mat('#E2B982', .42, 0, sss=0, coat=.25); t = bois.node_tree; N, K = t.nodes, t.links; b = N['Principled BSDF']
co, mp, n1, r1 = (N.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB')); mp.inputs['Scale'].default_value = (.35, 7, 7); n1.inputs['Scale'].default_value = 2.2; n1.inputs['Detail'].default_value = 7; n1.inputs['Distortion'].default_value = .6
K.new(co.outputs['Object'], mp.inputs[0]); K.new(mp.outputs[0], n1.inputs['Vector']); K.new(n1.outputs[0], r1.inputs[0]); K.new(r1.outputs[0], b.inputs['Base Color'])
r1.color_ramp.elements[0].position = .3; r1.color_ramp.elements[1].position = .7; r1.color_ramp.elements[0].color = srgb('#D9A969'); r1.color_ramp.elements[1].color = srgb('#F0CFA0')
box((0, -.1, -.2), (large * 2, 2.3, .4), bois, None, .07)

# --- les téléphones : seulement leur volume, pour les vraies ombres
noir = mat('#09080B', .4, 0, sss=0)
TELS = [(0, 640 + D, .865), (2, 181 + D, .9), (3, 60, .9), (4, 290 + 2 * D, .9), (5, 60, .9), (6, 290 + 2 * D, .9)]
for page, x, k in TELS:
    w, h = 1064 * k / U, (2234 * k - 26) / U / math.cos(T); o = plaque(arrondi(w, h, 168 * k / U), .14, noir, None, 0, .02); o.location = (X(page, x) + w / 2, -.1, h / 2 + .005)

# --- derrière les téléphones : les plats adossés au mur et Brocco
def assiette(nom, cx, cy, r, bord):
    im = Image.open(f'{IMG}/recettes/{nom}.jpg').convert('RGB'); p = f'{sortie}/_{nom}.png'; im.crop((cx - r, cy - r, cx + r, cy + r)).save(p); g = empty()
    o = lathe([(0, -.2), (.6, -.2), (.95, -.08), (1.06, .02), (1.08, .05), (1.04, .06), (.985, .02), (.9, -.04), (0, -.05)], mat(bord, .25, 0, sss=0, coat=.7), g); o.rotation_euler = (math.pi / 2, 0, 0)
    quad(2, 2, photo(p, .3), g, -.03, [(math.cos(2 * math.pi * i / 90), math.sin(2 * math.pi * i / 90)) for i in range(90)]); return g
plats = [pose(assiette('bowl-avocat-orange', 453, 560, 411, '#FFFFFF'), X(0, 265), .45, 2.25, (-.2, 0, 0)),
    pose(assiette('smoothie-bowl-kiwi', 464, 513, 411, '#FFFFFF'), X(4, 0), .45, 2.1, (-.2, .2, 0)),
    pose(assiette('houmous', 457, 448, 352, '#FFFFFF'), X(6, 0), .5, 1.85, (-.2, 0, 0))]
im = Image.open(f'{IMG}/brocco/joy.webp').convert('RGBA'); im = im.crop(im.getbbox()); im.save(f'{sortie}/_joy.png'); hb = 1.5
o = quad(hb * im.width / im.height, hb, photo(f'{sortie}/_joy.png', .5, True), None); o.location = (X(0, 330), .78, Z(930, .78) - hb / 2)

# --- devant : la brique et les courses
devant = [pose(groupe('e = empty((0, 0, 0), (0, 0, -.38))\n' + _brique), X(1, 815 + D), -.5, 2.72)]
for nom, x, y, haut, rot in [('citron', .13, -.95, .42, .3), ('tomate', 2.02, -.85, .62, 0), ('aubergine', 2.94, -.72, 1.0, .2), ('champignon', 3.11, -1.02, .37, 0), ('ananas', 3.97, -.7, 1.15, .3), ('pomme', 4.13, -.95, .5, 0), ('poire', 5.0, -.8, .82, 0), ('brocoli', 5.96, -.72, .85, 0), ('radis', 6.12, -1, .5, .4), ('avocat', 7.01, -.85, .8, 0)]:
    devant.append(pose(groupe(_aliment, name=nom), X(0, x * P), y, haut, (0, 0, rot)))

# --- lumière du matin, à travers une fenêtre
world('#F6FAFF', 1.0); vers = Vector((-.62, -1, .78)).normalized(); o = sun((0, 0, 0), 1.9, '#FFF6E8', 3.5); o.rotation_euler = vers.to_track_quat('Z', 'Y').to_euler()
c = camera((0, -20 * math.cos(T), 0), (0, 0, 0)); c.data.type = 'ORTHO'; c.data.sensor_fit = 'HORIZONTAL'; c.data.ortho_scale = L / U; c.rotation_euler = (math.pi / 2 - T, 0, 0)
m = BAS + H / U / 2; c.location = Vector((0, 0, 0)) + Vector((0, math.sin(T), math.cos(T))) * m + Vector((0, -math.cos(T), math.sin(T))) * 20; c.data.clip_end = 60
croisee = mat('#FFFFFF', .9, 0, sss=0)
for i in range(-3, 4):
    a = i * 2 * P / U + .9
    for x, z, w, h in ((a, 3, .22, 9), (a + 1.6, 3, .1, 9), (a, 3.4, 3.4, .1)):
        o = box((0, 0, 0), (w, .05, h), croisee, None, .01); o.location = Vector((x, 1, z)) + vers * 9; o.visible_camera = False; o.visible_diffuse = False; o.visible_glossy = False
render(f'{sortie}/cuisine.png')
if 'net' in sys.argv:
    # Le mur supporte d'être agrandi, pas la brique ni les aliments : on recalcule seulement ces zones en pleine définition.
    from bpy_extras.object_utils import world_to_camera_view
    entier = Image.open(f'{sortie}/cuisine.png').convert('RGB').resize((L, H), Image.LANCZOS)
    s.render.resolution_x, s.render.resolution_y, s.render.use_border, s.render.use_crop_to_border = L, H, True, True
    for i, r in enumerate(plats + devant):
        q = [world_to_camera_view(s, c, o.matrix_world @ Vector(v)) for o in maillages(r) for v in o.bound_box]; m = 12
        g, d_ = max(0, min(v.x for v in q) * L - m), min(L, max(v.x for v in q) * L + m); b_, h_ = max(0, min(v.y for v in q) * H - m), min(H, max(v.y for v in q) * H + m)
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = g / L, d_ / L, b_ / H, h_ / H
        render(f'{sortie}/_zone.png'); z = Image.open(f'{sortie}/_zone.png').convert('RGB'); f = Image.new('L', z.size, 0); f.paste(255, (8, 8, z.width - 8, z.height - 8)); f = f.filter(ImageFilter.GaussianBlur(4))
        entier.paste(z, (round(g), round(H - h_)), f)
    entier.save(f'{sortie}/cuisine.png'); s.render.use_border = False

# --- le même cadrage, avec seulement ce qui passe devant les téléphones
garde = {o for r in devant for o in maillages(r)}
for o in s.objects:
    if o.type != 'EMPTY' and o not in garde and o.type != 'CAMERA': o.hide_render = True
s.render.film_transparent = True; s.cycles.samples = 12; s.cycles.use_denoising = False; s.cycles.max_bounces = 0
render(f'{sortie}/_masque.png')
a, m = Image.open(f'{sortie}/cuisine.png').convert('RGB'), Image.open(f'{sortie}/_masque.png').getchannel('A'); a.putalpha(m); a.save(f'{sortie}/cuisine-devant.png')
