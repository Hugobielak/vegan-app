import os,sys
import numpy as np
from PIL import Image,ImageEnhance
R='/home/user/vegan-app/assets/images/'
os.makedirs(R+'scenes',exist_ok=True);os.makedirs(R+'objets',exist_ok=True)
for f in sorted(os.listdir('out')):
    p='out/'+f
    if f.startswith('st-'):
        im=ImageEnhance.Color(Image.open(p).convert('RGB')).enhance(1.1);im.save(R+'scenes/'+f[3:-4]+'.webp',quality=86,method=6)
    elif f.startswith('o-'):
        a=np.asarray(Image.open(p).convert('RGBA')).astype(float)/255
        al=a[...,3];dark=a[...,:3].max(-1)<.25
        al=np.where(dark&(al<.95),np.clip((al-.12)/.88,0,1),al);a[...,3]=al
        im=Image.fromarray((a*255).astype('uint8'));r,g,b,A=im.split()
        im=ImageEnhance.Color(Image.merge('RGB',(r,g,b))).enhance(1.45 if 'flamme' in f else 1.1);im.putalpha(A);im.save(R+'objets/'+f[2:-4]+'.webp',quality=88,method=6)
    elif f.startswith('m-'):
        os.makedirs(R+'medailles',exist_ok=True)
        im=Image.open(p).convert('RGBA');u=im.width/480;im=im.crop(tuple(round(v*u) for v in(60,50,420,410)))  # rendre en 960 : la médaille s'affiche en grand à l'ouverture
        A=im.getchannel('A');rgb=im.convert('RGB')
        g=ImageEnhance.Color(rgb).enhance(1.38);g=ImageEnhance.Contrast(g).enhance(1.06);g.putalpha(A);g.save(R+'medailles/'+f[2:-4]+'.webp',quality=88,method=6)
        # pas encore gagnée : la même médaille, moulée dans une argile vert sombre
        l=np.asarray(rgb.convert('L')).astype(float)/255;l=np.clip(.82+(l-.55)*.62,0,1.12)
        c=np.clip(np.stack([l*1.03,l*.975,l*.9],-1),0,1)*(np.array([0x62,0x80,0x6D])/255);k=Image.fromarray((c*255).astype('uint8'));k.putalpha(A);k.save(R+'medailles/'+f[2:-4]+'-argile.webp',quality=86,method=6)
