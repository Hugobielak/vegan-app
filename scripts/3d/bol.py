from kit import *
from bpy_extras.object_utils import world_to_camera_view as W2C
import json
# Le mélangeur : décor avec la marmite vue de haut, liquide qui tourne, cuillère. Tout sort de la même caméra, donc tout se superpose.
# usage : bol.py decor|calme|tourbillon|cuillere largeur samples [image de début] [pas]
what,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); first=int(sys.argv[4]) if len(sys.argv)>4 else 0; stride=int(sys.argv[5]) if len(sys.argv)>5 else 1
H=round(W*1.62); s=reset(W,H,S,transparent=what=='cuillere'); s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'
s.cycles.max_bounces=8; world('#FFF8F0',.6)
if len(sys.argv)>6: s.render.threads_mode='FIXED'; s.render.threads=int(sys.argv[6])
pl=lambda c:mat(c,.78,.10,90,.06)
el,D,T=math.radians(31),13,Vector((0,0,.62))
c=bpy.data.cameras.new('c'); c.sensor_fit='HORIZONTAL'; c.lens=36*D/4.5; cam=bpy.data.objects.new('c',c); s.collection.objects.link(cam)
cam.location=T+Vector((0,-math.cos(el),math.sin(el)))*D; cam.rotation_euler=(T-cam.location).to_track_quat('-Z','Y').to_euler(); s.camera=cam
c.shift_y=.016; c.dof.use_dof=True; c.dof.focus_distance=D-.6; c.dof.aperture_fstop=.9
LEVEL=.80; R=1.185
if what!='cuillere':
    wall=pl('#F6D08C'); pr=[(-9,0),(1.9,0)]+[(1.9+.9*math.sin(t),.9-.9*math.cos(t)) for t in[i*math.pi/2/14 for i in range(1,15)]]+[(2.8,9)]
    n=len(pr); vs=[(x,y,z) for x in(-9,9) for y,z in pr]; me=bpy.data.meshes.new('cyc'); me.from_pydata(vs,[],[(j,j+1,n+j+1,n+j) for j in range(n-1)]); link(bpy.data.objects.new('cyc',me),wall)
    def disc(x,y,r,h,m):
        lathe([(0,-.02),(r,-.02),(r,h-.07),(r-.02,h-.025),(r-.07,h),(0,h)],m,None,(x,y,0),seg=128).modifiers.clear()
    disc(0,0,1.98,.2,pl('#FFF6E6')); top=.2
    pot=mat('#9088E4',.16,.0,20,.06,coat=1); inn=mat('#FFF3DC',.2,0,20,.12,coat=.9); brass=mat('#E9B765',.22,0,metal=1,sss=0)
    p=empty((0,0,top))
    lathe([(0,0),(1.0,0),(1.17,.07),(1.27,.26),(1.31,.7),(1.315,1.04),(1.34,1.08),(1.335,1.13),(1.29,1.155),(1.245,1.135),(1.235,1.06)],pot,p,seg=160)
    lathe([(1.236,1.08),(1.225,.7),(1.17,.3),(1.02,.13),(0,.12)],inn,p,seg=160)
    for sx in(-1,1):
        tube([(sx*1.235,-.35,.84),(sx*1.27,-.36,.84),(sx*1.55,-.36,.88),(sx*1.7,-.1,.9),(sx*1.7,.1,.9),(sx*1.55,.36,.88),(sx*1.27,.36,.84),(sx*1.235,.35,.84)],.098,pot,p,res=12)
if what=='decor':
    disc(2.12,1.25,.55,.8,pl('#F2A58E')); ball((2.12,1.25,1.1),.3,pl('#FFF6E6')); ball((-2.05,1.2,.3),.3,pl('#F2A58E'))
