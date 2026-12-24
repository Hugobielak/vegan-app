from kit import *
from bpy_extras.object_utils import world_to_camera_view
# usage: aliment.py nom taille samples → une image, sans visage : seul Brocco a des yeux
name,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
s=reset(W,W,S); s.render.threads_mode='FIXED'; s.render.threads=int(sys.argv[4]) if len(sys.argv)>4 else 1; world('#FFFAF2',.55); s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'; s.cycles.max_bounces=8
pi=math.pi
def outline(f,n=72): return [f(2*pi*i/n) for i in range(n)]
def plate(pts,d,m,parent=None,y=0,bevel=.1):
    """Contour dans le plan de face, épaissi vers l'arrière."""
    N=len(pts); v=[(x,yy,z) for yy in(y-d/2,y+d/2) for x,z in pts]; f=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,i+N,(i+1)%N+N,(i+1)%N) for i in range(N)]
    me=bpy.data.meshes.new('p'); me.from_pydata(v,[],f); me.update(); o=link(bpy.data.objects.new('p',me),m,parent)
    md=o.modifiers.new('b','BEVEL'); md.width=bevel; md.segments=6; md.limit_method='ANGLE'; md=o.modifiers.new('n','WEIGHTED_NORMAL'); return o
def bowl(c,e,h=1.0,r=1.15):
    lathe([(0,-h),(.5,-h),(.55,-h+.1),(.85,-h+.3),(r*.97,-.25),(r,.08),(r*1.02,.14),(r*.95,.14),(r*.9,.0),(0,-.1)],mat(c,.3,0,20,.08,coat=.7),e)
G=lambda:mat('#6FAE4B',.5,.1,50,.25,col2='#4E8F3A')
def feuille_chou(a0,top,r0,m,v,w_=1.05):
    # Une grande feuille qui enveloppe le cœur, bord ondulé, nervures en éventail depuis le pied.
    P=lambda u,t,d=0:(lambda th,az,rr:((rr+d)*math.sin(th)*math.cos(az),(rr+d)*math.sin(th)*math.sin(az),(rr+d)*.95*math.cos(th)))(pi*(.97-(.97-top)*t*(1-.16*u*u)),a0+u*w_*math.sin(pi*min(1,.12+t*.62)),r0+.16*max(0,t-.55)**1.3+.035*math.sin(u*11+a0*3)*t**3+.05*abs(u)**3)
    vs=[P(j/14-1,i/26) for i in range(27) for j in range(29)]; fs=[(i*29+j,i*29+j+1,(i+1)*29+j+1,(i+1)*29+j) for i in range(26) for j in range(28)]
    me=bpy.data.meshes.new('f'); me.from_pydata(vs,[],fs); o=link(bpy.data.objects.new('f',me),m,e); md=o.modifiers.new('t','SOLIDIFY'); md.thickness=.045; md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=1
    for k in(-2,-1,0,1,2): tube([P(k*.36*t**.8,.12+.8*t,.03) for t in[i/8 for i in range(9)]],.026,v,e,[1.8-.17*i for i in range(9)])
e=empty()
if name=='tomate':
    r=mat('#E8503C',.26,.02,20,.2,coat=.6); lathe([(0,-.82),(.5,-.8),(.95,-.45),(1.1,.05),(.95,.5),(.5,.72),(.16,.62),(0,.58)],r,e,fn=lambda a,z:1+.035*math.cos(a*5+.6))
    for i in range(6): leaf(G(),e,(0,0,.64),(.12,0,i*pi/3+.2),.72,.15,.35)
    tube([(0,0,.6),(.03,0,.85),(.14,.03,1.02)],.07,G(),e)
if name=='carotte':
    e.rotation_euler=(0,.2,0); lathe([(0,-1.45),(.16,-1.36),(.38,-.95),(.6,-.4),(.76,.2),(.76,.5),(.52,.72),(0,.75)],mat('#F28C3E',.45,.08,30,.25,col2='#EC7C2B',coat=.15),e,fn=lambda a,z:1+.022*math.sin(z*19))
    g=G()
    for i in range(7):
        a=i*2*pi/7; r=.12+.36*(i%2); tube([(0,0,.65),(math.cos(a)*r*.5,math.sin(a)*r*.5,1.05),(math.cos(a)*r,math.sin(a)*r,1.4+.16*(i%3))],.07,g,e,[1,.9,.5])
        for k in range(3): ball((math.cos(a)*r*(.6+.25*k),math.sin(a)*r*(.6+.25*k),1.08+.2*k+.06*(i%3)),.16,g,e,lump=.25,sub=3)

if name=='oignon':
    lathe([(0,-.85),(.35,-.82),(.85,-.5),(1.05,-.02),(.88,.42),(.45,.68),(.2,.9),(.13,1.2),(.16,1.34),(0,1.3)],mat('#E3A047',.3,.05,14,.25,coat=.5,col2='#D08A35',mix=2),e,fn=lambda a,z:1+.012*math.cos(a*16))
    for i in range(9): a=i*2.4; tube([(.1*math.cos(a),.1*math.sin(a),-.82),(.22*math.cos(a),.22*math.sin(a),-1.0)],.025,mat('#F3E2BF',.7,0),e)

if name=='ail':
    lathe([(0,-.8),(.4,-.8),(.9,-.52),(1.05,-.08),(.82,.32),(.38,.6),(.2,.9),(.15,1.25),(.12,1.4),(0,1.4)],mat('#FBF3EA',.45,.05,16,.35,coat=.15,col2='#F3E4E6',mix=2.5),e,rot=(0,0,-pi/2),fn=lambda a,z:1+(.07*abs(math.cos(a*3))**.6-.05)*max(0,1-abs(z+.1)))

if name=='avocat':
    def pear(k): return outline(lambda t:(k*.86*math.sin(t)*(1-.24*math.cos(t)),-.08+k*1.2*math.cos(t)*(1+.05*math.cos(t))))
    e.rotation_euler=(0,.12,-.16)
    plate(pear(1.0),.75,mat('#3F6B35',.6,.35,26,.1,col2='#335A2C'),e,.28,.32); plate(pear(.95),.2,mat('#8DBB52',.4,0,sss=.3),e,-.08,.05); plate(pear(.86),.2,mat('#EFF0B0',.42,.02,20,.4,coat=.25),e,-.12,.05)
    ball((0,-.2,-.46),.5,mat('#A8683C',.28,.03,12,.1,coat=.6,col2='#985A32'),e,scale=(1,.62,1.04))
if name=='pois-chiches':
    bowl('#A98BE0',e); m=mat('#EFCB87',.5,.08,18,.3,coat=.2,col2='#E3B568',mix=2); ball((0,0,-.12),.86,m,e,scale=(1,1,.5)); R_=random.Random(3)
    for ring_,(r,z,n_) in enumerate(((.82,.1,11),(.5,.32,7),(.16,.5,3))):
        for i in range(n_):
            a=i*2*pi/n_+ring_*.5; o=ball((r*math.cos(a),r*math.sin(a),z+R_.uniform(-.03,.04)),.27,m,e,sub=4)
            for v in o.data.vertices:
                n=v.co.normalized(); v.co*=1-.13*math.exp(-(n.x/.16)**2)*max(0,n.z)**1.2; v.co+=Vector((0,0,.09*max(0,n.z)**10))
            o.rotation_euler=(R_.uniform(.1,1.1),R_.uniform(-.7,.7),R_.uniform(-1,1))
if name=='champignon':
    lathe([(0,-.95),(.5,-.95),(.6,-.75),(.5,-.2),(.52,.2),(0,.25)],mat('#FFF5E6',.55,.04,20,.35),e)
    lathe([(0,.05),(.6,.02),(1.0,.0),(1.18,.16),(1.08,.55),(.72,.88),(.3,1.02),(0,1.04)],mat('#D9A878',.45,.06,14,.25,coat=.2,col2='#CC9764',mix=2.5),e)
    for a,b,r in((-1.2,.62,.12),(-2.1,.7,.15),(-.4,.6,.1),(-1.6,.9,.08)): q=1.02 if b<.65 else .92 if b<.8 else .62; ball((q*math.cos(a),q*math.sin(a),b),r,mat('#FFF1DC',.6,0,sss=.3),e,scale=(1,1,.6),sub=3)

if name=='chou-fleur':
    lathe([(0,-1.1),(.45,-1.1),(.56,-.9),(.5,-.4),(.62,.1),(0,.2)],mat('#DDEBBE',.5,.04,20,.35),e)
    w=mat('#FFF8E8',.7,.9,22,.35,col2='#F8E9CB',mix=5)
    for i in range(16):
        a=i*2.4; r=1.0*math.sqrt(i/16); ball((r*math.cos(a),r*math.sin(a)*.8,.42+.62*(1-r*r)),.4-.08*r,w,e,lump=.16,freq=4)
    for x,rz in((-.75,.95),(.75,-.95),(-.35,.35),(.35,-.35)): leaf(G(),e,(x*.55,.12 if abs(x)>.5 else .5,-.95),(1.2 if abs(x)>.5 else 1.4,rz,0),1.55,.42,-.18)

