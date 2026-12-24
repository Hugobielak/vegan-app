from kit import *
name,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
s=reset(W,W,S); world('#FFF1DC',.85)
gold=mat('#F2B441',.24,.0,20,0,metal=1); 
def shape(pts,m,p,loc=(0,0,0),depth=.05,bevel=.05,sc=1,cyc=True,smooth=False,rz=0):
    c=bpy.data.curves.new('p','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=depth; c.bevel_depth=bevel; c.bevel_resolution=6; c.resolution_u=20
    if smooth:
        q=c.splines.new('BEZIER'); q.bezier_points.add(len(pts)-1)
        for b,x in zip(q.bezier_points,pts):
            b.co=(x[0]*sc,x[1]*sc,0); b.handle_left_type=b.handle_right_type='VECTOR' if len(x)>2 else 'AUTO'
    else:
        q=c.splines.new('POLY'); q.points.add(len(pts)-1)
        for b,x in zip(q.points,pts): b.co=(x[0]*sc,x[1]*sc,0,1)
    q.use_cyclic_u=True; o=bpy.data.objects.new('p',c); link(o,None,p); c.materials.append(m); o.location=loc; o.rotation_euler=(0,0,rz); return o
star=lambda n,r,k,a0=math.pi/2:[((r if i%2==0 else r*k)*math.cos(a0+i*math.pi/n),(r if i%2==0 else r*k)*math.sin(a0+i*math.pi/n)) for i in range(2*n)]
flame=[(0,-.62),(.42,-.44),(.5,-.05),(.34,.24),(.26,.02),(.12,.36),(-.02,.72,1),(-.16,.34),(-.36,.08),(-.48,-.18),(-.36,-.48)]
drop=[(0,-.6),(.22,-.48),(.24,-.24),(.02,.12,1),(-.2,-.18),(-.22,-.46)]
if name=='flamme':
    e=empty((0,0,1.25),(math.pi/2-.05,0,-.3))
    shape(flame,mat('#E2492B',.3,.0,20,.15,coat=.6),e,loc=(0,-.1,0),sc=1.5,depth=.12,bevel=.17,smooth=True)
    shape(drop,mat('#F7A72E',.3,0,sss=.15,coat=.6),e,loc=(.0,-.2,.25),sc=1.25,depth=.05,bevel=.1,smooth=True)
    shape(drop,mat('#FFF2CC',.35,0,sss=.3,emit=.12),e,loc=(.0,-.44,.39),sc=.6,depth=.03,bevel=.06,smooth=True)
else:
    M=dict(scan1=('#F0A34A',0),quiz1=('#8B74D6',0),liste1=('#5FA052',0),serie3=('#E8664C',1),vegan10=('#3E8E56',1),quiz10=('#6A54BE',1),serie7=('#D94F3D',2),scan50=('#2F6F8A',2),serie30=('#2A2633',3))
    col,t=M[name]; e=empty((0,0,1.25),(math.pi/2-.1,0,-.26)); en=mat(col,.22,0,20,.05,coat=1)
    fn=[None,lambda a,z:1+.035*math.cos(a*8),lambda a,z:1+.05*math.cos(a*6),lambda a,z:1+.055*math.cos(a*12)][t]
    lathe([(0,-.16),(1.1,-.16),(1.24,-.07),(1.24,.09),(1.13,.2),(1.02,.2),(.96,.1),(0,.1)],gold,e,seg=192,fn=fn)
    lathe([(0,.08),(.95,.08),(.955,.12),(.9,.15),(0,.17)],en,e,seg=192,fn=fn)
    z=.2
    if name=='scan1':
        x=-.52
        for q,h in((.09,.9),(.05,.72),(.13,.72),(.06,.72),(.1,.72),(.05,.72),(.12,.9)): shape([(x,-h/2),(x+q,-h/2),(x+q,h/2),(x,h/2)],gold,e,loc=(0,0,z),depth=.03,bevel=.018); x+=q+.075
    if name=='quiz1':
        shape(star(4,.62,.34),gold,e,loc=(-.08,-.06,z),bevel=.04); shape(star(4,.26,.36),gold,e,loc=(.46,.44,z),bevel=.03)
    if name=='liste1':
        shape([(-.42,-.5),(.42,-.5),(.5,.22),(-.5,.22)],gold,e,loc=(0,-.05,z),bevel=.05); tube([(-.24,.12,z),(-.24,.5,z),(0,.62,z),(.24,.5,z),(.24,.12,z)],.055,gold,e)
        tube([(-.2,-.16,z+.12),(-.04,-.32,z+.12),(-.04,-.32,z+.12),(.24,.0,z+.12)],.05,en,e)
    if name=='serie3': shape([(.12,.68),(-.4,-.1),(-.04,-.1),(-.12,-.68),(.42,.14),(.06,.14)],gold,e,loc=(0,0,z),bevel=.05)
    if name=='vegan10':
        shape([(-.42,-.5,1),(-.5,-.05),(-.2,.38),(.5,.52,1),(.42,-.12),(.04,-.46)],gold,e,loc=(.02,.02,z),bevel=.05,smooth=True); tube([(-.52,-.62,z+.12),(-.1,-.12,z+.12),(.26,.28,z+.12)],.035,en,e)
    if name=='quiz10': shape(star(5,.68,.46),gold,e,loc=(0,-.03,z),bevel=.05)
    if name=='serie7':
        shape(flame,gold,e,loc=(0,-.02,z),bevel=.05,smooth=True); shape(drop,en,e,loc=(0,-.08,z+.1),sc=.72,depth=.02,bevel=.03,smooth=True)
    if name=='scan50':
        bpy.ops.mesh.primitive_torus_add(major_radius=.36,minor_radius=.075,location=(-.1,.12,z),major_segments=96,minor_segments=24); last(gold,e); tube([(.17,-.15,z),(.3,-.28,z),(.52,-.5,z)],.095,gold,e)
        tube([(-.3,.18,z),(-.24,.32,z),(-.08,.36,z)],.035,gold,e)
    if name=='serie30':
        shape([(-.52,-.36),(.52,-.36),(.62,.34),(.28,.04),(0,.5),(-.28,.04),(-.62,.34)],gold,e,loc=(0,0,z),bevel=.05)
        for x,y in((-.62,.4),(0,.56),(.62,.4)): ball((x,y,z+.02),.085,gold,e,sub=4)
el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
o=sun((0,0,0),3.0,'#FFF0D6',9); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-4,-7,5),(0,0,1),4,420,'#FFFFFF'); area((5,-3,3),(0,0,1),2.5,200,'#FFE6C9'); area((2,6,5),(0,0,1.2),3,220,'#FFFFFF'); area((0,-6,-1.5),(0,0,1.2),3,90,'#FFD9B0')
camera((0,-11,3.4),(0,0,1.25),112); render(f'/tmp/b3d/out/{"o-flamme" if name=="flamme" else "m-"+name}.png')
