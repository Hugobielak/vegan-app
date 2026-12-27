"""Photos de l'accueil en haute définition : même cadrage qu'en place, repris dans l'originale Unsplash (1290 px de large, un iPhone Pro Max).
usage, depuis la racine : python3 scripts/3d/accueil/photos.py DOSSIER_ORIGINALES [DOSSIER_AGRANDIES] [id ...]
Sans id, toutes les photos ; avec, seulement celles-là. Seuls les plats de BEAUX, les plus montrés, ont la pleine largeur : la page entière est chargée d'un coup.
Sans originale connue, la photo de la recette sert ; DOSSIER_AGRANDIES/<id>.png la remplace si elle existe. Refait aussi les vignettes carrées du mur."""
import base64, io, json, os, sys
from multiprocessing import Pool
sys.path.insert(0, 'scripts')
from photos import CFG, cadre, lumiere
from PIL import Image, ImageFilter, ImageOps
SRC = sys.argv[1]; PLUS = sys.argv[2] if len(sys.argv) > 2 else ''
R = 'src/components/accueil/ressources.json'; W = 1290
r = json.load(open(R))
scenes = open('src/components/accueil/scenes.js').read(); beaux = ''.join(scenes.split(f'const {n} = [')[1].split(']')[0] for n in ('BEAUX', 'ENVIES'))
CADRES = {'burger-pois-chiches': (.14, .247, .739)}  # resserré sur le plat : gauche, haut et largeur, en parts de l'originale

def b64(im, q):
    o = io.BytesIO(); im.save(o, 'webp', quality=q, method=6); return base64.b64encode(o.getvalue()).decode()

def refait(k):
    vieux = Image.open(io.BytesIO(base64.b64decode(r['photos'][k]))).convert('RGB'); note = ''
    neuve = CFG['remplacees'].get(k); photo = neuve['photo'] if neuve else CFG['originales'].get(k)
    im = None
    if photo:
        try:
            o = ImageOps.exif_transpose(Image.open(f'{SRC}/{photo}.jpg')).convert('RGB'); x, y, w, h = cadre(vieux, o) if k not in CADRES else (lambda a, b, c: (a * o.width, b * o.height, c * o.width, c * o.width * 1.25))(*CADRES[k])
            x, y = max(0, x), max(0, y); im = lumiere(o.crop(tuple(round(v) for v in (x, y, min(o.width, x + w), min(o.height, y + h)))), CFG['eclaircies'].get(k)); note = 'originale'
        except Exception as e: note = f'originale non recalée ({e}) '
    if im is None:
        f = f'{PLUS}/{k}.png' if os.path.exists(f'{PLUS}/{k}.png') else next((p for p in (f'assets/images/{d}/{k}.jpg' for d in ('recettes', 'plats')) if os.path.exists(p)), None)
        o = Image.open(f).convert('RGB') if f else vieux
        try: x, y, w, h = cadre(vieux, o); x, y = max(0, x), max(0, y); im = o.crop(tuple(round(v) for v in (x, y, min(o.width, x + w), min(o.height, y + h))))
        except Exception: im = o if f else vieux; note += 'cadrage de la recette '
        note += f'recette {f}'
    avant = im.width; beau = f"'{k}'" in beaux; l = W if beau else 1080; l = round(l * 1.25) if im.width > im.height * .95 else l  # un carré est agrandi en hauteur
    if im.width > l: im = im.resize((l, round(im.height * l / im.width)), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(.9, 40, 2)); c = min(im.size); x, y = (im.width - c) // 2, (im.height - c) // 2
    v = im.crop((x, y, x + c, y + c)).resize((204, 204), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 50, 1))
    return k, b64(im, 76 if beau else 70), b64(v, 80), avant, note

if __name__ == '__main__':
    with Pool(4) as p:
        for k, a, v, n, note in p.imap(refait, sys.argv[3:] or r['photos'], 2):
            r['photos'][k] = a; r['vignettes'][k] = v
            if n < 1170 or note != 'originale': print(k, n, note)
    json.dump(r, open(R, 'w'), indent=1); print({g: sum(map(len, v.values())) // 1000 for g, v in r.items()}, 'Ko')
