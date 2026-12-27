"""Objets détourés de l'accueil en haute définition : la découpe en place, posée sur la photo d'origine.
usage, depuis la racine : python3 scripts/3d/accueil/objets.py DOSSIER_ORIGINALES"""
import base64, io, json, sys
sys.path.insert(0, 'scripts')
import cv2
import numpy as np
from PIL import Image, ImageFilter
SRC = sys.argv[1]; R = 'src/components/accueil/ressources.json'; r = json.load(open(R)); O = r['objets']; MAX = 1160
CFG = json.load(open('scripts/photos.json'))['originales']
BURGER = CFG['burger-pois-chiches']
S = {'arc-en-ciel': '1512621776951-a57141f2eefd', 'tahini': '1631311695255-8dde6bf96cb5', 'mexicain': '1599020792689-9fde458e7e17', 'pois-chiches-avocat': '1567575990843-105a1c70d76e',
     'patate-douce': '1707080023804-ccf44ad50af2', 'bowl-quinoa-avocat': CFG['bowl-quinoa-avocat'], 'veloute-tomate': CFG['veloute-tomate']}

def image(k): return Image.open(io.BytesIO(base64.b64decode(O[k]))).convert('RGBA')
def cale(im, photo):
    """Où se trouve l'objet dans la photo d'origine (déplacement et taille, rotation nulle)."""
    n = Image.open(f'{SRC}/{photo}.jpg').convert('RGB'); a = np.asarray(im); fond = Image.new('RGB', im.size, '#888'); fond.paste(im, (0, 0), im)
    kb = 1400 / max(n.size); s = cv2.SIFT_create(4000)
    pa, da = s.detectAndCompute(np.asarray(fond.convert('L')), (cv2.erode(a[..., 3], np.ones((9, 9))) > 250).astype('uint8') * 255)
    pb, db = s.detectAndCompute(np.asarray(n.convert('L').resize((round(n.width * kb), round(n.height * kb)), Image.LANCZOS)), None)
    ok = [x for x, y in cv2.BFMatcher().knnMatch(da, db, k=2) if x.distance < .7 * y.distance]
    M, vus = cv2.estimateAffinePartial2D(np.float32([pa[q.queryIdx].pt for q in ok]), np.float32([pb[q.trainIdx].pt for q in ok]) / kb, ransacReprojThreshold=3 / kb)
    return n, M, int(vus.sum())
def pose(im, n, M, vus):
    e = float(np.hypot(M[0, 0], M[1, 0])); k = min(e, MAX / max(im.size)); W, H = round(im.width * k), round(im.height * k)
    if k < 1.05 or vus < 60: return None, e  # calage douteux : on garde l'image en place
    # de la grande image de sortie vers l'originale
    m = M.copy(); m[:, :2] /= k; src = np.asarray(n)
    if e / k > 1.3: src = cv2.GaussianBlur(src, (0, 0), .35 * e / k)
    c = cv2.warpAffine(src, m, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    o = Image.fromarray(c).filter(ImageFilter.UnsharpMask(.9, 40, 2)); o.putalpha(im.getchannel('A').resize((W, H), Image.LANCZOS)); return o, e
def range_(k, o, q=80):
    b = io.BytesIO(); o.save(b, 'webp', quality=q, method=6); O[k] = base64.b64encode(b.getvalue()).decode()
for k, p in S.items():
    im = image(k); n, M, vus = cale(im, p); o, e = pose(im, n, M, vus); print(k, im.size, '->', o and o.size, 'points', vus, 'échelle', round(e, 2), 'angle', round(float(np.degrees(np.arctan2(M[1, 0], M[0, 0]))), 2))
    if o: range_(k, o)
# Le burger : ses quatre tranches ont la même toile, un seul calage suffit.
T = [image(f'b{i}') for i in (1, 2, 3, 4)]; tout = Image.new('RGBA', T[0].size)
for t in T: tout.alpha_composite(t)
n, M, vus = cale(tout, BURGER)
for i, t in enumerate(T, 1):
    o, e = pose(t, n, M, vus); print(f'b{i}', t.size, '->', o and o.size, vus, round(e, 2))
    if o: range_(f'b{i}', o)
json.dump(r, open(R, 'w'), indent=1)
