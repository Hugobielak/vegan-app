from kit import *
import numpy as np
from PIL import Image
s=reset(160,160,48); s.view_settings.view_transform='Khronos PBR Neutral'; world('#FFFFFF',.55); what=sys.argv[1] if len(sys.argv)>1 else 'de'; e=empty((0,0,0),(0,0,.6))
# usage : de.py de|goutte → la forme en blanc (teintée dans l'app) et son relief
if what=='de': box((0,0,0),(1,1,.86),mat('#A8A8A8',.28,.05,20,0,coat=.6),e,.26)
else: ball((0,0,0),.62,mat('#A8A8A8',.08,0,20,0,coat=1),e)
sun((.75,-.35,-.6),3.4,'#FFF4E4',6); area((-4,-5,4),(0,0,0),3,160); camera((0,-9,5.2),(0,0,0),150); render(f'/tmp/b3d/out/{what}.png')
a=np.asarray(Image.open(f'/tmp/b3d/out/{what}.png').convert('RGBA')).astype('float32')/255; l=a[...,:3]@np.array([.3,.59,.11],'float32'); al=a[...,3]; ref=float(np.percentile(l[al>.9],55))
q=l-ref; al2=np.where(q>0,np.clip(q/(1-ref)*1.1,0,.9),np.clip(-q/ref*1.1,0,.75))*al; R='/home/user/vegan-app/assets/images/melange/'
o=np.zeros(a.shape,'uint8'); o[...,:3]=np.where((q>0)[...,None],255,np.array([110,44,14])); o[...,3]=(al2*255).astype('uint8'); Image.fromarray(o).save(R+what+'-relief.webp',quality=88)
o[...,:3]=255; o[...,3]=(al*255).astype('uint8'); Image.fromarray(o).save(R+what+'.webp',quality=88)
