"""Détoure les assiettes de l'accueil : un cercle net pris dans la photo d'une recette.
python3 scripts/assiettes/detourer.py [dossier]   écrit assets/images/assiettes/*.webp
Le dossier garde les photos entières téléchargées. Repères (centre x, centre y, demi-largeur, demi-hauteur) en pixels de la photo ; une assiette vue de biais est redressée en cercle."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
from urllib.request import urlretrieve
import sys
R = Path(__file__).resolve().parents[2] / 'assets/images'
SIZE = 1080
P = {
    'bouillon-champignons': (459, 450, 432, 432),
    'dal-courge': (491, 620, 335, 317),
    'haricots-blancs-tomate': (422, 620, 404, 413),
}
# Photos entières (images.unsplash.com/photo-<id>, largeur 2400) : l'app n'en montre qu'un morceau, trop serré pour l'assiette.
U = {
    'veloute-tomate': ('1547592166-23ac45744acd', 1247, 896, 536, 538),
    'veloute-carotte': ('1764015939059-2c5dee249315', 1230, 866, 552, 542),
    'risotto-champignons': ('1680420574628-225def8eea0a', 1234, 2051, 1049, 1044),
    'veloute-courge': ('1476718406336-bb5a9690ee2a', 1327, 1934, 786, 790),
    'houmous': ('1637949385162-e416fb15b2ce', 1207, 809, 655, 655),
    'penne-courge': ('1709201417401-5c72ed84f191', 1163, 1126, 972, 973),
    'aloo-gobi': ('1695720247911-817755ad7d02', 1213, 823, 766, 682),
    'bowl-avocat-orange': ('1675092789086-4bd2b93ffc69', 1169, 879, 622, 645),
    'riz-saute': ('1664717698774-84f62382613b', 1214, 794, 837, 758),
    'veloute-brocoli': ('1594756202469-9ff9799b2e4e', 1321, 2439, 1024, 1034),
    'borsch': ('1526401363794-c96708fb8089', 1480, 2270, 846, 813),
    'artichauts-rotis': ('1519077336050-4ca5cac9d64f', 1194, 804, 569, 569),
    'artichauts-vapeur': ('1615421461965-64d52bc8399f', 1188, 1792, 1134, 1144),
    'curry-pois-chiches': ('1609595781576-1580ff3ee291', 1187, 1692, 1176, 1224),
    'penne-lentilles': ('1621996346565-e3dbc646d9a9', 1261, 1200, 1125, 1125),
    'tian-aubergine': ('1652622550740-f90d03edfbf0', 1195, 1863, 1176, 1101),
    'veloute-champignons': ('1659603851579-17755833517e', 1182, 1798, 973, 978),
}
# Photo trop sombre une fois isolée : éclaircie.
CLAIR = {'risotto-champignons': 0.86}

if __name__ == '__main__':
    out = R / 'assiettes'
    out.mkdir(exist_ok=True)
    mask = Image.new('L', (SIZE * 2, SIZE * 2))
    ImageDraw.Draw(mask).ellipse((6, 6, SIZE * 2 - 6, SIZE * 2 - 6), fill=255)
    mask = mask.resize((SIZE, SIZE), Image.LANCZOS)
    cache = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/orig')
    cache.mkdir(exist_ok=True)
    photos = {name: (R / f'recettes/{name}.jpg', box) for name, box in P.items()}
    for name, (id, *box) in U.items():
        photos[name] = (cache / f'{id}.jpg', box)
        if not photos[name][0].exists():
            urlretrieve(f'https://images.unsplash.com/photo-{id}?w=2400&q=90&fm=jpg', photos[name][0])
    for name, (path, (x, y, a, b)) in photos.items():
        photo = Image.open(path).convert('RGB')
        # Un peu à l'intérieur du bord, pour ne garder aucun liseré de la table.
        a, b = a * 0.992, b * 0.992
        box = (x - a, y - b, x + a, y + b)
        if box[0] < 0 or box[1] < 0 or box[2] > photo.width or box[3] > photo.height:
            print('dépasse la photo :', name, box, photo.size)
        plate = photo.crop(tuple(round(v) for v in box)).resize((SIZE, SIZE), Image.LANCZOS)
        plate = plate.filter(ImageFilter.UnsharpMask(2.2, 55, 2))
        if name in CLAIR:
            plate = plate.point([round(255 * (v / 255) ** CLAIR[name]) for v in range(256)] * 3)
        plate.putalpha(mask)
        plate.save(out / f'{name}.webp', quality=82, method=5)
