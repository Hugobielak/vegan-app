from kit import *
name,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
s=reset(W,W,S); world('#FFF6EA',.75)
cam=dict(loc=(0,-11,3.4),t=(0,0,1.15),lens=78)
if name=='scan':
    e=empty((0,0,0),(0,0,-.42)); w=mat('#FBF4E6',.45,.03,20,.1,coat=.2); g=mat('#7DB65A',.5,.05,30,.1); k=mat('#2A2633',.6,0)
    box((0,0,1.0),(1.35,1.0,2.0),w,e,.07); box((0,0,.42),(1.37,1.02,.62),g,e,.06)
    # toit pignon
    me=bpy.data.meshes.new('r'); a,b,h=.675,.5,.62
    me.from_pydata([(-a,-b,2),(a,-b,2),(a,b,2),(-a,b,2),(-a,0,2+h),(a,0,2+h)],[],[(0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5)]); o=link(bpy.data.objects.new('r',me),w,e,False); md=o.modifiers.new('b','BEVEL'); md.width=.04; md.segments=4
    box((0,0,2.68),(1.35,.09,.24),g,e,.03)
    lathe([(0,0),(.2,0),(.2,.14),(.17,.17),(0,.17)],mat('#F0A24A',.35,0,coat=.4),e,(.3,-.27,2.26),(.92,0,0))
    x=-.44
    for q in(.05,.03,.08,.04,.03,.06,.04,.08,.03,.05,.04,.07): 
        box((x+q/2,-.52,1.28),(q,.03,.62),k,e,.004); x+=q+.034
    # viseur
    c=mat('#A7D672',.3,0,sss=.1,coat=.5,emit=.35); f=empty((0,-1.15,1.28),(0,0,-.42)); r=.075
    for sx in(-1,1):
        for sz in(-1,1): tube([(sx*.92,0,sz*.38),(sx*.92,0,sz*.72),(sx*.92,0,sz*.8),(sx*.84,0,sz*.8),(sx*.5,0,sz*.8)],r,c,f)
    cam.update(t=(0,0,1.36),lens=98)
if name=='courses':
    p=mat('#D9AE7C',.85,.25,30,.05); 
    e=empty((0,0,0),(0,0,-.35)); W2,D,H2=1.7,1.05,1.95
    pts=lambda z,k:[(-W2/2*k,-D/2*k,z),(W2/2*k,-D/2*k,z),(W2/2*k,D/2*k,z),(-W2/2*k,D/2*k,z)]
    v=pts(0,.93)+pts(H2*.5,.98)+pts(H2,1.03); fa=[(3,2,1,0)]
    for l in(0,4): fa+=[(l+i,l+(i+1)%4,l+4+(i+1)%4,l+4+i) for i in range(4)]
    me=bpy.data.meshes.new('b'); me.from_pydata(v,[],fa); o=link(bpy.data.objects.new('b',me),p,e,False); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.05; md=o.modifiers.new('b','BEVEL'); md.width=.03; md.segments=3
    text('',.1,p,e)
    lf=mat('#5E9A45',.6,.05); leaf(lf,e,(-.02,-.57,.62),(math.pi/2,-.5,0),.75,.24,.0); leaf(lf,e,(.02,-.57,.62),(math.pi/2,.6,0),.55,.18,.0)
    carrot((-.5,.05,2.0),(.1,-.16,0),.72); tomato((.12,-.2,1.98),.72,(.2,.1,0)); 
    bg=mat('#E2A862',.7,.2,14,.15,col2='#C98643',mix=5); q=empty((.62,.12,1.7),(.05,.24,0)); lathe([(0,-.6),(.25,-.5),(.29,0),(.28,1.0),(.2,1.42),(0,1.55)],bg,q)
    for i in range(4): ball((0,-.26,.35+i*.3),.13,mat('#F6DDAF',.8,.2),q,scale=(1,.35,.45),sub=3)
    b=bush((.02,.3,1.9),.62,'#5E9A45','#4B8438'); cam.update(t=(0,0,1.5),lens=90)
