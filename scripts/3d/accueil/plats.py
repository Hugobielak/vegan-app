# Cinq plats en 3D, rayon 1, bol compris. Même matière douce que les aliments.
def _bol(c,dedans='#FFF9EF'):
    m=mat(c,.16,0,coat=1); d=mat(dedans,.2,0,coat=.9)
    lathe([(0,-.1),(.46,-.1),(.52,-.06),(.7,.02),(.9,.2),(.985,.4),(1.0,.445),(.985,.465)],m,seg=72); lathe([(.985,.465),(.955,.455),(.93,.4),(.86,.26),(.6,.1),(0,.06)],d,seg=72)
def _z(x,y,h=.2,b=.34): return b+h*max(0,1-(x*x+y*y)/.82)
def _pose(n,R=.86,seed=1):
    random.seed(seed); return [(math.cos(i*2.39996)*R*math.sqrt((i+.5)/n),math.sin(i*2.39996)*R*math.sqrt((i+.5)/n)) for i in range(n)]
def _fond(c,c2,h=.2,b=.3,R=.895,rough=.3,coat=.7,lump=.02):
    vs=[(0,b+h)]+[(R*j/9,b+h*(1-(j/9)**2)) for j in range(1,10)]+[(R*.95,b-.05)]
    vs=vs[::-1]
    o=lathe(vs,mat(c,rough,0,col2=c2,mix=3,coat=coat),seg=56); return o
def _grain(x,y,z,m,l=.062,r=.024):
    o=ball((x,y,z),r,m,scale=(l/r,1,1)); o.rotation_euler=(random.uniform(-.5,.5),random.uniform(-.6,.6),random.uniform(0,pi)); return o
def _cube(x,y,z,c,m,tilt=.5): return box((x,y,z),(c,c,c*.86),m,None,c*.2,(random.uniform(-tilt,tilt),random.uniform(-tilt,tilt),random.uniform(0,pi)))
def _feuille(x,y,z,a,m,l=.3,w=.11):
    e=empty((x,y,z),(random.uniform(.05,.3),0,a)); return leaf(m,e,(0,0,0),(0,0,0),l,w,.3)
for _o in ():pass
if name=='d-curry':
    _bol('#8F84E6'); _fond('#F0952F','#E9A83C',.13); rz=mat('#FFFFFF',.5,0,coat=.15); rz2=mat('#FFFAEE',.5,0,coat=.15)
    o=ball((-.38,0,.3),.56,rz,scale=(.86,1.36,.5)); 
    random.seed(3)
    for i in range(210):
        u=random.random(); a=random.uniform(0,2*pi); r=math.sqrt(u)*.97; x,y=-.38+math.cos(a)*r*.48,math.sin(a)*r*.76
        if x*x+y*y<.8: _grain(x,y,.3+.285*math.sqrt(max(0,1-r*r))+.004,rz if i%3 else rz2)
    pc=mat('#F2C879',.38,0,col2='#E9B45C',mix=3,coat=.5); pd=mat('#EE7A2E',.35,0,coat=.6); ep=mat('#4E9A45',.4,0,coat=.4)
    pts=[(.24,.62),(.5,.5),(.36,.36),(.66,.26),(.2,.14),(.46,.08),(.74,-.02),(.3,-.14),(.58,-.2),(.22,-.42),(.46,-.44),(.68,-.42),(.3,-.68),(.5,-.66),(.12,.8)]
    for i,(x,y) in enumerate(pts):
        o=ball((x,y,_z(x,y,.13,.33)+.03),.098,pc,sub=2); ball((x+.03,y-.02,_z(x,y,.13,.33)+.12),.03,pc)
    for x,y in((.38,.2),(.62,.42),(.42,-.3),(.72,-.2),(.16,-.02),(.36,.52),(.36,-.54)): _cube(x,y,_z(x,y,.13,.33)+.07,.17,pd)
    for x,y,a in((.1,.3,.4),(.56,.05,2.2),(.3,-.3,4),(.1,-.6,5.2),(.5,.68,1)): _feuille(x,y,.52,a,ep)
if name=='d-pates':
    _bol('#F6C64B'); _fond('#D8472B','#E2603A',.2); random.seed(5); p=[mat('#F3B45A',.32,0,coat=.6),mat('#EE9A45',.32,0,coat=.6),mat('#F7C573',.32,0,coat=.6)]
    P_=_pose(58,.8,5)
    for i,(x,y) in enumerate(P_):
        L=.17; r=.068; o=lathe([(.044,-L+.05),(.046,-L),(r,-L),(r,L),(.046,L),(.044,L-.05),(0,L-.05)],p[i%3],None,(x,y,_z(x,y,.24,.36)+random.uniform(0,.1)),(pi/2+random.uniform(-.35,.35),0,random.uniform(0,2*pi)),seg=12)
    s_=mat('#C93A22',.2,0,coat=1)
    for x,y in _pose(14,.62,6): o=ball((x+.04,y,_z(x,y,.24,.36)+.12),.075,s_,scale=(1.3,1,.6),lump=.2,sub=2)
    l_=mat('#7A4A2A',.5,0,coat=.2)
    for x,y in _pose(34,.76,7): ball((x-.03,y+.03,_z(x,y,.24,.36)+.15),.036,l_,scale=(1,1,.55))
    b=mat('#4FA648',.35,0,coat=.6)
    for a in(.3,2.4,4.5): _feuille(math.cos(a)*.04,math.sin(a)*.04,.76,a-pi/2,b,.33,.14)
