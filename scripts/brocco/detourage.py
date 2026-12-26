import numpy as np,cv2,glob,sys,os
from scipy import ndimage as nd
def matte(im,kind='',seuil=.16):
    f=im.astype(np.float32)/255; W=1.0
    H,Wd=f.shape[:2]; s=H/1408
    mx=f.max(2);mn=f.min(2);sat=mx-mn
    core=(sat>seuil)|(mx<0.42)
    if kind=='chef':
        # toque : blanche sur blanc, on la délimite par ses gris les plus légers
        y=int(330*s); bg=(mn>0.987)
        lab,n=nd.label(bg); hat=lab!=lab[2,2]; hat[y:]=False; hat[:,:int(545*s)]=False; hat[:,int(905*s):]=False; hat[int(300*s):]=False
        hat=nd.binary_opening(hat,iterations=2); core|=hat
    core=nd.binary_opening(core,iterations=1)
    lab,n=nd.label(core); sz=nd.sum(core,lab,range(1,n+1)); core=lab==1+np.argmax(sz)
    holes=nd.binary_fill_holes(core)&~core; hl,hn=nd.label(holes); glass=np.zeros_like(core)
    for i in range(1,hn+1):
        m=hl==i;a=m.sum()/s/s
        ys,xs=np.where(m)
        if kind=='wow' and a>8000 and xs.mean()<Wd*.4: glass|=m;core|=m
        elif a<250 or (kind=='' and a<700) or (kind!='joy' and ys.mean()<760*s and (a<900 or kind in('wow','chef'))): core|=m
    # bord : on retrouve l'opacité en démélangeant la couleur du fond blanc
    r=max(2,round(3*s)); inner=nd.binary_erosion(core,iterations=r+1); outer=nd.binary_dilation(core,iterations=r)
    idx=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True)
    F=f[idx[0],idx[1]]; d=W-F; a=((W-f)*d).sum(2)/np.maximum((d*d).sum(2),1e-3)
    neutral=(sat<0.07)&(mx>0.6)
    a=np.clip(a,0,1); a[neutral&~core]=0
    if kind=='chef':
        hz=np.zeros_like(core);hz[:int(330*s)]=True; pale=d.max(2)<0.35
        soft=cv2.GaussianBlur(core.astype(np.float32),(0,0),1.1); a=np.where(hz&pale,soft,a)
    A=np.where(inner,1,np.where(outer,a,0)).astype(np.float32)
    col=np.where((A<0.98)[...,None],F,f)
    if glass.any(): 
        g=cv2.GaussianBlur(nd.binary_erosion(glass,iterations=3).astype(np.float32),(0,0),1.2); A=A*(1-g*0.5); col=np.where(glass[...,None],f,col)
    return np.dstack([np.clip(col,0,1),A])
def premul(x): y=x.copy();y[...,:3]*=x[...,3:];return y
def unpre(y): x=y.copy();x[...,:3]/=np.maximum(y[...,3:],1e-4);return np.clip(x,0,1)