if name=='aubergine':
    e.rotation_euler=(0,.28,0); lathe([(0,-1.25),(.45,-1.2),(.8,-.8),(.84,-.35),(.62,.2),(.44,.65),(.36,.95),(0,1.05)],mat('#6B4596',.2,.0,20,.1,coat=.9,col2='#5C3A85',mix=1.5),e)
    g=G(); lathe([(0,1.18),(.2,1.15),(.42,.95),(.47,.78),(.42,.74),(0,.8)],g,e,fn=lambda a,z:1+.16*math.cos(a*5)*max(0,1-(z-.7)*2)); tube([(0,0,1.1),(.02,0,1.35),(.12,0,1.55)],.1,g,e)
if name=='courge':
    lathe([(0,-1.2),(.4,-1.18),(.85,-.85),(.92,-.42),(.68,.05),(.5,.4),(.5,.8),(.36,1.02),(0,1.05)],mat('#F0B878',.42,.05,14,.25,coat=.25,col2='#EAA95F',mix=1.6),e,fn=lambda a,z:1+.02*math.cos(a*8)); tube([(0,0,.98),(.02,0,1.2),(.1,0,1.34)],.11,mat('#8F8A4E',.7,.3,20),e)
if name=='patate-douce':
    e.rotation_euler=(0,-.95,0); o=lathe([(0,-1.3),(.3,-1.27),(.56,-1.0),(.74,-.4),(.78,.2),(.62,.75),(.36,1.1),(.14,1.28),(0,1.3)],mat('#D9694C',.55,.35,16,.2,col2='#C95A44',mix=3),e,fn=lambda a,z:1+.05*math.sin(a*2+z*3))
if name=='poivron':
    lathe([(0,-.95),(.35,-1.0),(.7,-.88),(.88,-.3),(1.0,.3),(.85,.72),(.45,.82),(.15,.6),(0,.56)],mat('#F6B62F',.2,.0,20,.2,coat=.9,col2='#F2A824',mix=1.5),e,rot=(0,0,pi/4),fn=lambda a,z:1+.075*math.cos(a*4)); g=G(); lathe([(0,.6),(.3,.68),(.34,.76),(.16,.86),(0,.86)],g,e); tube([(0,0,.8),(.03,0,1.08),(.18,0,1.28)],.11,g,e,[1,.85,1.1])
if name=='epinards':
    d=mat('#4F9A44',.45,.18,14,.25,coat=.2,col2='#418A3A'); l=mat('#A9D07C',.5,.05)
    def feuille(k,rx,ry,y,h=1.0):
        q=empty((0,y,-1.25),(rx,ry,0),k); q.parent=e
        plate(outline(lambda t:((.62+.12*math.cos(t))*math.sin(t)*(1+.03*math.cos(9*t)),1.35+.82*math.cos(t))),.16,d,q,0,.07); tube([(0,-.0,-.1),(0,-.03,.5),(0,-.05,1.0),(0,-.05,1.95)],.07,l,q,[1.2,1,.6,.25])
        for sx in(-1,1):
            for z in(.95,1.55): tube([(0,-.06,z),(sx*.2,-.08,z+.16),(sx*.38,-.07,z+.28)],.03,l,q,[1,.8,.3])
    feuille(.95,0,-.75,.35); feuille(.95,0,.75,.38); feuille(1.05,-.06,-.32,.2); feuille(1.05,-.06,.36,.15); feuille(.98,.03,.02,-.12)
    tube([(-.22,-.2,-.98),(0,-.32,-1.0),(.22,-.2,-.98)],.09,mat('#EE8E72',.5,0),e)
if name=='tofu':
    m=mat('#FFF6E2',.5,.12,26,.4,col2='#FBEED2'); e.rotation_euler=(0,0,.38); box((0,0,-.35),(1.75,1.25,1.25),m,e,.2); box((.2,.1,.56),(.62,.62,.55),m,e,.13,(0,0,.5)); b=leaf(G(),e,(-.3,-.1,.3),(.35,0,1.1),.55,.2,.2)
if name=='pates':
    m=mat('#F6CB66',.42,.04,20,.35,coat=.25,col2='#F0BE52')
    def penne(x,y,z,rot,k=1):
        q=empty((x,y,z),rot,k); q.parent=e; o=lathe([(.3,1.1),(.3,-1.1),(.44,-1.12),(.5,-1.08),(.5,1.08),(.44,1.12),(.3,1.1)],m,q,fn=lambda a,z:1+.022*math.cos(a*16))
        for v in o.data.vertices: v.co.z+=v.co.x*.75*(1 if v.co.z>0 else 1)
    penne(-.62,.55,.1,(0,-.5,.5),.92); penne(.66,.5,.02,(0,.55,2.4),.92); penne(0,-.35,-.05,(0,.08,.2),1.12)
if name=='riz':
    bowl('#8FB4D9',e); r=mat('#FFFCF4',.5,0,sss=.4); ball((0,0,.0),.95,r,e,scale=(1,1,.72))
    for i in range(240):
        z=random.random()**.8; a=random.random()*2*pi; q=math.sqrt(1-z*z); o=ball((.96*q*math.cos(a),.96*q*math.sin(a),.72*z+.02),.085,r,e,scale=(1.9,.85,.85),sub=2); o.rotation_euler=(random.random()*.8,random.random()*.8,random.random()*6)

if name=='nouilles':
    bowl('#E9775F',e); m=mat('#F9D77E',.4,0,sss=.35,coat=.3)
    for i in range(46):
        a=random.random()*6; r=.35+.5*random.random(); cx,cy=.25*math.cos(i*2.4),.25*math.sin(i*2.4); h=.12+.42*(i/46)*(1.25-r)
        tube([(cx+r*math.cos(a+t*.5)*(1+.1*math.sin(t*2+i)),cy+r*math.sin(a+t*.5)*(1+.1*math.cos(t+i)),h+.06*math.sin(t*1.7+i)) for t in range(10)],.062,m,e,res=4)
    c=mat('#8A5A3C',.4,0,coat=.4); tube([(.1,.2,.2),(.95,.5,1.5)],.05,c,e); tube([(.3,.1,.2),(1.2,.35,1.42)],.05,c,e)

if name=='lentilles':
    lathe([(0,-1.0),(.75,-1.0),(.98,-.75),(.98,-.2),(.82,.25),(.86,.5),(1.0,.56),(1.02,.44),(.9,.36),(.78,.45),(.76,.3),(0,.3)],mat('#D8B98C',.9,.5,40,.1,col2='#CFAE7F'),e,fn=lambda a,z:1+.03*math.sin(a*5+z*4)); l=mat('#EE7F45',.45,0,sss=.25,coat=.2); ball((0,0,.3),.78,l,e,scale=(1,1,.5))
    for i in range(230):
        z=random.random(); a=random.random()*2*pi; q=math.sqrt(1-z*z); o=ball((.8*q*math.cos(a),.8*q*math.sin(a),.32+.4*z),.1,l,e,scale=(1,1,.45),sub=2); o.rotation_euler=(random.random()*1.4,random.random()*1.4,0)

if name=='coco':
    e.rotation_euler=(.42,0,0); b=mat('#8B5E3F',.85,.9,30,.05,col2='#74492F',mix=8)
    pr=[(0,-1.05),(.45,-.98),(.85,-.65),(1.08,-.1),(1.08,.32),(1.0,.36)]; lathe(pr,b,e); w=mat('#FFFDF7',.35,0,sss=.4,coat=.4); lathe([(1.0,.30),(1.0,.38),(.92,.4),(.82,.34),(.74,.05),(.4,-.1),(0,-.1)],w,e); lathe([(0,.1),(.78,.1),(.8,.08),(0,.02)],mat('#FFFFFF',.12,0,sss=.4,coat=1),e)
if name=='citron':
    e.rotation_euler=(0,1.2,0); lathe([(0,-1.32),(.13,-1.28),(.22,-1.08),(.62,-.72),(.9,-.1),(.84,.4),(.5,.88),(.2,1.08),(.12,1.18),(0,1.2)],mat('#FBD43F',.35,.28,34,.25,coat=.45),e); leaf(G(),e,(-.12,0,-1.2),(0.3,-1.9,.4),.9,.26,.3)
if name=='banane':
    pts=[(1.15*math.cos(t),0,1.15*math.sin(t)) for t in[pi*(1.0+.08*i) for i in range(12)]]; o=tube([(x*1.05,0,z+.75) for x,_,z in pts],.44,mat('#FBD75B',.4,.04,14,.3,coat=.25),e,[.3,.55,.85,1,1.05,1.08,1.08,1.02,.92,.7,.42,.3]); o.scale=(1,.95,1)
    k=mat('#8A6A3A',.7,.1); ball((-1.2,0,.77),.14,k,e,sub=3); tube([(1.08,0,.18),(1.17,0,.42),(1.21,0,.66),(1.2,0,.95)],.14,mat('#C9B04A',.6,.1),e,[1.25,1.1,.95,1]); e.rotation_euler=(0,-.12,0)
