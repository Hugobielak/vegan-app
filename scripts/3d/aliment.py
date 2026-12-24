from kit import *
from bpy_extras.object_utils import world_to_camera_view
# usage: aliment.py nom taille samples → deux images : les yeux fermés (étagère) et ouverts (réveillé)
name,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
s=reset(W,W,S); s.render.threads_mode='FIXED'; s.render.threads=int(sys.argv[4]) if len(sys.argv)>4 else 1; world('#FFF6EA',.8)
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
e=empty(); face=(0,0,.3); fs=1; roll=0      # visage : x, z (en unités de scène), écart des yeux ; taille
def F(x,z,gap=.3,k=1):
    global face,fs; face=(x,z,gap); fs=k
if name=='tomate':
    r=mat('#E8503C',.26,.02,20,.2,coat=.6); lathe([(0,-.82),(.5,-.8),(.95,-.45),(1.1,.05),(.95,.5),(.5,.72),(.16,.62),(0,.58)],r,e,fn=lambda a,z:1+.035*math.cos(a*5+.6))
    for i in range(6): leaf(G(),e,(0,0,.64),(.12,0,i*pi/3+.2),.72,.15,.35)
    tube([(0,0,.6),(.03,0,.85),(.14,.03,1.02)],.07,G(),e); F(0,-.12,.36,1.15)
if name=='carotte':
    e.rotation_euler=(0,.2,0); lathe([(0,-1.45),(.16,-1.36),(.38,-.95),(.6,-.4),(.76,.2),(.76,.5),(.52,.72),(0,.75)],mat('#F28C3E',.45,.08,30,.25,col2='#EC7C2B',coat=.15),e,fn=lambda a,z:1+.022*math.sin(z*19))
    g=G()
    for i in range(7):
        a=i*2*pi/7; r=.12+.36*(i%2); tube([(0,0,.65),(math.cos(a)*r*.5,math.sin(a)*r*.5,1.05),(math.cos(a)*r,math.sin(a)*r,1.4+.16*(i%3))],.07,g,e,[1,.9,.5])
        for k in range(3): ball((math.cos(a)*r*(.6+.25*k),math.sin(a)*r*(.6+.25*k),1.08+.2*k+.06*(i%3)),.16,g,e,lump=.25,sub=3)
    F(.02,.08,.27,1.1)
if name=='oignon':
    lathe([(0,-.85),(.35,-.82),(.85,-.5),(1.05,-.02),(.88,.42),(.45,.68),(.2,.9),(.13,1.2),(.16,1.34),(0,1.3)],mat('#E3A047',.3,.05,14,.25,coat=.5,col2='#D08A35',mix=2),e,fn=lambda a,z:1+.012*math.cos(a*16))
    for i in range(9): a=i*2.4; tube([(.1*math.cos(a),.1*math.sin(a),-.82),(.22*math.cos(a),.22*math.sin(a),-1.0)],.025,mat('#F3E2BF',.7,0),e)
    F(0,-.1,.34,1.1)
if name=='ail':
    lathe([(0,-.8),(.4,-.8),(.9,-.52),(1.05,-.08),(.82,.32),(.38,.6),(.2,.9),(.15,1.25),(.12,1.4),(0,1.4)],mat('#FBF3EA',.45,.05,16,.35,coat=.15,col2='#F3E4E6',mix=2.5),e,rot=(0,0,-pi/2),fn=lambda a,z:1+(.07*abs(math.cos(a*3))**.6-.05)*max(0,1-abs(z+.1)))
    F(0,-.14,.32,1.1)
if name=='avocat':
    def pear(k): return outline(lambda t:(k*.86*math.sin(t)*(1-.24*math.cos(t)),-.08+k*1.2*math.cos(t)*(1+.05*math.cos(t))))
    e.rotation_euler=(0,.12,-.16)
    plate(pear(1.0),.75,mat('#3F6B35',.6,.35,26,.1,col2='#335A2C'),e,.28,.32); plate(pear(.95),.2,mat('#8DBB52',.4,0,sss=.3),e,-.08,.05); plate(pear(.86),.2,mat('#EFF0B0',.42,.02,20,.4,coat=.25),e,-.12,.05)
    ball((0,-.2,-.46),.5,mat('#A8683C',.28,.03,12,.1,coat=.6,col2='#985A32'),e,scale=(1,.62,1.04)); F(0,-.46,.2,.9)
