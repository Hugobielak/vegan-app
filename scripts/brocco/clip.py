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
    # trous restés dans l'opacité : le blanc de l'œil, même teinté, touche toujours du noir
    hl,hn=nd.label(x[...,3]<.5); out=set(np.unique(np.r_[hl[0],hl[-1],hl[:,0],hl[:,-1]])); near=nd.binary_dilation(black,iterations=6)
    for k in range(1,hn+1):
        if k not in out:
            m=hl==k
            if (near&nd.binary_dilation(m,iterations=2)).sum()>40: keep|=m
    glass=np.ones(lab.shape,np.float32)
    if name=='medaille':
        gold=(f[...,2]-f[...,0]>.09)&(f[...,2]>f[...,1]-.01)&(f[...,2]>.6); gl,gn=nd.label(gold)
        if gn: gold=gl==1+np.argmax(nd.sum(gold,gl,range(1,gn+1))); gold=nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(gold,iterations=2),iterations=8)); keep|=nd.binary_erosion(gold,iterations=6); kill&=~nd.binary_dilation(gold,iterations=6)
    if name=='loupe':
        # l'intérieur du cercle noir de la loupe : tout y est plein, sauf le blanc du fond, à demi transparent
        rim=np.zeros(lab.shape,np.uint8); ink=(mx<.36)&(mx-f.min(2)<.1); bk,bn2=nd.label(ink); sizes=nd.sum(ink,bk,range(1,bn2+1)); best=None; ring_=None
        for q in np.argsort(-sizes)[:6]:
            c=bk==q+1; h=nd.binary_fill_holes(nd.binary_closing(np.pad(c,20),iterations=9))[20:-20,20:-20]&~c; h=nd.binary_opening(h,iterations=6)
            if h.sum()>5000 and (best is None or h.sum()>best.sum()): best=h; ring_=c
        lens=nd.binary_dilation(best,iterations=5) if best is not None else np.zeros(lab.shape,bool)
        keep|=lens; kill&=~lens
        if best is not None:
            # sous la loupe, un blanc qui ne touche pas une pupille est un trou entre le bras et le corps
            ly,lx=np.where(best); cy,cx,h=ly.mean(),lx.mean(),np.ptp(ly); pupil=nd.binary_dilation(black&~nd.binary_dilation(ring_,iterations=4),iterations=8)
            wl,wn=nd.label((f.min(2)>.72)&~lens); bgl=wl[2,2]
            for k,sl in enumerate(nd.find_objects(wl)):
                m=wl[sl]==k+1; y0,xm=sl[0].start,(sl[1].start+sl[1].stop)/2
                if k+1!=bgl and m.sum()>=60 and (sl[0].start+sl[0].stop)/2>cy+.25*h and abs(xm-cx)<h*1.2 and (pupil[sl]&m).sum()<.12*m.sum(): kill[sl]|=m; keep[sl]&=~nd.binary_dilation(m,iterations=2)
        if kill.any(): x[...,3]*=1-cv2.GaussianBlur(nd.binary_dilation(kill&~lens,iterations=3).astype(np.float32),(0,0),1.1)
        # le verre laisse voir le décor : plus la zone blanche est grande, plus elle est transparente ; le blanc des yeux, petit, reste plein
        gl,gn=nd.label((f.min(2)>.8)&lens)
        for k,sl in enumerate(nd.find_objects(gl)): m=gl[sl]==k+1; glass[sl][m]=1-.35*np.clip((m.sum()-1200)/2500,0,1)
        glass=cv2.GaussianBlur(glass,(0,0),1.5)
    if kill.any(): x[...,3]*=1-cv2.GaussianBlur(nd.binary_dilation(kill,iterations=3).astype(np.float32),(0,0),1.1)
    if keep.any(): k=nd.binary_dilation(keep,iterations=6); k&=~nd.binary_dilation(kill,iterations=4); x[k,:3]=f[k]; x[k,3]=1; x[...,3]*=glass
    return x
POT=None
def pot(im,x):
    """La marmite ne bouge pas et sa couleur lavande est proche du blanc : son contour vient de l'image médiane de la vidéo."""
    global POT
    if POT is None:
        m=np.median(np.stack([rd(i) for i in range(0,144,6)]),0).astype(np.uint8); m=cv2.resize(m,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
        on=(m[...,0]-m[...,1]>.035)&(m[...,2]-m[...,1]>.01); on[:int(on.shape[0]*.672)]=False; on=nd.binary_opening(on,iterations=2)
        lab,n=nd.label(on); on=lab==1+np.argmax(nd.sum(on,lab,range(1,n+1))); P=np.zeros(on.shape,np.float32)
        for y in np.where(on.any(1))[0]: q=np.where(on[y])[0]; P[y,q[0]:q[-1]+1]=1
        # le bord du fond, caché par la main, est rendu par l'enveloppe convexe de la cuve (sans les poignées)
        c=np.where(P[int(P.shape[0]*.8)])[0]; B=P.copy(); B[:,:c[0]+4]=0; B[:,c[-1]-3:]=0; hull=cv2.convexHull(np.argwhere(B>0)[:,::-1].astype(np.int32)); cv2.fillConvexPoly(P,hull,1)
        POT=cv2.GaussianBlur(cv2.GaussianBlur(P,(0,0),4).__gt__(.5).astype(np.float32),(0,0),1.1)
    f=im.astype(np.float32)/255; a=np.maximum(x[...,3],POT); inside=POT>.97; x[inside,:3]=f[inside]
    edge=(POT>.02)&~inside; idx=nd.distance_transform_edt(~nd.binary_erosion(inside,iterations=2),return_distances=False,return_indices=True); x[edge,:3]=f[idx[0],idx[1]][edge]
    low=np.arange(a.shape[0])>a.shape[0]*.70; a[low]=POT[low]; x[...,3]=a; return x
def one(a):
    i,ref,geo=a; im=extend(i,ref) if ext else rd(i); im=im if im.shape[1]==1120 else cv2.resize(im,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); x=gaps(im,matte(im))
    if name=='marmite': x=pot(im,x)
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
