"""Anime les poses fixes de Brocco : l'image est déformée comme une marionnette (tête, visage, bras, paupières)."""
import sys; sys.path.insert(0,'/tmp/br')
from detourage import *
from PIL import Image
from multiprocessing import Pool
W,H=420,504; FPS=24
SRC=dict(worried='76334608',wow='8110c189',chef='7dffc326')
CFG=dict(
 worried=dict(n=84,eyes=[(606,728,42,44),(810,728,42,44)],face=(708,730),neck=(710,860)),
 wow=dict(n=96,eyes=[(566,694,42,52),(760,732,50,54)],face=(670,740),neck=(690,870)),
 chef=dict(n=72,eyes=[(624,728,37,38),(808,728,37,38)],face=(716,750),neck=(715,880)))
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def pulse(t,c,w): d=(t-c+.5)%1-.5; return np.clip(1-abs(d)/w,0,1)
tau=2*np.pi
def motion(k,t):
    s=np.sin(tau*t); m=dict(yaw=0,tilt=0,lag=0,sq=0,arm=0,blink=0,lean=0,lift=0)
    if k=='worried':
        e=ss(0,.08,t)*(1-ss(.46,.58,t)); m['yaw']=e*np.sin(tau*t*4.2)*1.0; m['tilt']=e*np.sin(tau*t*4.2)*1.3
        m['lag']=e*np.sin(tau*t*4.2-.9)*1.5; b=ss(.58,.72,t)*(1-ss(.84,.98,t)); m['sq']=-.028*b+.006*np.sin(tau*t*2); m['tilt']+=2.2*b; m['lag']+=1.4*b
        m['blink']=max(ss(.6,1,pulse(t,.66,.05)),ss(.2,1,pulse(t,.05,.035)))
    if k=='wow':
        look=ss(.05,.25,t)-ss(.40,.62,t)*2+ss(.78,.96,t); m['yaw']=-look*.95; m['tilt']=-look*3.2; 
        l2=ss(.09,.30,t)-ss(.44,.67,t)*2+ss(.82,1.,t); m['lag']=-l2*1.8; m['arm']=9*np.sin(tau*t*2); m['lean']=-look*9; m['sq']=.012*np.sin(tau*t*2)
        m['blink']=max(ss(.2,1,pulse(t,.36,.03)),ss(.2,1,pulse(t,.72,.03)))
    if k=='chef':
        b=np.sin(tau*t*2); m['sq']=.022*b; m['tilt']=2.6*np.sin(tau*t); m['lag']=2.4*np.sin(tau*t-.8); m['arm']=7*np.sin(tau*t*2-.5); m['yaw']=.55*np.sin(tau*t); m['lean']=6*np.sin(tau*t)
        m['blink']=ss(.2,1,pulse(t,.3,.042))
    return m
def field(k,X,Y,m,arm):
    """Pour chaque point de l'image finale, où lire dans l'image d'origine (repère 1408)."""
    c=CFG[k]; fx,fy=c['face']; nx,ny=c['neck']; foot=1275.
    X=X.copy();Y=Y.copy()
    # respiration : écrasement depuis les pieds
    sy=1+m['sq']; Y=foot+(Y-foot)/sy; X=nx+(X-nx)*(1+m['sq']*.55)
    X=X-m['lean']*ss(1230,700,Y)
    # tête : rotation autour du cou, le bouquet suit avec du retard
    def rot(X,Y,px,py,deg,w):
        a=-np.radians(deg)*w; ca,sa=np.cos(a),np.sin(a); dx,dy=X-px,Y-py; return px+ca*dx-sa*dy,py+sa*dx+ca*dy
    X,Y=rot(X,Y,nx,ny,m['tilt'],ss(ny+40,ny-190,Y))
    X,Y=rot(X,Y,nx,ny-250,m['lag'],ss(ny-230,ny-520,Y))
    if k=='chef': X,Y=rot(X,Y,712,290,m['lag']*1.5,ss(330,230,Y)*ss(560,600,X)*ss(930,890,X))
    # bras qui tient la cuillère : seulement pour le calque du bras
    if k=='chef' and arm: X,Y=rot(X,Y,600,925,m['arm'],ss(600,535,X))
    # visage : il glisse sur la tête, comme si elle tournait ; la loupe suit le regard
    r=np.sqrt(((X-fx)/255)**2+((Y-fy)/185)**2); w=ss(1.05,.42,r)
    if k=='wow':
        l=ss(605,562,X)*ss(622,672,Y)*ss(1110,1045,Y); w=np.maximum(w,l); Y=Y-m['arm']*l
    X=X-m['yaw']*30*w
    r=np.sqrt(((X-fx)/470)**2+((Y-380)/300)**2); X=X-m['yaw']*13*ss(1.,.2,r)
    return X,Y
def sample(P,X,Y):
    f=P.shape[0]/1408; return cv2.remap(P,(X*f).astype(np.float32),(Y*f).astype(np.float32),cv2.INTER_LINEAR,borderValue=(0,0,0,0))
