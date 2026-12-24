"""
Icône fourchette : assemble les deux rendus de fourchette.py.
  python3 scripts/logo/fourchette.py fourchette icone.png 1024
  python3 scripts/logo/fourchette.py fourchette seule.png 1024 android
  python3 scripts/logo/icone.py icone.png seule.png assets/images
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

plein, seule, out = sys.argv[1:4]
N = 1024
icon = Image.open(plein).convert('RGB')
icon.save(f'{out}/icon.png', optimize=True)

# Android : la fourchette et son fond sont deux couches, le téléphone découpe la forme
fg = Image.open(seule).convert('RGBA')
fg.save(f'{out}/android-icon-foreground.png', optimize=True)
y, x = np.mgrid[0:N, 0:N] / N
d = np.clip(np.hypot(x - .4, y - .35) / .9, 0, 1)[..., None]
bg = Image.fromarray((np.array([66, 187, 110]) * (1 - d) + np.array([49, 155, 86]) * d).astype(np.uint8))
ombre = Image.new('L', (N, N))
ombre.paste(fg.getchannel('A'), (34, 44))
ombre = ombre.filter(ImageFilter.GaussianBlur(24)).point(lambda v: int(v * .4))
bg.paste((18, 84, 42), (0, 0), ombre)
bg.save(f'{out}/android-icon-background.png', optimize=True)

# Icône à thème d'Android : une seule couleur, les feuilles sont plus légères
p = np.asarray(fg).astype(np.float32)
feuille = np.clip((p[..., 1] - p[..., 0] - 20) / 40, 0, 1)
a = p[..., 3] * (1 - .45 * feuille)
Image.fromarray(np.dstack([np.full((N, N, 3), 255, np.uint8), a.astype(np.uint8)])).save(f'{out}/android-icon-monochrome.png', optimize=True)

m = Image.new('L', (384, 384))
ImageDraw.Draw(m).rounded_rectangle((0, 0, 383, 383), 86, fill=255)
f = icon.resize((384, 384), Image.LANCZOS).convert('RGBA')
f.putalpha(m)
f.resize((96, 96), Image.LANCZOS).save(f'{out}/favicon.png', optimize=True)
