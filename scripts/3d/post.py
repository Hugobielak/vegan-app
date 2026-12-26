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
        im=Image.open(p).convert('RGBA');im=im.crop((60,50,420,410)) if im.width==480 else im
        A=im.getchannel('A');rgb=im.convert('RGB')
        g=ImageEnhance.Color(rgb).enhance(1.38);g=ImageEnhance.Contrast(g).enhance(1.06);g.putalpha(A);g.save(R+'medailles/'+f[2:-4]+'.webp',quality=88,method=6)
        # pas encore gagnée : la même médaille, moulée dans l'argile crème
        l=np.asarray(rgb.convert('L')).astype(float)/255;l=np.clip(.80+(l-.55)*.34,0,1)
        c=np.stack([l*1.03,l*.975,l*.9],-1);k=Image.fromarray((np.clip(c,0,1)*255).astype('uint8'));k.putalpha(A);k.resize((240,240),Image.LANCZOS).save(R+'medailles/'+f[2:-4]+'-argile.webp',quality=84,method=6)
