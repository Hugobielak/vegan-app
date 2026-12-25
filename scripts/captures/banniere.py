"""Bannières des stores : Brocco sort du téléphone, au milieu des aliments. Le texte est posé ensuite par banniere.js.

  python3 scripts/captures/banniere.py <entete|recherche|play> <ecran.png> <sortie> [échelle] [samples]

Apple recadre l'en-tête : le texte, Brocco et l'écran tiennent dans la zone sûre, les aliments autour peuvent être coupés.
Google déconseille de montrer un appareil : « play » n'a pas de téléphone. Il faut bpy.
"""
import os, sys
ici = os.path.dirname(os.path.abspath(__file__)); depot = os.path.dirname(os.path.dirname(ici)); sys.path.insert(0, os.path.join(ici, '../3d'))
scene, image_ecran, sortie = sys.argv[1], os.path.abspath(sys.argv[2]), os.path.abspath(sys.argv[3])
E = float(sys.argv[4]) if len(sys.argv) > 4 else .25; S = int(sys.argv[5]) if len(sys.argv) > 5 else 24
_d = open(os.path.join(ici, 'decors.py')).read(); _debut = _d.index('from kit import'); _fin = _d.index('def bord(')
L, H, VUE = {'entete': (3840, 1646, 5.65), 'recherche': (3840, 2560, 6.7), 'play': (2048, 1000, 4.6)}[scene]
W = round(L * E); TH = os.cpu_count(); LARGE = L / H; H_ = round(H * E)
H = H_; exec(_d[_debut:_fin])
s.render.resolution_x, s.render.resolution_y = W, H_; s.cycles.max_bounces = 5
DERNIER = []; R = math.radians; os.makedirs(sortie, exist_ok=True)
play = scene == 'play'; BX, BZ = (1.72, -.1) if play else (1.5, .5)

# --- le mur vert, et un disque en relief qui met Brocco en avant
fond('#1FA35B')
for r, y, c in ((3.0, 1.42, '#27AE64'), (2.2, 1.3, '#34BD71')):
    o = lathe([(0, 0), (r - .03, 0), (r, .03), (r, .2)], mat(c, .7, 0, sss=0), None, seg=128); o.rotation_euler = (-pi / 2, 0, 0); o.location = (BX, y, BZ - .1)

if not play:
    telephone((BX, 0, -.42), (R(-4), R(7), R(-10)), 1.16)
    TEL[1].data.materials.clear(); m = photo(image_ecran, 0); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    for l in list(b.inputs['Base Color'].links): m.node_tree.links.remove(l)
    b.inputs['Emission Strength'].default_value = 1; b.inputs['Roughness'].default_value = .25; TEL[1].data.materials.append(m)
brocco('joy', (BX - .02, -1.0, BZ + (.05 if play else .42)), 3.2 if play else 2.75, (0, 0, 0))

# --- les aliments : x, y (négatif : plus près), z, taille, angles
def vol(*l):
    for nom, x, y, z, k, rot in l: aliment(nom, (x, y, z), k, rot)
if scene == 'entete':
    vol(('tomate', -1.75, .1, 2.05, .4, (.5, .3, 0)), ('citron', -.45, -.3, -2.0, .36, (.4, -.3, 0)), ('champignon', 2.72, -.9, 1.85, .3, (.4, -.5, 0)), ('radis', -2.55, -.4, -1.95, .36, (.3, .7, 0)),
        ('carotte', -3.6, -.3, .75, .6, (.3, -.6, .2)), ('avocat', 4.0, -.8, -.95, .68, (.1, .3, .3)), ('poivron', 4.15, .3, 1.55, .52, (.5, .4, 0)))
    assiette('bowl-avocat-orange', 453, 560, 411, (6.0, .2, .55), 1.55, (R(-8), 0, R(-14))); assiette('curry-pois-chiches', 512, 512, 380, (-5.9, .2, -.35), 1.6, (R(-6), 0, R(14)))
    vol(('tomate', 5.55, -2.6, -2.1, .62, (.2, .6, 0)), ('aubergine', -4.3, -1.6, -2.05, .62, (.4, -.3, 0)), ('orange', -4.7, -.6, 2.15, .55, (.4, .4, .3)))
if scene == 'recherche':
    vol(('tomate', -2.2, .1, 2.2, .52, (.5, .3, 0)), ('citron', -.75, -.3, -2.25, .46, (.4, -.3, 0)), ('champignon', 3.25, -.9, 1.95, .36, (.4, -.5, 0)), ('radis', -2.6, -.4, -1.8, .4, (.3, .7, 0)),
        ('avocat', 3.75, -.8, -1.5, .74, (.1, .3, .3)), ('carotte', -4.35, -.3, .7, .62, (.3, -.6, .2)))
    assiette('bowl-avocat-orange', 453, 560, 411, (5.0, .3, .9), 1.25, (R(-8), 0, R(-14))); assiette('curry-pois-chiches', 512, 512, 380, (-4.7, .2, -2.7), 1.45, (R(-6), 0, R(14)))
if play:
    vol(('tomate', .1, .1, 1.5, .36, (.5, .3, 0)), ('citron', -.15, -.3, -1.75, .36, (.4, -.3, 0)), ('avocat', 3.4, -.9, -1.0, .6, (.1, .3, .3)), ('carotte', 3.35, -.2, 1.15, .46, (.3, .5, .2)), ('radis', -3.9, 0, -1.8, .4, (.3, .7, 0)))
    assiette('bowl-avocat-orange', 453, 560, 411, (4.9, .4, -.1), 1.1, (R(-8), 0, R(-14)))

c = camera((0, -15, 0), (0, 0, 0), 50); c.data.sensor_fit = 'VERTICAL'; c.data.sensor_height = 36; c.data.lens = 36 * 15 / VUE
c.data.dof.use_dof = True; c.data.dof.focus_distance = 14.2; c.data.dof.aperture_fstop = .55
world('#FFFFFF', .55); d = Vector((-.55, -1, .85)).normalized(); o = sun((0, 0, 0), 2.7, '#FFF3E0', 4); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
area((-5, -7, 5), (0, 0, 0), 4, 280); area((6, -4, -1), (0, 0, 0), 4, 120, '#FFE9D2')
render(f'{sortie}/{scene}.png')
