"""Détoure une vidéo de Brocco sur fond blanc. Pour la joie, on rend le haut de la tête que la vidéo coupe."""
import sys; from detourage import *
from PIL import Image
from multiprocessing import Pool
W,H=420,504; TOP=72; name,src,start,ext=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
rd=lambda i:np.clip(cv2.imread(f'{src}/{i+1:03d}.png').astype(np.float32)*(255/252.5),0,255).astype(np.uint8)
top=lambda im:np.where(im.min(2)<150)[0].min()
def extend(i,ref):
    """Recolle le sommet du bouquet pris sur l'image voisine la plus proche où il est entier."""
    im=rd(i); out=np.full((560+TOP,560,3),255,np.uint8); out[TOP:]=im
    if ref is None: return out
    R=rd(ref); a=cv2.cvtColor(im,6); b=np.full((560+TOP,560),255,np.uint8); b[TOP:]=cv2.cvtColor(R,6)
    # la tête de l'image i, sous le bord, cherchée dans l'image de référence
    ys,xs=np.where(im[:130].min(2)<150); x0,x1=max(xs.min(),10),min(xs.max(),549); tpl=a[4:120,x0:x1]
    res=cv2.matchTemplate(b,tpl,cv2.TM_CCOEFF_NORMED); _,sc,_,(mx,my)=cv2.minMaxLoc(res)
    M=np.float32([[1,0,mx-x0],[0,1,my-(TOP+4)]])
    try:
        A=np.full((560+TOP,560),255,np.uint8); A[TOP:]=a; mk=np.zeros_like(A); mk[TOP+3:TOP+140]=255
        _,M=cv2.findTransformECC(A,b,M,cv2.MOTION_AFFINE,(3,60,1e-5),mk,5)
    except cv2.error: pass
    Rb=np.full((560+TOP,560,3),255,np.uint8); Rb[TOP:]=R
    w=cv2.warpAffine(Rb,M,(560,560+TOP),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=(255,255,255))
    k=np.clip((np.arange(560+TOP)-(TOP+2))/12,0,1)[:,None,None]; return (w*(1-k)+out*k).astype(np.uint8)
def gaps(im,x):
    """Blanc enfermé dans le personnage : c'est le blanc de l'œil s'il touche du noir (opaque), sinon le fond vu entre un bras et la tête (transparent)."""
    f=im.astype(np.float32)/255; mx=f.max(2); lab,n=nd.label(f.min(2)>.8)
    black=(mx<.27)&(mx-f.min(2)<.12); bl,bn=nd.label(black); sz=nd.sum(black,bl,range(bn+1)); black=(sz>250)[bl]&black
    kill=np.zeros(lab.shape,bool); keep=kill.copy(); bg=lab[2,2]
    for k,sl in enumerate(nd.find_objects(lab)):
        if k+1==bg or sl[0].start==0: continue
        sl=tuple(slice(max(0,q.start-8),q.stop+8) for q in sl); m=lab[sl]==k+1
        if m.sum()<10: continue
        ring=nd.binary_dilation(m,iterations=6)&~nd.binary_dilation(m,iterations=2)
        (keep if black[sl][ring].mean()>.08 else kill)[sl]|=m
    if kill.any(): x[...,3]*=1-cv2.GaussianBlur(nd.binary_dilation(kill,iterations=3).astype(np.float32),(0,0),1.1)
    if keep.any(): k=nd.binary_dilation(keep,iterations=6); x[k,:3]=f[k]; x[k,3]=1
    return x
def one(a):
    i,ref,geo=a; im=extend(i,ref) if ext else rd(i); im=cv2.resize(im,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); x=gaps(im,matte(im))
    if geo is None: return x
    cx,by,sc,h=geo; M=np.float32([[sc,0,W/2-cx*sc],[0,sc,h-H+H*225/240-by*sc]])
    y=unpre(cv2.warpAffine(cv2.GaussianBlur(premul(x),(0,0),.55),M,(W,h),flags=cv2.INTER_LINEAR)); return cv2.cvtColor((y*255).round().astype(np.uint8),cv2.COLOR_BGRA2RGBA)
if __name__=='__main__':
    x=one((0,None,None)); ys,xs=np.where(x[...,3]>.5); h=round(H*1.2) if ext else H; geo=((xs.min()+xs.max())/2,ys.max(),H*.9/(ys.max()-ys.min()),h)
    cut=[i for i in range(144) if ext and top(rd(i))<4]; ref={i:min((min(cut)-1,max(cut)+1),key=lambda q:abs(q-i)) for i in cut}; print(cut)
    order=[(start+j)%144 for j in range(144)]
    with Pool(2) as p: fr=p.map(one,[(i,ref.get(i),geo) for i in order])
    I=[Image.fromarray(f) for f in fr]; I[0].save(f'/tmp/an/{name}.webp',save_all=True,append_images=I[1:],duration=42,loop=0,quality=74,method=4,minimize_size=True)
    pick=[order.index(q) for q in ([14,20,26,30,33,34,36,38,41,44,45,50] if ext else range(0,144,12))]
    m=Image.new('RGBA',(W*6,h*2),'#5A46A0')
    for j,q in enumerate(pick): m.alpha_composite(I[q],(j%6*W,j//6*h))
    m.convert('RGB').resize((W*4,h*4//3)).save(f'/tmp/an/{name}.png')
