"""Détoure les assiettes de l'accueil : un cercle net pris dans la photo d'une recette.
python3 scripts/assiettes/detourer.py DOSSIER MODELE   écrit assets/images/assiettes/*.webp
DOSSIER garde les photos entières téléchargées. MODELE : isnet-general-use.onnx (projet rembg). Repères (centre x, centre y, demi-largeur, demi-hauteur) en pixels de la photo ; une assiette vue de biais est redressée en cercle."""
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from pathlib import Path
from urllib.request import urlretrieve
import sys
import cv2
import numpy as np
import onnxruntime
R = Path(__file__).resolve().parents[2] / 'assets/images'
SIZE = 1120
# L'assiette occupe le disque central ; la marge laisse dépasser une feuille ou un radis posés sur le bord (la même valeur est dans PlateTable.tsx).
MARGE = 1.08
# Les plats qui débordent de leur bol : le vrai contour est cherché dans la photo.
DEBORDE = ('bowl-proteine', 'bowl-avocat-orange')
P = {
    'bouillon-champignons': (459, 450, 432, 432),
    'dal-courge': (491, 620, 335, 317),
}
# Photos entières (images.unsplash.com/photo-<id>, largeur 2400) : l'app n'en montre qu'un morceau, trop serré pour l'assiette.
U = {
    'veloute-tomate': ('1547592166-23ac45744acd', 1247, 896, 536, 538),
    'veloute-carotte': ('1764015939059-2c5dee249315', 1230, 866, 552, 542),
    'bowl-proteine': ('1512621776951-a57141f2eefd', 1312, 786, 762, 748),
    'bowl-quinoa-avocat': ('1631311695255-8dde6bf96cb5', 1176, 1922, 1237, 1249),
    'spaghettis-tomate': ('1598866594230-a7c12756260f', 989, 1051, 829, 833),
    'nouilles-tofu': ('1655427221151-870cc71a63c2', 1177, 1038, 1008, 987),
    'veloute-petits-pois': ('1613478881379-175a54184a27', 1204, 747, 858, 775),
    'penne-lentilles': ('1621996346565-e3dbc646d9a9', 1386, 1377, 1417, 1379),
    'borsch': ('1526401363794-c96708fb8089', 1464, 2263, 830, 832),
    'veloute-courge': ('1476718406336-bb5a9690ee2a', 1327, 1934, 786, 790),
    'houmous': ('1637949385162-e416fb15b2ce', 1207, 809, 655, 655),
    'penne-courge': ('1709201417401-5c72ed84f191', 1163, 1126, 972, 973),
    'aloo-gobi': ('1695720247911-817755ad7d02', 1212, 828, 797, 712),
    'bowl-avocat-orange': ('1675092789086-4bd2b93ffc69', 1169, 879, 622, 645),
    'riz-saute': ('1664717698774-84f62382613b', 1214, 794, 837, 758),
    'veloute-brocoli': ('1594756202469-9ff9799b2e4e', 1321, 2439, 1024, 1034),
    'artichauts-rotis': ('1519077336050-4ca5cac9d64f', 1194, 804, 569, 569),
    'artichauts-vapeur': ('1615421461965-64d52bc8399f', 1188, 1792, 1134, 1144),
}
# Lumière de chaque assiette, réglée à l'œil : clarté (moins de 1 éclaircit), contraste, couleur.
REGLAGE = {
    'aloo-gobi': (0.92, 1.06, 1.12), 'artichauts-rotis': (0.92, 1.22, 1.2), 'artichauts-vapeur': (0.84, 1.04, 1.06), 'bouillon-champignons': (0.96, 1.06, 1.08),
    'borsch': (0.86, 1.04, 1.02), 'bowl-proteine': (0.94, 1.05, 1.1), 'houmous': (0.82, 1.06, 1.16), 'penne-lentilles': (0.9, 1.06, 1.12),
    'riz-saute': (0.9, 1.05, 1.12), 'spaghettis-tomate': (0.84, 1.08, 1.16), 
    'veloute-carotte': (0.8, 1.1, 1.12), 'veloute-petits-pois': (1.08, 1.06, 0.84), 'nouilles-tofu': (0.86, 1.03, 1.02),
}