def over(a,b): return a+b*(1-a[...,3:])
def frame(a):
    k,i,n=a; sc,cx,fy0=G['aff']; m=motion(k,i/n)
    yy,xx=np.mgrid[0:H*2,0:W*2].astype(np.float32); xx=(xx+.5)/2-.5; yy=(yy+.5)/2-.5
    X0=(xx-W/2)/sc+cx; Y0=(yy-H*225/240)/sc+fy0
    X,Y=field(k,X0,Y0,m,False); y=sample(G['P'],X,Y)
    if m['blink']>0.01:
        skin=sample(G['skin'],X,Y)
        for ex,ey,rx,ry in CFG[k]['eyes']:
            u=(X-ex)/(rx*1.12); lid=ey-1.25*ry+m['blink']*(1.25+.48)*ry-(.36*m['blink'])*ry*u*u+.35*ry*u*u*(1-m['blink'])*0
            box=ss(1.3,1.12,np.abs(u))*ss(1.55,1.3,np.abs(Y-ey)/ry); cover=box*ss(1.5,-1.5,Y-lid)
            cover=np.maximum(cover,box*ss(.62,.9,m['blink']))
            y=y*(1-cover[...,None])+skin*cover[...,None]
            line=box*ss(6.2,3,np.abs(Y-lid))*ss(.98,.86,np.abs(u))*min(1,m['blink']*1.6)
            y[...,:3]=y[...,:3]*(1-line[...,None])+np.array([.10,.15,.12],np.float32)*y[...,3:]*line[...,None]
    if 'arm' in G:
        X,Y=field(k,X0,Y0,m,True); y=over(sample(G['arm'],X,Y),y)
    y=unpre(cv2.resize(y.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA)); return cv2.cvtColor((y*255).round().astype(np.uint8),cv2.COLOR_BGRA2RGBA)
G={}
def prep(k):
    x=matte(cv2.imread(glob.glob(f'/mnt/user-data/uploads/{SRC[k]}*')[0]),k); ys,xs=np.where(x[...,3]>.5)
    sc=(H*216/240)/1192*(.98 if k=='chef' else 1); G['aff']=(sc,(xs.min()+xs.max())/2,ys.max()); 
    N=1056; f=N/1408
    # paupières : la peau sans les yeux
    u8=(x[...,:3]*255).round().astype(np.uint8); em=np.zeros(u8.shape[:2],np.uint8)
    for ex,ey,rx,ry in CFG[k]['eyes']: cv2.ellipse(em,(ex,ey),(int(rx*1.2),int(ry*1.18)),0,0,360,255,-1)
    # couleur de peau estimée autour des yeux, sans les sourcils, les joues ni la loupe
    B_,G_,R_=[x[...,q] for q in range(3)]; ok=((G_>.62)&(G_>R_*1.04)&(B_<.62)&(x[...,3]>.9)&(em==0)).astype(np.float32); ok=nd.binary_erosion(ok>0,iterations=5).astype(np.float32)
    num=cv2.GaussianBlur(x[...,:3]*ok[...,None],(0,0),26); den=cv2.GaussianBlur(ok,(0,0),26); est=num/np.maximum(den,1e-4)[...,None]
    e=cv2.GaussianBlur((em>0).astype(np.float32),(0,0),3)[...,None]; sk=x.copy(); sk[...,:3]=x[...,:3]*(1-e)+est*e
    core_=(em>0)[...,None]; sk[...,:3]=np.where(core_,est,sk[...,:3])
    p=premul(x)
    if k=='chef':
        yy,xx=np.mgrid[0:1408,0:1408]; B,Gc,R=[x[...,q] for q in range(3)]
        dark=(Gc>R*1.12)&(Gc<.60)
        dark=nd.binary_opening(dark,iterations=2); lab,_=nd.label(dark); big=lab==lab[500,500]; big=nd.binary_dilation(big,iterations=3)&(Gc>=R*.98)
        L=((xx<600)&(yy>690)&~big&(x[...,3]>0)&((xx<560)|(yy>850))).astype(np.float32)
        lab,_=nd.label(L>0); L=(lab==lab[960,410]).astype(np.float32); L=cv2.GaussianBlur(L,(0,0),.8)
        if (xx>=600).any(): L[:,600:]=0
        G['arm']=cv2.resize(p*L[...,None],(N,N),interpolation=cv2.INTER_AREA); p=p*(1-L[...,None])
        cv2.imwrite('/tmp/an/arm.png',(np.dstack([unpre(premul(x)*L[...,None])])*255).astype(np.uint8))
    G['P']=cv2.resize(p,(N,N),interpolation=cv2.INTER_AREA); G['skin']=cv2.resize(premul(sk),(N,N),interpolation=cv2.INTER_AREA)
if __name__=='__main__':
    k=sys.argv[1]; prep(k); n=CFG[k]['n']; idx=range(n)
    with Pool(4) as p: fr=p.map(frame,[(k,i,n) for i in idx])
    I=[Image.fromarray(f) for f in fr]
    I[0].save(f'/tmp/an/{k}.webp',save_all=True,append_images=I[1:],duration=42,loop=0,quality=76,method=4,minimize_size=True)
    m=Image.new('RGBA',(W*6,H*2),'#F3D9C4')
    pick=[0,n//12,n//6,n//4,n//3,int(n*.45)]+dict(worried=[53,54,55,57,62,74],wow=[32,34,35,37,60,80],chef=[19,21,22,24,40,58])[k]
    for j in range(12): m.alpha_composite(I[pick[j]],(j%6*W,j//6*H))
    m.convert('RGB').resize((W*4,H*4//3)).save(f'/tmp/an/{k}.png')
