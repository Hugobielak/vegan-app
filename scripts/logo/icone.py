"""Icône « gros plan » : python3 icone.py brocco-detoure.png dossier-de-sortie"""
import sys, numpy as np, cv2
src, out = sys.argv[1:3]
im = cv2.imread(src, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
# contour resserré de 2 px : retire le liseré clair du fond blanc
a = cv2.GaussianBlur(cv2.erode(im[..., 3], np.ones((3, 3)), iterations=2), (0, 0), 1.0)
rgb = im[..., :3].copy()
# pour la marge basse d'Android : on prolonge le menton au lieu de montrer la médaille
Y = 852
for y in range(Y, 1000): rgb[y] = rgb[Y]; a[y] = a[Y]
def grad(n=1024):
    y, x = np.mgrid[0:n, 0:n] / n; d = np.clip(np.hypot(x - .5, y - .45) / .75, 0, 1)[..., None]
    return np.array([66, 104, 46]) / 255 * (1 - d) + np.array([38, 62, 24]) / 255 * d
def crop(x, y, s, n=1024):
    p = np.dstack([rgb * a[..., None], a])[y:y + s, x:x + s]; p = cv2.resize(p, (n, n), interpolation=cv2.INTER_CUBIC)
    k = np.clip(p, 0, 1); sharp = k + .3 * (k - cv2.GaussianBlur(k, (0, 0), 1.6)); return np.clip(sharp, 0, 1)
save = lambda f, v: cv2.imwrite(f'{out}/{f}', (np.clip(v, 0, 1) * 255 + .5).astype(np.uint8))
def flat(p): return p[..., :3] + grad(p.shape[0]) * (1 - p[..., 3:])
icon = flat(crop(437, 322, 528)); save('icon.png', icon)
fg = crop(281, 156, 840); al = fg[..., 3:]; save('android-icon-foreground.png', np.dstack([fg[..., :3] / np.maximum(al, 1e-3), al])); save('android-icon-background.png', grad())
f = cv2.resize(icon.astype(np.float32), (384, 384), interpolation=cv2.INTER_AREA); m = np.zeros((384, 384), np.float32); r = 86
cv2.rectangle(m, (r, 0), (383 - r, 383), 1, -1); cv2.rectangle(m, (0, r), (383, 383 - r), 1, -1)
for c in ((r, r), (383 - r, r), (r, 383 - r), (383 - r, 383 - r)): cv2.circle(m, c, r, 1, -1)
save('favicon.png', cv2.resize(np.dstack([f, m]), (96, 96), interpolation=cv2.INTER_AREA))
# version une couleur (icônes à thème d'Android) : seule l'opacité compte
S = 4; M = np.zeros((1024 * S,) * 2, np.float32); C = lambda x, y, r, v: cv2.circle(M, (int(x * S), int(y * S)), int(r * S), v, -1)
cv2.ellipse(M, (512 * S, 590 * S), (150 * S, 172 * S), 0, 0, 360, .5, -1)
for x, y, r in ((512, 330, 98), (400, 366, 92), (624, 366, 92), (322, 456, 82), (702, 456, 82), (430, 462, 84), (594, 462, 84), (512, 440, 90)): C(x, y, r, 1)
for x in (452, 572): C(x, 618, 24, 0)
cv2.ellipse(M, (512 * S, 654 * S), (38 * S, 34 * S), 0, 15, 165, 0, 14 * S)
M = cv2.resize(M, (1024, 1024), interpolation=cv2.INTER_AREA); save('android-icon-monochrome.png', np.dstack([np.ones((1024, 1024, 3)), M]))
