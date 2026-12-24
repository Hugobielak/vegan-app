"""Cuillère en bois de la cocotte, debout, prête à plonger. Usage : python cuillere.py <échantillons> <sortie.webp>"""
from kit import *
from PIL import Image, ImageEnhance
S,OUT=int(sys.argv[1]),sys.argv[2]
s=reset(420,1200,S); world('#FFF6EA',.75)
el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
sun((0,0,0),3.3,'#FFF0D6',9).rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-5,-7,7),(0,0,1),5,380); area((5,-2,4),(0,0,1),3,130,'#FFE6C9'); area((2,6,5),(0,0,1.2),3,220)
bois=mat('#C98A4E',.5,.12,9,.05,coat=.3,col2='#B4723A',mix=2.2)
# Le manche s'affine au milieu et finit en bout arrondi.
lathe([(0,3.02),(.1,3.0),(.17,2.9),(.185,2.7),(.15,2.2),(.115,1.4),(.115,.6),(.13,.2),(.16,-.02),(.1,-.2),(0,-.24)],bois)
# Le cuilleron : une boule aplatie, creusée devant.
b=ball((0,0,-.55),.52,bois,scale=(.86,.34,1.12)); c=ball((0,-.27,-.52),.46,bois,scale=(.8,.42,1.08)); c.hide_render=True
m=b.modifiers.new('creux','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'
camera((0,-14,3.2),(0,0,.92),66); bpy.context.scene.camera.data.sensor_fit='VERTICAL'
render('/tmp/cuillere.png')
im=Image.open('/tmp/cuillere.png').convert('RGBA'); im=im.crop(im.getbbox()); print(im.size)
a=im.getchannel('A'); im=ImageEnhance.Color(im.convert('RGB')).enhance(1.3); im.putalpha(a); im.save(OUT,quality=88,method=6)