def redresse(photo, x, y, a, b):
    """L'assiette vue de face, en cercle. Le bord qui sort de la photo est repris sur l'assiette elle-même, tournée d'un demi-tour ou d'un quart de tour."""
    v, u = (np.mgrid[0:SIZE, 0:SIZE].astype(np.float32) + 0.5) / SIZE * 2 - 1
    u, v = u * MARGE, v * MARGE
    h, w = photo.shape[:2]
    soft = max(a, b) * 0.1
    small = cv2.resize(photo, None, fx=min(1, SIZE / a / 1.6), fy=min(1, SIZE / a / 1.6), interpolation=cv2.INTER_AREA)
    k = small.shape[1] / w
    out, weight = np.zeros((SIZE, SIZE, 3), np.float32), np.zeros((SIZE, SIZE), np.float32)
    for c, s, last in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (1, 0, 1)):
        px, py = x + (u * c - v * s) * a, y + (u * s + v * c) * b
        inside = np.clip(np.minimum(np.minimum(px, w - px), np.minimum(py, h - py)) / soft, 0, 1)
        if not (inside < 1)[np.hypot(u, v) < 1].any() or last:
            inside[:] = 1
        part = inside * (1 - weight)
        out += cv2.remap(small, px * k, py * k, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) * part[..., None]
        weight += part
    return Image.fromarray((out / np.maximum(weight, 1e-3)[..., None]).clip(0, 255).astype(np.uint8))


def contour(model, plate, disc):
    """Le disque de l'assiette, plus ce qui en dépasse vraiment."""
    x = np.asarray(plate.resize((1024, 1024), Image.LANCZOS), np.float32) / 255 - 0.5
    m = model.run(None, {model.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
    m = cv2.resize((m - m.min()) / (m.max() - m.min()), (SIZE, SIZE), interpolation=cv2.INTER_CUBIC)
    m = cv2.GaussianBlur(np.clip((m - 0.5) / 0.4, 0, 1), (0, 0), 1)
    # Un simple liseré le long du bord n'est pas de la nourriture : seul un vrai relief est gardé.
    big = cv2.morphologyEx((m > 0.5).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9)))
    outside = big * (np.asarray(disc) < 128)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(outside)
    keep = np.isin(labels, [k for k in range(1, n) if stats[k, cv2.CC_STAT_AREA] > 500])
    keep = cv2.GaussianBlur(cv2.dilate(keep.astype(np.float32), np.ones((5, 5))), (0, 0), 1.2)
    return Image.fromarray(np.maximum(np.asarray(disc), m * keep * 255).astype(np.uint8))


if __name__ == '__main__':
    out = R / 'assiettes'
    out.mkdir(exist_ok=True)
    mask = Image.new('L', (SIZE * 2, SIZE * 2))
    m = SIZE * (1 - 1 / MARGE) + 3
    ImageDraw.Draw(mask).ellipse((m, m, SIZE * 2 - m, SIZE * 2 - m), fill=255)
    mask = mask.resize((SIZE, SIZE), Image.LANCZOS)
    cache = Path(sys.argv[1])
    model = onnxruntime.InferenceSession(sys.argv[2], providers=['CPUExecutionProvider'])
    cache.mkdir(exist_ok=True)
    photos = {name: (R / f'recettes/{name}.jpg', box) for name, box in P.items()}
    for name, (id, *box) in U.items():
        photos[name] = (cache / f'{id}.jpg', box)
        if not photos[name][0].exists():
            urlretrieve(f'https://images.unsplash.com/photo-{id}?w=2400&q=90&fm=jpg', photos[name][0])
    for name, (path, (x, y, a, b)) in photos.items():
        # Un peu à l'intérieur du bord, pour ne garder aucun liseré de la table.
        plate = redresse(np.asarray(Image.open(path).convert('RGB')), x, y, a * 0.988, b * 0.988)
        shape = contour(model, plate, mask) if name in DEBORDE else mask
        plate = plate.filter(ImageFilter.UnsharpMask(2.2, 55, 2))
        clair, contraste, couleur = REGLAGE.get(name, (0.95, 1.04, 1.06))
        plate = plate.point([round(255 * (v / 255) ** clair) for v in range(256)] * 3)
        plate = ImageEnhance.Color(ImageEnhance.Contrast(plate).enhance(contraste)).enhance(couleur)
        plate.putalpha(shape)
        plate.save(out / f'{name}.webp', quality=82, method=5)
