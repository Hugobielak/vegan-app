"""La table de l'accueil : grain de la pierre et lumière de fenêtre, ombre de feuillage, ombre et reflet des assiettes, vapeur, ingrédients posés.
python3 scripts/assiettes/table.py DETOURES PIERRE.jpg   écrit assets/images/table/*.webp
DETOURES : les ingrédients détourés (ingredients.py). PIERRE : images.unsplash.com/photo-1633319987325-aae32f3d8dd3.
Tout est en noir ou en crème transparent, pour se poser sur une nappe de n'importe quelle couleur. La lumière vient d'en haut à gauche."""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
OUT = Path(__file__).resolve().parents[2] / 'assets/images/table'
OUT.mkdir(exist_ok=True)
CUT, STONE = Path(sys.argv[1]), sys.argv[2]
CREAM = (255, 240, 212)
SUN = (255, 208, 138)
rng = np.random.default_rng(4)
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)


def save(name, rgb, alpha, quality=80, alpha_quality=100):
    a = np.dstack([np.broadcast_to(np.asarray(rgb, np.float32), alpha.shape + (3,)), np.clip(alpha, 0, 1) * 255 + rng.random(alpha.shape) - .5])
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(OUT / f'{name}.webp', quality=quality, alpha_quality=alpha_quality, method=5)


def signed(name, value, quality=80, alpha_quality=100, tint=CREAM):
    """Une valeur positive éclaire, une valeur négative assombrit (noir)."""
    light = np.clip(value * 40, 0, 1)[..., None]
    save(name, np.array(tint) * light, np.abs(value), quality, alpha_quality)


def cut(name):
    return np.asarray(Image.open(CUT / f'{name}.png'), np.float32) / 255


def sprig(canvas, name, x, y, size, turn):
    a = cut(name)[..., 3]
    k = size / max(a.shape)
    m = cv2.getRotationMatrix2D((a.shape[1] / 2, a.shape[0] / 2), turn, k)
    m[:, 2] += (x - a.shape[1] / 2, y - a.shape[0] / 2)
    np.maximum(canvas, cv2.warpAffine(a, m, canvas.shape[::-1], flags=cv2.INTER_AREA), out=canvas)


# La table : 900 de large pour 390 points.
W, H = 900, 1950
g = cv2.cvtColor(cv2.imread(STONE), cv2.COLOR_BGR2GRAY).astype(np.float32)
g = cv2.rotate(g, cv2.ROTATE_90_CLOCKWISE)
g = cv2.resize(g, (W, H), interpolation=cv2.INTER_AREA)
grain = blur(g - blur(g, 26), .7) / 255
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# La fenêtre : quatre carreaux projetés de biais, bords doux.
u, v = (xx + yy * .42) / W, (yy - xx * .30) / W
soft = lambda t, a, b, s: 1 / (1 + np.exp(np.clip(-(t - a) / s, -60, 60))) / (1 + np.exp(np.clip((t - b) / s, -60, 60)))
panes = sum(soft(u, a, a + .40, .018) * soft(v, b, b + .46, .018) for a in (.20, .66) for b in (-.10, .42))
glow = np.exp(-(((xx - W * .30) / (W * .75)) ** 2 + ((yy - H * .17) / (H * .27)) ** 2))
edge = np.clip(((xx / W - .42) / .75) ** 2 + ((yy / H - .22) / .62) ** 2, 0, 1.4)
light = .07 * glow + .11 * panes * np.clip(glow * 1.5, 0, 1) - .40 * edge
light += grain * .42
fade = np.clip((H - yy) / 700, 0, 1)
light *= fade * fade * (3 - 2 * fade)  # plus rien en bas : la nappe continue sans couture
signed('table', light, 40, 55, SUN)

# L'ombre d'un feuillage devant la fenêtre : elle passe aussi sur les assiettes.
S = np.zeros((700, 700), np.float32)
for n, x, y, size, turn in (('coriandre', 90, 90, 330, 40), ('persil', 260, 50, 380, 120), ('coriandre', 60, 330, 300, -20), ('epinard', 330, 210, 150, 70), ('epinard', 210, 330, 130, 150), ('persil', 90, 520, 340, 200), ('coriandre', 420, 90, 260, 95)):
    sprig(S, n, x, y, size, turn)
fade = np.clip(1.15 - np.hypot(np.mgrid[0:700, 0:700][1], np.mgrid[0:700, 0:700][0]) / 640, 0, 1)
save('feuillage', (4, 10, 8), blur(S, 7) * .34 * fade, 70)