if name=='chocolat':
    e.rotation_euler=(0,.1,-.25); c=mat('#6A3F2A',.3,.0,20,.1,coat=.55); box((0,0,.15),(1.6,.26,2.2),c,e,.06)
    for i in range(3):
        for j in range(4): box((-.52+.52*i,-.15,.98-.52*j),(.45,.2,.45),c,e,.08)
    box((0,-.02,-.5),(1.74,.52,1.35),mat('#F0896F',.45,.02,20,.1,coat=.2),e,.07); box((0,-.02,.2),(1.7,.5,.09),mat('#FCE8C6',.35,0,metal=.2),e,.03)
if name=='concombre':
    e.rotation_euler=(0,.35,0); lathe([(0,-1.4),(.3,-1.36),(.5,-1.05),(.56,-.3),(.55,.5),(.48,1.05),(.28,1.32),(0,1.36)],mat('#4F9148',.32,.1,12,.2,coat=.4,col2='#6BAA56',mix=2.4),e,fn=lambda a,z:1+.02*math.cos(a*9))
    for i in range(26): a=i*2.4; z=-.8+i*.06; ball((.53*math.cos(a),.53*math.sin(a),z),.045,mat('#9CCB7C',.5,0),e,sub=2)

if name=='pomme':
    lathe([(0,-.72),(.2,-.86),(.55,-.88),(.95,-.4),(1.08,.12),(.92,.6),(.5,.78),(.18,.6),(0,.46)],mat('#A9CF58',.25,.01,20,.2,coat=.7,col2='#C2D765',mix=1.3),e,fn=lambda a,z:1+.03*math.cos(a*5)*(1 if z<0 else .4)); tube([(0,0,.5),(.03,0,.85),(.14,0,1.12)],.06,mat('#7A5334',.7,.1),e); leaf(G(),e,(.06,0,.88),(.5,.0,-1.2),.8,.24,.2)
def grains(cols,n,r,sc,base=.0,R=.95,h=.72,tilt=.8,k=.45):
    """Dôme de petites graines posé dans un bol."""
    ms=[mat(c,.5,0,sss=.3) for c in cols]; ball((0,0,base),R*.98,ms[0],e,scale=(1,1,h*.98),sub=4)
    for i in range(n):
        z=random.random()**.85; a=random.random()*2*pi; q=math.sqrt(1-z*z); o=ball((R*q*math.cos(a),R*q*math.sin(a),base+R*h*z),r,ms[i%len(ms)],e,scale=sc,sub=2); o.rotation_euler=(random.random()*tilt,random.random()*tilt,random.random()*6)
if name=='poireau':
    e.rotation_euler=(0,.3,0); lathe([(0,-1.4),(.34,-1.4),(.44,-1.28),(.4,-1.0),(.39,.1),(.42,.45),(0,.5)],mat('#FBFAEC',.4,.05,12,.35,coat=.3,col2='#EDF3D2',mix=1.6),e,fn=lambda a,z:1+.012*math.cos(a*10))
    lathe([(.36,-.02),(.405,.0),(.43,.3),(.5,.62),(.4,.7),(0,.6)],mat('#B9DB83',.42,.06,14,.3,coat=.2),e); g=mat('#5FA64C',.45,.1,14,.25,coat=.2,col2='#4C9341',mix=3); g2=mat('#8CC765',.45,.1,14,.3,coat=.2)
    for i,(x,ry,l_) in enumerate(((-.2,-.55,1.25),(.2,.55,1.25),(-.08,-.2,1.45),(.1,.22,1.4),(0,0,1.15))): leaf(g2 if i==4 else g,e,(x,-.12*(i==4)+.05*i*(i<4),.32),(1.42,ry,0),l_,.3,-.12)
    for i in range(9): a=i*2.4; tube([(.2*math.cos(a),.2*math.sin(a),-1.38),(.3*math.cos(a),.3*math.sin(a),-1.56)],.025,mat('#E8DDBB',.7,0),e)

if name=='betterave':
    m=mat('#A42B5E',.35,.08,12,.15,coat=.45,col2='#8C2350',mix=2); lathe([(0,-1.5),(.03,-1.48),(.08,-1.2),(.3,-.92),(.82,-.58),(1.02,-.08),(.88,.36),(.42,.6),(0,.62)],m,e,fn=lambda a,z:1+.012*math.cos(a*9)); st=mat('#D14B7E',.35,0,coat=.3); g=G()
    for i,(x,h_) in enumerate(((-.42,1.15),(.42,1.15),(0,1.3),(-.18,1.0),(.2,1.0))): tube([(x*.3,.1,.5),(x*.6,.1,.85),(x,.1,h_)],.075,st,e,[1.2,1,.8]); leaf(g,e,(x*.75,.05+.04*i,h_-.28),(1.35,x*1.3,0),.85,.3,-.15)

if name=='haricots-verts':
    ms=[mat('#6DB04A',.32,.04,16,.25,coat=.45),mat('#5A9E3E',.32,.04,16,.25,coat=.45),mat('#83C25C',.32,.04,16,.3,coat=.45)]
    for i in range(13):
        a=i*2.4; r=.56*math.sqrt((i+.5)/13); x,y=r*math.cos(a),r*math.sin(a)*.7; h=1.15+.18*math.sin(i*5.1); f=1.55
        tube([(x*f,y*f,-h-.12),(x*1.35,y*1.35,-h+.2),(x,y,-.1),(x*1.35,y*1.35,h-.2),(x*f+.05*math.sin(i),y*f,h+.16)],.155,ms[i%3],e,[.2,.9,1,.9,.15],res=8)
    lathe([(.66,-.44),(.74,-.42),(.76,0),(.74,.42),(.66,.44)],mat('#FBE9CC',.6,.05,30,.2),e,fn=lambda a,z:1-.12*abs(math.sin(a)))
if name=='radis':
    p_=mat('#EC4C7F',.25,.02,14,.2,coat=.7,col2='#E23D73',mix=1.6); lathe([(0,.62),(.4,.58),(.8,.3),(.92,-.08),(.86,-.34),(.78,-.44),(.5,-.46)],p_,e); lathe([(0,-.3),(.7,-.36),(.79,-.45),(.58,-.72),(.28,-.92),(.1,-1.12),(.04,-1.4),(.0,-1.52)],mat('#FFF4F2',.35,.02,14,.35,coat=.4),e); g=G()
    for i,(x,l_) in enumerate(((-.5,1.0),(.5,1.0),(0,1.1),(-.2,.8),(.24,.8))): tube([(x*.1,.0,.55),(x*.5,.05,.85)],.06,mat('#B5D97F',.4,0),e); leaf(g,e,(x*.35,.03*i,.68),(1.38,x*1.25,0),l_,.27,-.15)

if name=='quinoa': bowl('#7CC4B4',e); grains(['#F6E5BE','#EFD6A0','#C4664E'],520,.066,(1,1,.75))
if name=='avoine':
    bowl('#F2B84E',e); grains(['#F0DDB5','#E6CB97','#F7E9CB'],210,.15,(1,.78,.22),tilt=1.0)
if name=='semoule':
    lathe([(0,-.92),(.85,-.92),(.95,-.82),(1.05,-.4),(1.24,-.16),(1.28,-.06),(1.2,-.03),(1.0,-.2),(0,-.2)],mat('#C96F4A',.4,.06,20,.1,coat=.5,col2='#BD6241'),e); lathe([(1.0,-.44),(1.075,-.42),(1.12,-.33),(1.05,-.3)],mat('#FCE3BE',.4,0,coat=.4),e)
    m=mat('#F7D888',.75,.0,20,.3); q=lathe([(0,.92),(.2,.86),(.5,.5),(.85,.06),(1.05,-.14),(.9,-.2)],m,e)
    for i in range(620):
        t=random.random()**.6; a=random.random()*2*pi; r=1.03*t; z=.9-1.02*t; ball((r*math.cos(a),r*math.sin(a),z),.042,m,e,sub=1)
    for i,(a,t) in enumerate(((-1.2,.45),(-2.2,.6),(-.5,.75),(-1.75,.22),(-2.9,.7))): ball((1.05*t*math.cos(a),1.05*t*math.sin(a),.98-1.02*t),.12,mat('#E58C4F' if i%2 else '#8DBB52',.4,0,sss=.3,coat=.3),e,sub=3)
    leaf(G(),e,(0,-.05,.86),(.7,0,.5),.42,.17,.2)
if name=='pain':
    def tr(k): return outline(lambda t:((lambda c,s_:(k*(1.0*math.copysign(abs(c)**.5,c)*(1.08 if s_>.25 else .93)),k*(.95*math.copysign(abs(s_)**.62,s_)+.12*(s_>0)*(1-abs(c)))))(math.cos(t),math.sin(t))),96)
    e.rotation_euler=(0,-.08,.2); plate(tr(1.1),.5,mat('#C98242',.55,.12,24,.12,coat=.15,col2='#BC7336',mix=3),e,.05,.14); plate(tr(.98),.3,mat('#FBE6BE',.75,.35,12,.35,col2='#F6DBAA',mix=5),e,-.1,.07)
    for i in range(16): ball((.72*math.sin(i*2.4),-.25,.7*math.cos(i*3.7)),.035,mat('#EACB97',.8,0),e,scale=(1.5,.3,1),sub=2)

