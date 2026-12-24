import re,json,sys
import numpy as np
from PIL import Image,ImageEnhance
O='/tmp/b3d/out/'; R='/home/user/vegan-app/assets/images/'
log=open('/tmp/b3d/all.log').read(); pts=json.loads(re.search(r'BORD (\[\[.*?\]\])',log).group(1))
def sat(im,k):
    r,g,b,A=im.convert('RGBA').split(); im=ImageEnhance.Color(Image.merge('RGB',(r,g,b))).enhance(k); im.putalpha(A); return im
m=sat(Image.open(O+'marmite.png'),1.5); c=sat(Image.open(O+'couvercle.png'),1.5); w=m.width
b=np.asarray(m).copy(); b[...,3]=(b[...,3]*np.clip((w-1-np.arange(w))/(.12*w)+(np.arange(w)[:,None]<.52*w)*(np.arange(w)<.94*w),0,1)).astype('uint8')
# L'ombre s'éteint avant les bords de l'image, sinon son cadre se voit.
al=b[...,3]/255.; yy=np.arange(w)[:,None]/w; xx=np.arange(w)[None]/w
edge=np.clip((.86-yy)/.12,0,1)*np.clip(xx/.14,0,1)*np.clip((1-xx)/.16,0,1); body=al>.93
b[...,3]=(np.where(body|((yy<.52)&(xx<.94)),al,np.clip((al-.05)/.95,0,1)*edge)*255).astype('uint8'); m=Image.fromarray(b)
front=sorted((x*w,y*w) for x,y in pts if y*w>=.3825*w)
xs=[p[0] for p in front]; ys=[p[1] for p in front]
a=np.asarray(m).copy(); X=np.arange(w)+.5; yc=np.interp(X,xs,ys,left=0,right=0); yc=np.where((X<xs[0])|(X>xs[-1]),0,yc)
Y=np.arange(w)[:,None]+.5; k=np.clip(Y-(yc[None,:]-.012*w)+.5,0,1); a[...,3]=(np.clip((a[...,3]/255.-.8)/.2,0,1)*k*255).astype('uint8')
import os; os.makedirs(R+'melange',exist_ok=True)
m.save(R+'melange/marmite.webp',quality=88,method=6); Image.fromarray(a).save(R+'melange/marmite-devant.webp',quality=88,method=6); c.save(R+'melange/couvercle.webp',quality=88,method=6)
if os.path.exists(O+'st-melange.png'):
    ImageEnhance.Color(Image.open(O+'st-melange.png').convert('RGB')).enhance(1.1).save(R+'scenes/melange.webp',quality=86,method=6)
s=Image.new('RGB',(1900,772),'#88aacc')
for i,n in enumerate((m,Image.fromarray(a),c)):
    n=n.resize((400,400)); s.paste(n,(i*400,0),n)
if os.path.exists(O+'st-melange.png'): s.paste(Image.open(R+'scenes/melange.webp').resize((700,772)),(1200,0))
s.save('/tmp/b3d/m.png')