if name=='d-soupe':
    _bol('#F49C8E'); _fond('#F2932B','#F6A93C',.05,.36,rough=.14,coat=1)
    c=mat('#FFF6E4',.25,0,coat=.8); o=tube([(math.cos(t*.62)*(.09+.032*t),math.sin(t*.62)*(.09+.032*t),.418-.0008*t) for t in range(20)],.038,c,None,[.4+.6*math.sin(pi*(t+1)/21) for t in range(20)],3); o.data.resolution_u=4
    q=mat('#EE6F24',.3,0,coat=.7); random.seed(8)
    for x,y in((.02,.05),(-.12,-.03),(.06,-.12)): _cube(x,y,.47,.15,q)
    g=mat('#6FAE4E',.45,0,coat=.3); h=mat('#4A9A45',.4,0,coat=.4); k=mat('#C8402B',.3,0,coat=.6)
    for i,(x,y) in enumerate(_pose(46,.84,9)):
        if math.hypot(x,y)>.34: o=ball((x,y,.4),.034,(g,k,g)[i%3],scale=(1.5,.9,.5)); o.rotation_euler=(0,0,i)
    for a in(.5,2.5,4.7): _feuille(math.cos(a)*.05,math.sin(a)*.05,.54,a-pi/2,h,.26,.11)
if name=='d-riz':
    _bol('#9CCB7C'); _fond('#F3DDAE','#EFD39A',.24,rough=.5,coat=.2); random.seed(12); a_=[mat('#FFF3D2',.45,0,coat=.2),mat('#F8E2B0',.45,0,coat=.2),mat('#FFF8E4',.45,0,coat=.2)]
    for i,(x,y) in enumerate(_pose(330,.9,12)): _grain(x,y,_z(x,y,.24,.32)+random.uniform(0,.03),a_[i%3])
    v_=mat('#6CB84C',.3,0,coat=.6); ca=mat('#F0812B',.35,0,coat=.5); ma=mat('#F9CC3F',.3,0,coat=.6); ro=mat('#DD4A36',.3,0,coat=.7); ci=mat('#7CC45C',.4,0,coat=.4)
    for i,(x,y) in enumerate(_pose(62,.82,13)):
        x+=random.uniform(-.04,.04); z=_z(x,y,.24,.34)+.05; k=i%6
        if k in(0,3): ball((x,y,z),.062,v_,sub=2)
        elif k==1: _cube(x,y,z,.115,ca)
        elif k==2: ball((x,y,z),.05,ma,scale=(1,.8,.8))
        elif k==4: _cube(x,y,z,.1,ro)
        else: lathe([(.03,-.02),(.058,-.02),(.058,.025),(.03,.025),(.03,-.02)],ci,None,(x,y,z+.01),(random.uniform(-.5,.5),random.uniform(-.5,.5),0),seg=12)
if name=='d-nouilles':
    _bol('#5FB6B0'); _fond('#E9B25A','#DFA048',.12); random.seed(21); n_=[mat('#F9D98C',.3,0,coat=.6),mat('#F4C96F',.3,0,coat=.6),mat('#FBE3A4',.3,0,coat=.6)]
    for i in range(44):
        cx,cy=random.uniform(-.3,.3),random.uniform(-.3,.3); r=random.uniform(.2,.56); a=random.uniform(0,2*pi); w=random.uniform(2.2,4.6); pts=[]
        for j in range(9):
            t=a+w*j/8; x=cx+math.cos(t)*r*(1+.08*math.sin(j*2)); y=cy+math.sin(t)*r; d=math.hypot(x,y); k_=min(1,.84/max(d,.01)); x*=k_;y*=k_; pts.append((x,y,_z(x,y,.24,.34)+.05*math.sin(j*1.7+i)+i*.0022))
        o=tube(pts,.034,n_[i%3],None,None,2); o.data.resolution_u=4
    to=mat('#F0B65C',.45,0,col2='#D98E36',mix=5,coat=.3); ro=mat('#E2503A',.25,0,coat=.8); ve=mat('#5AA84C',.35,0,coat=.5); ci=mat('#8BCB66',.4,0,coat=.4); se=mat('#FFF7E3',.4,0)
    for x,y in((-.42,.3),(-.2,.44),(-.45,.06),(.38,-.36),(.16,-.5),(.45,-.1)): _cube(x,y,_z(x,y,.24,.34)+.17,.23,to,.35)
    for x,y,a in((.3,.4,.4),(.46,.24,1.0),(.12,.2,2.4),(-.2,-.34,.2),(-.4,-.3,1.4)): o=tube([(x-.16*math.cos(a),y-.16*math.sin(a),_z(x,y)+.15),(x,y,_z(x,y)+.25),(x+.16*math.cos(a),y+.16*math.sin(a),_z(x,y)+.15)],.042,ro,None,None,3); o.data.resolution_u=4
    for x,y,a in((.02,-.05,.3),(.05,0,2.4),(-.02,.03,4.4)): _feuille(x,y,.72,a,ve,.3,.12)
    for x,y in _pose(26,.66,23): lathe([(.022,-.015),(.044,-.015),(.044,.02),(.022,.02),(.022,-.015)],ci,None,(x+.05,y,_z(x,y,.24,.34)+.13),(random.uniform(-.5,.5),random.uniform(-.5,.5),0),seg=10)