if name=='gingembre':
    m=mat('#DDB27A',.6,.2,18,.2,coat=.1,col2='#D0A067',mix=3); c=mat('#F8E3A0',.5,.1,20,.35); e.rotation_euler=(0,.12,0)
    ball((0,0,-.12),.86,m,e,scale=(1.15,.8,.92),lump=.08)
    for x,z,r,sx,sz,ry in((-.98,.3,.44,.9,1.3,-.8),(-.35,.85,.4,.9,1.35,-.15),(.72,.66,.46,.9,1.4,.6),(1.08,-.42,.4,1.35,.95,.25),(-.88,-.62,.34,1.2,.95,-.4)): o=ball((x,.05,z),r,m,e,scale=(sx,.9,sz),lump=.08); o.rotation_euler=(0,ry,0)
    lathe([(0,0),(.25,0),(.29,-.05),(.3,-.14)],c,e,loc=(1.02,-.0,1.14),rot=(.55,.6,0)); lathe([(0,0),(.2,0),(.24,-.05),(.25,-.12)],c,e,loc=(-1.4,-.05,.72),rot=(.6,-.8,0))
    for z,x0_,x1_ in((.42,-.5,.45),(-.66,-.5,.5)): tube([(x0_+(x1_-x0_)*t,-.66*math.sqrt(max(.05,1-(z/.95)**2))-.03-.05*math.sin(pi*t),z+.05*math.sin(pi*t)) for t in(0,.25,.5,.75,1)],.016,mat('#B98A52',.7,0),e,[.2,1,1,1,.2])

if name=='orange':
    ball((0,0,-.08),1.02,mat('#F89A35',.36,.45,26,.25,coat=.45,col2='#F58F28',mix=1.5),e,scale=(1.03,1,.96)); lathe([(0,.98),(.1,.97),(.16,.9),(.1,.86),(0,.87)],G(),e,fn=lambda a,z:1+.3*math.cos(a*5)); tube([(0,0,.92),(.02,0,1.1)],.05,mat('#7A6A34',.7,.1),e)
    leaf(G(),e,(.05,0,.98),(.45,0,-1.25),.92,.28,.2); leaf(G(),e,(-.05,0,.98),(.35,0,1.35),.62,.2,.2)
if name=='myrtille':
    m=mat('#4C62B5',.5,.12,8,.15,coat=.15,col2='#5D76C6',mix=2.2); k=mat('#33438A',.6,0)
    def baie(x,y,z,r,rot):
        q=empty((x,y,z),rot,r); q.parent=e; ball((0,0,0),1,m,q,scale=(1.04,1.04,.95)); lathe([(0,.86),(.2,.88),(.26,.93)],k,q)
        lathe([(.24,.88),(.34,1.02),(.4,1.06),(.36,.96),(.3,.86)],m,q,fn=lambda a,z:1+.16*math.cos(a*5)*(z>.95))
    baie(0,-.1,.0,.98,(.16,.1,0)); baie(-1.02,.1,-.55,.44,(.5,-.4,0)); baie(1.02,-.1,-.6,.4,(.6,.4,0)); leaf(G(),e,(.5,.25,.72),(.75,0,-.9),.85,.26,.2)
if name=='mangue':
    e.rotation_euler=(0,.5,0); lathe([(0,-1.12),(.4,-1.06),(.82,-.68),(.98,-.1),(.88,.42),(.55,.86),(.2,1.04),(0,1.06)],mat('#F9B13C',.28,.03,16,.25,coat=.6,col2='#EF6B4B',mix=.85),e,fn=lambda a,z:1+.07*math.cos(a+.3)); tube([(0,0,1.0),(.02,0,1.2)],.07,mat('#7A6A34',.7,.1),e); leaf(G(),e,(.0,0,1.08),(.4,0,1.1),1.0,.24,.2)
if name=='poire':
    lathe([(0,-1.08),(.35,-1.1),(.82,-.82),(.96,-.4),(.8,.05),(.52,.42),(.42,.75),(.28,.98),(0,1.02)],mat('#D3D65A',.32,.05,30,.25,coat=.45,col2='#E3CF55',mix=1.4),e); tube([(0,0,.95),(.03,0,1.2),(.14,0,1.4)],.06,mat('#7A5334',.7,.1),e); leaf(G(),e,(.06,0,1.12),(.5,0,-1.2),.75,.23,.2)
if name=='kiwi':
    b=mat('#8D6B42',.9,.7,40,.08,col2='#7C5B36'); circ=lambda k:outline(lambda t:(k*1.02*math.cos(t),k*math.sin(t)))
    plate(circ(1.07),.75,b,e,.3,.3); plate(circ(1.0),.16,mat('#A7D259',.3,.03,14,.4,coat=.5,col2='#96C748',mix=3),e,-.12,.05); ball((0,-.18,.0),.4,mat('#F3F6CF',.35,0,sss=.4,coat=.3),e,scale=(1.05,.2,.92))
    for i in range(22): a=i*2*pi/22; r=.52+.05*(i%2); ball((r*1.04*math.cos(a),-.2,r*math.sin(a)),.05,mat('#2C2A26',.25,0,coat=.6),e,scale=(1.7,.35,.75),sub=2).rotation_euler=(0,-a,0)

if name=='ananas':
    e.scale=(.88,)*3; lathe([(0,-1.5),(.4,-1.46),(.72,-1.15),(.82,-.5),(.74,.15),(.45,.5),(0,.55)],mat('#E39A34',.5,.05),e); m=mat('#F8BE45',.38,.05,20,.25,coat=.35,col2='#F3AE38',mix=2); pr=[(-1.46,.4),(-1.15,.72),(-.5,.82),(.15,.74),(.5,.45)]
    for j in range(10):
        z=-1.28+j*.185
        for (za,ra),(zb,rb) in zip(pr,pr[1:]):
            if za<=z<=zb: q=ra+(rb-ra)*(z-za)/(zb-za)
        for i in range(12): a=i*2*pi/12+(j%2)*pi/12; ball((q*math.cos(a),q*math.sin(a),z),.2*(q/.82)**.6,m,e,scale=(1,1,.86),sub=3)
    g=mat('#5FA64C',.45,.1,14,.2,col2='#4C9341')
    for i in range(16): a=i*2.4; k=i/16; leaf(g,e,(.12*math.cos(a),.12*math.sin(a),.42+.2*k),(.85+.6*k,0,a-pi/2),1.0+.15*k,.16,.3)

if name=='olives':
    v=mat('#9DB447',.25,.04,14,.2,coat=.7,col2='#8BA43B',mix=1.6); n_=mat('#4D3A57',.2,.03,14,.1,coat=.9)
    ball((-.1,-.1,-.08),.98,v,e,scale=(1.0,.92,1.08)).rotation_euler=(0,.25,0); lathe([(0,0),(.17,.0),(.25,.03),(.28,-.02),(.3,-.1)],mat('#7F9634',.4,0),e,loc=(.16,-.3,.88),rot=(.35,.2,0)); ball((.16,-.33,.92),.17,mat('#E8503C',.25,0,sss=.2,coat=.6),e,scale=(1,1,.6))
    ball((.98,-.2,-.62),.46,n_,e,scale=(1,.95,1.12)).rotation_euler=(0,.6,0); leaf(G(),e,(-.5,.2,.62),(.6,0,.85),.95,.18,.2); leaf(G(),e,(-.55,.2,.5),(.3,0,1.6),.75,.16,.2)
if name=='graines':
    lathe([(0,-1.02),(.7,-1.02),(.88,-.9),(.92,-.6),(.92,.2),(.84,.38),(.8,.42),(.88,.46),(.9,.56),(.84,.6),(.76,.5),(0,.4)],mat('#F3A9A0',.25,0,20,.15,coat=.8),e); grains(['#F4DDA6','#5B4A3C','#8DB85F','#E7C27E'],330,.085,(1.35,.75,.5),base=.42,R=.76,h=.55)
if name=='lait-vegetal':
    lathe([(0,-1.3),(.5,-1.3),(.62,-1.2),(.64,-.9),(.64,.1),(.56,.42),(.34,.72),(.29,.95),(.32,1.02),(0,1.02)],mat('#FFFCF3',.18,0,20,.3,coat=.9),e); lathe([(0,1.36),(.3,1.35),(.37,1.29),(.38,1.03),(.33,.98),(0,.98)],mat('#6DB552',.35,.02,coat=.5),e,fn=lambda a,z:1+.02*math.cos(a*18))
    lathe([(.63,-.98),(.665,-.95),(.665,-.12),(.63,-.09)],mat('#A9D68C',.5,0),e); plate([(x,z-.53) for x,z in outline(lambda t:(.2*math.sin(t)*(1-.35*math.cos(t)),.3*math.cos(t)))],.06,mat('#FFFCF3',.4,0),e,-.665,.02)

