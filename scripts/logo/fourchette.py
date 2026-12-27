import sys; import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','3d'))
from kit import *
name,out,N=sys.argv[1],sys.argv[2],int(sys.argv[3]); SEUL=len(sys.argv)>4  # 4e argument : fourchette seule, fond transparent, cadrage Android
s=reset(N,N,40,False); s.view_settings.view_transform='Standard'; s.view_settings.look='None'; world('#FFFFFF',.5)
BG={'toque':'#2FB463','coeur':'#FFD9C7','cocotte':'#FFC23D','fourchette':'#2FB463','carotte':'#A98BF3','bol':'#FF7A59'}[name]
wall=mat(BG,.8,0,sss=0); bpy.ops.mesh.primitive_plane_add(size=60,location=(0,1.7,0),rotation=(math.pi/2,0,0)); mur=last(wall)
lg=mat('#4FC46A',.3,.02,20,.2,coat=.6)
def feuille(x,y,z,rot,l,w):
    # feuille galbée, épaisse
    vs=[];fs=[];A=20;K=10
    for i in range(A+1):
        t=i/A; ww=w*math.sin(math.pi*t)**.8*(1.15-.4*t)
        for j in range(K+1):
            u=j/K*2-1; vs.append((u*ww,-.22*l*math.sin(math.pi*t*.9)+abs(u)*ww*-.35,t*l))
    for i in range(A):
        for j in range(K): a=i*(K+1)+j; fs.append((a,a+1,a+K+2,a+K+1))
    me=bpy.data.meshes.new('f'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('f',me); link(o,lg); o.location=(x,y,z); o.rotation_euler=(0,rot,0)
    md=o.modifiers.new('t','SOLIDIFY'); md.thickness=.16; md.offset=0; md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2
if name=='toque':
    w=mat('#F4EFE6',.5,0,sss=.25,coat=.15)
    e=empty((0,0,-.1),(0,-.12,0))
    lathe([(0,-2.9),(1.72,-2.9),(1.84,-2.8),(1.84,-1.55),(1.74,-1.42),(0,-1.42)],w,e)
    for x,y,z,r in[(0,-.35,1.1,1.42),(-1.45,-.1,.55,1.2),(1.45,-.1,.55,1.2),(-.75,-.75,.0,1.15),(.75,-.75,.0,1.15),(0,-.1,-.6,1.5)]: ball((x,y,z),r,w,e)
    k=mat('#2A2633',.25,0,sss=0,coat=.6)
    for sx in(-1,1): ball((sx*.66,-1.78,-2.08),.2,k,e,scale=(1,.5,1.15))
    tube([(-.3,-1.88,-2.2),(-.15,-1.92,-2.36),(.15,-1.92,-2.36),(.3,-1.88,-2.2)],.065,k,e)
    feuille(.42,-.2,2.3,.62,1.7,.56); feuille(.3,-.1,2.3,-.62,1.25,.44)
if name=='coeur':
    r=mat('#F2452F',.2,.01,8,.2,coat=.9)
    vs=[(0,-1.25,.15)];fs=[];R=26;S=140
    def h(t): return 16*math.sin(t)**3/16*3.15,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16*3.05
    for side in(-1,1):
        base=len(vs)
        for i in range(1,R+1):
            q=i/R; f=math.sin(q*math.pi/2)
            for j in range(S):
                x,z=h(2*math.pi*j/S); vs.append((x*f,side*1.25*math.cos(q*math.pi/2)**.9,(z-.15)*f+.15))
        c=0 if side<0 else len(vs)
        if side>0: vs.append((0,1.25,.15))
        for j in range(S):
            fs.append((c,base+j,base+(j+1)%S))
            for i in range(R-1): a=base+i*S+j; b=base+i*S+(j+1)%S; fs.append((a,a+S,b+S,b))
    me=bpy.data.meshes.new('h'); me.from_pydata(vs,[],fs); me.update(); o=bpy.data.objects.new('h',me); link(o,r); o.location=(0,0,-.35); o.rotation_euler=(0,-.1,0)
    bm=o.modifiers.new('w','WELD'); bm.merge_threshold=.02; sm=o.modifiers.new('s','SMOOTH'); sm.iterations=60; sm.factor=.5
    for a,l in((-1.25,1.5),(-.5,1.7),(.35,1.75),(1.15,1.5),(2.0,1.15),(-2.0,1.15)): feuille(.1,-.55-.12*math.cos(a),1.35,a,l,.4)
    tube([(.1,-.6,1.4),(.15,-.7,2.3),(.45,-.75,2.9)],.17,lg,None,[1.1,.9,1.1])
if name=='cocotte':
    c=mat('#F2553D',.2,0,20,.08,coat=.9); d=mat('#FFF1DA',.3,0,coat=.6); e=empty((0,0,-1.75),(.0,0,0))
    lathe([(0,0),(2.2,0),(2.62,.28),(2.8,2.2),(2.72,2.36),(0,2.36)],c,e); lathe([(0,2.42),(2.86,2.42),(2.92,2.62),(2.5,3.05),(1.3,3.5),(0,3.62)],c,e); lathe([(2.7,2.32),(2.86,2.36),(2.86,2.46),(2.7,2.5)],d,e)
    for sx in(-1,1): tube([(sx*2.6,-.3,1.75),(sx*3.35,-.3,1.85),(sx*3.5,-.3,1.5),(sx*3.3,-.3,1.2),(sx*2.6,-.3,1.25)],.23,c,e)
    feuille(.05,-.2,1.75,.62,1.75,.58); feuille(-.05,-.1,1.75,-.62,1.45,.5)
    k=mat('#2A2633',.25,0,sss=0,coat=.6)
    for sx in(-1,1): ball((sx*.85,-2.72,1.3),.27,k,e,scale=(1,.5,1.15)); ball((sx*.85+.08,-2.88,1.42),.08,d,e)
    tube([(-.36,-2.84,1.1),(-.18,-2.88,.88),(.18,-2.88,.88),(.36,-2.84,1.1)],.085,k,e)

def fondre(objs,vox=.05,it=6):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; m.use_smooth_shade=True; s_=o.modifiers.new('s','SMOOTH'); s_.factor=.5; s_.iterations=it; return o
if name=='fourchette':
    w=mat('#FFF8EA',.22,0,sss=.1,coat=.8); O=[]; T=lambda pts,r,rad=None:O.append(tube(pts,r,w,None,rad,12)); a=.22
    P=lambda x,z:(x*math.cos(a)+z*math.sin(a),0,z*math.cos(a)-x*math.sin(a))
    for x in(-1.05,-.35,.35,1.05):
        T([P(x,.7),P(x,1.6),P(x,2.95)],.25); O.append(ball(P(x,2.95),.25,w))
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.1; cu.bevel_depth=.13; cu.bevel_resolution=6; sp=cu.splines.new('BEZIER')
    pp=[((-1.17,1.0),(-1.17,1.1),(-1.17,.35)),((-.16,-.75),(-.75,-.35),(-.16,-1.0)),((.16,-.75),(.16,-1.0),(.75,-.35)),((1.17,1.0),(1.17,.35),(1.17,1.1))]; sp.bezier_points.add(3); sp.use_cyclic_u=True; sp.resolution_u=24
    for bp,(c_,l_,r_) in zip(sp.bezier_points,pp): bp.co=(*c_,0); bp.handle_left=(*l_,0); bp.handle_right=(*r_,0)
    o=bpy.data.objects.new('p',cu); link(o); cu.materials.append(w); o.rotation_euler=(math.pi/2,a,0); O.append(o)
    T([P(0,-.3),P(0,-1.4),P(0,-3.6),P(0,-9)],.36,[1.0,.88,1.05,1.05])
    fondre(O,.05,14)
    x,_,z=P(0,-1.75); feuille(x+.12,-.35,z,1.0,2.1,.72); feuille(x-.12,-.35,z-.35,-.85,1.65,.58)
if name=='carotte':
    o_=mat('#FF7A1F',.22,.0,20,.15,coat=.8); d=mat('#E45F0C',.4,0); a=-.55; e=empty((.12,0,-.45),(0,a,0))
    lathe([(0,-3.0),(.22,-2.94),(.42,-2.6),(.8,-1.5),(1.2,-.1),(1.36,.75),(1.22,1.25),(.75,1.5),(0,1.52)],o_,e)
    for z,x0,l in((.55,-1,.95),(-.15,.55,.7),(-.85,-.75,.6),(-1.55,.3,.42)):
        r=1.33 if z>.4 else 1.18 if z>-.3 else .98 if z>-1 else .76; s0=-1 if x0<0 else 1
        tube([(s0*r*math.sin(q),-r*math.cos(q),z+.05*math.sin(q)) for q in(1.35,1.0,.65,.35)][:4 if l>.6 else 3],.055,d,e)
    f=empty((0,0,0)); 
    for q,l,w_ in((-.62,1.75,.55),(0,2.1,.62),(.62,1.75,.55)):
        cx,cz=.12+1.4*math.sin(a),-.45+1.4*math.cos(a); feuille(cx,-.15-(.25 if q==0 else 0),cz,a+q,l*.82,w_)
if name=='bol':
    c=mat('#FFF6E6',.22,0,sss=.12,coat=.8)
    lathe([(0,-2.35),(.95,-2.35),(1.05,-2.1),(1.5,-1.95),(2.35,-1.15),(2.85,.05),(2.9,.28),(2.75,.34),(2.6,.1),(0,.0)],c)
    M=lambda h,**k_:mat(h,.22,0,sss=.2,coat=.8)
    for x,y,z,r,h in((-1.75,-.6,.55,.82,'#F2452F'),(-.35,-1.0,.5,.86,'#FFC22E'),(1.1,-.9,.5,.8,'#4FC46A'),(2.0,-.2,.5,.62,'#F2452F'),(-1.0,.3,1.35,.88,'#4FC46A'),(.55,.1,1.45,.92,'#8A5FE6'),(1.6,.5,1.05,.7,'#FFC22E')): ball((x,y,z),r,M(h))
    feuille(-1.75,-1.1,1.2,-.35,1.0,.36); feuille(.75,-.5,2.1,.5,1.5,.5); feuille(.6,-.4,2.1,-.55,1.15,.4)
el,az=math.radians(48),math.radians(-36); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
o=sun((0,0,0),1.7,'#FFF4E4',14); o.data.energy=1.25 if name=='toque' else 1.7; o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-5,-9,6),(0,0,0),4,420,'#FFFFFF'); area((6,-6,-2),(0,0,0),4,120,'#FFE6D0')
camera(({'fourchette':.12}.get(name,0),-30,1.2),({'carotte':-.05,'fourchette':.12}.get(name,0),0,{'bol':.15,'fourchette':-.12,'toque':.2,'coeur':.25,'cocotte':.1}.get(name,0 if name!='carotte' else .05)),50); c=s.camera.data; c.type='ORTHO'; c.ortho_scale={'toque':8.0,'coeur':8.3,'cocotte':8.2}.get(name,{'carotte':6.9,'bol':7.3,'fourchette':7.8}.get(name,8))
if SEUL: s.render.film_transparent=True; bpy.data.objects.remove(mur); c.ortho_scale*=1.56
render(out)
