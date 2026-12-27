"""Range les rendus 3D de l'accueil (dossier out, et sceaux de obj.py) avec la même teinte que la version en place, en plus grand.
usage, depuis la racine : python3 scripts/3d/accueil/rendus.py [DOSSIER_SCEAUX]"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image, ImageEnhance
R = 'src/components/accueil/ressources.json'; r = json.load(open(R)); O = r['objets']; OUT = 'scripts/3d/accueil/out/'
def b64(im, q=86):
    o = io.BytesIO(); im.save(o, 'webp', quality=q, method=6); return base64.b64encode(o.getvalue()).decode()
def teinte(im, k, l):
    n = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(k)).enhance(l); n.putalpha(im.getchannel('A')); return n
F = {k: OUT + k + '.png' for k in ('p-brique', 'p-bonbons')}
if len(sys.argv) > 1: F |= {k: f'{sys.argv[1]}/o-{k}.png' for k in ('sceau-vegan', 'sceau-non')}
for k, f in F.items():
    v = Image.open(io.BytesIO(base64.b64decode(O[k]))).convert('RGBA'); n = Image.open(f).convert('RGBA')
    if k[0] == 'p': n = n.crop(n.getbbox())
    if n.width <= v.width: continue
    p = n.resize(v.size, Image.LANCZOS); m = (np.asarray(v)[..., 3] > 250) & (np.asarray(p)[..., 3] > 250); a = np.asarray(v.convert('RGB')).astype(int)[m]
    e = {(s, l): np.abs(np.asarray(teinte(p, s, l).convert('RGB')).astype(int)[m] - a).mean() for s in np.arange(1, 1.8, .05) for l in (1, 1.03, 1.06)}; s = min(e, key=e.get)
    print(k, v.size, '->', n.size, 'teinte', np.round(s, 2), 'écart', round(e[s], 1)); O[k] = b64(teinte(n, *s))
for n in ('avant', 'arriere'):
    if os.path.exists(f := f'{OUT}bocal-{n}.webp'): O[f'bocal-{n}'] = b64(Image.open(f), 84)
json.dump(r, open(R, 'w'), indent=1)