if name=='pois-chiches':
    def pea(x,y,z,r,rz):
        o=ball((x,y,z),r,m,e,lump=.05,freq=1.3)
        for v in o.data.vertices:
            n=v.co.normalized(); v.co*=1-.1*math.exp(-(n.x/.14)**2)*max(0,n.z)**1.5; v.co+=Vector((0,-.0,.2*r*max(0,n.z)**8))
        o.rotation_euler=rz
    m=mat('#EFCB87',.5,.08,18,.3,coat=.15,col2='#E7BC70',mix=2)
    pea(0,0,.1,1.0,(.0,.12,0)); pea(1.0,-.3,-.56,.46,(.3,.5,1)); pea(1.3,.2,.12,.33,(.2,.6,2)); F(0,.08,.32,1.15)
if name=='champignon':
    lathe([(0,-.95),(.5,-.95),(.6,-.75),(.5,-.2),(.52,.2),(0,.25)],mat('#FFF5E6',.55,.04,20,.35),e)
    lathe([(0,.05),(.6,.02),(1.0,.0),(1.18,.16),(1.08,.55),(.72,.88),(.3,1.02),(0,1.04)],mat('#D9A878',.45,.06,14,.25,coat=.2,col2='#CC9764',mix=2.5),e)
    for a,b,r in((-1.2,.62,.12),(-2.1,.7,.15),(-.4,.6,.1),(-1.6,.9,.08)): q=1.02 if b<.65 else .92 if b<.8 else .62; ball((q*math.cos(a),q*math.sin(a),b),r,mat('#FFF1DC',.6,0,sss=.3),e,scale=(1,1,.6),sub=3)
    F(0,-.45,.22,.95)
if name=='chou-fleur':
    lathe([(0,-1.1),(.45,-1.1),(.56,-.9),(.5,-.4),(.62,.1),(0,.2)],mat('#DDEBBE',.5,.04,20,.35),e)
    w=mat('#FFF8E8',.7,.9,22,.35,col2='#F8E9CB',mix=5)
    for i in range(16):
        a=i*2.4; r=1.0*math.sqrt(i/16); ball((r*math.cos(a),r*math.sin(a)*.8,.42+.62*(1-r*r)),.4-.08*r,w,e,lump=.16,freq=4)
    for x,rz in((-.75,.95),(.75,-.95),(-.35,.35),(.35,-.35)): leaf(G(),e,(x*.55,.12 if abs(x)>.5 else .5,-.95),(1.2 if abs(x)>.5 else 1.4,rz,0),1.55,.42,-.18)
    F(0,-.45,.23,.95)
if name=='aubergine':
    e.rotation_euler=(0,.28,0); lathe([(0,-1.25),(.45,-1.2),(.8,-.8),(.84,-.35),(.62,.2),(.44,.65),(.36,.95),(0,1.05)],mat('#6B4596',.2,.0,20,.1,coat=.9,col2='#5C3A85',mix=1.5),e)
    g=G(); lathe([(0,1.18),(.2,1.15),(.42,.95),(.47,.78),(.42,.74),(0,.8)],g,e,fn=lambda a,z:1+.16*math.cos(a*5)*max(0,1-(z-.7)*2)); tube([(0,0,1.1),(.02,0,1.35),(.12,0,1.55)],.1,g,e); F(-.18,-.5,.27,1.05)
if name=='courge':
    lathe([(0,-1.2),(.4,-1.18),(.85,-.85),(.92,-.42),(.68,.05),(.5,.4),(.5,.8),(.36,1.02),(0,1.05)],mat('#F0B878',.42,.05,14,.25,coat=.25,col2='#EAA95F',mix=1.6),e,fn=lambda a,z:1+.02*math.cos(a*8)); tube([(0,0,.98),(.02,0,1.2),(.1,0,1.34)],.11,mat('#8F8A4E',.7,.3,20),e); F(0,-.45,.29,1.1)
if name=='patate-douce':
    e.rotation_euler=(0,-.95,0); o=lathe([(0,-1.3),(.3,-1.27),(.56,-1.0),(.74,-.4),(.78,.2),(.62,.75),(.36,1.1),(.14,1.28),(0,1.3)],mat('#D9694C',.55,.35,16,.2,col2='#C95A44',mix=3),e,fn=lambda a,z:1+.05*math.sin(a*2+z*3)); F(0,-.02,.3,1.1)
