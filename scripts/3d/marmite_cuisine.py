"""La marmite de bol.py, seule sur fond transparent, pour le mode cuisine. Même caméra : le liquide de bol.py s'y superpose au pixel près.
Usage : python marmite_cuisine.py <largeur du décor> <échantillons> <dossier de sortie>"""
from kit import *
from bpy_extras.object_utils import world_to_camera_view as W2C
import numpy as np
from PIL import Image
W,S,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; H=round(W*1.62)
s=reset(W,H,S); s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'; s.cycles.max_bounces=8; world('#FFF8F0',.75)
el,D,T=math.radians(31),13,Vector((0,0,.62))
c=bpy.data.cameras.new('c'); c.sensor_fit='HORIZONTAL'; c.lens=36*D/4.5; c.shift_y=.016; cam=bpy.data.objects.new('c',c); s.collection.objects.link(cam)
cam.location=T+Vector((0,-math.cos(el),math.sin(el)))*D; cam.rotation_euler=(T-cam.location).to_track_quat('-Z','Y').to_euler(); s.camera=cam
top=.2; pot=mat('#9088E4',.16,.0,20,.06,coat=1); inn=mat('#FFF3DC',.2,0,20,.12,coat=.9); p=empty((0,0,top))
lathe([(0,0),(1.0,0),(1.17,.07),(1.27,.26),(1.31,.7),(1.315,1.04),(1.34,1.08),(1.335,1.13),(1.29,1.155),(1.245,1.135),(1.235,1.06)],pot,p,seg=160)
lathe([(1.236,1.08),(1.225,.7),(1.17,.3),(1.02,.13),(0,.12)],inn,p,seg=160)
for sx in(-1,1): tube([(sx*1.235,-.35,.84),(sx*1.3,-.36,.84),(sx*1.55,-.36,.88),(sx*1.7,-.1,.9),(sx*1.7,.1,.9),(sx*1.55,.36,.88),(sx*1.3,.36,.84),(sx*1.235,.35,.84)],.098,pot,p,res=12)
ele,az=math.radians(40),math.radians(-52); d=Vector((math.sin(az)*math.cos(ele),-math.cos(az)*math.cos(ele),math.sin(ele)))
sun((0,0,0),4.3,'#FFEFD8',6).rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-4.5,-5,6),(0,0,.6),3.2,210,'#FFFFFF'); area((4.5,-3,3.5),(0,0,.6),3,70,'#FFD9C0'); area((1.5,4.2,5),(0,0,.8),2.2,150,'#FFF4E4')
bpy.context.view_layer.update()
def q(p): v=W2C(s,cam,Vector(p)); return v.x,1-v.y
rim=sorted(q((1.25*math.cos(a),1.25*math.sin(a),top+1.14)) for a in[math.pi+i*math.pi/60 for i in range(61)])
def lire(p): return np.asarray(Image.open(p).convert('RGBA')).astype('float32')
if '--garder' not in sys.argv:
    # La marmite d'un côté, son ombre de l'autre : les bords restent nets et l'ombre se règle à part.
    render('/tmp/marmite_seule.png')
    bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,top)); bpy.context.object.is_shadow_catcher=True
    s.cycles.samples=max(8,S//5); render('/tmp/marmite_ombre.png')
g=lire('/tmp/marmite_seule.png'); o=lire('/tmp/marmite_ombre.png')
# Cadre : la marmite et ses anses. L'ombre s'éteint avant le bord.
x0,y0,x1,y1=.075,.33,.925,.665; bx=[round(x0*W),round(y0*H),round(x1*W),round(y1*H)]
yy,xx=np.mgrid[0:H,0:W]; e=lambda d,k:np.clip(d/(k*W),0,1); f=e(xx-bx[0],.05)*e(bx[2]-1-xx,.07)*e(bx[3]-1-yy,.03); f=f*f*(3-2*f)
# L'ombre portée est allégée et réchauffée ; le bord avant n'en contient pas, sinon elle compterait deux fois.
shade=np.clip(o[...,3:]-26,0,None)/255*.42*f[...,None]; k=g[...,3:]/255; al=k+shade*(1-k)
a=np.dstack([(g[...,:3]*k+np.array([96,62,38])*shade*(1-k))/np.maximum(al,1e-4),al*255])
X=(np.arange(W)+.5)/W; yc=np.interp(X,[p[0] for p in rim],[p[1] for p in rim]); m=np.clip(((np.arange(H)[:,None]+.5)/H-yc[None])*H+.5,0,1)*((X>rim[0][0])&(X<rim[-1][0]))[None]
g[...,3]*=m
for n,k in(('marmite',a),('bord',g)): Image.fromarray(k.astype('uint8')).crop(bx).save(f'{OUT}/{n}.webp',quality=88,method=6)
print('CADRE',bx,W,H)
