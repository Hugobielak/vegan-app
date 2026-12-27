# Assiettes rondes : photos Unsplash (images.unsplash.com/photo-<id>), détourées sur leur bord. python3 pl3.py dossier-des-photos
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd, optimize as op
D=sys.argv[1]
P={'arc-en-ciel':('1512621776951-a57141f2eefd',1077,649,628,628,0),'tahini':('1631311695255-8dde6bf96cb5',1000,1602,985,1000,1),'mexicain':('1599020792689-9fde458e7e17',1089,1535,808,808,0),
'pois-chiches-avocat':('1567575990843-105a1c70d76e',1107,1927,501,501,0),'patate-douce':('1707080023804-ccf44ad50af2',1018,1498,786,768,0)}
t=np.linspace(0,2*np.pi,720,endpoint=False)
def cale(im,c):
    g=nd.gaussian_filter(np.asarray(im.convert('RGB').resize((im.width//2,im.height//2)),float),(2.5,2.5,0))
    def s(v,o): return np.stack([nd.map_coordinates(g[...,k],[(v[1]+(v[3]+o)*np.sin(t))/2,(v[0]+(v[2]+o)*np.cos(t))/2],order=1,mode='nearest') for k in range(3)])
    f=lambda v:-np.mean(np.minimum(np.abs(s(v,9)-s(v,-9)).sum(0),120))
    best=min((op.minimize(f,np.array(c,float)+[dx,dy,dr,dr],method='Nelder-Mead',options=dict(xatol=.3,fatol=.01,maxiter=400,initial_simplex=None)) for dx in(-15,0,15) for dy in(-15,0,15) for dr in(-20,0,20)),key=lambda r:r.fun)
    return best.x,best.fun
for n,(i,cx,cy,rx,ry,fixe) in P.items():
    im=Image.open(f'{D}/{i}.jpg').convert('RGB'); v=(cx,cy,rx,ry)
    if not fixe: v,q=cale(im,v); print(n,np.round(v),round(q,1))
    cx,cy,rx,ry=v; rx-=4; ry-=4
    b=[int(cx-rx)-2,int(cy-ry)-2,int(cx+rx)+3,int(cy+ry)+3]; o=im.crop(b).convert('RGBA'); m=Image.new('L',(o.width*2,o.height*2),0)
    ImageDraw.Draw(m).ellipse([2*(cx-rx-b[0]),2*(cy-ry-b[1]),2*(cx+rx-b[0]),2*(cy+ry-b[1])],fill=255); o.putalpha(m.resize(o.size,Image.LANCZOS)); w=min(1160,o.width); o=o.resize((w,w),Image.LANCZOS); o.save(f'{D}/{n}.webp',quality=86)