if name=='poivron':
    lathe([(0,-.95),(.35,-1.0),(.7,-.88),(.88,-.3),(1.0,.3),(.85,.72),(.45,.82),(.15,.6),(0,.56)],mat('#F6B62F',.2,.0,20,.2,coat=.9,col2='#F2A824',mix=1.5),e,rot=(0,0,pi/4),fn=lambda a,z:1+.075*math.cos(a*4)); g=G(); lathe([(0,.6),(.3,.68),(.34,.76),(.16,.86),(0,.86)],g,e); tube([(0,0,.8),(.03,0,1.08),(.18,0,1.28)],.11,g,e,[1,.85,1.1]); F(0,.0,.3,1.1)
if name=='epinards':
    d=mat('#4F9A44',.45,.18,14,.25,coat=.2,col2='#418A3A'); l=mat('#A9D07C',.5,.05)
    def feuille(k,rx,ry,y,h=1.0):
        q=empty((0,y,-1.25),(rx,ry,0),k); q.parent=e
        plate(outline(lambda t:((.62+.12*math.cos(t))*math.sin(t)*(1+.03*math.cos(9*t)),1.35+.82*math.cos(t))),.16,d,q,0,.07); tube([(0,-.0,-.1),(0,-.03,.5),(0,-.05,1.0),(0,-.05,1.95)],.07,l,q,[1.2,1,.6,.25])
        for sx in(-1,1):
            for z in(.95,1.55): tube([(0,-.06,z),(sx*.2,-.08,z+.16),(sx*.38,-.07,z+.28)],.03,l,q,[1,.8,.3])
    feuille(.95,0,-.75,.35); feuille(.95,0,.75,.38); feuille(1.05,-.06,-.32,.2); feuille(1.05,-.06,.36,.15); feuille(.98,.03,.02,-.12)
    tube([(-.22,-.2,-.98),(0,-.32,-1.0),(.22,-.2,-.98)],.09,mat('#EE8E72',.5,0),e); F(.03,.05,.28,1.25)
if name=='tofu':
    m=mat('#FFF6E2',.5,.12,26,.4,col2='#FBEED2'); e.rotation_euler=(0,0,.38); box((0,0,-.35),(1.75,1.25,1.25),m,e,.2); box((.2,.1,.56),(.62,.62,.55),m,e,.13,(0,0,.5)); b=leaf(G(),e,(-.3,-.1,.3),(.35,0,1.1),.55,.2,.2); F(-.12,-.42,.3,1.1)
if name=='pates':
    m=mat('#F6CB66',.42,.04,20,.35,coat=.25,col2='#F0BE52')
    def penne(x,y,z,rot,k=1):
        q=empty((x,y,z),rot,k); q.parent=e; o=lathe([(.3,1.1),(.3,-1.1),(.44,-1.12),(.5,-1.08),(.5,1.08),(.44,1.12),(.3,1.1)],m,q,fn=lambda a,z:1+.022*math.cos(a*16))
        for v in o.data.vertices: v.co.z+=v.co.x*.75*(1 if v.co.z>0 else 1)
    penne(-.62,.55,.1,(0,-.5,.5),.92); penne(.66,.5,.02,(0,.55,2.4),.92); penne(0,-.35,-.05,(0,.08,.2),1.12); F(0,-.12,.23,1)
if name=='riz':
    bowl('#8FB4D9',e); r=mat('#FFFCF4',.5,0,sss=.4); ball((0,0,.0),.95,r,e,scale=(1,1,.72))
    for i in range(240):
        z=random.random()**.8; a=random.random()*2*pi; q=math.sqrt(1-z*z); o=ball((.96*q*math.cos(a),.96*q*math.sin(a),.72*z+.02),.085,r,e,scale=(1.9,.85,.85),sub=2); o.rotation_euler=(random.random()*.8,random.random()*.8,random.random()*6)
    F(0,-.45,.28,1)
if name=='nouilles':
    bowl('#E9775F',e); m=mat('#F9D77E',.4,0,sss=.35,coat=.3)
    for i in range(46):
        a=random.random()*6; r=.35+.5*random.random(); cx,cy=.25*math.cos(i*2.4),.25*math.sin(i*2.4); h=.12+.42*(i/46)*(1.25-r)
        tube([(cx+r*math.cos(a+t*.5)*(1+.1*math.sin(t*2+i)),cy+r*math.sin(a+t*.5)*(1+.1*math.cos(t+i)),h+.06*math.sin(t*1.7+i)) for t in range(10)],.062,m,e,res=4)
    c=mat('#8A5A3C',.4,0,coat=.4); tube([(.1,.2,.2),(.95,.5,1.5)],.05,c,e); tube([(.3,.1,.2),(1.2,.35,1.42)],.05,c,e)
    F(0,-.45,.28,1)
