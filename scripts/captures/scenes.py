# Les scènes, lues par decors.py. L'image visible fait 2,6 de large (2,83 sur Google Play) et 5,65 de haut, centrée sur 0 ; -y va vers le spectateur.
BROCCOS = ('joy', 'chef', 'happy', 'proud')
def vol(*liste):
    for n, x, y, z, k, r in liste: aliment(n, (x, y, z), k, r)
# Ce qui passe d'une image à l'autre
cheval(lambda p: aliment('avocat', p, .54, (.12, .3, .1)), 'scan', 'melange', -1.1, -2.0)
cheval(lambda p: assiette('smoothie-bowl-kiwi', 462, 513, 398, p, .66, (R(-18), 0, R(8)), '#F3E6D2'), 'melange', 'recettes', -1.0, -.32)
cheval(lambda p: assiette('bowl-quinoa-avocat', 441, 561, 322, p, .64, (R(-16), 0, R(-8)), '#2B5D7C'), 'recettes', 'idees', -1.2, -2.2)
cheval(lambda p: aliment('chou-fleur', p, .56, (.3, .1, 0)), 'idees', 'cuisine', -1.0, -1.95)
cheval(lambda p: aliment('tomate', p, .4, (.5, .25, 0)), 'cuisine', 'courses', -.9, 1.1)

def viseur(p):  # quatre coins blancs, une brique jaune et le trait du scan
    v = empty(p, (R(2), R(4), R(-4)))
    coin = mat('#FFFFFF', .3, 0, sss=0, coat=.6, emit=.35); d, r_, g = .62, .25, .058
    for sx in (-1, 1):
        for sz in (-1, 1):
            for b in ((sx*d, -.45, sz*.2), (sx*.2, -.45, sz*d)): ball(b, g, coin, v)
            tube([(sx*d, -.45, sz*.2)] * 2 + [(sx*(d-r_*(1-math.cos(q))), -.45, sz*(d-r_+r_*math.sin(q))) for q in [k*pi/16 for k in range(9)]] + [(sx*.2, -.45, sz*d)] * 2, g, coin, v)
    o = objet('scan', (.012, -.3, -.51), .37, (0, 0, R(14)), {"w=mat('#FBF4E6'": "w=mat('#FFC83D'"}); o.parent = v
    plaque(arrondi(.98, .045, .022), .04, mat('#3DFF7C', .3, 0, sss=0, emit=2.5), v, -.58, 0); DERNIER.append(v)
cheval(viseur, 'scan', 'melange', -.9, -.36, -.4)

if scene == 'scan':
    fond('#1FA35B')
    telephone((-.1, 0, -.95), (R(-6), R(4), R(15)), 1.0)
    vol(('basilic', -1.16, .1, .62, .26, (.4, -.3, .3)))
if scene == 'melange':
    fond('#FF8A24')
    telephone((0, 0, -.95), (R(-6), R(-4), R(-14)), 1.0)
    vol(('carotte', 1.12, -1.2, -1.55, .36, (.2, .45, 0)), ('champignon', .85, -1.6, -2.4, .33, (.35, -.25, 0)),
        ('citron', -1.14, .3, 1.12, .24, (.4, .3, 0)), ('basilic', 1.14, .2, 1.0, .24, (.4, .4, .3)))
if scene == 'recettes':
    fond('#EE4B3A')
    telephone((.02, 0, -.95), (R(-6), R(3), R(13)), 1.0)
    assiette('veloute-courge', 501, 499, 270, (-.95, -1.5, -2.42), .5, (R(-20), 0, R(10)))
    vol(('basilic', 1.12, .1, 1.0, .24, (.4, .4, .3)))
if scene == 'idees':
    fond('#7A5CE6')
    carte('smoothie-bowl-fraise', (-1.0, .5, .42), (R(-4), R(-16), R(10)), .72); carte('curry-pois-chiches', (1.0, .5, .5), (R(-4), R(16), R(-10)), .72)
    telephone((0, 0, -.98), (R(-7), 0, 0), .94)
    carte('pizza-rossa', (-1.02, -.9, -1.0), (R(-6), R(-14), R(12)), .42)
if scene == 'cuisine':
    fond('#FFD63A')
    telephone((-.12, 0, -.95), (R(-6), R(4), R(15)), 1.0)
    brocco('chef', (.55, -1.5, -1.95), 1.75, (0, 0, 0))
    vol(('oignon', 1.14, -.3, -.35, .25, (.3, .3, 0)), ('ail', -1.16, .2, .9, .22, (.3, -.3, 0)))
if scene == 'courses':
    fond('#125C39')
    telephone((-.05, 0, -.95), (R(-6), R(-4), R(-13)), 1.0)
    objet('courses', (.72, -1.3, -2.75), .62, (R(6), R(4), R(2)))
    vol(('citron', 1.1, -.8, -.45, .25, (.4, .3, 0)), ('epinards', 1.12, .1, .95, .27, (.3, .3, 0)), ('tofu', -1.0, -1.1, -2.35, .34, (.3, -.2, .3)))
if scene == 'banniere':  # Google Play, 1024 × 500 : 11,6 de large
    fond('#1FA35B')
    telephone((3.1, 0, -1.9), (R(-6), R(5), R(-16)), 1.75)
    brocco('joy', (.55, -1.2, -.75), 2.9)
    vol(('avocat', 5.1, -1.2, -1.5, .75, (.1, .3, .3)), ('tomate', 1.0, .2, 2.0, .5, (.5, .3, 0)), ('carotte', 5.2, .1, 1.7, .6, (.2, .5, 0)), ('citron', -.9, -.6, -2.3, .5, (.4, -.3, 0)))