def haricot(col,col2,x,y,z,k,rot):
    """Un grain bombé, creusé d'un côté, avec son petit point clair."""
    q=empty((x,y,z),rot,k); q.parent=e; o=ball((0,0,0),1,mat(col,.2,.02,14,.15,coat=.85,col2=col2,mix=2),q)
    for v in o.data.vertices:
        c_=v.co; X=c_.x; v.co=Vector((X*1.22,c_.y*.62,c_.z*(.74-.10*X*X)-.36*X*X*1.05+.12)); v.co.z+=.42*math.exp(-(X/.5)**2)*max(0,-c_.z)
if name in('haricots','haricots-blancs'):
    a_,b_=('#B5433F','#A13634') if name=='haricots' else ('#FBF1DC','#F3E4C4')
    haricot(a_,b_,-.1,.2,.42,.8,(.1,-.3,.15)); haricot(a_,b_,-.5,-.25,-.42,.72,(-.2,.42,.2)); haricot(a_,b_,.78,-.05,-.38,.74,(-.1,-.75,-.25))
if name=='brocoli':
    lathe([(0,-1.25),(.34,-1.25),(.42,-1.15),(.34,-.7),(.38,-.2),(.6,.15),(0,.2)],mat('#B5D682',.5,.05,18,.3),e); st=mat('#A9CE75',.5,.05,18,.3)
    for a,r in((.4,.75),(2.0,.7),(3.4,.75),(4.4,.6),(5.5,.7)): tube([(0,0,-.45),(r*.5*math.cos(a),r*.5*math.sin(a),-.1),(r*math.cos(a),r*math.sin(a)*.8,.25)],.2,st,e,[1,.9,.85])
    g=mat('#4B9A41',.75,.9,26,.2,col2='#3A8435',mix=6); D_=[(0,0,.72,.62)]+[(.82*math.cos(a),.72*math.sin(a),.32,.48) for a in[i*2*pi/7 for i in range(7)]]+[(.42*math.cos(a),.4*math.sin(a),.68,.44) for a in[.4+i*2*pi/5 for i in range(5)]]
    for x,y,z,r in D_:
        ball((x,y,z),r*.86,g,e,lump=.1,freq=4)
        for i in range(34):
            zz=1-1.35*(i+.5)/34; a=i*2.4; q=math.sqrt(max(0,1-zz*zz)); ball((x+r*.86*q*math.cos(a),y+r*.86*q*math.sin(a),z+r*.86*zz),r*.23,g,e,sub=2)
if name=='celeri':
    g1=mat('#A8D46A',.35,.12,16,.35,coat=.3,col2='#C2E08A',mix=1.6); g=G()
    for i,(x,y,ry,h_) in enumerate(((-.42,.25,-.16,1.15),(.42,.25,.16,1.2),(0,.38,.02,1.35),(-.2,-.12,-.07,.95),(.24,-.12,.09,1.0))):
        q=empty((x,y,-1.2),(0,ry,0)); q.parent=e; o=lathe([(0,0),(.26,.0),(.3,.15),(.25,.9),(.2,1.5),(.13,h_+.65),(0,h_+.68)],g1,q,fn=lambda a,z:1+.05*math.cos(a*9))
        for k in(-1,0,1): leaf(g,q,(0,0,h_+.55),(1.0+.25*abs(k),k*.75,k*.3),.62,.24,.1)
if name=='chou-vert':
    l=mat('#CDE79E',.42,.14,10,.35,coat=.2,col2='#BFDF8B',mix=2); g=mat('#93C968',.45,.2,10,.3,coat=.15,col2='#7FBB57',mix=2.5); v=mat('#EAF5CF',.5,0,sss=.3); ball((0,0,.05),.96,l,e,scale=(1.04,1,.96),lump=.03)
    feuille_chou(-1.45,.27,1.0,l,v,.95); feuille_chou(-2.75,.36,1.05,g,v); feuille_chou(-.25,.40,1.06,g,v); feuille_chou(1.5,.3,1.03,g,v,1.2)
if name=='oignon-vert':
    w=mat('#FFFDF2',.3,.03,14,.4,coat=.5,col2='#F2F5DC',mix=1.5); g=mat('#5FAE4C',.4,.08,14,.25,coat=.3,col2='#4E9A40')
    for i,(x,y,ry) in enumerate(((-.4,.1,-.2),(.4,.1,.2),(0,-.2,.0))):
        q=empty((x*.6,y,-1.35),(0,ry,0)); q.parent=e; lathe([(0,0),(.15,.0),(.27,.14),(.25,.34),(.15,.6),(.14,1.2),(0,1.25)],w,q)
        for k in range(5): tube([(.05*math.cos(k*2.4),.05*math.sin(k*2.4),.02),(.14*math.cos(k*2.4),.14*math.sin(k*2.4),-.16)],.016,mat('#E8DDBB',.7,0),q)
        for s_,h_ in((-1,2.75),(1,2.6),(0,2.9)): tube([(0,.02*s_,.95),(s_*.07,.02,1.5),(s_*.2,.02,2.1),(s_*.42,.0,h_)],.115,g,q,[1.1,1,.85,.12])
    lathe([(.36,-.1),(.42,-.08),(.42,.08),(.36,.1)],mat('#EE8E72',.5,0),e,loc=(0,-.02,-.42))
if name=='framboise':
    m=mat('#E8476A',.32,.02,20,.35,coat=.45,col2='#DB3A5F',mix=2); lathe([(0,-1.0),(.35,-.9),(.72,-.35),(.82,.2),(.6,.62),(0,.7)],m,e)
    for j in range(8):
        z=-.92+j*.215; q=[.22,.48,.66,.77,.83,.82,.72,.52][j]; n_=max(5,round(q*17))
        for i in range(n_): a=i*2*pi/n_+j*.4; ball((q*math.cos(a),q*math.sin(a),z),.165,m,e,sub=3)
    for i in range(6): leaf(G(),e,(0,0,.72),(.12+.1*(i%2),0,i*2*pi/6+.3),.66,.16,.3)
    tube([(0,0,.7),(.03,0,.95),(.12,0,1.1)],.055,G(),e)
if name=='citron-vert':
    m=mat('#86C03F',.32,.3,34,.25,coat=.5,col2='#77B035',mix=2); q=empty((-.28,.25,.12),(0,1.15,.25)); q.parent=e; lathe([(0,-1.12),(.16,-1.05),(.5,-.8),(.84,-.25),(.84,.25),(.5,.8),(.16,1.0),(0,1.06)],m,q)
    c=empty((.62,-.75,-.42),(0,0,.32),.74); c.parent=e; circ=lambda k,n_=72:outline(lambda t:(k*math.cos(t),k*math.sin(t)),n_)
    plate(circ(1.0),.5,m,c,.12,.12); plate(circ(.93),.2,mat('#F1F7D0',.5,0,sss=.3),c,-.1,.04); fl=mat('#B9DD62',.22,.12,18,.45,coat=.6)
    for i in range(8):
        a=i*2*pi/8+.2; p_=[(r_*math.cos(a+d_),r_*math.sin(a+d_)) for r_,d_ in((.14,0),(.5,-.27),(.74,-.31),(.82,-.16),(.84,0),(.82,.16),(.74,.31),(.5,.27))]; plate(p_,.14,fl,c,-.17,.05)
if name=='amande':
    k=mat('#C98B52',.55,.35,16,.12,coat=.12,col2='#B87A43',mix=3)
    def am(x,y,z,s_,rot,m_=None):
        q=empty((x,y,z),rot,s_); q.parent=e; o=lathe([(0,-1.05),(.3,-.95),(.62,-.5),(.68,-.05),(.52,.5),(.22,.95),(0,1.12)],m_ or k,q,fn=lambda a,z:1+.022*math.cos(a*13)); o.scale=(1,.55,1)
    am(-.5,.3,.08,.92,(0,-.45,.2)); am(.55,.3,.1,.88,(0,.5,-.2)); am(.02,-.35,-.28,.92,(0,1.45,.0),mat('#FBEBD0',.45,.04,16,.35,coat=.25))
if name=='cacahuete':
    m=mat('#DDB074',.75,.5,18,.12,col2='#CF9F62',mix=4); e.rotation_euler=(0,.55,0)
    o=lathe([(0,-1.35),(.3,-1.28),(.6,-.95),(.62,-.55),(.42,-.1),(.4,.05),(.56,.45),(.58,.85),(.34,1.2),(0,1.28)],m,e,fn=lambda a,z:1+.035*math.cos(a*11)+.025*math.sin(z*16)); ball((.92,-.35,-.62),.34,mat('#C9713F',.4,.1,16,.15,coat=.4),e,scale=(1.3,.9,.85),sub=4); ball((1.02,-.5,-.12),.3,mat('#F6DFB4',.4,0,sss=.4,coat=.3),e,scale=(1.25,.8,.85),sub=4)