if name=='lentilles':
    lathe([(0,-1.0),(.75,-1.0),(.98,-.75),(.98,-.2),(.82,.25),(.86,.5),(1.0,.56),(1.02,.44),(.9,.36),(.78,.45),(.76,.3),(0,.3)],mat('#D8B98C',.9,.5,40,.1,col2='#CFAE7F'),e,fn=lambda a,z:1+.03*math.sin(a*5+z*4)); l=mat('#EE7F45',.45,0,sss=.25,coat=.2); ball((0,0,.3),.78,l,e,scale=(1,1,.5))
    for i in range(230):
        z=random.random(); a=random.random()*2*pi; q=math.sqrt(1-z*z); o=ball((.8*q*math.cos(a),.8*q*math.sin(a),.32+.4*z),.1,l,e,scale=(1,1,.45),sub=2); o.rotation_euler=(random.random()*1.4,random.random()*1.4,0)
    F(0,-.4,.28,1.05)
if name=='coco':
    e.rotation_euler=(.42,0,0); b=mat('#8B5E3F',.85,.9,30,.05,col2='#74492F',mix=8)
    pr=[(0,-1.05),(.45,-.98),(.85,-.65),(1.08,-.1),(1.08,.32),(1.0,.36)]; lathe(pr,b,e); w=mat('#FFFDF7',.35,0,sss=.4,coat=.4); lathe([(1.0,.30),(1.0,.38),(.92,.4),(.82,.34),(.74,.05),(.4,-.1),(0,-.1)],w,e); lathe([(0,.1),(.78,.1),(.8,.08),(0,.02)],mat('#FFFFFF',.12,0,sss=.4,coat=1),e); F(0,-.62,.27,.92)
if name=='citron':
    e.rotation_euler=(0,1.2,0); lathe([(0,-1.32),(.13,-1.28),(.22,-1.08),(.62,-.72),(.9,-.1),(.84,.4),(.5,.88),(.2,1.08),(.12,1.18),(0,1.2)],mat('#FBD43F',.35,.28,34,.25,coat=.45),e); leaf(G(),e,(-.12,0,-1.2),(0.3,-1.9,.4),.9,.26,.3); F(0,-.05,.32,1.1)
if name=='banane':
    pts=[(1.15*math.cos(t),0,1.15*math.sin(t)) for t in[pi*(1.0+.08*i) for i in range(12)]]; o=tube([(x*1.05,0,z+.75) for x,_,z in pts],.44,mat('#FBD75B',.4,.04,14,.3,coat=.25),e,[.3,.55,.85,1,1.05,1.08,1.08,1.02,.92,.7,.42,.3]); o.scale=(1,.95,1)
    k=mat('#8A6A3A',.7,.1); ball((-1.2,0,.77),.14,k,e,sub=3); tube([(1.17,0,.42),(1.21,0,.66),(1.2,0,.95)],.14,mat('#C9B04A',.6,.1),e,[1.15,.95,1]); F(.02,-.42,.24,1); e.rotation_euler=(0,-.12,0)
if name=='chocolat':
    e.rotation_euler=(0,.1,-.25); c=mat('#6A3F2A',.3,.0,20,.1,coat=.55); box((0,0,.15),(1.6,.26,2.2),c,e,.06)
    for i in range(3):
        for j in range(4): box((-.52+.52*i,-.15,.98-.52*j),(.45,.2,.45),c,e,.08)
    box((0,-.02,-.5),(1.74,.52,1.35),mat('#F0896F',.45,.02,20,.1,coat=.2),e,.07); box((0,-.02,.2),(1.7,.5,.09),mat('#FCE8C6',.35,0,metal=.2),e,.03); F(.02,-.5,.3,1.1)
if name=='concombre':
    e.rotation_euler=(0,.35,0); lathe([(0,-1.4),(.3,-1.36),(.5,-1.05),(.56,-.3),(.55,.5),(.48,1.05),(.28,1.32),(0,1.36)],mat('#4F9148',.32,.1,12,.2,coat=.4,col2='#6BAA56',mix=2.4),e,fn=lambda a,z:1+.02*math.cos(a*9))
    for i in range(26): a=i*2.4; z=-.8+i*.06; ball((.53*math.cos(a),.53*math.sin(a),z),.045,mat('#9CCB7C',.5,0),e,sub=2)
    F(-.02,.1,.24,1)