if what in('calme','tourbillon'):
    # Surface à trois bras : un tiers de tour suffit pour boucler.
    N,A,F=(12,.030,0) if what=='calme' else (20,.085,.34)
    liq=mat('#A8A8A8',.13,0,sss=0,coat=1)
    def surface(phi):
        K,J=110,264; v=[(0,0,-F)]; f=[]
        for i in range(1,K+1):
            r=i/K
            for j in range(J):
                a=2*math.pi*j/J; tw=a*3+phi*3-6.2*math.log(r+.12)*(1.25 if F else 1)
                e=min(1,(1-r)/.07)*min(1,r/.16); z=A*e*(math.sin(tw)+.38*math.sin(2*tw+.8))*(.55+.45*r)-F*math.exp(-(r/.34)**2)+(.06*r*r if F else 0)+.022*max(0,(r-.95)/.05)**2
                v.append((R*r*math.cos(a),R*r*math.sin(a),z))
        f+=[(0,1+j,1+(j+1)%J) for j in range(J)]
        for i in range(K-1):
            for j in range(J): a=1+i*J; k=(j+1)%J; f.append((a+j,a+J+j,a+J+k,a+k))
        me=bpy.data.meshes.new('q'); me.from_pydata(v,[],f); me.update(); o=link(bpy.data.objects.new('q',me),liq); o.location=(0,0,top+LEVEL); return o
if what=='cuillere':
    w=mat('#C98A4E',.5,.12,30,.12,col2='#B87840',mix=3,coat=.2); q=empty((0,0,.2+LEVEL),(math.radians(-14),math.radians(24),0))
    lathe([(0,.0),(.105,.0),(.1,.5),(.085,1.2),(.095,1.9),(.12,2.2),(.09,2.33),(0,2.36)],w,q,seg=48)
L=math.radians
ele,az=L(40),L(-52); d=Vector((math.sin(az)*math.cos(ele),-math.cos(az)*math.cos(ele),math.sin(ele)))
su=sun((0,0,0),4.3,'#FFEFD8',2.0); su.rotation_euler=d.to_track_quat('Z','Y').to_euler()
if what=='decor' or what in('calme','tourbillon'):
    # Montants de fenêtre, hors champ : la lumière dessine sur le mur, jamais sur la marmite.
    bm=mat('#554433',1,0,sss=0); g=empty(Vector((-.4,2.8,3.1))+d*9); g.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    for x,y,w_,h_ in((0,0,.16,9),(0,0,9,.16),(-1.9,0,.16,9),(1.9,0,.16,9)): 
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,0)); o=last(bm,g,False); o.scale=(w_,h_,.04); o.visible_camera=False; o.visible_glossy=False
area((-4.5,-5,6),(0,0,.6),3.2,210,'#FFFFFF'); area((4.5,-3,3.5),(0,0,.6),3,70,'#FFD9C0'); area((1.5,4.2,5),(0,0,.8),2.2,150,'#FFF4E4')
bpy.context.view_layer.update()
q=lambda p:(lambda v:(round(v.x,5),round(1-v.y,5)))(W2C(s,cam,Vector(p)))
if what=='decor':
    z=.2+1.13; json.dump(dict(rim=[q((1.25*math.cos(a),1.25*math.sin(a),z+.01)) for a in[math.pi+i*math.pi/60 for i in range(61)]],liq=[q((R*math.cos(a),R*math.sin(a),.2+LEVEL)) for a in[i*math.pi/60 for i in range(121)]],centre=q((0,0,.2+LEVEL)),fond=q((0,1.75,.0)),bord=q((0,1.33,z))),open('/tmp/b3d/bol.json','w'))
    render('/tmp/b3d/out/bol-decor.png')
elif what=='cuillere': json.dump(q((0,0,.2+LEVEL)),open('/tmp/b3d/cuillere.json','w')); render('/tmp/b3d/out/bol-cuillere.png')
else:
    xs,ys=zip(*[q((R*1.03*math.cos(a),R*1.03*math.sin(a),.2+LEVEL)) for a in[i*math.pi/30 for i in range(60)]])
    s.render.use_border=True; s.render.use_crop_to_border=True; s.render.border_min_x=min(xs); s.render.border_max_x=max(xs); s.render.border_min_y=1-max(ys); s.render.border_max_y=1-min(ys)
    json.dump([min(xs),min(ys),max(xs),max(ys)],open(f'/tmp/b3d/{what}.json','w'))
    for i in range(first,N,stride):
        o=surface(-2*math.pi/3*i/N); render(f'/tmp/b3d/out/bol-{what}-{i:02d}.png'); bpy.data.objects.remove(o)
