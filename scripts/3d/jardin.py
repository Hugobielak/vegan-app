"""Le décor de l'accueil : Brocco debout sur sa colline, devant le soleil.
usage : jardin.py jour|soir|nuit largeur hauteur samples
Brocco n'est pas dans l'image, mais une doublure invisible à sa taille y pose sa vraie ombre."""
from kit import *
from bpy_extras.object_utils import world_to_camera_view
name,W,H,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])
s=reset(W,H,S,transparent=True)
C={'jour':dict(front='#A9D27C',front2='#9ACA6E',mid='#B4DE84',far='#CBE79C',bush='#86BE5C',sun=4.4,sc='#FFEFD2',el=40,az=-86,w=.62,wc='#FFF8EA'),
   'soir':dict(front='#A6CC86',front2='#94BE78',mid='#C4D88C',far='#F3C795',bush='#7FB163',sun=4.0,sc='#FFD9B0',el=33,az=-88,w=.62,wc='#FFECE4')}
C['nuit']=dict(front='#5C9A5E',front2='#4E8A55',mid='#3E7A58',far='#2C5F52',bush='#3F8050',sun=1.5,sc='#CFE6FF',el=42,az=-70,w=.16,wc='#5E8FA8')
C=C[name]
world(C['wc'],C['w'])
felt=lambda c,c2=None:mat(c,.85,.55,34,.1,col2=c2,mix=1.6)
FOOT=.36
def hill(x,y,top,rx,ry,rz,m): return ball((x,y,top-rz),1,m,scale=(rx,ry,rz),sub=6)
# l'herbe passe exactement sous ses pieds, et la crête est un peu derrière lui
ground=lambda x,y:TOP-2+2*math.sqrt(max(0,1-(x/7.2)**2-((y-1.3)/3.8)**2))
TOP=0; TOP=FOOT-ground(0,-.05)
hill(0,1.3,TOP,7.2,3.8,2.0,felt(C['front'],C['front2']))
hill(-4.6,6.5,1.75,5.4,3.5,3.2,felt(C['mid'])); hill(5.0,7.5,2.2,5.6,3.5,3.6,felt(C['mid']))
hill(-1.5,13,2.3,9,4,3.4,felt(C['far'])); hill(8.5,14,3.4,7,4,4,felt(C['far']))
def tree(x,y,z,k):
    m=mat(C['bush'],.8,.6,30,.15); tr=mat('#C9DE9B',.7,.1)
    lathe([(0,0),(.13,0),(.1,.35),(.12,.6),(0,.62)],tr,loc=(x,y,z),seg=24).scale=(k,)*3
    for dx,dz,r in((0,.95,.42),(-.34,.75,.3),(.34,.77,.31),(.02,.7,.34)): ball((x+dx*k,y,z+dz*k),r*k,m,lump=.12,freq=3,sub=5)
tree(-3.35,4.6,1.55,1.0); tree(-2.45,5.0,1.45,.68); tree(3.5,5.6,1.95,1.05)
mushroom((2.75,-.55,ground(2.75,-.55)-.04),.72,'#F2B25C'); mushroom((2.28,-.8,ground(2.28,-.8)-.04),.42,'#EE8D74',(0,-.1,0))
w_=mat('#FFFDF4',.6,0); j_=mat('#F6C445',.6,0)
# des marguerites posées sur l'herbe
for x,y in((-3.1,-.9),(-2.55,-.2),(-1.75,-1.3),(-1.35,.1),(1.25,-1.0),(1.7,.15),(3.35,.2),(.55,-1.6),(-3.6,.5),(3.3,-1.35)):
    z=ground(x,y)
    for i in range(6): a=i*math.pi/3+x; ball((x+.075*math.cos(a),y-.02,z+.13+.075*math.sin(a)),.05,w_,scale=(1,.5,1),sub=2)
    ball((x,y-.05,z+.13),.045,j_,sub=2); tube([(x,y,z-.05),(x,y,z+.06),(x,y,z+.12)],.014,mat('#7FB857',.7,0))