# L'assiette (rayon 1) au centre d'une image de 1,5 fois sa taille : ombre au contact, puis longue ombre.
N = 720
yy, xx = (np.mgrid[0:N, 0:N].astype(np.float32) - N / 2) / (N / 3)
disc = lambda dx, dy, r: (np.hypot(xx - dx, yy - dy) < r).astype(np.float32)
px = N / 3
shadow = 1 - (1 - .55 * blur(disc(.012, .02, .995), .016 * px)) * (1 - .42 * blur(disc(.05, .075, .97), .06 * px)) * (1 - .40 * blur(disc(.13, .19, .92), .15 * px))
save('ombre', (0, 0, 0), shadow, 70)

# Le reflet : il ne tourne pas avec l'assiette, c'est lui qui lui donne son volume.
yy, xx = (np.mgrid[0:N, 0:N].astype(np.float32) + .5 - N / 2) / (N / 2)
r, a = np.hypot(xx, yy), np.arctan2(yy, xx)
face = np.cos(a + 2.25)  # 1 en haut à gauche
rim = np.exp(-((r - .955) / .022) ** 2)
value = .30 * rim * np.clip(face, 0, 1) ** 2 - .34 * np.exp(-((r - 1) / .05) ** 2) * np.clip(-face, 0, 1)
value += .10 * np.exp(-(((xx + .45) / .55) ** 2 + ((yy + .5) / .5) ** 2)) - .24 * np.clip(xx * .6 + yy * .75, 0, 1) ** 1.5
signed('reflet', value * np.clip((.985 - r) * 200, 0, 1), 75)

# Une volute de vapeur, étirée puis tordue.
h, w = 520, 300
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
noise = sum(blur(rng.standard_normal((h, w)), s) * s * p for s, p in ((14, .5), (30, 1)))
bend = np.sin(yy / 74) * 34 + noise * 26
wisp = np.exp(-((xx - w / 2 - bend) / (12 + 34 * (1 - yy / h))) ** 2) * .55 + np.exp(-((xx - w / 2 + bend * .7 - 16) / (10 + 26 * (1 - yy / h))) ** 2) * .4
wisp *= np.clip(yy / 210, 0, 1) ** 1.5 * np.clip((h - yy) / 110, 0, 1) * np.clip(np.minimum(xx, w - xx) / 50, 0, 1)
save('vapeur', (255, 250, 240), blur(wisp, 5) * .8, 70)

# Les ingrédients, chacun avec son ombre. (rotation, taille du plus grand côté, hauteur au-dessus de la table)
PROPS = {'epinard': (35, 380, 9), 'coriandre': (0, 440, 8), 'persil': (-50, 460, 6), 'tomate': (0, 400, 13), 'grappe': (0, 500, 20), 'citron': (0, 400, 11), 'aubergine': (0, 480, 18),
         'pois': (20, 440, 12), 'piment': (-35, 420, 11), 'ail': (20, 400, 18), 'champignon': (0, 360, 20), 'champignon2': (0, 360, 20), 'poivre': (0, 420, 5)}
for n, (turn, size, lift) in PROPS.items():
    i = Image.open(CUT / f'{n}.png').rotate(turn, Image.BICUBIC, expand=True)
    i = i.crop(i.getchannel('A').getbbox())
    i.thumbnail((size, size), Image.LANCZOS)
    m = 48
    c = np.zeros((i.height + 2 * m, i.width + 2 * m, 4), np.float32)
    c[m:-m, m:-m] = np.asarray(i, np.float32) / 255
    al = c[..., 3]
    move = lambda d: cv2.warpAffine(al, np.float32([[1, 0, d * .8], [0, 1, d]]), al.shape[::-1])
    sh = 1 - (1 - .55 * blur(move(lift * .35), 3)) * (1 - .5 * blur(move(lift), lift * .75))
    # Même lumière que l'assiette : un peu plus chaude en haut à gauche.
    gy, gx = np.mgrid[0:c.shape[0], 0:c.shape[1]].astype(np.float32)
    k = 1.03 - .22 * np.clip((gx / c.shape[1] * .7 + gy / c.shape[0]) / 1.7, 0, 1)
    rgb = c[..., :3] * k[..., None] * (1, .985, .95)
    out = al + sh * (1 - al)
    rgb = rgb * al[..., None] / np.maximum(out, 1e-4)[..., None]
    Image.fromarray((np.dstack([rgb, out]) * 255).clip(0, 255).astype(np.uint8)).save(OUT / f'{n}.webp', quality=84, method=5)
