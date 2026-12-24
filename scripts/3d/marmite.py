from kit import *
from bpy_extras.object_utils import world_to_camera_view as W2C
import json
# La marmite du mélangeur, en deux images : la marmite ouverte et son couvercle. Écrit aussi la place du bord, pour que les aliments tombent dedans.
S=int(sys.argv[1]); w=700
def scene(): 
    s=reset(w,w,S); world('#FFF6EA',.75); el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
    o=sun((0,0,0),3.3,'#FFF0D6',9); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); area((-5,-7,7),(0,0,1),5,380); area((5,-2,4),(0,0,1),3,130,'#FFE6C9'); area((2,6,5),(0,0,1.2),3,220)
    return s,mat('#A996DC',.26,0,20,.08,coat=.85),mat('#F6E7CB',.35,0,coat=.5),camera((0,-11,4.3),(0,0,.62),100)
s,c,d,cam=scene()
lathe([(0,0),(1.02,0),(1.2,.1),(1.28,.3),(1.3,1.0),(1.34,1.06),(1.34,1.13),(1.24,1.14),(1.2,1.06),(1.17,.3),(1.0,.14),(0,.14)],c); lathe([(1.19,1.02),(1.16,.3),(.98,.16),(0,.16)],d)
for sx in(-1,1): tube([(sx*1.24,-.4,.8),(sx*1.58,-.38,.84),(sx*1.7,0,.86),(sx*1.58,.38,.84),(sx*1.24,.4,.8)],.105,c)
bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.is_shadow_catcher=True
bpy.context.view_layer.update()
q=lambda p:(lambda v:(v.x,1-v.y))(W2C(s,cam,Vector(p)))
print('BORD',json.dumps([q((1.24*math.cos(a),1.24*math.sin(a),1.13)) for a in[i*math.pi/20 for i in range(-20,21)]]),q((0,0,.85)),q((1.2,0,.85)),q((0,-1.2,.85)))
render('/tmp/b3d/out/marmite.png')
s,c,d,cam=scene()
lathe([(0,1.12),(1.27,1.12),(1.33,1.16),(1.3,1.22),(1.05,1.42),(.5,1.57),(0,1.6)],c); lathe([(0,0),(.15,0),(.11,.12),(.27,.25),(.25,.39),(0,.43)],d,None,(0,0,1.56))
render('/tmp/b3d/out/couvercle.png')
