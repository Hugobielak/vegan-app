"""Brocco derrière la marmite du mélangeur : la vidéo « marmite » sans sa marmite ni sa petite cuillère.
Sort une planche d'images (corps), une planche du poing à poser devant la cuillère 3D, et la place du poing et l'angle de la cuillère à chaque image.
Usage : touilleur.py dossier_des_images (001.png, 002.png…)"""
import sys,json; SRC=sys.argv[1]; sys.argv=['clip','marmite',SRC,'0','0']
import os; sys.path.insert(0,os.path.dirname(__file__))
import clip; from clip import *
IDS=[*range(118,127),*range(0,87)]; REST,N,COLS=8,len(IDS),12   # un clignement qui finit au repos (image REST), puis il remue ; la vidéo s'enchaîne
X0,Y0,CW,CH=88,8,400,385      # cadre gardé dans la vidéo (560 x 560)
BW,THIN=365,.8                  # largeur gardée pour chaque image, et réduction : invisible à l'écran, et la planche tient en 35 Mo de mémoire
PW=80                           # carré du poing
OUT=os.environ.get('OUT','/home/user/vegan-app/assets/images/brocco/')
def brown(f): return (f[...,2]-f[...,1]>.075)&(f[...,1]-f[...,0]>.09)&(f[...,2]<.88)&(f[...,2]>.28)
def work(i):
    im=cv2.resize(rd(i),None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); f=im.astype(np.float32)/255; H2,W2=f.shape[:2]; yy,xx=np.mgrid[0:H2,0:W2]
    x=gaps(im,matte(im))
    # reflet blanc de l'œil pris pour un trou
    hl,hn=nd.label(x[...,3]<.9)
    for k_,sl in enumerate(nd.find_objects(hl)):
        m=hl[sl]==k_+1; ey,ex=(sl[0].start+sl[0].stop)/2,(sl[1].start+sl[1].stop)/2
        if m.sum()<4000 and 440<ex<760 and 470<ey<640: x[sl][...,:3][m]=f[sl][m]; x[sl][...,3][m]=1
    # cuillère : la zone brune qui descend dans la marmite
    b=brown(cv2.GaussianBlur(f,(0,0),1.2))&(xx>300)&(xx<620)&(yy>560)&(yy<840); b=nd.binary_opening(b,iterations=3); lab,n=nd.label(b); sz=nd.sum(b,lab,range(n+1)); b=(sz>500)[lab]&b
    pts=np.argwhere(b&(yy<790)).astype(np.float32); c=pts.mean(0); w,v=np.linalg.eigh(np.cov((pts-c).T)); d=v[:,1]*np.sign(v[0,1]); u=(yy-c[0])*d[0]+(xx-c[1])*d[1]; s=(yy-c[0])*d[1]-(xx-c[1])*d[0]
    on=np.array([(b&(abs(s)<14)&(u>=q)&(u<q+4)).sum()>12 for q in range(-200,200,4)]); q=np.where(on)[0]; g=np.diff(q); k=np.argmax(g); a0,a1=-200+4*q[k]+4,-200+4*q[k+1]
    mid=(a0+a1)/2; fist=(c[1]+mid*d[1],c[0]+mid*d[0]); ang=np.degrees(np.arctan2(d[1],d[0]))
    # la marmite disparaît, sauf ce qui passe devant (les doigts)
    gb=f[...,1]-f[...,0]; green=np.clip((gb-.02)/.2,0,1); y=x.copy(); pot(im,x.copy()); P=clip.POT
    y[...,3]*=np.where(P>.03,green,1); low=yy>800; y[low,3]=0
    lab,n=nd.label(y[...,3]>.5); keep=lab==1+np.argmax(nd.sum(y[...,3]>.5,lab,range(1,n+1))); sz=nd.sum(y[...,3]>.5,lab,range(n+1)); keep|=(sz>2500)[lab]&(lab>0); y[...,3]*=nd.binary_dilation(keep,iterations=3)
    # bord propre sur la marmite : on reprend la couleur de l'intérieur
    near=(P>.03)&(y[...,3]>0); inner=(y[...,3]>.97)&~nd.binary_dilation(b,iterations=4); idx=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True); m=near&(y[...,3]<.98); y[m,:3]=y[idx[0],idx[1],:3][m]
    face=y.copy()
    hole=nd.binary_dilation(b,iterations=5); u8=(premul(y)*255).round().astype(np.uint8); hm=hole.astype(np.uint8)*255
    r0,r1,c0,c1=540,860,280,660; sub=u8[r0:r1,c0:c1]; hs=hm[r0:r1,c0:c1]
    u8[r0:r1,c0:c1]=np.dstack([cv2.inpaint(sub[...,:3].copy(),hs,5,cv2.INPAINT_TELEA),cv2.inpaint(sub[...,3].copy(),hs,5,cv2.INPAINT_TELEA)]); y=u8.astype(np.float32)/255; al=y[...,3].copy(); al[hole]=np.clip((al[hole]-.45)/.3,0,1); al[hole&(P>.2)&(cv2.GaussianBlur(green,(0,0),1)<.9)]=0; al[low]=0; y*=(al/np.maximum(y[...,3],1e-4))[...,None]
    # au-dessus du poing, ce qui reste du manche devant le fond blanc est gris : on l'efface
    rest=nd.binary_dilation(hole,iterations=8)&(u<a0+6)&(s>-6); c=cv2.GaussianBlur(y[...,:3]/np.maximum(y[...,3:],1e-3),(0,0),1.5); gb2=c[...,1]-c[...,0]; pink=c[...,2]-c[...,1]; good=np.clip((np.maximum(gb2-.12,pink-.12))/.12,0,1); y[rest]*=good[rest][:,None]
    # le poing, seulement là où il couvre le manche
    band=cv2.GaussianBlur(((s>-13)&(s<24)&(u>a0-16)&(u<a1+16)&~nd.binary_dilation(b,iterations=1)&(face[...,3]>.5)).astype(np.float32),(0,0),1.3); fp=premul(face)*band[...,None]
    half=lambda z:cv2.GaussianBlur(z,(0,0),.7)
    body=cv2.resize(half(y),(W2//2,H2//2),interpolation=cv2.INTER_AREA)[Y0:Y0+CH,X0:X0+CW]
    px,py=int(round(fist[0]/2-PW/2)),int(round(fist[1]/2-PW/2)); hand=cv2.resize(half(fp),(W2//2,H2//2),interpolation=cv2.INTER_AREA)[py:py+PW,px:px+PW]
    fin=lambda z:cv2.cvtColor((unpre(z)*255).round().astype(np.uint8),cv2.COLOR_BGRA2RGBA)
    return fin(body),fin(hand),[fist[0]/2-X0,fist[1]/2-Y0,ang,px-X0,py-Y0]
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); ids=IDS
    with Pool(4) as p: R=p.map(work,ids,chunksize=4)
    rows=-(-N//COLS); bw,bh=round(BW*THIN),round(CH*THIN); A=Image.new('RGBA',(COLS*bw,rows*bh)); B=Image.new('RGBA',(COLS*PW,rows*PW)); left=[]
    for k,(a,h,_) in enumerate(R):
        xs=np.where((a[...,3]>12).sum(0)>1)[0]; q=max(0,int(xs[0]-2)//5*5); left.append(q); assert xs[-1]<q+BW,(k,xs[0],xs[-1])
        c=np.zeros((CH,BW,4),np.uint8); w_=min(BW,CW-q); c[:,:w_]=a[:,q:q+w_]
        c=cv2.resize(premul(c.astype(np.float32)/255),(bw,bh),interpolation=cv2.INTER_AREA); A.paste(Image.fromarray((unpre(c)*255).round().astype(np.uint8)),(k%COLS*bw,k//COLS*bh)); B.paste(Image.fromarray(h),(k%COLS*PW,k//COLS*PW))
    A.save(OUT+'touille.webp',quality=88,method=4); B.save(OUT+'touille-poing.webp',quality=86,method=4); print(A.size,B.size)
    # le poing et l'angle, lissés ; « fond » dit si la cuillère passe devant ou au fond de la marmite
    T=np.array([r[2] for r in R]); sm=lambda v,q:nd.gaussian_filter1d(v,q,mode='nearest'); lean=sm(T[:,2],1.6); lean=(lean-lean.mean())/np.abs(lean-lean.mean()).max(); depth=sm(np.gradient(lean),1.6); depth/=np.abs(depth).max()
    fx,fy=sm(T[:,0],.8),sm(T[:,1],.8); row=lambda v,n:str([round(float(q),n) if n else int(q) for q in v])
    open('/home/user/vegan-app/src/components/melange/stirFrames.ts','w').write(f"""/** Écrit par scripts/brocco/touilleur.py : ne pas modifier à la main. Mesures en pixels de la vidéo recadrée. */
export const STIR = {{ frames: {N}, rest: {REST}, cols: {COLS}, rows: {rows}, width: {CW}, height: {CH}, body: {BW}, hand: {PW} }} as const;
/** Bord gauche de chaque image du corps. */
export const BODY_X = {left};
/** Place du poing, qui tient la cuillère. */
export const FIST_X = {row(fx,1)};
export const FIST_Y = {row(fy,1)};
/** Coin du carré où poser l'image du poing. */
export const HAND_X = {row(T[:,3],0)};
export const HAND_Y = {row(T[:,4],0)};
/** Où va la cuillère, de -1 à 1 : gauche ou droite, fond ou devant. */
export const LEAN = {row(lean,3)};
export const DEPTH = {row(depth,3)};
""")
