"""Passe les décors dans la palette « Potager de nuit » (src/theme/theme.ts), sans les recalculer dans Blender.
Part toujours des rendus clairs d'origine, gardés dans l'historique (commit CLAIR) : on peut le relancer sans assombrir deux fois.
usage : python3 scripts/3d/nuit.py"""
import io, subprocess
import numpy as np
from PIL import Image
CLAIR='6c0b3f2'; A='assets/images/'
def clair(f): return Image.open(io.BytesIO(subprocess.check_output(['git','show',f'{CLAIR}:{A}{f}'])))
def hexa(c): return np.array([int(c[i:i+2],16) for i in(1,3,5)],'float32')/255
def multiplie(im,c): return (np.asarray(im.convert('RGB')).astype('float32')*hexa(c)).round().astype('uint8')
for n,c in dict(vegan='#2F6E44',vegetarien='#74491C',non='#7A2F29',inconnu='#46397E',melange='#3C7A48').items():
    Image.fromarray(multiplie(clair(f'scenes/{n}.webp'),c)).save(A+f'scenes/{n}.webp',quality=88,method=6)
# Les médailles pas encore gagnées : une argile vert sombre.
for n in 'scan1 quiz1 liste1 serie3 vegan10 quiz10 serie7 scan50 serie30'.split():
    im=clair(f'medailles/{n}-argile.webp').convert('RGBA'); o=Image.fromarray(multiplie(im,'#62806D')); o.putalpha(im.getchannel('A')); o.save(A+f'medailles/{n}-argile.webp',quality=84,method=6)
# Le mélangeur a été recalculé dans ces couleurs : bol.py, puis la première partie de post_bol.py.