if name=='cuisine':
    c=mat('#B7A6E3',.28,.0,20,.08,coat=.8); d=mat('#F6E7CB',.35,0,coat=.5)
    lathe([(0,0),(1.05,0),(1.2,.12),(1.25,.95),(1.2,1.02),(0,1.02)],c); lathe([(0,1.0),(1.28,1.02),(1.3,1.1),(1.05,1.3),(.5,1.45),(0,1.48)],c)
    lathe([(0,0),(.14,0),(.1,.12),(.24,.24),(.22,.36),(0,.4)],d,None,(0,0,1.44))
    for sx in(-1,1): tube([(sx*1.15,-.38,.78),(sx*1.5,-.36,.82),(sx*1.62,0,.84),(sx*1.5,.36,.82),(sx*1.15,.38,.78)],.1,c)
    mushroom((1.25,-1.15,0),.62); tomato((-1.25,-1.1,.33),.82); g=mat('#6FAE4B',.5,.1,40,.25)
    for i in range(3): leaf(g,None,(.35,-1.45,.08),(.25,0,-1.2+i*.9),.62,.2,.25)
    cam.update(t=(0,0,.72),lens=112)
if name=='flamme':
    def fl(r,h,m,y,z):
        def pr(): return [(0,0),(r*.62,.04*h),(r*.98,.24*h),(r*.86,.46*h),(r*.52,.68*h),(r*.2,.88*h),(0,h)]
        o=lathe(pr(),m,None,(0,y,z))
        for v in o.data.vertices:
            k=v.co.z/h; v.co.x+=.28*r*math.sin(k*4.2)*k*1.5; v.co.y*=.72
    fl(1.0,2.6,mat('#EE6F4E',.35,.02,20,.35,coat=.4),0,0); fl(.62,1.55,mat('#F9B84F',.35,0,sss=.35,coat=.4),-.38,.05); fl(.32,.8,mat('#FFF0C2',.4,0,sss=.3),-.66,.1)
    cam.update(t=(0,0,1.28),lens=112)
if name=='question':
    text('?',2.9,mat('#8F7BD0',.32,.02,20,.2,coat=.6),None,(0,0,1.25),(math.pi/2,0,-.3),.24,.13); cam.update(t=(0,0,1.28),lens=112)
if name.startswith('sceau'):
    k=name.split('-')[1]; c1,c2={'vegan':('#3F8A55','#DDF0C9'),'non':('#C2523F','#FBE1D9'),'vegetarien':('#D7982F','#FFF0CC'),'inconnu':('#7560BE','#EBE4FA')}[k]
    e=empty((0,0,1.25),(math.pi/2-.1,.0,-.22)); m=mat(c1,.3,.01,20,.1,coat=.7); l=mat(c2,.45,.02,20,.2,coat=.2)
    lathe([(0,-.16),(1.12,-.16),(1.24,-.08),(1.24,.08),(1.12,.16),(0,.16)],m,e,seg=160,fn=lambda a,z:1+.045*math.cos(a*18))
    lathe([(.86,.14),(.86,.21),(.93,.23),(1.0,.21),(1.0,.14)],l,e)
    if k in('vegan',): tube([(-.44,.02,.24),(-.13,-.3,.24),(-.13,-.3,.24),(.48,.36,.24)],.125,l,e)
    elif k=='non':
        tube([(-.36,-.36,.24),(0,0,.24),(.36,.36,.24)],.125,l,e); tube([(-.36,.36,.24),(0,0,.24),(.36,-.36,.24)],.125,l,e)
    elif k=='inconnu': text('?',1.35,l,e,(0,0,.2),depth=.08,bevel=.05)
    else: text('≈',1.5,l,e,(0,0,.2),depth=.08,bevel=.05)
    cam.update(t=(0,0,1.25),lens=112)
if name[:5] in('scan','cours','cuisi'):
    bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.is_shadow_catcher=True
el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
o=sun((0,0,0),3.4,'#FFF0D6',9); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-5,-7,7),(0,0,1),5,380,'#FFFFFF'); area((5,-2,4),(0,0,1),3,130,'#FFE6C9'); area((2,6,5),(0,0,1.2),3,220,'#FFFFFF')
camera(cam['loc'],cam['t'],cam['lens']); render(f'/tmp/b3d/out/o-{name}.png')
