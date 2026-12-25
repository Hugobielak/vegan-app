# Des rendus au verre transparent et aux pièces de l'app : seuls les reflets restent, le noir devient une ombre légère.
from PIL import Image,ImageFilter,ImageEnhance
import numpy as np, os
O=os.path.dirname(os.path.abspath(__file__))+'/out/'; a={n:Image.open(O+n+'.png').convert('RGBA') for n in('avant','arriere')}
b=[x.getbbox() for x in a.values()]; B=(min(x[0] for x in b)-2,min(x[1] for x in b)-2,max(x[2] for x in b)+2,max(x[3] for x in b)+2); print('bocal',B[2]-B[0],B[3]-B[1])
for n,(cl,so) in {'avant':(1.0,.16),'arriere':(.42,.13)}.items():
    x=np.asarray(a[n].crop(B),float)/255; l=x[...,:3].max(-1)*x[...,3]; d=np.clip(x[...,3]-l,0,1); w=np.clip(l*cl,0,1); s=d*so; A=w+s*(1-w)
    c=np.where(A[...,None]>0,(w[...,None]*np.array([1,1,.97])+(s*(1-w))[...,None]*np.array([.03,.16,.09]))/np.maximum(A,1e-6)[...,None],0)
    Image.fromarray((np.dstack([c,A])*255).round().astype('uint8')).save(f'{O}bocal-{n}.webp',quality=90)
# huit positions d'une pièce qui tourne sur elle-même, avec son ombre, sur une seule bande
T=120; f=Image.new('RGBA',(T*8,T))
for i in range(8):
    p=Image.open(O+f'piece{i}.png').convert('RGBA').resize((T-8,T-8),Image.LANCZOS); al=p.getchannel('A'); h,sa,v=p.convert('RGB').convert('HSV').split(); p=ImageEnhance.Contrast(Image.merge('HSV',(h.point(lambda x:min(255,x+8)),sa.point(lambda x:int(x*.92)),v.point(lambda x:min(255,int(x*1.08))))).convert('RGB')).enhance(1.12); p.putalpha(al); q=Image.new('RGBA',(T,T)); m=Image.new('L',(T,T)); m.paste(p.getchannel('A').point(lambda v:int(v*.5)),(4,8)); q.paste((90,40,0),(0,0,T,T),m.filter(ImageFilter.GaussianBlur(3))); q.alpha_composite(p,(4,3)); f.paste(q,(T*i,0))
f.save(O+'pieces.webp',quality=90)