if name=='pomme':
    lathe([(0,-.72),(.2,-.86),(.55,-.88),(.95,-.4),(1.08,.12),(.92,.6),(.5,.78),(.18,.6),(0,.46)],mat('#A9CF58',.25,.01,20,.2,coat=.7,col2='#C2D765',mix=1.3),e,fn=lambda a,z:1+.03*math.cos(a*5)*(1 if z<0 else .4)); tube([(0,0,.5),(.03,0,.85),(.14,0,1.12)],.06,mat('#7A5334',.7,.1),e); leaf(G(),e,(.06,0,.88),(.5,.0,-1.2),.8,.24,.2); F(0,-.08,.36,1.15)
# cadrage automatique
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); P=[]
for o in list(s.objects):
    if o.type in('MESH','CURVE'):
        oe=o.evaluated_get(dg); me=oe.to_mesh(); mw=oe.matrix_world; P+=[mw@v.co for v in me.vertices][::3]; oe.to_mesh_clear()
D=Vector((0,-1,.3)).normalized(); up=Vector((0,.3,1)).normalized()
xs=[p.x for p in P]; ys=[p.dot(up) for p in P]; c=Vector(((max(xs)+min(xs))/2,0,0))+up*((max(ys)+min(ys))/2); ext=max(max(xs)-min(xs),max(ys)-min(ys))
cam=camera(c+D*14,c,85); cam.data.lens=36*14/(ext*1.1)
# visage posé sur la surface, vu de la caméra
def hit(x,z):
    t=Vector((x,0,z)); o=cam.location; ok,loc,n,*_=s.ray_cast(dg,o,(t-o).normalized()); return (loc,n) if ok else (t,D)
x0,z0,gap=face; ink=mat('#2A2230',.12,0,sss=0,coat=1); hi=mat('#FFFFFF',.3,0,emit=1.2); ck=mat('#F58F86',.7,0,sss=.2)
if name in('tomate','lentilles','nouilles','patate-douce','chocolat'): ck=mat('#FFB3A0',.7,0,sss=.2)
if name in('aubergine',): ck=mat('#D98BC0',.7,0); 
if name in('coco','avocat','chocolat'): pass
base=s.objects[:]
def put(x,z,r,m,flat=.35,sx=1,sz=1):
    loc,n=hit(x,z); n=(n*.55+D*.45).normalized(); bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=r,location=loc); o=last(m); o.scale=(sx,sz,flat); o.rotation_euler=n.to_track_quat('Z','Y').to_euler(); return o
def line(pts,r,m): return tube([tuple(hit(x,z)[0]+D*.02) for x,z in pts],r,m)
dark=name in('aubergine','coco'); li=mat('#2A2230',.4,0,sss=0) if not dark else mat('#2A1A2C',.4,0,sss=0)
def render_face(awake):
    before=set(s.objects); k=fs; g=gap*1.0
    for sx in(-1,1):
        put(x0+sx*(g+.17*k),z0-.17*k,.105*k,ck,.12,1.15,.75)
        if awake:
            put(x0+sx*g,z0+.02,.125*k,ink,.4,1,1.18); 
            l,n=hit(x0+sx*g-.035*k,z0+.075*k); bpy.ops.mesh.primitive_uv_sphere_add(radius=.04*k,location=l+D*.075*k); last(hi)
            l,n=hit(x0+sx*g+.04*k,z0-.03*k); bpy.ops.mesh.primitive_uv_sphere_add(radius=.018*k,location=l+D*.07*k); last(hi)
        else: line([(x0+sx*g+u*.12*k,z0-.05*k*(1-u*u)+.02) for u in(-1,-.5,0,.5,1)],.026*k,li)
    if awake:
        put(x0,z0-.15*k,.085*k,mat('#7A2A35',.5,0),.2,1.1,.8); put(x0,z0-.185*k,.05*k,mat('#F0807A',.5,0),.34,1.1,.6)
    else: line([(x0+u*.06*k,z0-.15*k-.025*k*(1-u*u)) for u in(-1,-.5,0,.5,1)],.02*k,li)
    render(f'/tmp/b3d/out/a-{name}{"" if awake else "-dodo"}.png')
    for o in set(s.objects)-before: bpy.data.objects.remove(o)
el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
o=sun((0,0,0),3.3,'#FFF0D6',9); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-5,-7,6),(0,0,0),5,380,'#FFFFFF'); area((5,-2,3),(0,0,0),3,130,'#FFE6C9'); area((2,6,4),(0,0,.2),3,240,'#FFFFFF')
render_face(True); render_face(False)