if name=='pistache':
    sh=mat('#EAD3A6',.5,.08,18,.2,coat=.3,col2='#E0C592'); gr=mat('#9CBB4E',.5,.25,14,.25,col2='#A77B8E',mix=2.2)
    def pi_(x,y,z,s_,rot):
        q=empty((x,y,z),rot,s_); q.parent=e; ball((0,0,.0),.74,gr,q,scale=(.72,.72,1.05))
        for sx in(-1,1):
            o=ball((0,0,0),1,sh,q,sub=5)
            for v in o.data.vertices:
                c_=v.co; X=max(0,c_.x*sx); th=1-.16*(1-X); v.co=Vector((sx*(X*.62+.16+.12*max(0,c_.z)),c_.y*.74*(1 if X>0 else .96),c_.z*1.02))
    pi_(-.6,.3,.1,.8,(0,-.3,.35)); pi_(.62,.32,.12,.78,(0,.35,-.3)); pi_(.0,-.45,-.35,.8,(.1,.05,.1))
if name=='tortilla':
    m=mat('#F3D9A2',.75,.3,16,.25,col2='#EDCB8A',mix=3); b_=mat('#C98F4E',.8,.2,20,.05)
    for i in range(5):
        lathe([(0,-.04),(1.12,-.04),(1.2,.0),(1.12,.05),(0,.05)],m,e,loc=(.03*math.sin(i*2),.03*math.cos(i*3),-.72+i*.13),fn=lambda a,z,i=i:1+.025*math.sin(a*3+i)+.012*math.sin(a*7+i*2))
    q=empty((0,.1,.32),(math.radians(68),0,.12)); q.parent=e; o=lathe([(0,-.045),(1.0,-.045),(1.07,0),(1.0,.05),(0,.05)],m,q,fn=lambda a,z:1+.02*math.sin(a*3))
    for i in range(15): r=.92*math.sqrt((i+.5)/15); a=i*2.4; ball((r*math.cos(a),r*math.sin(a),.05),.075+.03*(i%3),b_,q,scale=(1.3,.9,.12),sub=3)
if name in('basilic','menthe'):
    g=mat('#4FA548',.35,.1,12,.28,coat=.35,col2='#5FB355',mix=2) if name=='basilic' else mat('#58B57A',.55,.55,20,.25,col2='#48A36A',mix=3); st=mat('#9CCB6C',.5,0)
    tube([(0,0,-1.35),(.05,0,-.5),(0,0,.6)],.075,st,e,[1.1,1,.7]); L_=((-1.05,.0,1.0),(-.45,.0,1.15),(.15,.0,1.05),(.62,.0,.62)) if name=='basilic' else ((-1.1,.0,.82),(-.68,.0,.98),(-.22,.0,1.02),(.2,.0,.86),(.55,.0,.58))
    for i,(z,_,l_) in enumerate(L_):
        for k in range(4 if name=='basilic' or i%2 else 2):
            a=k*pi/2+(i%2)*pi/4+.15; leaf(g,e,(.05*math.cos(a),.05*math.sin(a),z),((.42 if name=='basilic' else .35)+.18*i,0,a-pi/2),l_,.42 if name=='basilic' else .27,.38 if name=='basilic' else .2)
    for k in range(3): leaf(g,e,(0,0,.62),(1.1,0,k*2.1),.45,.2,.1)
