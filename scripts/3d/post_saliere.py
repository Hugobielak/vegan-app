"""Recadre la salière et la burette rendues par saliere.py."""
import os
from PIL import Image
D='/home/user/vegan-app/assets/images/cuisine/'; os.makedirs(D,exist_ok=True)
for n in('saliere','burette'):
    c=Image.open(f'/tmp/b3d/out/{n}.png').convert('RGBA'); c=c.crop(c.getchannel('A').getbbox()); c.thumbnail((360,480),Image.LANCZOS); print(n,c.size); c.save(D+n+'.webp',quality=90,method=6)
