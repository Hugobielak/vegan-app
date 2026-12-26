"""Refait les photos de recettes en haute définition : même cadrage que la photo en place, repris dans l'originale Unsplash.
usage : python3 scripts/photos.py DOSSIER_ORIGINALES   (fichiers <id Unsplash>.jpg, liste dans scripts/photos.json)
Les photos sans originale connue sont seulement éclaircies si elles sont trop sombres, à partir du commit AVANT.
Largeur visée : 1170 px, celle d'un iPhone."""
import io, json, os, subprocess, sys
from multiprocessing import Pool
import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
AVANT = 'c3ff3b2'
SRC = sys.argv[1]; A = 'assets/images/'; W, H = 1170, 1463
CFG = json.load(open('scripts/photos.json'))
cv2.setNumThreads(1)

def avant(f): return Image.open(io.BytesIO(subprocess.check_output(['git', 'show', f'{AVANT}:{A}{f}']))).convert('RGB')
def points(im, k):
    g = np.asarray(im.convert('L').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS))
    return cv2.SIFT_create(1500).detectAndCompute(g, None)

def cadre(vieux, neuf):
    """Le rectangle de l'originale qui correspond à la photo en place."""
    ka, kb = 700 / vieux.height, 700 / neuf.height
    (pa, da), (pb, db) = points(vieux, ka), points(neuf, kb)
    ok = [a for a, b in cv2.BFMatcher().knnMatch(da, db, k=2) if a.distance < .7 * b.distance]
    M, vus = cv2.estimateAffinePartial2D(np.float32([pa[a.queryIdx].pt for a in ok]) / ka, np.float32([pb[a.trainIdx].pt for a in ok]) / kb, ransacReprojThreshold=6 / kb)
    assert vus.sum() > 20 and abs(M[0, 1]) < .02, 'cadrage non retrouvé'
    s = M[0, 0]
    return M[0, 2], M[1, 2], s * vieux.width, s * vieux.height

def quatre_cinq(x, y, w, h, im):
    """Un cadrage carré gagne en hauteur quand l'originale le permet."""
    if h < w * 1.24:
        plus = min(w * 1.25, im.height); y = min(max(0, y - (plus - h) / 2), im.height - plus); h = plus
    x, y = max(0, x), max(0, y)
    return x, y, min(im.width, x + w), min(im.height, y + h)

def courbe(g): return [round(255 * (v / 255) ** (g + (1 - g) * (v / 255) ** 2)) for v in range(256)] * 3

def lumiere(im, g=None):
    """Remonte seulement les photos trop sombres, sans toucher aux noirs ni aux blancs. Les plus ternes ont leur réglage (« eclaircies ») et un peu plus de couleur."""
    if g: return ImageEnhance.Color(ImageOps.autocontrast(im.point(courbe(g)), cutoff=(2, .3), preserve_tone=True)).enhance(1.16)
    a = np.asarray(im.convert('L').resize((90, 112)))[14:98, 11:79]
    m = np.percentile(a, 70) / 255
    if m >= .46: return im
    g = max(.66, np.log(.46) / np.log(max(m, .05)))
    return im.point(courbe(g))

def refait(f):
    nom = f.split('/')[-1][:-4]; vieux = avant(f)
    neuve = CFG['remplacees'].get(nom); photo = neuve['photo'] if neuve else CFG['originales'].get(nom)
    if photo:
        im = ImageOps.exif_transpose(Image.open(f'{SRC}/{photo}.jpg')).convert('RGB')
        if neuve:
            x, y, w = neuve['cadre']; w *= im.width; x *= im.width; y *= im.height; boite = (x, y, x + w, min(im.height, y + w * 1.25))
        else: boite = quatre_cinq(*cadre(vieux, im), im)
        im = im.crop(tuple(round(v) for v in boite)); taille = im.width
        k = min(1, W / im.width); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    else:
        im = vieux; taille = 0
        if nom in CFG['recadrees']:  # un détail gênant au bord est laissé dehors
            x, y, w = (v * im.width for v in CFG['recadrees'][nom]); im = im.crop((round(x), round(y), round(x + w), round(min(im.height, y + w * 1.25))))
    im = lumiere(im, CFG['eclaircies'].get(nom)).filter(ImageFilter.UnsharpMask(1.1, 45, 2))
    if not photo and im.size == vieux.size and np.abs(np.asarray(im).astype(int) - np.asarray(vieux)).mean() < .4: return
    im.save(A + f, quality=80, optimize=True, progressive=False, subsampling='4:2:0')
    return nom, taille, im.size

if __name__ == '__main__':
    F = [f'{d}/{n}' for d in ('recettes', 'plats') for n in sorted(os.listdir(A + d)) if n.endswith('.jpg')]
    with Pool(4) as p: R = [r for r in p.imap(refait, F, 4) if r]
    print('petites :', [r for r in R if r[1] and r[2][0] < 1000]); print(len(R), 'photos refaites')