if name=='tahini':
    lathe([(0,-1.0),(.78,-1.0),(.92,-.88),(.95,-.5),(.95,.2),(.84,.42),(.84,.62),(.9,.64),(.9,.72),(.78,.7),(.76,.5),(0,.45)],mat('#E9C68A',.12,0,20,.35,coat=.9),e); c=mat('#EFD3A0',.18,0,20,.4,coat=.9)
    lathe([(0,.86),(.12,.84),(.2,.74),(.34,.72),(.44,.78),(.56,.7),(.78,.62),(0,.5)],c,e,fn=lambda a,z:1+.08*math.cos(a*2+z*9)); lathe([(.94,-.62),(.975,-.6),(.975,.02),(.94,.04)],mat('#FFF6E4',.6,0),e)
    for i in range(16): a=-pi/2+(i%8-3.5)*.2; ball((.98*math.cos(a),.98*math.sin(a),-.42+.24*(i//8)+.06*math.sin(i*3)),.05,mat('#D9A45A' if i%3 else '#6B4A33',.5,0),e,scale=(.8,.5,1.4),sub=2)
if name=='sirop-erable':
    lathe([(0,-1.2),(.62,-1.2),(.78,-1.05),(.8,-.6),(.78,-.1),(.6,.35),(.3,.62),(.26,.95),(0,.95)],mat('#B5601F',.08,0,20,.35,coat=1,col2='#C9732B',mix=1),e); lathe([(0,1.3),(.27,1.29),(.33,1.22),(.33,.98),(.28,.92),(0,.92)],mat('#F6E4C2',.45,.02),e)
    tube([(.28,0,.78),(.62,0,.82),(.72,0,.5),(.56,0,.3)],.09,mat('#B5601F',.08,0,20,.35,coat=1),e); lathe([(.785,-.82),(.82,-.8),(.815,-.2),(.77,-.16)],mat('#FFF4DF',.6,0),e)
    mp=[(0,.42),(.09,.24),(.2,.3),(.17,.1),(.4,.14),(.33,.02),(.42,-.06),(.2,-.2),(.22,-.28),(.03,-.26),(.03,-.42)]; mp=mp+[(-x,z) for x,z in reversed(mp[1:])]; plate([(x*.72,z*.72-.5) for x,z in mp][::-1],.06,mat('#E2583E',.5,0),e,-.82,.01)
if name=='coco-rapee':
    lathe([(0,-1.0),(.45,-.95),(.85,-.65),(1.08,-.15),(1.1,.1),(1.03,.14),(0,.05)],mat('#8B5E3F',.85,.9,30,.05,col2='#74492F',mix=8),e); w=mat('#FFFDF6',.6,.05,20,.4); ball((0,0,.02),.96,w,e,scale=(1,1,.62))
    for i in range(300):
        z=random.random()**.8; a=random.random()*2*pi; q=math.sqrt(1-z*z); x,y,zz=.97*q*math.cos(a),.97*q*math.sin(a),.05+.6*z; b=random.random()*6; l_=.13+.1*random.random(); tube([(x-l_*math.cos(b),y-l_*math.sin(b),zz-.02),(x,y,zz+.07),(x+l_*math.cos(b),y+l_*math.sin(b),zz+.0)],.024,w,e,res=2)
if name in('yaourt','creme'):
    w=mat('#FFFCF5',.2,0,20,.4,coat=.7)
    if name=='yaourt':
        lathe([(0,-1.0),(.62,-1.0),(.7,-.92),(.9,.5),(.98,.54),(.98,.64),(.86,.64),(.84,.5),(0,.45)],mat('#8FB4E8',.35,.0,20,.1,coat=.5),e); lathe([(.755,-.62),(.79,-.6),(.875,.12),(.85,.15)],mat('#FFF6E4',.5,0),e)
        lathe([(0,.98),(.1,.95),(.22,.78),(.42,.74),(.55,.8),(.7,.68),(.85,.58),(0,.5)],w,e,fn=lambda a,z:1+.1*math.cos(a*2+z*10))
        ball((.3,-.42,.84),.17,mat('#5D76C6',.45,.1,8,.15,coat=.2),e,sub=4); ball((-.05,-.55,.8),.15,mat('#4C62B5',.45,.1,8,.15,coat=.2),e,sub=4); leaf(G(),e,(.12,-.4,.92),(.6,0,.7),.34,.13,.2)
    else:
        lathe([(0,-1.0),(.45,-1.0),(.5,-.88),(.42,-.78),(.8,-.5),(1.0,-.05),(1.03,.12),(.96,.13),(0,.05)],mat('#F4B7C4',.25,0,20,.15,coat=.8),e)
        for j,(r,z) in enumerate(((.78,.18),(.6,.46),(.4,.72),(.2,.95))): lathe([(0,-.22),(r*.8,-.2),(r,0),(r*.8,.2),(0,.24)],w,e,loc=(0,0,z),rot=(0,0,j*.35),fn=lambda a,z:1+.1*math.cos(a*8+z*5))
        lathe([(.13,1.1),(.08,1.25),(.0,1.38)],w,e)
if name=='asperge':
    g=mat('#8FC25A',.4,.06,14,.3,coat=.3,col2='#7DB34A',mix=2); t=mat('#7AA557',.5,.1,16,.2,col2='#8C7BA0',mix=2)
    for i,(x,y,ry,h_) in enumerate(((-.5,.15,-.12,1.1),(.5,.15,.12,1.15),(0,.3,0,1.35),(-.24,-.18,-.05,1.0),(.26,-.2,.06,1.05))):
        q=empty((x,y,0),(0,ry,0)); q.parent=e; lathe([(0,-1.35),(.18,-1.35),(.2,-1.25),(.2,h_-.5),(.23,h_-.25),(.17,h_+.05),(0,h_+.28)],g,q)
        for j in range(4): a=j*2.2+i; leaf(t,q,(.19*math.cos(a),.19*math.sin(a),-.7+j*.38),(1.45,0,a-pi/2),.24,.1,-.05)
        for j in range(13): k=j/13; a=j*2.4; r=.22*(1-k)**.6; leaf(t,q,(r*math.cos(a),r*math.sin(a),h_-.45+.55*k),(1.3,0,a-pi/2),.32-.1*k,.12,-.15)
    lathe([(.74,-.42),(.8,-.4),(.8,-.14),(.74,-.12)],mat('#EE8E72',.5,0),e,fn=lambda a,z:1-.45*abs(math.sin(a))**1.5)
if name=='fenouil':
    w=mat('#F4F8DF',.35,.06,12,.4,coat=.3,col2='#E2EFC0',mix=1.4); g=mat('#A9D27A',.4,.06,14,.3,coat=.25); f_=mat('#6DB04A',.55,0,sss=.25)
    ball((0,.05,-.45),.8,w,e,scale=(1.05,.8,.92))
    for sx in(-1,1): o=ball((sx*.3,-.1,-.42),.74,w,e,scale=(.82,.72,1.05)); o.rotation_euler=(0,sx*.22,0)
    for i,(x,ry,h_) in enumerate(((-.42,-.38,1.3),(.42,.38,1.3),(0,.02,1.5),(-.2,-.16,1.15),(.22,.2,1.2))):
        q=empty((x,.04,.05),(0,ry,0)); q.parent=e; tube([(0,0,-.2),(0,0,.4),(0,0,h_*.62)],.15,g,q,[1.4,1,.6])
        for j in range(16): a=j*2.4; k=j/16; l_=.42*(1-.5*k); z=h_*(.5+.5*k); tube([(0,0,z-.12),(l_*.5*math.cos(a),l_*.5*math.sin(a),z+.08),(l_*math.cos(a),l_*math.sin(a),z+.12)],.022,f_,q,[1.3,1,.4],res=2)
if name=='artichaut':
    g=mat('#86B267',.5,.12,12,.25,coat=.15,col2='#A5C77E',mix=1.6); g2=mat('#8FA872',.5,.12,12,.25,coat=.15,col2='#9A80AE',mix=1.4); lathe([(0,-1.55),(.2,-1.55),(.22,-1.45),(.19,-.8),(0,-.8)],mat('#9CC26F',.5,.06),e); ball((0,0,-.1),.66,g,e,scale=(1,1,1.05))
    for j in range(8):
        n_=[8,9,9,8,7,6,5,3][j]; z=-.82+j*.2; r=[.46,.68,.78,.76,.66,.5,.32,.12][j]
        for i in range(n_): a=i*2*pi/n_+j*.37; leaf(g if j<4 else g2,e,(r*math.cos(a),r*math.sin(a),z-.1),([1.0,1.2,1.4,1.55,1.68,1.75,1.75,1.65][j],0,a-pi/2),.66,.4-.018*j,-.12)
if name=='peche':
    o=lathe([(0,-.95),(.3,-.98),(.8,-.68),(1.04,-.05),(.92,.5),(.5,.8),(.15,.68),(0,.6)],mat('#F9A25C',.7,.12,60,.3,col2='#EE6A55',mix=.9),e,rot=(0,0,-pi/2+.5),fn=lambda a,z:1-.11*math.exp(-(min(a,2*pi-a)/.16)**2)); tube([(0,0,.6),(.03,0,.92)],.07,mat('#7A5334',.7,.1),e); leaf(G(),e,(.05,0,.82),(.4,0,-1.25),1.05,.25,.25); leaf(G(),e,(-.03,0,.82),(.35,0,1.2),.75,.2,.2)
if name=='raisin':
    m=mat('#8A5BB0',.22,.03,10,.25,coat=.6,col2='#76489E',mix=1.6); random.seed(4)
    for j,(z,r,n_) in enumerate(((.55,.62,8),(.25,.72,9),(-.08,.64,8),(-.42,.5,6),(-.74,.32,4),(-1.05,.0,1))):
        for i in range(n_): a=i*2*pi/n_+j*.5; ball((r*math.cos(a),r*math.sin(a)*.85,z+.05*math.sin(i*4)),.31,m,e,sub=4)
    for a in(0,2.1,4.2): ball((.28*math.cos(a),.28*math.sin(a),.72),.3,m,e,sub=4)
    tube([(0,0,.7),(.03,0,1.1),(.2,0,1.32)],.075,mat('#8A6A3A',.7,.1),e); leaf(G(),e,(.02,-.05,1.0),(.25,0,-1.0),.95,.42,.25); leaf(G(),e,(0,0,1.0),(.3,0,1.3),.7,.32,.2)
if name=='figue':
    q=empty((-.38,.3,.05),(0,-.18,0)); q.parent=e; lathe([(0,-1.0),(.35,-.98),(.8,-.62),(.9,-.2),(.62,.3),(.3,.68),(.17,.95),(.14,1.15),(0,1.15)],mat('#6E4384',.45,.1,14,.15,coat=.2,col2='#8A5B93',mix=1.4),q,fn=lambda a,z:1+.015*math.cos(a*12))
    c=empty((.62,-.6,-.32),(0,.15,.22),.78); c.parent=e; sh=lambda k:outline(lambda t:(k*.88*math.sin(t)*(1-.34*math.cos(t)),k*(-.05+1.02*math.cos(t)*(1+.12*math.cos(t)))))
    plate(sh(1.0),.55,mat('#6E4384',.45,.1,14,.15,coat=.2),c,.2,.2); plate(sh(.94),.14,mat('#F8EBD0',.5,0,sss=.3),c,-.1,.04); plate([(x,z-.08) for x,z in sh(.72)],.12,mat('#E0607A',.3,.4,16,.4,coat=.5,col2='#C9465F',mix=5),c,-.16,.05)
    for i in range(34): r=.6*math.sqrt((i+.5)/34); a=i*2.4; ball((r*.82*math.cos(a),-.23,r*math.sin(a)-.2),.035,mat('#F9D9A0',.4,0),c,sub=2)
if name=='grenade':
    m=mat('#D93A4A',.35,.1,14,.2,coat=.4,col2='#C62F42',mix=1.6); q=empty((-.32,.25,.08),(0,-.15,0)); q.parent=e; ball((0,0,0),.95,m,q,scale=(1.03,1,.96)); lathe([(.12,.85),(.24,.92),(.26,1.1),(.42,1.34),(.36,1.32),(.2,1.1),(.0,1.0)],m,q,fn=lambda a,z:1+.24*math.cos(a*6)*max(0,z-1.0)*3)
    c=empty((.62,-.68,-.4),(0,.1,.25),.72); c.parent=e; circ=lambda k:outline(lambda t:(k*math.cos(t),k*math.sin(t))); plate(circ(1.0),.6,m,c,.2,.22); plate(circ(.92),.14,mat('#FBE9C8',.5,0,sss=.3),c,-.12,.04); g_=mat('#E0304A',.1,0,sss=.4,coat=1,col2='#F0566A',mix=3)
    for i in range(38): r=.76*math.sqrt((i+.6)/38); a=i*2.4; ball((r*math.cos(a),-.2,r*math.sin(a)),.105,g_,c,scale=(1,.8,1.15),sub=3)
if name=='tempeh':
    w=mat('#F6E7C6',.7,.3,24,.3,col2='#EBD5A8',mix=5); b=mat('#D9A85E',.55,.1,20,.2,col2='#CB9549',mix=3); e.rotation_euler=(0,0,.42)
    def bloc(x,y,z,sx,sy,sz,rz,n_):
        q=empty((x,y,z),(0,0,rz)); q.parent=e; box((0,0,0),(sx,sy,sz),w,q,.12); R_=random.Random(n_)
        for i in range(n_):
            u,v_=R_.uniform(-.43,.43),R_.uniform(-.4,.4); k=i%3
            p=(u*sx,-sy/2,v_*sz) if k==0 else (u*sx,v_*sy,sz/2) if k==1 else (sx/2,u*sy,v_*sz); o=ball(p,.13,b,q,scale=((1.2,.3,.9) if k==0 else (1.2,.9,.3) if k==1 else (.3,1.2,.9)),sub=3)
    bloc(0,.1,-.45,2.0,1.15,.75,0,54); bloc(.1,.0,.28,1.45,1.0,.62,.25,42)
if name=='herbes':
    lathe([(0,-1.1),(.5,-1.1),(.56,-1.05),(.7,-.3),(.8,-.28),(.83,-.05),(.76,-.02),(.7,-.12),(0,-.14)],mat('#E08A62',.7,.08,40,.1),e); g=mat('#5FAE4A',.5,.15,24,.3,col2='#4A9640')
    for i in range(34):
        a=i*2.4; r=.85*math.sqrt(i/34); z=.25+.75*(1-r*r); tube([(r*.3*math.cos(a),r*.3*math.sin(a),-.15),(r*.8*math.cos(a),r*.8*math.sin(a),z*.6),(r*math.cos(a),r*math.sin(a),z)],.03,g,e,res=3)
        for k in(-1,0,1): leaf(g,e,(r*math.cos(a),r*math.sin(a),z),(.75-.5*r,0,a-pi/2+k*1.1),.42,.19,.2)

if name=='salade':
    g=mat('#8CCB55',.5,.25,12,.3,coat=.15,col2='#6DB545',mix=3); l=mat('#C3E58E',.5,.2,12,.35); ball((0,0,-.05),.86,l,e,lump=.05)
    for n_,r,k,ln in((7,.62,.95,1.5),(8,.78,.6,1.35),(9,.9,.25,1.15)):
        for i in range(n_):
            a=i*2*pi/n_+n_; o=leaf(g if n_>7 else l,e,(r*math.cos(a)*.75,r*math.sin(a)*.75,-.8),(1.25+.12*k-(.28 if n_==9 else 0),0,a-pi/2),ln,.62,-.12)
    ball((0,-.62,-.32),.55,l,e,scale=(1.15,.7,1))
if name=='fruits-rouges':
    lathe([(0,-1.15),(.18,-1.1),(.55,-.65),(.88,-.05),(.95,.38),(.75,.68),(.35,.74),(0,.7)],mat('#EE3F4A',.24,.02,20,.3,coat=.8),e)
    for i in range(46):
        z=-.85+1.35*(i+.5)/46; a=i*2.4; r=[(-1.15,0),(-1.1,.18),(-.65,.55),(-.05,.88),(.38,.95),(.68,.75)]
        for (z0_,r0_),(z1_,r1_) in zip(r,r[1:]):
            if z0_<=z<=z1_: q=r0_+(r1_-r0_)*(z-z0_)/(z1_-z0_)
        ball((q*math.cos(a)*.985,q*math.sin(a)*.985,z),.045,mat('#FFD98A',.4,0),e,scale=(.7,.7,1.2),sub=2)
    for i in range(7): leaf(G(),e,(0,0,.7),(.05+.1*(i%2),0,i*2*pi/7),.72,.17,.3)
    tube([(0,0,.68),(.02,0,.95),(.12,0,1.12)],.06,G(),e)
if name=='pomme-de-terre':
    e.rotation_euler=(0,.35,0); ball((0,0,0),1.0,mat('#D9AE70',.7,.22,22,.15,col2='#CC9C5C',mix=3),e,scale=(.98,.85,1.22),lump=.09,freq=1.4)
    for x,z in((-.55,.6),(.5,.75),(.62,-.5),(-.3,-.85)): ball((x,-.62*(1-.3*abs(z)),z),.06,mat('#A97C46',.8,0),e,scale=(1.5,.5,.8),sub=2)

if name=='petits-pois':
    e.rotation_euler=(0,-.32,0); d=mat('#6DB84A',.32,.03,20,.25,coat=.5,col2='#5CA840'); p_=mat('#A6DB5E',.25,.02,20,.3,coat=.6)
    o=plate(outline(lambda t:(1.75*math.cos(t),-.1+.68*math.sin(t)*(1 if math.sin(t)<0 else .8)*(1-.25*abs(math.cos(t))**3))),.55,d,e,.3,.25); plate(outline(lambda t:(1.52*math.cos(t),-.06+.5*math.sin(t)*(1-.3*abs(math.cos(t))**3))),.2,mat('#4F9738',.5,0,sss=.2),e,.0,.08)
    for x,r in((-1.05,.34),(1.05,.34),(-.58,.43),(.58,.43),(0,.58)): ball((x,-.2-.12*r,0),r,p_,e)
    tube([(1.7,.3,-.05),(1.95,.3,.05),(2.1,.3,.25)],.07,G(),e)
if name=='mais':
    y=mat('#FBCB3C',.3,.02,20,.35,coat=.45); lathe([(0,-1.2),(.35,-1.15),(.6,-.8),(.68,-.2),(.62,.5),(.42,1.05),(.18,1.3),(0,1.34)],mat('#F2B828',.5,0),e)
    for j in range(17):
        z=-.95+j*.135; pr=[(-1.15,.35),(-.8,.6),(-.2,.68),(.5,.62),(1.05,.42),(1.3,.18)]
        for (za,ra),(zb,rb) in zip(pr,pr[1:]):
            if za<=z<=zb: q=ra+(rb-ra)*(z-za)/(zb-za)
        for i in range(16): a=i*2*pi/16+(j%2)*pi/16; ball((q*math.cos(a),q*math.sin(a),z),.115*(q/.68)**.5,y,e,scale=(1,1,.8),sub=2)
    g=mat('#8CC653',.5,.15,16,.3,col2='#6FB043')
    for x,rz,l_ in((-.42,.42,1.9),(.42,-.42,1.9),(-.2,.9,1.35),(.2,-.9,1.35)): leaf(g,e,(x,-.05 if l_<1.5 else .1,-1.28),(1.42,rz,0),l_,.46,-.1)

if name=='piment':
    e.rotation_euler=(0,.3,0); tube([(0,0,.75),(-.02,0,.3),(.0,0,-.2),(.14,0,-.7),(.42,0,-1.1),(.78,0,-1.3)],.5,mat('#E5332F',.16,0,20,.2,coat=1),e,[.95,1.1,1.0,.76,.42,.08],res=14); ball((0,0,.74),.48,mat('#E5332F',.16,0,20,.2,coat=1),e,scale=(1,1,.5))
    lathe([(0,1.08),(.2,1.05),(.46,.86),(.5,.74),(.4,.76),(0,.85)],G(),e,fn=lambda a,z:1+.1*math.cos(a*5)*max(0,1-(z-.7)*2.5)); tube([(0,0,1.0),(.03,0,1.3),(.2,0,1.55)],.095,G(),e)
if name=='farine':
    w=mat('#FFF9EE',.75,.12,26,.15); box((0,0,-.25),(1.6,1.0,1.75),w,e,.14); box((0,0,.72),(1.5,.55,.42),w,e,.12); box((0,-.02,.98),(1.56,.4,.2),mat('#F0D9A8',.6,.05),e,.06); box((0,-.02,-.86),(1.63,1.03,.36),mat('#F2B45C',.5,.03),e,.08)
    k=mat('#D99A3D',.5,0); tube([(0,-.52,-.62),(0,-.52,.42)],.035,k,e)
    ball((0,-.52,.5),.11,k,e,scale=(.75,.4,1.5),sub=3)
    for i in range(4):
        for sx in(-1,1): o=ball((sx*.17,-.52,-.16+.17*i),.12,k,e,scale=(.72,.4,1.4),sub=3); o.rotation_euler=(0,sx*.6,0)
if name=='noix':
    lathe([(0,-.95),(.4,-.92),(.82,-.55),(.95,-.05),(.82,.45),(.45,.85),(.12,1.02),(0,1.12)],mat('#B9753F',.3,.05,10,.12,coat=.5,col2='#A5622F',mix=2.5),e,fn=lambda a,z:1+.012*math.cos(a*14)); lathe([(0,-1.0),(.42,-.97),(.86,-.56),(.94,-.3),(.9,-.28),(.5,-.7),(0,-.8)],mat('#DDB583',.75,.3,30),e)
if name=='courgette':
    e.rotation_euler=(0,.42,0); lathe([(0,-1.5),(.32,-1.46),(.52,-1.15),(.54,-.4),(.47,.5),(.38,1.05),(.3,1.25),(0,1.28)],mat('#5B9E45',.3,.03,14,.2,coat=.45,col2='#8CC467',mix=7),e,fn=lambda a,z:1+.03*math.cos(a*6)); lathe([(0,1.2),(.27,1.2),(.2,1.42),(.24,1.68),(0,1.7)],mat('#A9BF6E',.6,.1),e,fn=lambda a,z:1+.08*math.cos(a*6))
if name=='chou-rouge':
    l=mat('#A766B8',.35,.1,10,.2,coat=.4,col2='#9655A8',mix=2); g=mat('#7E3F93',.4,.12,10,.18,coat=.35,col2='#8D4DA2',mix=2.5); v=mat('#E3C3E8',.5,0); ball((0,0,.05),.96,l,e,scale=(1.04,1,.96),lump=.03)
    feuille_chou(-1.7,.25,1.0,l,v,.95); feuille_chou(-2.95,.38,1.05,g,v); feuille_chou(-.45,.36,1.06,g,v); feuille_chou(1.4,.3,1.03,g,v,1.2)
# cadrage automatique
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); P=[]
for o in list(s.objects):
    if o.type in('MESH','CURVE'):
        oe=o.evaluated_get(dg); me=oe.to_mesh(); mw=oe.matrix_world; P+=[mw@v.co for v in me.vertices][::3]; oe.to_mesh_clear()
D=Vector((0,-1,.3)).normalized(); up=Vector((0,.3,1)).normalized()
xs=[p.x for p in P]; ys=[p.dot(up) for p in P]; c=Vector(((max(xs)+min(xs))/2,0,0))+up*((max(ys)+min(ys))/2); ext=max(max(xs)-min(xs),max(ys)-min(ys))
cam=camera(c+D*14,c,85); cam.data.lens=36*14/(ext*1.1)
el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
o=sun((0,0,0),3.1,'#FFF0DC',7); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-5,-7,6),(0,0,0),4,250,'#FFFFFF'); area((5,-2,3),(0,0,0),3,130,'#FFE6C9'); area((2,6,4),(0,0,.2),3,330,'#FFFFFF')
render(f'/tmp/b3d/out/s-{name}.png')
