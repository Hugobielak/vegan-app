# Les deux produits du scan : la brique (vegan) et le sachet de bonbons (gélatine). python3 produits.py brique|bonbons W S
import os, sys; ici=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,ici+'/..')
from kit import *
name,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
s=reset(W,W,S); world('#FFF6EA',.8); k=mat('#2A2633',.6,0)
def barres(x,y,z,h,e,u=1):
    for q in(.05,.03,.08,.04,.03,.06,.04,.08,.03,.05,.04,.07): box((x+q*u/2,y,z),(q*u,.03,h),k,e,.004); x+=(q+.034)*u
if name=='brique':
    e=empty((0,0,0),(0,0,-.42)); w=mat('#FBF4E6',.45,.03,20,.1,coat=.2); g=mat('#7DB65A',.5,.05,30,.1)
    box((0,0,1.0),(1.35,1.0,2.0),w,e,.07); box((0,0,.42),(1.37,1.02,.62),g,e,.06)
    me=bpy.data.meshes.new('r'); a,b,h=.675,.5,.62
    me.from_pydata([(-a,-b,2),(a,-b,2),(a,b,2),(-a,b,2),(-a,0,2+h),(a,0,2+h)],[],[(0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5)]); o=link(bpy.data.objects.new('r',me),w,e,False); md=o.modifiers.new('b','BEVEL'); md.width=.04; md.segments=4
    box((0,0,2.68),(1.35,.09,.24),g,e,.03)
    lathe([(0,0),(.2,0),(.2,.14),(.17,.17),(0,.17)],mat('#F0A24A',.35,0,coat=.4),e,(.3,-.27,2.26),(.92,0,0))
    barres(-.44,-.52,1.28,.62,e)
    ct=(0,0,1.4)
else:
    e=empty((0,0,0),(0,.05,.34)); r=mat('#EE5D6C',.3,.02,14,.12,coat=.7); cl=mat('#FFF3E2',.5,.02,20,.1); 
    # sachet gonflé, fermé en haut et en bas
    nx,nz=60,90; w,h=.92,1.38; vs=[];fs=[]
    for f in(-1,1):
        for j in range(nz+1):
            for i in range(nx+1):
                u,v=2*i/nx-1,2*j/nz-1; vv=min(1,abs(v)/.84)
                p=(1-abs(u)**3.2)**.62*(1-vv**3)**.7
                bord=abs(v)>.84
                x=w*u*(1-.07*(1-vv**2)) ; y=f*(.44*p+.012)+(.022*math.sin(u*70) if bord else 0)
                vs.append((x,y+.03*math.sin(6*u+4*v)*p*f,h*v))
    n=(nx+1)*(nz+1)
    for f in(0,1):
        for j in range(nz):
            for i in range(nx):
                q=[f*n+j*(nx+1)+i,f*n+j*(nx+1)+i+1,f*n+(j+1)*(nx+1)+i+1,f*n+(j+1)*(nx+1)+i]; fs.append(q if f==0 else q[::-1])
    me=bpy.data.meshes.new('s'); me.from_pydata(vs,[],fs); o=link(bpy.data.objects.new('s',me),r,e); o.location=(0,0,1.4)
    # étiquette et code-barres
    lathe([(0,0),(.54,0),(.58,.03),(.54,.06),(0,.06)],cl,e,(0,-.475,1.78),(math.pi/2,0,0))
    box((.0,-.455,.78),(.98,.05,.52),cl,e,.03); barres(-.4,-.49,.78,.4,e,.92)
    # une fraise sur l'étiquette, et des bonbons devant
    fr=mat('#E23B4E',.3,.02,30,.3,coat=.8); fe=mat('#5E9A45',.5,.03)
    f=empty((0,-.6,1.76),(0,0,0)); f.parent=e
    b=ball((0,0,0),.3,fr,f)
    for v in b.data.vertices:
        z=v.co.z/.3; v.co.x*=.62+.42*(z+1)/2; v.co.y*=.5; v.co.z*=1.14
    for i in range(5): leaf(fe,f,(0,-.06,.3),(1.2,0,-1.25+i*.62),.26,.1,.1)
    ct=(0,0,1.36)
el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
o=sun((0,0,0),3.4,'#FFF0D6',9); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-5,-7,7),(0,0,1),5,380,'#FFFFFF'); area((5,-2,4),(0,0,1),3,130,'#FFE6C9'); area((2,6,5),(0,0,1.2),3,220,'#FFFFFF')
camera((0,-11,2.9),ct,118); render(f'{ici}/out/p-{name}.png')