# la doublure de Brocco
d=mat('#8FC46A',.8,0)
for p,r,sc in(((0,0,FOOT+2.95),1.5,(1,.85,.85)),((0,0,FOOT+1.0),.74,(1,.75,1.25)),((-.33,-.05,FOOT+.25),.3,(1,1.1,.7)),((.33,-.05,FOOT+.25),.3,(1,1.1,.7)),((-.95,0,FOOT+1.0),.24,(1,1,1.7)),((.95,0,FOOT+1.0),.24,(1,1,1.7))):
    o=ball(p,r,d,scale=sc,sub=4); o.visible_camera=False
el,az=math.radians(C['el']),math.radians(C['az']); v=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
sun((0,0,0),C['sun'],C['sc'],7).rotation_euler=v.to_track_quat('Z','Y').to_euler()
if name=='nuit':
    # la lune éclaire peu : une lampe chaude au-dessus de Brocco, et des lucioles
    area((-6,-9,8),(0,1,2),7,60,'#BFE0FF'); area((0,-3.5,7),(0,0,0),2.2,520,'#FFDFA0')
    random.seed(9)
    for i in range(16):
        fx,fy=random.uniform(-3.8,3.8),random.uniform(-1.5,3); ball((fx,fy,ground(fx,fy)+random.uniform(.3,2.6)),random.uniform(.025,.05),mat('#FFE48A',.5,0,emit=9),sub=2)
else: area((-6,-9,8),(0,1,2),7,260,'#FFF6EA'); area((6,5,6),(0,0,1),4,200,C['sc'])
cam=camera((0,-16,3.6),(0,1,2.95),66)
bpy.context.view_layer.update(); q=world_to_camera_view(s,cam,Vector((0,-.05,FOOT))); print('PIEDS',round(q.x,4),round(1-q.y,4))
render(f'/tmp/b3d/out/st-{name}.png')
# le ciel et le soleil, peints derrière : leurs couleurs restent franches
import numpy as np
from PIL import Image,ImageDraw,ImageEnhance,ImageFilter
SKY={'jour':((255,226,160),(255,246,222),(255,253,243)),'soir':((247,164,134),(255,222,186),(255,240,208)),'nuit':((11,24,22),(28,66,56),(250,240,206))}[name]
t=np.clip(np.linspace(0,1,H)/.62,0,1)[:,None,None]; t=t*t*(3-2*t)
sky=Image.fromarray((np.array(SKY[0])*(1-t)+np.array(SKY[1])*t).repeat(W,1).round().astype('uint8'))
r=(.26 if name=='nuit' else .285)*W; cx,cy=.5*W,(.425 if name=='nuit' else .41)*H; K=3; k=Image.new('L',(W*K,H*K),0); ImageDraw.Draw(k).ellipse([(cx-r)*K,(cy-r)*K,(cx+r)*K,(cy+r)*K],fill=255); k=k.resize((W,H),Image.LANCZOS)
halo=k.filter(ImageFilter.GaussianBlur(W*.09)).point(lambda v:int(v*(.3 if name=='nuit' else .45))); sky.paste(SKY[2],(0,0),halo); sky.paste(SKY[2],(0,0),k)
if name=='nuit':
    rs=np.random.RandomState(3); dr=ImageDraw.Draw(sky)
    for i in range(46):
        x,y=rs.randint(0,W),rs.randint(0,int(H*.42))
        if (x-cx)**2+(y-cy)**2>(r*1.15)**2: q=rs.choice([1,1,2])*W/780; dr.ellipse([x-q,y-q,x+q,y+q],fill=(222,226,200))
land=Image.open(f'/tmp/b3d/out/st-{name}.png'); a=land.getchannel('A'); land=ImageEnhance.Color(land.convert('RGB')).enhance(1.12); sky.paste(land,(0,0),a)
sky.save(f'/tmp/b3d/out/st-{name}.png')
