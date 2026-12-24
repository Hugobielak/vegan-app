import glob,os
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image,ImageEnhance
# Met tous les aliments à la même échelle : même surface à l'œil, centrés. Écrit aussi leur largeur et leur hauteur, pour les poser et les plonger juste.
R='/home/user/vegan-app/assets/images/aliments/'; os.makedirs(R,exist_ok=True); N=400; AREA=.40
f=sorted(glob.glob('/tmp/b3d/out/a-*.png')); w=190; s=Image.new('RGB',(8*w,14*w),'#FBF7F2'); box={}; sizes={}
for p in f:
    n=os.path.basename(p)[2:-4]
    if n.endswith('-dodo'): continue
    a=np.asarray(Image.open(p).convert('RGBA'))[...,3]>40; ys,xs=np.where(a); W=a.shape[0]
    bw,bh=(xs.max()+1-xs.min())/W,(ys.max()+1-ys.min())/W; k=min((AREA/a.mean())**.5,.97/max(bw,bh),1.12)
    box[n]=((xs.min()+xs.max()+1)/2/W,(ys.min()+ys.max()+1)/2/W,k); sizes[n]=(round(float(bw*k),3),round(float(bh*k),3))
def convert(i,p):
    n=os.path.basename(p)[2:-4]; im=Image.open(p).convert('RGBA'); A=im.getchannel('A'); W=im.width; cx,cy,k=box[n.removesuffix('-dodo')]
    c=ImageEnhance.Color(im.convert('RGB')).enhance(1.06); c.putalpha(A); h=W/k/2
    c=c.convert('RGBa').transform((N,N),Image.AFFINE,(2*h/N,0,cx*W-h,0,2*h/N,cy*W-h),Image.BICUBIC).convert('RGBA'); c.save(R+n+'.webp',quality=90,method=4)
    t=c.resize((w,w)); s.paste(t,(i%8*w,i//8*w),t)
with ThreadPoolExecutor(4) as pool: list(pool.map(convert,range(len(f)),f))
s.save('/tmp/b3d/sheet.png')
q=lambda n:n if n.isalpha() else f"'{n}'"
open('/home/user/vegan-app/src/components/foodSizes.ts','w').write("/** Écrit par scripts/3d/post_aliments.py : largeur et hauteur de chaque aliment, en part de son image carrée (il y est centré). */\nexport const FOOD_SIZES = {\n"+''.join(f"  {q(n)}: [{a}, {b}],\n" for n,(a,b) in sorted(sizes.items()))+"} as const satisfies Record<string, readonly [number, number]>;\n")
