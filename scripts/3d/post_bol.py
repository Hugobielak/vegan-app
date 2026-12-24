import json,glob,os
import numpy as np
from PIL import Image,ImageFilter
# Transforme les rendus de bol.py en couches pour l'app : décor, bord avant, reliefs du liquide (ombres et reflets seuls, sans couleur), cuillère, bras de couleur.
O=os.environ.get('RENDUS','/tmp/b3d/out/'); J='/tmp/b3d/'; R='/home/user/vegan-app/assets/images/melange/'; os.makedirs(R,exist_ok=True); info={}
g=json.load(open(J+'bol.json')); im=Image.open(O+'bol-decor.png').convert('RGB'); W,H=im.size; im.save(R+'decor.webp',quality=88,method=6)
# bord avant : tout ce qui est sous le bord intérieur, de gauche à droite
rim=sorted(g['rim']); X=(np.arange(W)+.5)/W; yc=np.interp(X,[p[0] for p in rim],[p[1] for p in rim]); x0,x1=rim[0][0],rim[-1][0]; y0=min(p[1] for p in rim); y1=.655
a=np.zeros((H,W)); Y=(np.arange(H)[:,None]+.5)/H; a=np.clip((Y-yc[None])*H+.5,0,1)*((X>x0)&(X<x1))[None]*(Y<y1)
f=np.dstack([np.asarray(im),(a*255).astype('uint8')]); box=(int(x0*W),int(y0*H),int(np.ceil(x1*W)),int(y1*H)); Image.fromarray(f).crop(box).save(R+'bord.webp',quality=90,method=6); info['bord']=[box[0]/W,box[1]/H,box[2]/W,box[3]/H]
# liquide
L=g['liq']; cx=(min(p[0] for p in L)+max(p[0] for p in L))/2; cy=(min(p[1] for p in L)+max(p[1] for p in L))/2; rx=(max(p[0] for p in L)-min(p[0] for p in L))/2; ry=(max(p[1] for p in L)-min(p[1] for p in L))/2
for k in('calme','tourbillon'):
    b=json.load(open(J+k+'.json')); fs=sorted(glob.glob(O+f'bol-{k}-*.png')); info[k]=[len(fs),*b]; ref=None
    for i,p in enumerate(fs):
        l=np.asarray(Image.open(p).convert('RGB')).astype('float32')@np.array([.3,.59,.11],'float32')/255; h,w=l.shape
        xx=b[0]+(np.arange(w)+.5)/w*(b[2]-b[0]); yy=b[1]+(np.arange(h)[:,None]+.5)/h*(b[3]-b[1]); e=np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2); m=np.clip((1.0-e)/.02,0,1)
        if ref is None: ref=float(np.percentile(l[e<.9],62))
        q=l-ref; dark=np.clip(-q/ref*1.15,0,.8); light=np.clip(q/(1-ref)*1.25,0,.95); s=q>0
        o=np.zeros((h,w,4),'uint8'); o[...,:3]=np.where(s[...,None],255,np.array([70,28,18])); o[...,3]=(np.where(s,light,dark)*m*255).astype('uint8')
        Image.fromarray(o).resize((600,round(600*h/w)),Image.LANCZOS).save(R+f'{k}-{i:02d}.webp',quality=82,method=6)
c=Image.open(O+'bol-cuillere.png').convert('RGBA'); bb=c.getbbox(); bb=(bb[0]-4,bb[1]-4,bb[2]+4,bb[3]+4); c.crop(bb).save(R+'cuillere.webp',quality=90,method=6); info['cuillere']=[bb[0]/W,bb[1]/H,bb[2]/W,bb[3]/H]
# bras de couleur : même spirale que le relief, vue de dessus, teintée dans l'app
n=384; yy,xx=np.mgrid[0:n,0:n]; x=(xx+.5)/n*2-1; y=1-(yy+.5)/n*2; r=np.hypot(x,y); t=np.arctan2(y,x)-6.2/3*np.log(r+.12)
v=np.clip(.5+.5*np.cos(t),0,1)**2.2*np.clip((1-r)/.12,0,1)*np.clip(r/.1,0,1); v+=.25*np.clip(.5+.5*np.cos(2*t+1.1),0,1)**6*np.clip((1-r)/.1,0,1)*np.clip(r/.3,0,1)
o=np.full((n,n,4),255,'uint8'); o[...,3]=(np.clip(v,0,1)*255).astype('uint8'); Image.fromarray(o).filter(ImageFilter.GaussianBlur(3)).save(R+'bras.webp',quality=80,method=6)
info['liq']=[cx,cy,rx,ry]; info['arriere']=g['bord'][1]; print(json.dumps(info))
