# Les scènes, lues par decors.py. L'image visible fait 2,6 de large (2,83 sur Google Play) et 5,65 de haut, centrée sur 0 ; -y va vers le spectateur.
BROCCOS = ('joy', 'chef', 'happy', 'proud')
def vol(*liste):
    for n, x, y, z, k, r in liste: aliment(n, (x, y, z), k, r)
if scene == 'scan':
    fond('#1FA35B')
    telephone((-.1, 0, -.95), (R(-6), R(4), R(15)), 1.0)
    objet('scan', (.73, -1.3, -2.44), .47, (R(8), R(8), R(4)))
    v = empty((.7, -1.95, -1.8), (R(8), R(8), R(-6)), .8); vif = mat('#A8F03A', .25, 0, sss=0, coat=.6, emit=.35)
    for sx in (-1, 1):
        for sz in (-1, 1): tube([(sx*.56, 0, sz*.42), (sx*.56, 0, sz*.68), (sx*.56, 0, sz*.8), (sx*.44, 0, sz*.8), (sx*.2, 0, sz*.8)], .05, vif, v)
    vol(('avocat', -1.12, -.6, -2.35, .34, (.1, -.3, .2)), ('avoine', 1.12, .2, .95, .24, (.5, .3, 0)), ('basilic', -1.16, .1, .62, .26, (.4, -.3, .3)))
if scene == 'melange':
    fond('#FF8A24')
    telephone((0, 0, -.95), (R(-6), R(-4), R(-14)), 1.0)
    vol(('tomate', -1.05, -.9, -.1, .33, (.5, .2, 0)), ('avocat', 1.08, -.7, .85, .32, (.1, .35, .3)), ('carotte', 1.12, -1.2, -1.1, .36, (.2, .45, 0)), ('aubergine', -1.0, -1.3, -2.05, .42, (.2, -.4, 0)),
        ('champignon', .85, -1.6, -2.35, .33, (.35, -.25, 0)), ('citron', -1.12, .3, 1.12, .24, (.4, .3, 0)), ('poivron', -1.14, -.5, -1.05, .25, (.2, -.2, 0)))
if scene == 'recettes':
    fond('#EE4B3A')
    telephone((.02, 0, -.95), (R(-6), R(3), R(13)), 1.0)
    assiette('smoothie-bowl-kiwi', 462, 513, 398, (-1.08, -1.0, .02), .5, (R(-18), R(-6), R(14)), '#F3E6D2')
    assiette('bowl-quinoa-avocat', 441, 561, 322, (1.0, -1.2, -2.3), .56, (R(-16), R(10), R(-14)), '#2B5D7C')
    assiette('veloute-courge', 501, 499, 270, (-.98, -1.5, -2.42), .5, (R(-20), 0, R(10)))
    vol(('basilic', 1.12, .1, 1.0, .24, (.4, .4, .3)))
if scene == 'idees':
    fond('#7A5CE6')
    carte('smoothie-bowl-fraise', (-1.0, .5, .42), (R(-4), R(-16), R(10)), .72); carte('curry-pois-chiches', (1.0, .5, .5), (R(-4), R(16), R(-10)), .72)
    telephone((0, 0, -.98), (R(-7), 0, 0), .94)
    carte('pizza-rossa', (-.95, -1.1, -2.25), (R(-6), R(-14), R(14)), .52); carte('burger-pois-chiches', (.97, -1.1, -1.95), (R(-6), R(12), R(-14)), .5)
if scene == 'cuisine':
    fond('#FFD63A')
    telephone((-.12, 0, -.95), (R(-6), R(4), R(15)), 1.0)
    brocco('chef', (.55, -1.5, -1.95), 1.75, (0, 0, 0))
    vol(('chou-fleur', -1.02, -1.2, -2.3, .4, (.3, -.2, 0)), ('oignon', 1.12, -.3, -.35, .25, (.3, .3, 0)), ('ail', -1.14, -.5, -1.1, .22, (.3, -.3, 0)), ('carotte', 1.14, .2, .95, .27, (.2, .6, 0)))
if scene == 'courses':
    fond('#125C39')
    telephone((-.1, 0, -.95), (R(-6), R(-4), R(-13)), 1.0)
    objet('courses', (.72, -1.3, -2.75), .62, (R(6), R(4), R(2)))
    vol(('tomate', 1.08, -.8, -.45, .27, (.5, .3, 0)), ('citron', -1.12, -.6, -1.1, .25, (.4, -.3, 0)), ('epinards', 1.12, .1, .95, .27, (.3, .3, 0)), ('tofu', -1.0, -1.1, -2.35, .34, (.3, -.2, .3)))
if scene == 'banniere':  # Google Play, 1024 × 500 : 11,6 de large
    fond('#1FA35B')
    telephone((3.1, 0, -1.9), (R(-6), R(5), R(-16)), 1.75)
    brocco('joy', (.55, -1.2, -.75), 2.9)
    vol(('avocat', 5.1, -1.2, -1.5, .75, (.1, .3, .3)), ('tomate', 1.0, .2, 2.0, .5, (.5, .3, 0)), ('carotte', 5.2, .1, 1.7, .6, (.2, .5, 0)), ('citron', -.9, -.6, -2.3, .5, (.4, -.3, 0)))
